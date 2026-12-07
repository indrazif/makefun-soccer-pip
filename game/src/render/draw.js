// Canvas drawing helpers shared by every painter: rounded panels, outlined text, crests and bars.

export const FONT = '"Trebuchet MS", "DejaVu Sans", Arial, sans-serif';

export function font(size, weight = 'bold') {
  return `${weight} ${size}px ${FONT}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(10,14,24,0.82)', stroke = 'rgba(255,255,255,0.16)', r = 8) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

export function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 'bold', outline = 0) {
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = outline;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** A shield crest in the club's colours with its three-letter code. */
export function crest(ctx, x, y, size, kit, short) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-size * 0.5, -size * 0.55);
  ctx.lineTo(size * 0.5, -size * 0.55);
  ctx.lineTo(size * 0.5, size * 0.05);
  ctx.quadraticCurveTo(size * 0.45, size * 0.45, 0, size * 0.62);
  ctx.quadraticCurveTo(-size * 0.45, size * 0.45, -size * 0.5, size * 0.05);
  ctx.closePath();
  ctx.fillStyle = kit.primary;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, size * 0.07);
  ctx.strokeStyle = kit.secondary;
  ctx.stroke();
  ctx.fillStyle = kit.secondary;
  ctx.fillRect(-size * 0.5, -size * 0.18, size, size * 0.14);
  if (short) text(ctx, short, 0, size * 0.18, Math.round(size * 0.3), kit.secondary, 'center');
  ctx.restore();
}

export function bar(ctx, x, y, w, h, share, colorA, colorB) {
  ctx.fillStyle = colorB;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colorA;
  ctx.fillRect(x, y, w * share, h);
}

/** Stamina colour: green when fresh, amber when tiring, red when spent. */
export function staminaColor(v) {
  if (v > 0.6) return '#4ade80';
  if (v > 0.32) return '#fbbf24';
  return '#f87171';
}
