// The team brains. Off the ball each player holds his slot in the shape, marks goal-side or makes a
// run; the nearest one or two press the carrier. On the ball the carrier weighs a shot against every
// pass, through ball and switch he can see (lane safety, space at the receiver, ground gained) and
// against carrying it himself. The keeper sets his angle, reads shots and dives.

import { BALL, PITCH, PLAYER } from '../core/config.js';
import { clamp, dist, segmentDistance, toward } from '../core/vec.js';
import { keeperTarget, shapeTarget, toNorm } from './formation.js';
import { expectedGoal, lobBall, passBall, pressureOn, shootBall, tackle } from './actions.js';
import { ballSpeed, predictAtLine } from './ball.js';

const PRESSERS = { high: 2, mid: 1, low: 1 };
const TACKLE_RATE = { high: 2.2, mid: 1.6, low: 1.1 };

export function thinkTeam(match, team, dt, human) {
  const ball = match.ball;
  const mine = match.players.filter((p) => p.team === team);
  const tactics = match.teams[team].tactics;
  const owner = ball.owner;
  for (const p of mine) { p.pressing = false; p.sprinting = false; }

  for (const p of mine) {
    if (p.isKeeper) keeperBrain(match, p, dt);
  }
  const outfield = mine.filter((p) => !p.isKeeper && p !== human);

  if (owner && owner.team === team) {
    if (owner !== human && !owner.isKeeper) carrierBrain(match, owner, dt);
    for (const p of outfield) if (p !== owner) supportBrain(match, p, owner, dt);
    return;
  }

  if (!owner) {
    // Loose ball: the nearest man (to where it is going) goes for it, the rest keep shape.
    const ahead = { x: ball.x + ball.vx * 0.35, y: ball.y + ball.vy * 0.35 };
    const chaser = nearest(outfield, ahead);
    for (const p of outfield) {
      if (p === chaser) { p.target = ahead; p.sprinting = p.stamina > 0.25; } else p.target = shapeTarget(match, p);
    }
    return;
  }

  // The other side has it: press with the nearest, mark with the rest.
  const ballNorm = toNorm(match.attackDir[team], ball.x, ball.y).x;
  let count = PRESSERS[tactics.press] ?? 1;
  if (tactics.press === 'mid' && ballNorm < 0.45) count = 2;
  if (tactics.press === 'low' && ballNorm > 0.55) count = 0; // sit off in a low block
  const sorted = [...outfield].sort((a, b) => dist(a, owner) - dist(b, owner));
  const pressers = sorted.slice(0, Math.max(1, count));
  if (human && match.humanCallsPress && human.team === team) pressers.push(sorted.find((p) => !pressers.includes(p)));
  for (const p of outfield) {
    if (pressers.includes(p)) {
      p.pressing = true;
      p.sprinting = p.stamina > 0.3;
      const lead = { x: owner.x + owner.vx * 0.3, y: owner.y + owner.vy * 0.3 };
      // Come in on the goal side so the carrier cannot just run past.
      const g = ownGoal(match, team);
      const side = toward(lead, g);
      p.target = { x: lead.x + side.x * 0.8, y: lead.y + side.y * 0.8 };
      if (dist(p, owner) < PLAYER.tackleReach && p.stun <= 0 && match.rng.chance(dt * (TACKLE_RATE[tactics.press] ?? 1.5))) {
        if (tackle(match, p, owner) && toNorm(match.attackDir[team], p.x, p.y).x > 0.5) match.stats[team].highRegains += 1;
      }
    } else {
      p.target = markTarget(match, p);
    }
  }
}

function nearest(list, point) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    const d = dist(p, point);
    if (d < bestD && p.stun <= 0) { bestD = d; best = p; }
  }
  return best;
}

function ownGoal(match, team) {
  return { x: match.attackDir[team] > 0 ? 0 : PITCH.length, y: PITCH.width / 2 };
}

function rivalGoal(match, team) {
  return { x: match.attackDir[team] > 0 ? PITCH.length : 0, y: PITCH.width / 2 };
}

/** Hold the slot, but drift toward the nearest attacker in it and stand between him and goal. */
function markTarget(match, p) {
  const slot = shapeTarget(match, p);
  let threat = null;
  let best = 13;
  for (const o of match.players) {
    if (o.team === p.team || o.isKeeper) continue;
    const d = dist(o, slot);
    if (d < best) { best = d; threat = o; }
  }
  if (!threat) return slot;
  const g = ownGoal(match, p.team);
  const side = toward(threat, g);
  const mark = { x: threat.x + side.x * 1.8, y: threat.y + side.y * 1.8 };
  const pull = p.home.x < 0.3 ? 0.6 : 0.4;
  return { x: slot.x + (mark.x - slot.x) * pull, y: slot.y + (mark.y - slot.y) * pull };
}

/** Off the ball in possession: offer an angle, and the forwards time runs in behind the line. */
function supportBrain(match, p, carrier, dt) {
  const dir = match.attackDir[p.team];
  let t = shapeTarget(match, p);
  const carrierX = toNorm(dir, carrier.x, carrier.y).x;
  p.runTimer = (p.runTimer ?? 0) - dt;
  if (p.home.x > 0.55 && carrierX > 0.35 && p.runTimer <= 0 && match.rng.chance(dt * 0.35)) p.runTimer = 2.2;
  if (p.runTimer > 0) {
    const line = lastDefenderX(match, p.team);
    t = { x: line + dir * 4, y: t.y };
    p.sprinting = p.stamina > 0.35;
  }
  // Do not stand in the carrier's pocket: open up a passing angle.
  if (dist(t, carrier) < 7) {
    const away = toward(carrier, t);
    t = { x: carrier.x + away.x * 9, y: carrier.y + away.y * 9 };
  }
  p.target = { x: clamp(t.x, 1, PITCH.length - 1), y: clamp(t.y, 1, PITCH.width - 1) };
}

/** The x of the rival side's deepest outfield player: where a run in behind has to beat. */
export function lastDefenderX(match, team) {
  const dir = match.attackDir[team];
  let x = dir > 0 ? PITCH.length * 0.5 : PITCH.length * 0.5;
  for (const o of match.players) {
    if (o.team === team || o.isKeeper) continue;
    if (dir > 0 ? o.x > x : o.x < x) x = o.x;
  }
  return x;
}

/** Every option the carrier can see, scored; used by the AI and to suggest a pass to the human. */
export function passOptions(match, p) {
  const dir = match.attackDir[p.team];
  const tempo = match.teams[p.team].tactics.tempo;
  const from = toNorm(dir, p.x, p.y).x;
  const options = [];
  for (const q of match.players) {
    if (q.team !== p.team || q === p || q.stun > 0) continue;
    const kinds = [['pass', { x: q.x + q.vx * 0.55, y: q.y + q.vy * 0.55 }]];
    if (!q.isKeeper && q.home.x > 0.45) kinds.push(['through', { x: q.x + dir * 7 + q.vx * 0.4, y: q.y + q.vy * 0.4 }]);
    for (const [kind, rawLead] of kinds) {
      const lead = { x: clamp(rawLead.x, 1.5, PITCH.length - 1.5), y: clamp(rawLead.y, 1.5, PITCH.width - 1.5) };
      const d = dist(p, lead);
      if (d < 4 || d > 48) continue;
      let safety = 9;
      for (const o of match.players) {
        if (o.team === p.team) continue;
        const s = segmentDistance(o, p, lead);
        safety = Math.min(safety, s.d - (0.9 + s.t * d * 0.07));
      }
      let space = 9;
      for (const o of match.players) if (o.team !== p.team) space = Math.min(space, dist(o, lead));
      const gain = toNorm(dir, lead.x, lead.y).x - from;
      const safe = clamp(safety / 3, -1, 1);
      let score = 0.3 + gain * (tempo === 'direct' ? 2.1 : 1.5) + clamp(space / 6, 0, 1) * 0.45 + safe * (tempo === 'short' ? 1.0 : 0.75);
      if (safe < 0) score -= 0.9;
      if (tempo === 'short' && d > 28) score -= 0.25;
      if (kind === 'through') score += 0.12;
      if (q.isKeeper) score -= 0.5;
      options.push({ kind, receiver: q, target: lead, score, d });
      if (safe < 0.1 && d > 20 && kind === 'pass') {
        options.push({ kind: 'lob', receiver: q, target: lead, score: 0.25 + gain * 1.3 + clamp(space / 6, 0, 1) * 0.6, d });
      }
    }
  }
  return options.sort((a, b) => b.score - a.score);
}

function carrierBrain(match, p, dt) {
  p.thinkTimer = (p.thinkTimer ?? 0) - dt;
  const goal = rivalGoal(match, p.team);
  const pressure = pressureOn(match, p);
  const dGoal = dist(p, goal);
  const heldFor = match.time - (p.gotBallAt ?? match.time);
  if (p.thinkTimer <= 0 && (heldFor > 0.28 || pressure > 0.75)) {
    p.thinkTimer = 0.22;
    let best = { kind: 'dribble', score: 0.5 - pressure * 0.65 + (dGoal > 30 ? 0.12 : 0) };
    if (dGoal < 27) {
      const xg = expectedGoal(match, p);
      const shot = { kind: 'shot', score: xg * 3.4 + (dGoal < 13 ? 0.35 : 0) - 0.05 };
      if (shot.score > best.score) best = shot;
    }
    const options = passOptions(match, p);
    if (options.length && options[0].score + match.rng.range(-0.1, 0.1) > best.score) best = options[0];
    if (best.kind === 'shot') {
      const corner = match.rng.chance(0.5) ? 1 : -1;
      const keeper = match.players.find((k) => k.team !== p.team && k.isKeeper);
      const side = keeper && Math.abs(keeper.y - goal.y) > 0.6 ? (keeper.y > goal.y ? -1 : 1) : corner;
      shootBall(match, p, goal.y + side * match.rng.range(1.6, 3.1), match.rng.range(0.3, 1.8), clamp(0.55 + dGoal / 45, 0.5, 1));
      return;
    }
    if (best.kind === 'lob') { lobBall(match, p, best.target, best.receiver); return; }
    if (best.kind === 'pass' || best.kind === 'through') { passBall(match, p, best.target, best.kind, best.receiver, 0.5); return; }
  }
  // Carry it: toward goal, bending away from whoever is closing in.
  let want = toward(p, goal);
  for (const o of match.players) {
    if (o.team === p.team) continue;
    const d = dist(o, p);
    if (d > 7) continue;
    const away = toward(o, p);
    want = { x: want.x + away.x * (7 - d) * 0.22, y: want.y + away.y * (7 - d) * 0.22 };
  }
  if (p.y < 3) want.y += 0.6;
  if (p.y > PITCH.width - 3) want.y -= 0.6;
  const l = Math.hypot(want.x, want.y) || 1;
  p.drive = { x: want.x / l, y: want.y / l };
  p.sprinting = pressure < 0.45 && p.stamina > 0.45 && dGoal > 18;
}

function keeperBrain(match, k, dt) {
  const ball = match.ball;
  const dir = match.attackDir[k.team];
  const lineX = dir > 0 ? 0 : PITCH.length;
  if (ball.owner === k) {
    k.holdTimer = (k.holdTimer ?? 0) + dt;
    k.target = { x: lineX + dir * 6, y: PITCH.width / 2 };
    if (k.holdTimer > 1.1) {
      k.holdTimer = 0;
      const options = passOptions(match, k).filter((o) => o.kind !== 'through');
      if (options.length && options[0].score > 0.2) passBall(match, k, options[0].target, 'pass', options[0].receiver, 0.6);
      else {
        const forward = match.players.filter((q) => q.team === k.team && q.home.x > 0.6);
        const tgt = forward.length ? match.rng.pick(forward) : { x: PITCH.length / 2, y: PITCH.width / 2 };
        lobBall(match, k, { x: tgt.x, y: tgt.y }, tgt.team === k.team ? tgt : null);
      }
    }
    return;
  }
  k.holdTimer = 0;
  const incoming = !ball.owner && ball.lastTouch && ball.lastTouch.team !== k.team && Math.sign(ball.vx) === -dir && ballSpeed(ball) > 9;
  const pred = incoming ? predictAtLine(ball, lineX + dir * 0.4) : null;
  if (pred && Math.abs(pred.y - PITCH.width / 2) < PITCH.goalWidth / 2 + 1.2) {
    k.target = { x: lineX + dir * 0.7, y: pred.y };
    k.sprinting = true;
    const reach = 1.2 + k.keep * 0.9;
    const d = dist(k, ball);
    if (d < reach + 0.4 && ball.z < BALL.keeperReach && k.stun <= 0) {
      const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
      const stretch = Math.abs(pred.y - k.y) + Math.max(0, ball.z - 1.6);
      const save = clamp(0.25 + k.keep * 0.75 - speed / 70 - stretch * 0.08, 0.08, 0.92);
      if (match.rng.chance(save)) {
        if (speed < 21 && ball.z < 1.9) {
          ball.owner = k; ball.lastTouch = k; k.gotBallAt = match.time;
        } else {
          ball.vx = -ball.vx * 0.32 + dir * 2;
          ball.vy = match.rng.range(-7, 7);
          ball.vz = 2.5;
          ball.lastTouch = k;
        }
        match.stats[k.team].saves += 1;
        match.onSave?.(k);
      } else {
        k.stun = 0.7; // beaten: down on the turf
      }
    }
    return;
  }
  // Claim a loose ball in his own box.
  const inBox = Math.abs(ball.x - lineX) < PITCH.boxDepth && Math.abs(ball.y - PITCH.width / 2) < PITCH.boxWidth / 2;
  if (!ball.owner && inBox && ballSpeed(ball) < 14 && dist(k, ball) < 11) {
    k.target = { x: ball.x, y: ball.y };
    k.sprinting = true;
  } else k.target = keeperTarget(match, k);
}
