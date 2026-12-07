// The broadcast overlay during play: the scoreboard with crests, score, clock, half and stoppage
// time; the possession bar; both team sheets with every player's stamina; the controlled player's
// card with his sprint tank and the pass or shot power meter; match facts; and the commentary ticker.

import { possessionShare } from '../sim/stats.js';
import { clockText } from '../sim/match.js';
import { bar, crest, panel, staminaColor, text } from './draw.js';
import { SCREEN } from './view.js';

export function drawScoreboard(ctx, match) {
  const [home, away] = match.teams;
  const cx = SCREEN.w / 2;
  panel(ctx, cx - 300, 10, 600, 46, 'rgba(8,12,22,0.92)', 'rgba(255,255,255,0.22)', 10);
  ctx.fillStyle = home.kit.primary;
  ctx.fillRect(cx - 300, 10, 8, 46);
  ctx.fillStyle = away.kit.primary;
  ctx.fillRect(cx + 292, 10, 8, 46);
  crest(ctx, cx - 270, 33, 30, home.kit, '');
  crest(ctx, cx + 270, 33, 30, away.kit, '');
  text(ctx, home.name.toUpperCase(), cx - 248, 33, 17, '#fff', 'left');
  text(ctx, away.name.toUpperCase(), cx + 248, 33, 17, '#fff', 'right');
  panel(ctx, cx - 46, 14, 92, 38, '#f8fafc', null, 6);
  text(ctx, `${match.score[0]} - ${match.score[1]}`, cx, 34, 26, '#0b1020', 'center');
  // Clock pill.
  panel(ctx, cx - 118, 58, 236, 24, 'rgba(8,12,22,0.92)', 'rgba(255,255,255,0.22)', 6);
  const half = match.phase === 'fulltime' ? 'FT' : match.phase === 'halftime' ? 'HT' : match.half === 1 ? '1ST' : '2ND';
  text(ctx, half, cx - 96, 70, 12, '#ffd23f', 'center');
  text(ctx, clockText(match), cx - 30, 70, 16, '#fff', 'center');
  const inStoppage = match.clock > 45 * 60 - 1;
  text(ctx, inStoppage ? `+${Math.round(match.stoppage / 60)} MIN` : match.round.toUpperCase(), cx + 62, 70, inStoppage ? 12 : 10, inStoppage ? '#4ade80' : '#9fb3c8', 'center');
  // Possession.
  const [ph, pa] = possessionShare(match);
  bar(ctx, cx - 150, 86, 300, 6, ph / 100, home.kit.primary, away.kit.primary);
  text(ctx, `${ph}%`, cx - 158, 89, 10, '#cbd5e1', 'right');
  text(ctx, `${pa}%`, cx + 158, 89, 10, '#cbd5e1', 'left');
}

/** A team sheet down one side: crest, formation and tactic, then each player with a stamina bar. */
export function drawTeamSheet(ctx, match, team, x, y) {
  const t = match.teams[team];
  const w = 140;
  panel(ctx, x, y, w, 352, 'rgba(8,12,22,0.86)');
  crest(ctx, x + 18, y + 20, 22, t.kit, '');
  text(ctx, t.short, x + 34, y + 14, 13, '#fff');
  text(ctx, `${t.club.formation} · PRESS ${t.tactics.press.toUpperCase()}`, x + 34, y + 28, 8, '#9fb3c8');
  const players = match.players.filter((p) => p.team === team);
  players.forEach((p, i) => {
    const ry = y + 48 + i * 27;
    const active = match.controlled === p;
    if (active) { ctx.fillStyle = 'rgba(255,225,77,0.22)'; ctx.fillRect(x + 3, ry - 9, w - 6, 24); }
    ctx.fillStyle = t.kit.primary;
    ctx.fillRect(x + 6, ry - 7, 18, 14);
    text(ctx, String(p.number), x + 15, ry, 9, '#fff', 'center');
    text(ctx, p.name, x + 29, ry - 1, 10, active ? '#ffe14d' : '#e2e8f0');
    text(ctx, p.role, x + w - 8, ry - 1, 8, '#7f93a8', 'right');
    bar(ctx, x + 29, ry + 8, w - 40, 3, p.stamina, staminaColor(p.stamina), 'rgba(255,255,255,0.12)');
  });
}

/** The controlled player's card: name, role, stamina tank, sprint state and any charging meter. */
export function drawPlayerCard(ctx, match, charge, x, y) {
  const c = match.controlled;
  if (!c) return;
  const kit = match.teams[c.team].kit;
  panel(ctx, x, y, 140, 150, 'rgba(8,12,22,0.88)');
  ctx.fillStyle = kit.primary;
  ctx.fillRect(x, y, 140, 26);
  text(ctx, `${c.number}`, x + 16, y + 13, 16, kit.secondary, 'center');
  text(ctx, c.name.toUpperCase(), x + 32, y + 13, 13, '#fff');
  text(ctx, `${c.first} ${c.name} · ${c.role}`, x + 8, y + 38, 9, '#9fb3c8');
  text(ctx, 'STAMINA', x + 8, y + 54, 9, '#cbd5e1');
  bar(ctx, x + 8, y + 62, 124, 8, c.stamina, staminaColor(c.stamina), 'rgba(255,255,255,0.12)');
  text(ctx, c.sprinting ? 'SPRINTING' : c.stamina < 0.25 ? 'GASSED' : 'JOG', x + 132, y + 54, 9, c.sprinting ? '#fbbf24' : '#9fb3c8', 'right');
  const label = charge?.kind ? charge.kind.toUpperCase() : 'POWER';
  text(ctx, label, x + 8, y + 84, 9, '#cbd5e1');
  const level = charge?.power ?? 0;
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i < level * 10 ? (i < 6 ? '#38bdf8' : i < 8 ? '#fbbf24' : '#f87171') : 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 8 + i * 12.4, y + 92, 10, 10);
  }
  text(ctx, `${Math.round(level * 100)}%`, x + 132, y + 84, 9, '#fff', 'right');
  const tactics = match.teams[c.team].tactics;
  text(ctx, `Q switch · E call press`, x + 8, y + 118, 9, '#7f93a8');
  text(ctx, `Tempo ${tactics.tempo} · Press ${tactics.press}`, x + 8, y + 134, 9, '#7f93a8');
}

export function drawMatchFacts(ctx, match, x, y) {
  panel(ctx, x, y, 140, 150, 'rgba(8,12,22,0.88)');
  text(ctx, 'MATCH FACTS', x + 70, y + 14, 11, '#ffd23f', 'center');
  const s = match.stats;
  const rows = [
    ['Shots', s[0].shots, s[1].shots],
    ['On target', s[0].onTarget, s[1].onTarget],
    ['xG', s[0].xg.toFixed(1), s[1].xg.toFixed(1)],
    ['Passes', s[0].completed, s[1].completed],
    ['Tackles', s[0].tackles, s[1].tackles],
    ['Press wins', s[0].highRegains, s[1].highRegains],
  ];
  rows.forEach(([label, a, b], i) => {
    const ry = y + 36 + i * 19;
    text(ctx, String(a), x + 14, ry, 11, '#fff', 'left');
    text(ctx, label, x + 70, ry, 9, '#9fb3c8', 'center');
    text(ctx, String(b), x + 126, ry, 11, '#fff', 'right');
  });
}

/** The commentary ticker along the bottom: the newest line bright, the one before it dimmer. */
export function drawTicker(ctx, match) {
  const lines = match.ticker.slice(-2);
  panel(ctx, 330, 684, 620, 32, 'rgba(8,12,22,0.9)', 'rgba(255,255,255,0.2)', 6);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(330, 684, 64, 32);
  text(ctx, 'LIVE', 362, 700, 12, '#111', 'center');
  if (lines.length > 1) text(ctx, lines[0].text, 404, 692, 9, '#8aa0b6');
  const latest = lines[lines.length - 1];
  if (latest) text(ctx, latest.text, 404, 706, 12, '#fff');
}

/** A short banner under the scoreboard for big moments: a save, the woodwork, a press that wins it. */
export function drawMoment(ctx, match) {
  const last = match.ticker[match.ticker.length - 1];
  if (!last || match.time - last.t > 1.6) return;
  const words = { save: 'SAVED!', post: 'OFF THE POST!', press: 'PRESS WINS IT!', through: 'THROUGH BALL!' };
  const label = words[last.kind];
  if (!label) return;
  panel(ctx, SCREEN.w / 2 - 90, 100, 180, 28, 'rgba(255,210,63,0.95)', null, 6);
  text(ctx, label, SCREEN.w / 2, 114, 16, '#111', 'center');
}
