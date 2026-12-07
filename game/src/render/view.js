// The broadcast camera: how pitch metres map onto the 1280x720 canvas, with the stands around the
// pitch and room for the scoreboard above. Height lifts the ball up the screen so a lofted pass reads.

import { PITCH } from '../core/config.js';

export const SCREEN = { w: 1280, h: 720 };
export const VIEW = { s: 8.4, x0: 199, y0: 106 };
VIEW.w = PITCH.length * VIEW.s;
VIEW.h = PITCH.width * VIEW.s;

export function toScreen(x, y, z = 0) {
  return { x: VIEW.x0 + x * VIEW.s, y: VIEW.y0 + y * VIEW.s - z * VIEW.s * 0.55 };
}

export function toPitch(sx, sy) {
  return { x: (sx - VIEW.x0) / VIEW.s, y: (sy - VIEW.y0) / VIEW.s };
}
