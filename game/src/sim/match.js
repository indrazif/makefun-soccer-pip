// One match from kickoff to the final whistle: the clock and its stoppage time, the score, kickoffs,
// throw-ins, corners and goal kicks, collecting the ball, goals and the celebration, half-time and
// full-time. Both sides are run by the team brains; the human's player takes his orders from input.

import { CLOCK, PITCH, PLAYER, STEP } from '../core/config.js';
import { clamp, dist } from '../core/vec.js';
import { createRandom } from '../core/rng.js';
import { FORMATIONS, squadOf } from '../data/teams.js';
import { commentaryLine } from '../data/commentary.js';
import { createBall, placeBall, stepBall } from './ball.js';
import { createPlayer, stepPlayer, tireOverMatch } from './player.js';
import { shapeTarget, toWorld } from './formation.js';
import { thinkTeam } from './ai.js';
import { lobBall, passBall } from './actions.js';
import { applyHuman } from './humanControl.js';
import { emptyStats, recordPassLink } from './stats.js';

export function createMatch({ home, away, seed = 1, halfReal = CLOCK.halfReal, round = 'Quarter-final', humanTeam = 0 }) {
  const rng = createRandom(seed);
  const teams = [home, away].map((club) => ({ club, name: club.name, short: club.short, kit: club.kit, tactics: { ...club.tactics } }));
  const players = [];
  [home, away].forEach((club, team) => {
    const slots = FORMATIONS[club.formation];
    squadOf(club).forEach((record, i) => players.push(createPlayer(record, team, i, slots[i])));
  });
  const match = {
    rng, teams, players, round, humanTeam,
    ball: createBall(),
    attackDir: [1, -1],
    time: 0, clock: 0, half: 1, stoppage: 0,
    halfReal,
    phase: 'kickoff', phaseTimer: 1.4,
    restart: { type: 'kickoff', team: 0, x: PITCH.length / 2, y: PITCH.width / 2 },
    possession: 0,
    score: [0, 0],
    goals: [],
    ticker: [],
    stats: [emptyStats(), emptyStats()],
    passLinks: {},
    excitement: 0.3,
    crowdPulse: 0,
    lastKick: null,
    lastShot: null,
    lastGoal: null,
    controlled: humanTeam >= 0 ? players.find((p) => p.team === humanTeam && p.role === 'ST') : null,
    humanCallsPress: false,
    whistles: [],
  };
  match.stoppage = rng.int(1, 3) * 60;
  wireEvents(match);
  setKickoff(match, 0);
  say(match, 'kickoff', { team: teams[0].name });
  return match;
}

function say(match, kind, fields) {
  const text = commentaryLine(match.rng, kind, fields);
  if (text) match.ticker.push({ text, t: match.time, kind });
  if (match.ticker.length > 40) match.ticker.shift();
}

function wireEvents(match) {
  match.onWin = (winner, loser, how) => {
    if (winner.pressing && how === 'tackle' && match.rng.chance(0.6)) say(match, 'press', { a: winner.name, team: match.teams[winner.team].name });
    else say(match, 'tackle', { a: winner.name, b: loser.name });
    match.excitement = Math.min(1, match.excitement + 0.1);
  };
  match.onSave = (keeper) => {
    const shooter = match.lastShot?.by;
    match.stats[1 - keeper.team].onTarget += 1;
    say(match, 'save', { k: keeper.name, a: shooter?.name ?? 'the shot' });
    match.excitement = Math.min(1, match.excitement + 0.35);
    match.lastShot = null;
  };
  match.onKick = (p, kind) => {
    if (kind === 'shot') {
      say(match, 'shot', { a: p.name, d: Math.round(dist(p, { x: match.attackDir[p.team] > 0 ? PITCH.length : 0, y: PITCH.width / 2 })) });
      match.excitement = Math.min(1, match.excitement + 0.25);
    }
  };
}

/** Everyone back to his own half in shape, the ball on the spot, `team` to kick off. */
function setKickoff(match, team) {
  const ball = match.ball;
  placeBall(ball, PITCH.length / 2, PITCH.width / 2);
  ball.owner = null;
  ball.lastTouch = null;
  for (const p of match.players) {
    const dir = match.attackDir[p.team];
    const fx = Math.min(p.home.x * 0.9, 0.46);
    const spot = toWorld(dir, fx, p.home.y);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0; p.stun = 0; p.cooldown = 0;
    p.target = { ...spot };
    p.face = { x: dir, y: 0 };
  }
  const takers = match.players.filter((p) => p.team === team && !p.isKeeper).sort((a, b) => b.home.x - a.home.x);
  const taker = takers[0];
  taker.x = PITCH.length / 2 - match.attackDir[team] * 0.6;
  taker.y = PITCH.width / 2;
  match.restart = { type: 'kickoff', team, x: ball.x, y: ball.y, taker };
  match.phase = 'kickoff';
  match.phaseTimer = 1.2;
  match.possession = team;
}

function setRestart(match, type, team, x, y) {
  const ball = match.ball;
  placeBall(ball, x, y);
  ball.owner = null;
  const mine = match.players.filter((p) => p.team === team && (type === 'goalkick' ? p.isKeeper : !p.isKeeper));
  let taker = mine[0];
  for (const p of mine) if (dist(p, ball) < dist(taker, ball)) taker = p;
  taker.x = x - match.attackDir[team] * 0.7;
  taker.y = clamp(y, 0.2, PITCH.width - 0.2);
  taker.vx = 0; taker.vy = 0;
  match.restart = { type, team, x, y, taker };
  match.phase = 'restart';
  match.phaseTimer = type === 'throwin' ? 0.8 : 1.3;
  match.possession = team;
  match.lastShot = null;
  if (type === 'corner') match.stats[team].corners += 1;
  say(match, type, { team: match.teams[team].name });
}

/** The restart taker plays it: a corner swung into the box, a goal kick, a throw or the kickoff pass. */
function takeRestart(match) {
  const r = match.restart;
  const taker = r.taker;
  const dir = match.attackDir[r.team];
  const mates = match.players.filter((p) => p.team === r.team && p !== taker && !p.isKeeper);
  const ball = match.ball;
  ball.owner = taker;
  if (r.type === 'corner') {
    const lineX = dir > 0 ? PITCH.length : 0;
    const spot = { x: lineX - dir * match.rng.range(6, 12), y: PITCH.width / 2 + match.rng.range(-6, 6) };
    let target = mates[0];
    for (const m of mates) if (dist(m, spot) < dist(target, spot)) target = m;
    lobBall(match, taker, spot, target);
  } else if (r.type === 'goalkick') {
    const forward = mates.filter((m) => m.home.x > 0.42);
    const tgt = match.rng.pick(forward.length ? forward : mates);
    lobBall(match, taker, { x: tgt.x, y: tgt.y }, tgt);
  } else {
    let tgt = mates[0];
    for (const m of mates) if (dist(m, taker) < dist(tgt, taker) && dist(m, taker) > 4) tgt = m;
    passBall(match, taker, { x: tgt.x, y: tgt.y }, 'pass', tgt, 0.3);
    if (r.type === 'throwin') ball.vz = 2.2;
  }
  match.phase = 'play';
}

/** Restart positions: the taker walks to the ball; for a corner both sides pack the box. */
function holdShape(match) {
  const r = match.restart;
  for (const p of match.players) {
    if (p === r.taker) { p.target = { x: r.x - match.attackDir[r.team] * 0.7, y: clamp(r.y, 0.2, PITCH.width - 0.2) }; continue; }
    if (r.type === 'corner' && !p.isKeeper && p.home.x > (p.team === r.team ? 0.4 : 0.0) && p.home.x < (p.team === r.team ? 1 : 0.55)) {
      const lineX = match.attackDir[r.team] > 0 ? PITCH.length : 0;
      const into = match.attackDir[r.team];
      const k = p.slot * 2.3;
      p.target = { x: lineX - into * (5 + (k % 9)), y: PITCH.width / 2 - 8 + ((k * 3.1) % 16) };
      continue;
    }
    p.target = p.isKeeper ? { x: match.attackDir[p.team] > 0 ? 1 : PITCH.length - 1, y: PITCH.width / 2 } : shapeTarget(match, p);
  }
}

export function stepMatch(match, dt = STEP, intents = null) {
  match.time += dt;
  match.crowdPulse += dt * (1 + match.excitement * 5);
  match.excitement = Math.max(0.2, match.excitement - dt * 0.06);
  const ball = match.ball;
  const human = match.humanTeam >= 0 ? match.controlled : null;

  if (match.phase === 'halftime' || match.phase === 'fulltime') return;

  if (match.phase === 'kickoff' || match.phase === 'restart') {
    holdShape(match);
    for (const p of match.players) stepPlayer(p, dt, false, null);
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) takeRestart(match);
    return;
  }

  if (match.phase === 'goal') {
    match.phaseTimer -= dt;
    celebrate(match);
    for (const p of match.players) stepPlayer(p, dt, false, null);
    stepBall(ball, dt);
    if (match.phaseTimer <= 0) {
      if (endOfHalf(match)) return;
      setKickoff(match, 1 - match.lastGoal.team);
    }
    return;
  }

  // Open play.
  match.clock += dt * (CLOCK.halfGame / match.halfReal);
  if (endOfHalf(match)) return;
  const fraction = ((match.half - 1) * CLOCK.halfGame + Math.min(match.clock, CLOCK.halfGame)) / (2 * CLOCK.halfGame);
  if (ball.owner) match.possession = ball.owner.team;
  else if (ball.lastTouch) match.possession = ball.lastTouch.team;
  match.stats[match.possession].possession += dt;

  for (const p of match.players) p.drive = null;
  thinkTeam(match, 0, dt, human && human.team === 0 ? human : null);
  thinkTeam(match, 1, dt, human && human.team === 1 ? human : null);
  if (human) applyHuman(match, intents ?? {}, dt);

  for (const p of match.players) {
    const carrying = ball.owner === p;
    stepPlayer(p, dt, carrying, p.drive ?? (p === human ? p.humanMove ?? { x: 0, y: 0 } : null));
    tireOverMatch(p, fraction);
  }

  if (ball.owner) {
    const o = ball.owner;
    const bob = Math.sin(match.time * 11) * 0.12;
    ball.x = o.x + o.face.x * (0.7 + bob);
    ball.y = o.y + o.face.y * (0.7 + bob);
    ball.z = 0;
    ball.vx = o.vx; ball.vy = o.vy; ball.vz = 0;
    ball.trail.length = 0;
  } else {
    const event = stepBall(ball, dt);
    if (match.lastShot) match.lastShot.path.push({ x: ball.x, y: ball.y, z: ball.z });
    if (event) handleBallEvent(match, event);
    else collect(match);
  }
  const nearGoal = Math.min(ball.x, PITCH.length - ball.x);
  match.excitement = Math.max(match.excitement, clamp(0.75 - nearGoal / 40, 0.2, 0.75));
}

function endOfHalf(match) {
  if (match.clock < CLOCK.halfGame + match.stoppage) return false;
  if (match.phase === 'goal' && match.phaseTimer > 0) return false;
  const score = `${match.teams[0].name} ${match.score[0]}-${match.score[1]} ${match.teams[1].name}`;
  match.whistles.push(match.time);
  if (match.half === 1) {
    match.phase = 'halftime';
    match.phaseTimer = 3;
    say(match, 'half', { score });
  } else {
    match.phase = 'fulltime';
    say(match, 'full', { score });
  }
  return true;
}

/** Half-time is over: change ends and the away side kicks off. */
export function startSecondHalf(match) {
  match.half = 2;
  match.clock = 0;
  match.stoppage = match.rng.int(2, 4) * 60;
  match.attackDir = [-1, 1];
  for (const p of match.players) p.stamina = Math.min(p.ceiling, p.stamina + 0.35);
  setKickoff(match, 1);
}

/** A loose ball comes to the nearest player who can reach it, keepers with their hands in the box. */
function collect(match) {
  const ball = match.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    if (p.cooldown > 0 || p.stun > 0) continue;
    const reach = p.isKeeper ? 1.5 : PLAYER.control;
    const height = p.isKeeper ? 2.5 : 1.25;
    const d = dist(p, ball);
    if (d < reach && ball.z < height && d < bestD) { best = p; bestD = d; }
  }
  if (!best) return;
  const k = match.lastKick;
  if (k && k.kind !== 'shot' && k.by !== best) {
    if (k.by.team === best.team) {
      match.stats[best.team].completed += 1;
      recordPassLink(match, k.by, best);
      if (k.kind === 'through') say(match, 'through', { a: k.by.name, b: best.name });
      else if (k.kind === 'lob' && match.rng.chance(0.5)) say(match, 'lob', { a: k.by.name, b: best.name });
      else if (match.rng.chance(0.08)) say(match, 'pass', { a: k.by.name, b: best.name });
      best.lastPasser = k.by;
    } else {
      match.stats[best.team].interceptions += 1;
      if (match.rng.chance(0.35)) say(match, 'intercept', { a: best.name });
      best.lastPasser = null;
    }
  } else if (!k || k.by !== best) best.lastPasser = null;
  if (best.team !== match.possession) match.lastShot = null;
  match.lastKick = null;
  ball.owner = best;
  ball.lastTouch = best;
  best.gotBallAt = match.time;
  best.touches += 1;
  ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
}

function handleBallEvent(match, e) {
  const ball = match.ball;
  const last = ball.lastTouch;
  if (e.type === 'woodwork') {
    say(match, 'post', { a: last?.name ?? 'He' });
    match.excitement = 1;
    return;
  }
  // The team defending the x = 0 end attacks toward +x.
  const defending = match.attackDir[0] > 0 ? (e.side === 0 ? 0 : 1) : e.side === 0 ? 1 : 0;
  if (e.type === 'goal') {
    const scorerTeam = 1 - defending;
    const scorer = last && last.team === scorerTeam ? last : match.players.find((p) => p.team === scorerTeam && p.role === 'ST');
    const own = last && last.team === defending;
    match.score[scorerTeam] += 1;
    match.stats[scorerTeam].onTarget += 1;
    const shot = match.lastShot;
    const apex = shot ? Math.max(...shot.path.map((q) => q.z), 0) : e.z;
    const minute = displayMinute(match);
    const goal = {
      team: scorerTeam, by: own ? null : scorer, own, assist: own ? null : scorer?.lastPasser ?? null,
      minute, speed: shot ? Math.round(shot.speed * 3.6) : 0, apex, path: shot ? shot.path.slice() : [], from: shot?.from ?? null, xg: shot?.xg ?? 0,
    };
    match.goals.push(goal);
    match.lastGoal = goal;
    say(match, 'goal', { a: own ? `${last.name} (own goal)` : scorer.name, team: match.teams[scorerTeam].name, nick: match.teams[scorerTeam].club.nickname });
    if (goal.assist) say(match, 'assist', { b: goal.assist.name });
    match.excitement = 1;
    match.phase = 'goal';
    match.phaseTimer = 3.4;
    match.lastShot = null;
    return;
  }
  if (match.lastShot) {
    say(match, e.z > 2.2 ? 'over' : 'wide', { a: match.lastShot.by.name });
    match.lastShot = null;
  }
  if (e.type === 'byline') {
    const lineX = e.side === 0 ? 0 : PITCH.length;
    if (last && last.team === defending) {
      const cy = ball.y < PITCH.width / 2 ? 0.4 : PITCH.width - 0.4;
      setRestart(match, 'corner', 1 - defending, lineX === 0 ? 0.4 : PITCH.length - 0.4, cy);
    } else {
      setRestart(match, 'goalkick', defending, lineX === 0 ? PITCH.sixDepth : PITCH.length - PITCH.sixDepth, PITCH.width / 2);
    }
    return;
  }
  const team = last ? 1 - last.team : 0;
  setRestart(match, 'throwin', team, clamp(ball.x, 1, PITCH.length - 1), e.side === 0 ? 0.2 : PITCH.width - 0.2);
}

/** During the celebration the scorer wheels away to the corner flag and his team-mates chase him. */
function celebrate(match) {
  const g = match.lastGoal;
  const dir = match.attackDir[g.team];
  const flag = { x: dir > 0 ? PITCH.length - 2 : 2, y: match.ball.y < PITCH.width / 2 ? 3 : PITCH.width - 3 };
  for (const p of match.players) {
    p.sprinting = false;
    if (p.team === g.team && !p.isKeeper) {
      const scorer = g.by === p;
      const k = p.slot * 0.9;
      p.target = scorer ? flag : { x: flag.x - dir * (2 + (k % 4)), y: flag.y + (flag.y < 10 ? 1 : -1) * (1 + ((k * 2.3) % 5)) };
      p.sprinting = true;
    } else p.target = { x: p.x, y: p.y };
  }
}

/** The match minute as a broadcast shows it: 63', or 45+2' in stoppage time. */
export function displayMinute(match) {
  const base = match.half === 1 ? 0 : 45;
  const m = Math.floor(match.clock / 60);
  if (m >= 45) return `${base + 45}+${m - 44}'`;
  return `${base + m + 1}'`;
}

export function clockText(match) {
  const total = (match.half === 1 ? 0 : CLOCK.halfGame) + match.clock;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
