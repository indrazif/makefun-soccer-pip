// Moments painted over the pitch: the aim line and landing ring while the human charges a pass or a
// shot, the GOAL! banner with scorer, assist, shot speed and height, the shot's replay trace rising
// off the turf, and the confetti that falls on a goal and at the final whistle.

import { createRandom } from '../core/rng.js';
import { panel, text } from './draw.js';
import { SCREEN, toScreen } from './view.js';

/** A dotted line from the carrier to where the pass or shot is going, with the landing ring. */
export function drawAimGuide(ctx, match, guide) {
  if (!guide || !match.controlled) return;
  const c = match.controlled;
  const a = toScreen(c.x, c.y);
  const b = toScreen(guide.x, guide.y);
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = guide.kind === 'shot' ? 'rgba(248,113,113,0.95)' : 'rgba(255,225,77,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  if (guide.kind === 'lob' || guide.kind === 'shot') {
    const lift = guide.kind === 'lob' ? 48 : 18 + guide.power * 24;
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - lift, b.x, b.y);
  } else ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(b.x, b.y, 7 + guide.power * 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The winning shot's flight from boot to net, thicker and brighter the higher it rose. */
export function drawShotTrace(ctx, path) {
  if (!path || path.length < 2) return;
  for (let i = 1; i < path.length; i += 1) {
    const p0 = path[i - 1];
    const p1 = path[i];
    const a = toScreen(p0.x, p0.y, p0.z);
    const b = toScreen(p1.x, p1.y, p1.z);
    const g0 = toScreen(p1.x, p1.y, 0);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(toScreen(p0.x, p0.y, 0).x, toScreen(p0.x, p0.y, 0).y);
    ctx.lineTo(g0.x, g0.y);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,${Math.round(210 - p1.z * 40)},63,0.95)`;
    ctx.lineWidth = 2 + p1.z * 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

export function drawGoalBanner(ctx, match, progress) {
  const g = match.lastGoal;
  if (!g) return;
  const team = match.teams[g.team];
  const slide = Math.min(1, progress * 6);
  const y = 250;
  ctx.save();
  ctx.globalAlpha = 0.96;
  const w = 560 * slide;
  ctx.fillStyle = team.kit.primary;
  ctx.fillRect(SCREEN.w / 2 - w / 2, y - 48, w, 96);
  ctx.fillStyle = team.kit.secondary;
  ctx.fillRect(SCREEN.w / 2 - w / 2, y + 40, w, 8);
  ctx.restore();
  if (slide < 1) return;
  text(ctx, 'GOAL!', SCREEN.w / 2, y - 12, 54, '#fff', 'center', 'bold', 6);
  const who = g.own ? 'Own goal' : `${g.by.first} ${g.by.name} ${g.minute}`;
  text(ctx, who.toUpperCase(), SCREEN.w / 2, y + 26, 18, team.kit.secondary, 'center', 'bold', 3);
  panel(ctx, SCREEN.w / 2 - 230, y + 58, 460, 34, 'rgba(8,12,22,0.9)');
  const facts = [
    g.assist ? `Assist ${g.assist.name}` : 'Solo goal',
    `${g.speed} km/h`,
    `Peak ${g.apex.toFixed(1)} m`,
    `xG ${g.xg.toFixed(2)}`,
  ];
  facts.forEach((f, i) => text(ctx, f, SCREEN.w / 2 - 172 + i * 115, y + 75, 12, i === 0 ? '#ffd23f' : '#e2e8f0', 'center'));
  text(ctx, `${team.club.nickname.toUpperCase()} END ERUPTS · ${match.teams[0].short} ${match.score[0]}-${match.score[1]} ${match.teams[1].short}`, SCREEN.w / 2, y + 108, 12, '#fff', 'center', 'bold', 3);
}

export function drawConfetti(ctx, t, colors, amount = 1) {
  const rng = createRandom(77);
  for (let i = 0; i < 160 * amount; i += 1) {
    const x = (rng.next() * SCREEN.w + Math.sin(t * 1.3 + i) * 30) % SCREEN.w;
    const y = (rng.next() * SCREEN.h + t * (60 + rng.next() * 80)) % SCREEN.h;
    ctx.fillStyle = colors[i % colors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 3 + i);
    ctx.fillRect(-3, -1.5, 6, 3);
    ctx.restore();
  }
}
