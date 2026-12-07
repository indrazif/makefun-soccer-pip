// What a player can do with the ball: pass along the grass, slide a through ball into space, loft
// one over the top, shoot, or win it back with a tackle. Skill, stamina and pressure set how true
// each kick runs; every kick is logged for the stats, the commentary and the goal replay.

import { BALL, KICK, PITCH, PLAYER } from '../core/config.js';
import { clamp, dist } from '../core/vec.js';

function release(match, p) {
  const ball = match.ball;
  ball.owner = null;
  ball.lastTouch = p;
  ball.x = p.x + p.face.x * 0.6;
  ball.y = p.y + p.face.y * 0.6;
  ball.z = 0.02;
  p.cooldown = PLAYER.kickCooldown;
  p.touches += 1;
}

/** Nearest opponent distance: the pressure a kicker is under (0 none .. 1 in his face). */
export function pressureOn(match, p) {
  let near = 99;
  for (const o of match.players) if (o.team !== p.team) near = Math.min(near, dist(o, p));
  return clamp(1 - (near - 1) / 5, 0, 1);
}

function wobble(match, p, base) {
  const tired = 1.25 - p.stamina * 0.35;
  const pressed = 1 + pressureOn(match, p) * 0.7;
  return match.rng.gauss() * base * tired * pressed;
}

/** A ground pass (or through ball) to a point: the ball is struck to arrive with a little pace left. */
export function passBall(match, p, target, kind = 'pass', receiver = null, power = 0.5) {
  const ball = match.ball;
  release(match, p);
  const d = Math.max(3, dist(ball, target));
  const speed = clamp(BALL.rollDecay * d + KICK.arrive + power * 2, KICK.passMin, KICK.passMax);
  const aim = Math.atan2(target.y - ball.y, target.x - ball.x) + wobble(match, p, 0.075 - p.pass * 0.06);
  ball.vx = Math.cos(aim) * speed;
  ball.vy = Math.sin(aim) * speed;
  ball.vz = d > 24 ? 1.4 : 0.2; // a long pass skips off the turf
  ball.spin = match.rng.gauss() * 0.4;
  logKick(match, p, kind, target, receiver);
}

/** A lofted ball: hangs in the air over the defenders and drops near the target. */
export function lobBall(match, p, target, receiver = null) {
  const ball = match.ball;
  release(match, p);
  const d = Math.max(6, dist(ball, target));
  const horizontal = clamp(d * 0.5 + 7, 11, 25);
  const flight = d / horizontal;
  const aim = Math.atan2(target.y - ball.y, target.x - ball.x) + wobble(match, p, 0.06 - p.pass * 0.045);
  ball.vx = Math.cos(aim) * horizontal * 1.04;
  ball.vy = Math.sin(aim) * horizontal * 1.04;
  ball.vz = (BALL.gravity * flight) / 2;
  ball.spin = match.rng.gauss() * 0.6;
  logKick(match, p, 'lob', target, receiver);
}

/** A shot at a point of the goal mouth, `aimY` across and `aimZ` high; power trades accuracy for pace. */
export function shootBall(match, p, aimY, aimZ, power) {
  const ball = match.ball;
  release(match, p);
  const dir = match.attackDir[p.team];
  const lineX = dir > 0 ? PITCH.length : 0;
  const d = Math.hypot(lineX - ball.x, aimY - ball.y);
  const speed = KICK.shotMin + (KICK.shotMax - KICK.shotMin) * power * (0.72 + p.shot * 0.28);
  const spread = (0.95 - p.shot * 0.62) * (d / 18) * (0.7 + power * 0.6);
  const y = aimY + wobble(match, p, spread);
  const z = Math.max(0.1, aimZ + Math.abs(wobble(match, p, 0.35 + power * power * 0.9)) * (power > 0.8 ? 1.3 : 0.6));
  const t = d / (speed * 0.97);
  const angle = Math.atan2(y - ball.y, lineX - ball.x);
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = (z + 0.5 * BALL.gravity * t * t) / t;
  ball.spin = match.rng.gauss() * 1.2;
  const xg = expectedGoal(match, p);
  match.stats[p.team].shots += 1;
  match.stats[p.team].xg += xg;
  match.lastShot = { by: p, from: { x: ball.x, y: ball.y }, t: match.time, speed, xg, path: [] };
  logKick(match, p, 'shot', { x: lineX, y }, null);
}

/** Chance a shot from here goes in, from distance and the angle the goal mouth subtends. */
export function expectedGoal(match, p) {
  const dir = match.attackDir[p.team];
  const lineX = dir > 0 ? PITCH.length : 0;
  const gy = PITCH.width / 2;
  const a = { x: lineX, y: gy - PITCH.goalWidth / 2 };
  const b = { x: lineX, y: gy + PITCH.goalWidth / 2 };
  const angle = Math.abs(Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x));
  const d = Math.hypot(lineX - p.x, gy - p.y);
  const raw = (Math.min(angle, Math.PI - angle) * 1.15) / (1 + Math.max(0, d - 6) * 0.11);
  return clamp(raw * (1 - pressureOn(match, p) * 0.35), 0.01, 0.75);
}

function logKick(match, p, kind, target, receiver) {
  const s = match.stats[p.team];
  if (kind !== 'shot') s.passes += 1;
  match.lastKick = { kind, by: p, target, receiver, t: match.time, from: { x: p.x, y: p.y } };
  match.onKick?.(p, kind);
}

/** A standing tackle on the carrier: a clean win pokes the ball loose, a miss leaves the tackler beaten. */
export function tackle(match, defender, carrier) {
  if (defender.stun > 0 || dist(defender, carrier) > PLAYER.tackleReach) return false;
  const ball = match.ball;
  const edge = defender.tackle - carrier.pace * 0.35 - carrier.pass * 0.15 + (1 - carrier.stamina) * 0.25;
  const win = clamp(0.48 + edge * 0.55, 0.15, 0.85);
  if (match.rng.chance(win)) {
    ball.owner = null;
    ball.lastTouch = defender;
    const ang = Math.atan2(defender.face.y, defender.face.x) + match.rng.gauss() * 0.6;
    ball.vx = Math.cos(ang) * 4.5;
    ball.vy = Math.sin(ang) * 4.5;
    ball.vz = 0.6;
    carrier.stun = 0.45;
    defender.cooldown = 0;
    match.stats[defender.team].tackles += 1;
    match.onWin?.(defender, carrier, 'tackle');
    return true;
  }
  defender.stun = 0.6;
  return false;
}
