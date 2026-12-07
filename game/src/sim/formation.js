// Team shape: where each player wants to stand when he is not chasing the ball. The formation's
// slots slide with the ball, push up when the team has it, drop and squeeze when it does not, and
// the pressing tactic sets how high the back line holds.

import { PITCH } from '../core/config.js';
import { clamp } from '../core/vec.js';

/** Fraction-of-pitch coordinates for a team (0 = own goal, 1 = the goal it attacks) to metres. */
export function toWorld(dir, fx, fy) {
  return dir > 0
    ? { x: fx * PITCH.length, y: fy * PITCH.width }
    : { x: (1 - fx) * PITCH.length, y: (1 - fy) * PITCH.width };
}

export function toNorm(dir, x, y) {
  return dir > 0
    ? { x: x / PITCH.length, y: y / PITCH.width }
    : { x: 1 - x / PITCH.length, y: 1 - y / PITCH.width };
}

const PRESS_LINE = { high: 0.07, mid: 0, low: -0.07 };

/** The spot a player's slot asks for now, in metres. */
export function shapeTarget(match, p) {
  const dir = match.attackDir[p.team];
  const ball = toNorm(dir, match.ball.x, match.ball.y);
  const team = match.teams[p.team];
  const holding = match.possession === p.team;
  const lineShift = PRESS_LINE[team.tactics.press] ?? 0;
  const attackerish = p.home.x > 0.6;
  let fx = p.home.x + (ball.x - 0.5) * (holding ? 0.62 : 0.5) + (holding ? 0.09 : -0.05) + lineShift;
  if (holding && attackerish) fx += 0.04; // forwards stretch the line when we have it
  let fy = p.home.y + (ball.y - 0.5) * (holding ? 0.22 : 0.38);
  if (holding) fy = 0.5 + (fy - 0.5) * 1.15; // width in possession
  else fy = 0.5 + (fy - 0.5) * 0.86; // squeeze without it
  const back = p.home.x < 0.3;
  fx = clamp(fx, back ? 0.08 : 0.18, back ? 0.64 : attackerish ? 0.94 : 0.82);
  fy = clamp(fy, 0.04, 0.96);
  return toWorld(dir, fx, fy);
}

/** Where the keeper stands: on the line from the goal centre toward the ball, further out as it nears. */
export function keeperTarget(match, p) {
  const dir = match.attackDir[p.team];
  const goalX = dir > 0 ? 0 : PITCH.length;
  const gx = goalX;
  const gy = PITCH.width / 2;
  const bx = match.ball.x;
  const by = match.ball.y;
  const d = Math.hypot(bx - gx, by - gy);
  const out = clamp(d * 0.12, 1.2, 5.5);
  const ux = (bx - gx) / (d || 1);
  const uy = (by - gy) / (d || 1);
  return { x: gx + ux * out, y: clamp(gy + uy * out, gy - PITCH.goalWidth / 2 - 1, gy + PITCH.goalWidth / 2 + 1) };
}
