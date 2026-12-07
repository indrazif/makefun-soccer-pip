// The stands: a packed crowd in both clubs' colours on all four sides, advertising boards for
// invented local firms, and a crowd that reacts. Fans bob with the excitement of play, rise and wave
// scarves when the ball nears a goal, and erupt (with camera flashes) when it crosses the line.

import { createRandom } from '../core/rng.js';
import { SCREEN, VIEW } from './view.js';
import { text } from './draw.js';

let cache = null;

function buildFans(kits) {
  const rng = createRandom(2026);
  const fans = [];
  const add = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y += 6) {
      for (let x = x0 + ((y / 6) % 2) * 3; x < x1; x += 6) {
        const homeSide = x < SCREEN.w / 2;
        const r = rng.next();
        const kit = homeSide ? kits[0] : kits[1];
        const color = r < 0.5 ? kit.primary : r < 0.75 ? kit.secondary : rng.pick(['#d9d4c7', '#3a3f4b', '#c9a27e', '#8a6f5a']);
        fans.push({ x, y, color, phase: rng.next() * 6.28, home: homeSide, scarf: rng.chance(0.12) });
      }
    }
  };
  const top = VIEW.y0 - 36;
  const bottom = VIEW.y0 + VIEW.h + 36;
  const left = VIEW.x0 - 52;
  const right = VIEW.x0 + VIEW.w + 52;
  add(0, 0, SCREEN.w, top);
  add(0, bottom, SCREEN.w, SCREEN.h);
  add(0, top, left, bottom);
  add(right, top, SCREEN.w, bottom);
  return { fans, key: kits[0].primary + kits[1].primary, top, bottom, left, right };
}

const BOARDS = ['MONSOON BOWL', 'KOPI HILL ROASTERY', 'TELUK FERRY CO.', 'SAWAH RICE MILLS', 'RAVEN RADIO 98.4', 'LEMBAH TEA', 'ANCHOR CEMENT'];

/**
 * Paints the stands. `excite` 0..1 drives the bob; `roar` (0..1, with `roarSide` 0 home / 1 away)
 * is the eruption after a goal.
 */
export function drawCrowd(ctx, kits, t, excite, roar = 0, roarSide = 0) {
  if (!cache || cache.key !== kits[0].primary + kits[1].primary) cache = buildFans(kits);
  ctx.fillStyle = '#151a24';
  ctx.fillRect(0, 0, SCREEN.w, SCREEN.h);
  // Tiers: alternating concrete bands behind the seats.
  for (let y = 0; y < SCREEN.h; y += 24) {
    ctx.fillStyle = (y / 24) % 2 ? '#1b2130' : '#181d2a';
    ctx.fillRect(0, y, SCREEN.w, 24);
  }
  for (const f of cache.fans) {
    const cheering = roar > 0 && f.home === (roarSide === 0);
    const lift = Math.max(0, Math.sin(t * (cheering ? 9 : 3) + f.phase)) * (excite * 2.2 + (cheering ? roar * 4 : 0));
    ctx.fillStyle = f.color;
    ctx.fillRect(f.x, f.y - lift, 4, 4);
    if (f.scarf && (cheering || excite > 0.55)) {
      ctx.fillRect(f.x - 3, f.y - lift - 4 - Math.sin(t * 8 + f.phase) * 2, 10, 2);
    }
  }
  if (roar > 0.2) {
    const rng = createRandom(Math.floor(t * 12));
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 26 * roar; i += 1) {
      const f = cache.fans[Math.floor(rng.next() * cache.fans.length)];
      ctx.beginPath();
      ctx.arc(f.x + 2, f.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawBoards(ctx, t);
}

function drawBoards(ctx, t) {
  const { top, bottom, left, right } = cache;
  const y1 = top + 2;
  const y2 = bottom - 15;
  ctx.fillStyle = '#0d1b2a';
  ctx.fillRect(left + 8, y1, right - left - 16, 12);
  ctx.fillRect(left + 8, y2, right - left - 16, 12);
  const span = (right - left - 16) / BOARDS.length;
  const shift = Math.floor(t / 6) % BOARDS.length;
  for (let i = 0; i < BOARDS.length; i += 1) {
    const label = BOARDS[(i + shift) % BOARDS.length];
    const cx = left + 8 + span * (i + 0.5);
    // The top boards stop short of the scoreboard gantry in the middle.
    if (Math.abs(cx - SCREEN.w / 2) > 230) text(ctx, label, cx, y1 + 6, 8, i % 2 ? '#ffd23f' : '#7dd3fc', 'center');
    text(ctx, BOARDS[(i + shift + 3) % BOARDS.length], cx, y2 + 6, 8, i % 2 ? '#7dd3fc' : '#ffd23f', 'center');
  }
}
