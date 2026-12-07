// The footballers and the ball as the gantry camera sees them: shadows on the grass, kits in the
// clubs' colours with shirt numbers, a running stride, the controlled man's ring, stamina arc and
// name tag, red chevrons over the pressers, and a ball that lifts off its shadow and leaves a trail.

import { staminaColor, text } from './draw.js';
import { toScreen } from './view.js';

const KEEPER_KITS = ['#f2c94c', '#9b5de5'];

export function drawPlayers(ctx, match, options = {}) {
  const order = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of order) drawPlayer(ctx, match, p, options);
}

function drawPlayer(ctx, match, p, options) {
  const kit = match.teams[p.team].kit;
  const s = toScreen(p.x, p.y);
  const r = 7.8;
  const down = p.stun > 0.25;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(s.x + 2.5, s.y + 3, r * (down ? 1.5 : 1), r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs: a stride that swings with the distance run.
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 0.6 && !down) {
    const stride = Math.sin(p.distance * 2.4) * 4;
    const bx = -p.face.x;
    const by = -p.face.y;
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2.2;
    for (const sign of [-1, 1]) {
      const ox = -by * 2.6 * sign;
      const oy = bx * 2.6 * sign;
      ctx.beginPath();
      ctx.moveTo(s.x + ox, s.y + oy);
      ctx.lineTo(s.x + ox + bx * (5 + stride * sign) , s.y + oy + by * (5 + stride * sign));
      ctx.stroke();
    }
  }
  const body = p.isKeeper ? KEEPER_KITS[p.team] : kit.primary;
  ctx.save();
  ctx.translate(s.x, s.y);
  if (down) ctx.scale(1.35, 0.7);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  if (!p.isKeeper) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = kit.secondary;
    ctx.fillRect(-1.6, -r, 3.2, r * 2);
    ctx.restore();
  }
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = p.isKeeper ? '#111' : kit.trim;
  ctx.stroke();
  ctx.restore();
  // Facing pointer.
  ctx.fillStyle = p.isKeeper ? '#111' : kit.trim;
  ctx.beginPath();
  ctx.moveTo(s.x + p.face.x * (r + 3.2), s.y + p.face.y * (r + 3.2));
  ctx.lineTo(s.x + p.face.x * r - p.face.y * 2.6, s.y + p.face.y * r + p.face.x * 2.6);
  ctx.lineTo(s.x + p.face.x * r + p.face.y * 2.6, s.y + p.face.y * r - p.face.x * 2.6);
  ctx.fill();
  text(ctx, String(p.number), s.x, s.y + 0.5, 8, p.isKeeper ? '#111' : '#fff', 'center', 'bold', 2);

  const controlled = match.controlled === p;
  if (controlled) {
    const pulse = 1 + Math.sin(match.time * 6) * 0.12;
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, (r + 5) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina arc around the ring.
    ctx.strokeStyle = staminaColor(p.stamina);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.stamina);
    ctx.stroke();
  }
  if (p.pressing && match.ball.owner && match.ball.owner.team !== p.team) {
    ctx.fillStyle = '#ff4d4d';
    for (let i = 0; i < 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s.x - 4, s.y - r - 6 - i * 4);
      ctx.lineTo(s.x, s.y - r - 10 - i * 4);
      ctx.lineTo(s.x + 4, s.y - r - 6 - i * 4);
      ctx.lineTo(s.x, s.y - r - 8 - i * 4);
      ctx.fill();
    }
  }
  const named = controlled || match.ball.owner === p || options.names?.includes(p);
  if (named) {
    const label = `${p.number} ${p.name.toUpperCase()}`;
    ctx.font = 'bold 10px "Trebuchet MS", "DejaVu Sans", Arial, sans-serif';
    const w = ctx.measureText(label).width + 10;
    const y = s.y - r - (controlled ? 24 : 18);
    ctx.fillStyle = controlled ? 'rgba(255,225,77,0.95)' : 'rgba(10,14,24,0.85)';
    ctx.fillRect(s.x - w / 2, y - 7, w, 14);
    ctx.fillStyle = controlled ? '#111' : kit.primary;
    ctx.fillRect(s.x - w / 2, y - 7, 3, 14);
    text(ctx, label, s.x + 1, y, 10, controlled ? '#111' : '#fff', 'center');
  }
}

export function drawBall(ctx, match) {
  const b = match.ball;
  const ground = toScreen(b.x, b.y, 0);
  const air = toScreen(b.x, b.y, b.z);
  const speed = Math.hypot(b.vx, b.vy);
  // Shadow shrinks and fades as the ball climbs.
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.42 - b.z * 0.06)})`;
  ctx.beginPath();
  ctx.ellipse(ground.x + 1, ground.y + 1.5, Math.max(1.6, 4 - b.z * 0.3), Math.max(1, 2.4 - b.z * 0.2), 0, 0, Math.PI * 2);
  ctx.fill();
  if (!b.owner && speed > 8 && b.trail.length > 2) {
    for (let i = 1; i < b.trail.length; i += 1) {
      const a = toScreen(b.trail[i - 1].x, b.trail[i - 1].y, b.trail[i - 1].z);
      const c = toScreen(b.trail[i].x, b.trail[i].y, b.trail[i].z);
      ctx.strokeStyle = `rgba(255,255,255,${(i / b.trail.length) * 0.55})`;
      ctx.lineWidth = 1 + (i / b.trail.length) * 2.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
  }
  const r = 3.8 * (1 + b.z * 0.11);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(air.x, air.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const roll = (b.x + b.y) * 1.7;
  ctx.fillStyle = '#111';
  for (let i = 0; i < 2; i += 1) {
    const a = roll + i * Math.PI;
    ctx.beginPath();
    ctx.arc(air.x + Math.cos(a) * r * 0.45, air.y + Math.sin(a) * r * 0.45, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  if (b.z > 0.6) text(ctx, `${b.z.toFixed(1)} m`, air.x + r + 12, air.y - 6, 9, '#e0f2fe', 'center', 'bold', 2);
}
