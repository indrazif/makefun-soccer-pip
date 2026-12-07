// Plain 2D vector helpers on {x, y} objects, used by the ball, the players and the AI.

export const vec = (x = 0, y = 0) => ({ x, y });
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const len = (v) => Math.hypot(v.x, v.y);
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function norm(v) {
  const l = Math.hypot(v.x, v.y);
  return l > 1e-6 ? { x: v.x / l, y: v.y / l } : { x: 0, y: 0 };
}

export function toward(from, to) {
  return norm({ x: to.x - from.x, y: to.y - from.y });
}

/** Shortest distance from point p to the segment a-b, and how far along it (0..1) that is. */
export function segmentDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1e-6;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  return { d: Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t)), t };
}

export function angleOf(v) {
  return Math.atan2(v.y, v.x);
}

export function rotate(v, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}
