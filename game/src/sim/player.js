// A footballer on the pitch: where he stands and faces, how fast he may run given his stamina, and
// the small timers that keep a tackled or beaten player down for a moment.

import { PLAYER, PITCH } from '../core/config.js';
import { clamp } from '../core/vec.js';

export function createPlayer(record, team, slotIndex, slot) {
  return {
    ...record,
    team, // 0 home, 1 away
    slot: slotIndex,
    home: { x: slot[1], y: slot[2] }, // formation slot, as fractions
    x: 0, y: 0, vx: 0, vy: 0,
    face: { x: team === 0 ? 1 : -1, y: 0 },
    target: { x: 0, y: 0 },
    sprinting: false,
    stamina: 1,
    ceiling: 1,
    stun: 0, // seconds left on the ground or off balance
    cooldown: 0, // seconds before he may touch the ball again after kicking it
    pressing: false,
    distance: 0,
    touches: 0,
    rating: 6.0,
    isKeeper: slot[0] === 'GK',
  };
}

/** Top speed right now: pace and stamina both count, and a sprint needs stamina left in the tank. */
export function topSpeed(p, sprint) {
  const base = PLAYER.jog * (0.86 + p.pace * 0.22);
  const tank = 0.72 + 0.28 * p.stamina;
  if (sprint && p.stamina > 0.08) return PLAYER.sprint * (0.86 + p.pace * 0.2) * tank;
  return base * tank;
}

/**
 * Moves the player toward his target (or along an explicit direction) with limited acceleration,
 * and charges stamina for sprinting and pressing, giving it back while he jogs or walks.
 */
export function stepPlayer(p, dt, carrying, desired) {
  p.cooldown = Math.max(0, p.cooldown - dt);
  if (p.stun > 0) {
    p.stun -= dt;
    p.vx *= 0.85; p.vy *= 0.85;
    p.x += p.vx * dt; p.y += p.vy * dt;
    return;
  }
  let speed = topSpeed(p, p.sprinting);
  if (carrying) speed *= PLAYER.dribble;
  let wantX;
  let wantY;
  if (desired) {
    wantX = desired.x * speed; wantY = desired.y * speed;
  } else {
    const dx = p.target.x - p.x;
    const dy = p.target.y - p.y;
    const d = Math.hypot(dx, dy);
    // Ease in to the spot rather than overshooting it.
    const s = d < 0.3 ? 0 : Math.min(speed, d * 2.2);
    wantX = d > 1e-6 ? (dx / d) * s : 0;
    wantY = d > 1e-6 ? (dy / d) * s : 0;
  }
  const ax = wantX - p.vx;
  const ay = wantY - p.vy;
  const a = Math.hypot(ax, ay);
  const maxA = PLAYER.accel * dt;
  if (a > maxA) { p.vx += (ax / a) * maxA; p.vy += (ay / a) * maxA; } else { p.vx = wantX; p.vy = wantY; }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, -1.5, PITCH.length + 1.5);
  p.y = clamp(p.y, -1.5, PITCH.width + 1.5);
  const v = Math.hypot(p.vx, p.vy);
  p.distance += v * dt;
  if (v > 0.4) p.face = { x: p.vx / v, y: p.vy / v };

  const sprintingNow = p.sprinting && v > PLAYER.jog * 0.95;
  const drain = (sprintingNow ? PLAYER.sprintDrain : 0) + (p.pressing ? PLAYER.pressDrain : 0);
  const engine = 1.25 - p.engine * 0.5; // a big engine drains slower
  if (drain > 0) p.stamina -= drain * engine * dt;
  else p.stamina += PLAYER.recover * (v < 2 ? 1.6 : 1) * dt;
  p.stamina = clamp(p.stamina, 0, p.ceiling);
}

/** The long match grinds the ceiling down: by the final whistle nobody gets all of it back. */
export function tireOverMatch(p, matchFraction) {
  p.ceiling = 1 - PLAYER.matchFatigue * matchFraction * (1.3 - p.engine * 0.6);
}
