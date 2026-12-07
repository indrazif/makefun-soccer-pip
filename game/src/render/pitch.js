// The pitch: a mown grass pattern, every marking a real ground has (touchlines, halfway line, centre
// circle, both penalty areas and six-yard boxes, spots, arcs, corner arcs), the two goals with posts,
// crossbar shadow and net mesh, and the corner flags.

import { PITCH } from '../core/config.js';
import { VIEW, toScreen } from './view.js';

const LINE = 'rgba(255,255,255,0.92)';

export function drawPitch(ctx, floodlight = 0) {
  const { s, x0, y0, w, h } = VIEW;
  // Run-off grass around the lines.
  ctx.fillStyle = '#2c7a3b';
  ctx.fillRect(x0 - 4 * s, y0 - 2.4 * s, w + 8 * s, h + 4.8 * s);
  // Mown stripes, alternating light and dark across the length.
  const stripes = 14;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 ? '#3d9a4b' : '#36904a';
    ctx.fillRect(x0 + (w / stripes) * i, y0, w / stripes + 0.5, h);
  }
  // A soft floodlight pool in the middle.
  const g = ctx.createRadialGradient(x0 + w / 2, y0 + h / 2, 40, x0 + w / 2, y0 + h / 2, w * 0.65);
  g.addColorStop(0, `rgba(255,255,230,${0.07 + floodlight * 0.05})`);
  g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, w, h);

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, w, h);
  line(ctx, PITCH.length / 2, 0, PITCH.length / 2, PITCH.width);
  circle(ctx, PITCH.length / 2, PITCH.width / 2, PITCH.circle);
  spot(ctx, PITCH.length / 2, PITCH.width / 2);
  for (const side of [0, 1]) drawEnd(ctx, side);
  for (const [cx, cy] of [[0, 0], [PITCH.length, 0], [0, PITCH.width], [PITCH.length, PITCH.width]]) {
    const p = toScreen(cx, cy);
    ctx.beginPath();
    const start = cx === 0 ? (cy === 0 ? 0 : -Math.PI / 2) : cy === 0 ? Math.PI / 2 : Math.PI;
    ctx.arc(p.x, p.y, 1 * s, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawEnd(ctx, side) {
  const mid = PITCH.width / 2;
  const x = side === 0 ? 0 : PITCH.length;
  const into = side === 0 ? 1 : -1;
  const box = (depth, width) => {
    const a = toScreen(x, mid - width / 2);
    const b = toScreen(x + into * depth, mid + width / 2);
    ctx.strokeRect(Math.min(a.x, b.x), a.y, Math.abs(b.x - a.x), b.y - a.y);
  };
  box(PITCH.boxDepth, PITCH.boxWidth);
  box(PITCH.sixDepth, PITCH.sixWidth);
  spot(ctx, x + into * PITCH.spot, mid);
  // The arc of the D outside the penalty area.
  const c = toScreen(x + into * PITCH.spot, mid);
  const r = PITCH.circle * VIEW.s;
  const edge = (PITCH.boxDepth - PITCH.spot) / PITCH.circle;
  const half = Math.acos(edge);
  ctx.beginPath();
  if (side === 0) ctx.arc(c.x, c.y, r, -half, half);
  else ctx.arc(c.x, c.y, r, Math.PI - half, Math.PI + half);
  ctx.stroke();
}

function line(ctx, ax, ay, bx, by) {
  const a = toScreen(ax, ay);
  const b = toScreen(bx, by);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function circle(ctx, x, y, r) {
  const c = toScreen(x, y);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * VIEW.s, 0, Math.PI * 2);
  ctx.stroke();
}

function spot(ctx, x, y) {
  const c = toScreen(x, y);
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

/** A goal frame seen from the gantry: net mesh behind the line, posts, and the crossbar's shadow. */
export function drawGoal(ctx, side, shake = 0) {
  const { s } = VIEW;
  const mid = PITCH.width / 2;
  const x = side === 0 ? 0 : PITCH.length;
  const back = side === 0 ? -PITCH.goalDepth : PITCH.length + PITCH.goalDepth;
  const top = toScreen(x, mid - PITCH.goalWidth / 2);
  const bottom = toScreen(x, mid + PITCH.goalWidth / 2);
  const bx = toScreen(back, mid).x;
  const left = Math.min(top.x, bx);
  const width = Math.abs(bx - top.x);
  ctx.save();
  ctx.translate(shake * (side === 0 ? -1 : 1), 0);
  ctx.fillStyle = 'rgba(235,240,245,0.18)';
  ctx.fillRect(left, top.y, width, bottom.y - top.y);
  ctx.strokeStyle = 'rgba(240,244,248,0.55)';
  ctx.lineWidth = 1;
  for (let yy = top.y; yy <= bottom.y; yy += 5) { ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(left + width, yy); ctx.stroke(); }
  for (let xx = left; xx <= left + width; xx += 5) { ctx.beginPath(); ctx.moveTo(xx, top.y); ctx.lineTo(xx, bottom.y); ctx.stroke(); }
  ctx.restore();
  // Crossbar shadow falls a little onto the pitch; then the frame itself.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(top.x - (side === 0 ? -2 : 6), top.y + 4, 4, bottom.y - top.y);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(top.x - 2.5, top.y - 2.5, 5, bottom.y - top.y + 5);
  ctx.beginPath();
  ctx.arc(top.x, top.y, 3.4, 0, Math.PI * 2);
  ctx.arc(bottom.x, bottom.y, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(left, top.y - 1, width, 2);
  ctx.fillRect(left, bottom.y - 1, width, 2);
  void s;
}

export function drawCornerFlags(ctx, t) {
  for (const [cx, cy] of [[0, 0], [PITCH.length, 0], [0, PITCH.width], [PITCH.length, PITCH.width]]) {
    const p = toScreen(cx, cy);
    ctx.strokeStyle = '#f5f5f5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    const wave = Math.sin(t * 4 + cx) * 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 12);
    ctx.lineTo(p.x + 8, p.y - 10 + wave);
    ctx.lineTo(p.x, p.y - 7);
    ctx.fill();
  }
}
