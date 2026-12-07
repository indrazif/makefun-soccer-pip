// The screens around a match: the pre-match board (pick your club, see both line-ups and formations,
// set the press, the tempo and the match length, see the cup draw), the half-time and full-time
// report (score and scorers, the stat table, Player of the Match, the pass network, a timeline of
// the match, and the bracket), and the pause menu.

import { CLUBS, FORMATIONS, squadOf } from '../data/teams.js';
import { MATCH_LENGTHS, PITCH } from '../core/config.js';
import { passNetwork, rateMatch, statRows } from '../sim/stats.js';
import { ROUNDS } from '../sim/tournament.js';
import { bar, crest, font, panel, roundRect, text } from './draw.js';
import { SCREEN } from './view.js';

function shade(ctx, alpha = 0.72) {
  const g = ctx.createLinearGradient(0, 0, 0, SCREEN.h);
  g.addColorStop(0, `rgba(6,10,20,${alpha + 0.12})`);
  g.addColorStop(1, `rgba(6,10,20,${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCREEN.w, SCREEN.h);
}

/** The game's logo: a rain cloud over a ball, and the title. */
export function drawLogo(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x - 90 * scale, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7dd3fc';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-150 + i * 9, 6 + (i % 2) * 6);
    ctx.lineTo(-154 + i * 9, 16 + (i % 2) * 6);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#7dd3fc';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(-150, -10, 11, 0, Math.PI * 2);
  ctx.arc(-136, -16, 14, 0, Math.PI * 2);
  ctx.arc(-120, -9, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.restore();
  text(ctx, 'MONSOON CUP', x + 10 * scale, y - 6 * scale, Math.round(44 * scale), '#fff', 'center', 'bold', 5);
  text(ctx, 'RAIN OR SHINE FOOTBALL', x + 10 * scale, y + 26 * scale, Math.round(13 * scale), '#ffd23f', 'center', 'bold', 3);
}

/** A small pitch with the formation's eleven, each labelled with his surname. */
function formationBoard(ctx, club, x, y, w, h) {
  ctx.fillStyle = '#2f8a43';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.12, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(x + w * 0.25, y + h - h * 0.16, w * 0.5, h * 0.16);
  ctx.strokeRect(x + w * 0.25, y, w * 0.5, h * 0.16);
  const squad = squadOf(club);
  FORMATIONS[club.formation].forEach(([role, fx, fy], i) => {
    const px = x + fy * w;
    const py = y + h - fx * h;
    ctx.fillStyle = role === 'GK' ? '#f2c94c' : club.kit.primary;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = club.kit.secondary;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, String(squad[i].number), px, py + 0.5, 7, role === 'GK' ? '#111' : '#fff', 'center');
    text(ctx, squad[i].name, px, py + 13, 8, '#fff', 'center', 'bold', 2);
  });
}

function clubRatings(club) {
  const s = squadOf(club);
  const avg = (list, key) => list.reduce((a, p) => a + p[key], 0) / list.length;
  const attack = s.filter((p) => /ST|W/.test(p.role));
  const mid = s.filter((p) => /M/.test(p.role));
  const def = s.filter((p) => /B|GK/.test(p.role));
  return [['ATTACK', avg(attack, 'shot')], ['MIDFIELD', avg(mid, 'pass')], ['DEFENCE', avg(def, 'tackle')], ['ENGINE', avg(s, 'engine')]];
}

function clubCard(ctx, club, x, y, label, hint) {
  panel(ctx, x, y, 400, 470, 'rgba(10,16,28,0.9)', 'rgba(255,255,255,0.2)', 12);
  ctx.fillStyle = club.kit.primary;
  roundRect(ctx, x, y, 400, 74, 12);
  ctx.fill();
  crest(ctx, x + 44, y + 38, 50, club.kit, club.short);
  text(ctx, label, x + 82, y + 18, 10, club.kit.secondary);
  text(ctx, club.name.toUpperCase(), x + 82, y + 38, 22, '#fff', 'left', 'bold', 3);
  text(ctx, `"${club.nickname}" · ${club.formation} · press ${club.tactics.press} · ${club.tactics.tempo} passing`, x + 82, y + 58, 10, '#f1f5f9');
  formationBoard(ctx, club, x + 16, y + 90, 230, 300);
  clubRatings(club).forEach(([name, v], i) => {
    const ry = y + 104 + i * 44;
    text(ctx, name, x + 262, ry, 10, '#9fb3c8');
    bar(ctx, x + 262, ry + 10, 120, 8, v, club.kit.primary === '#1d1d22' ? '#e7b733' : club.kit.primary, 'rgba(255,255,255,0.12)');
    text(ctx, String(Math.round(v * 100)), x + 382, ry, 11, '#fff', 'right');
  });
  // Kit preview: home shirt.
  const kx = x + 322;
  const ky = y + 310;
  ctx.fillStyle = club.kit.primary;
  ctx.beginPath();
  ctx.moveTo(kx - 34, ky - 40); ctx.lineTo(kx - 14, ky - 48); ctx.lineTo(kx + 14, ky - 48); ctx.lineTo(kx + 34, ky - 40);
  ctx.lineTo(kx + 44, ky - 18); ctx.lineTo(kx + 28, ky - 12); ctx.lineTo(kx + 28, ky + 34); ctx.lineTo(kx - 28, ky + 34);
  ctx.lineTo(kx - 28, ky - 12); ctx.lineTo(kx - 44, ky - 18); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = club.kit.secondary;
  ctx.fillRect(kx - 6, ky - 48, 12, 82);
  ctx.strokeStyle = club.kit.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '10', kx, ky - 2, 22, club.kit.trim === club.kit.secondary ? '#fff' : club.kit.trim, 'center', 'bold', 2);
  text(ctx, hint, x + 200, y + 450, 11, '#7f93a8', 'center');
}

export function drawPrematch(ctx, ui) {
  shade(ctx, 0.6);
  drawLogo(ctx, SCREEN.w / 2, 52, 1);
  const tie = ui.tie;
  text(ctx, `${ROUNDS[ui.cup.round].toUpperCase()} · MONSOON BOWL · FLOODLIT, LIGHT DRIZZLE`, SCREEN.w / 2, 104, 12, '#cbd5e1', 'center');
  clubCard(ctx, ui.home, 40, 126, 'YOUR CLUB', 'C: change club (before the quarter-final)');
  clubCard(ctx, ui.away, 840, 126, 'OPPONENT', 'Drawn from the cup bracket');
  text(ctx, 'VS', SCREEN.w / 2, 160, 40, '#ffd23f', 'center', 'bold', 4);
  const rows = [
    ['PRESS', ['high', 'mid', 'low'], ui.tactics.press],
    ['TEMPO', ['short', 'direct'], ui.tactics.tempo],
    ['LENGTH', MATCH_LENGTHS.map((m) => `${m} min`), `${MATCH_LENGTHS[ui.lengthIndex]} min`],
  ];
  rows.forEach(([label, values, current], r) => {
    const ry = 214 + r * 62;
    const focused = ui.focus === r;
    panel(ctx, 456, ry - 22, 368, 52, focused ? 'rgba(255,225,77,0.16)' : 'rgba(10,16,28,0.88)', focused ? '#ffe14d' : 'rgba(255,255,255,0.18)');
    text(ctx, label, 472, ry - 6, 11, focused ? '#ffe14d' : '#9fb3c8');
    values.forEach((v, i) => {
      const bx = 540 + i * (270 / values.length);
      const on = v === current;
      panel(ctx, bx, ry - 12, 270 / values.length - 8, 30, on ? '#ffd23f' : 'rgba(255,255,255,0.08)', null, 6);
      text(ctx, v.toUpperCase(), bx + (270 / values.length - 8) / 2, ry + 3, 12, on ? '#111' : '#e2e8f0', 'center');
    });
  });
  text(ctx, 'W / S choose a row · < > change it', SCREEN.w / 2, 400, 10, '#7f93a8', 'center');
  // Kick-off button.
  const pulse = 0.85 + Math.sin(ui.t * 4) * 0.15;
  panel(ctx, 500, 420, 280, 50, `rgba(74,222,128,${pulse})`, null, 10);
  text(ctx, 'ENTER · KICK OFF', SCREEN.w / 2, 446, 20, '#05220f', 'center');
  drawBracket(ctx, ui.cup, 470, 488, 340, 108, true);
  drawControls(ctx, 40, 612);
  void tie;
}

export function drawControls(ctx, x, y) {
  panel(ctx, x, y, 1200, 92, 'rgba(10,16,28,0.9)');
  text(ctx, 'CONTROLS', x + 16, y + 16, 11, '#ffd23f');
  const keys = [
    ['WASD / arrows', 'run'], ['Shift', 'sprint (costs stamina)'], ['Space', 'pass (hold = harder)'], ['E', 'through ball / call press'],
    ['R', 'lofted pass'], ['F', 'shoot (hold = rises)'], ['Q', 'switch player'], ['Space (defending)', 'tackle'],
    ['Mouse', 'aim passes and shots'], ['Left click', 'pass to a spot'], ['Right click', 'shoot at the spot'], ['P / Esc', 'pause'],
  ];
  keys.forEach(([k, what], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const kx = x + 16 + col * 296;
    const ky = y + 38 + row * 20;
    ctx.font = font(10);
    const w = ctx.measureText(k).width + 12;
    panel(ctx, kx, ky - 8, w, 16, '#e2e8f0', null, 4);
    text(ctx, k, kx + w / 2, ky, 10, '#111', 'center');
    text(ctx, what, kx + w + 8, ky, 10, '#cbd5e1');
  });
}

/** The knockout bracket: quarter-finals on the left, the final on the right, the human's path in gold. */
export function drawBracket(ctx, cup, x, y, w, h, compact = false) {
  panel(ctx, x, y, w, h, 'rgba(10,16,28,0.9)');
  text(ctx, 'MONSOON CUP DRAW', x + w / 2, y + 12, 10, '#ffd23f', 'center');
  const colW = w / 3;
  const rounds = [0, 1, 2];
  rounds.forEach((r) => {
    const ties = cup.ties[r] ?? [];
    const slots = 4 >> r;
    for (let i = 0; i < slots; i += 1) {
      const tie = ties[i];
      const cy = y + 26 + ((i + 0.5) * (h - 30)) / slots;
      const bx = x + 8 + r * colW;
      const names = tie ? [tie.a, tie.b] : [null, null];
      names.forEach((c, k) => {
        const ry = cy - 7 + k * (compact ? 9 : 14) - (compact ? 2 : 5);
        const human = c && c.id === cup.humanId;
        const won = tie && tie.winner && c && tie.winner.id === c.id;
        ctx.fillStyle = c ? c.kit.primary : 'rgba(255,255,255,0.1)';
        ctx.fillRect(bx, ry - 3, 4, compact ? 7 : 10);
        const score = tie && tie.score ? ` ${tie.score[k]}${tie.pens ? ` (${tie.pens[k]})` : ''}` : '';
        text(ctx, c ? `${c.short}${score}` : '—', bx + 8, ry + 1, compact ? 8 : 10, human ? '#ffd23f' : won ? '#fff' : '#94a3b8', 'left', won || human ? 'bold' : 'normal');
      });
    }
  });
  if (cup.champion) text(ctx, `CHAMPIONS: ${cup.champion.name.toUpperCase()}`, x + w - 8, y + h - 10, 9, '#4ade80', 'right');
}

/** Half-time and full-time report. */
export function drawSummary(ctx, match, cup, final, t) {
  shade(ctx, 0.78);
  const [home, away] = match.teams;
  text(ctx, final ? 'FULL TIME' : 'HALF TIME', SCREEN.w / 2, 28, 16, '#ffd23f', 'center');
  text(ctx, `MONSOON CUP ${match.round.toUpperCase()}`, SCREEN.w / 2, 46, 10, '#9fb3c8', 'center');
  crest(ctx, 250, 86, 54, home.kit, home.short);
  crest(ctx, 1030, 86, 54, away.kit, away.short);
  text(ctx, home.name.toUpperCase(), 290, 80, 22, '#fff', 'left', 'bold', 3);
  text(ctx, away.name.toUpperCase(), 990, 80, 22, '#fff', 'right', 'bold', 3);
  panel(ctx, SCREEN.w / 2 - 70, 62, 140, 54, '#f8fafc', null, 10);
  text(ctx, `${match.score[0]} - ${match.score[1]}`, SCREEN.w / 2, 90, 36, '#0b1020', 'center');
  [0, 1].forEach((team) => {
    const goals = match.goals.filter((g) => g.team === team).map((g) => `${g.own ? 'OG' : g.by.name} ${g.minute}`);
    text(ctx, goals.join(', ') || '—', team === 0 ? 290 : 990, 104, 11, '#e2e8f0', team === 0 ? 'left' : 'right', 'normal');
  });

  // Stat table.
  panel(ctx, 30, 136, 500, 372, 'rgba(10,16,28,0.92)');
  text(ctx, 'MATCH STATS', 280, 154, 12, '#ffd23f', 'center');
  statRows(match).forEach(([label, a, b, share], i) => {
    const ry = 186 + i * 36;
    text(ctx, a, 48, ry, 14, '#fff', 'left');
    text(ctx, label, 280, ry - 4, 11, '#cbd5e1', 'center');
    text(ctx, b, 512, ry, 14, '#fff', 'right');
    bar(ctx, 130, ry + 9, 300, 5, share, home.kit.primary, away.kit.primary === '#1d1d22' ? '#e7b733' : away.kit.primary);
  });

  // Player of the Match.
  const best = rateMatch(match);
  const kit = match.teams[best.team].kit;
  panel(ctx, 548, 136, 330, 160, 'rgba(10,16,28,0.92)');
  ctx.fillStyle = kit.primary;
  ctx.fillRect(548, 136, 330, 30);
  text(ctx, final ? 'PLAYER OF THE MATCH' : 'STANDOUT SO FAR', 713, 151, 12, '#fff', 'center');
  crest(ctx, 590, 214, 46, kit, String(best.number));
  text(ctx, `${best.first} ${best.name}`.toUpperCase(), 626, 192, 18, '#fff');
  text(ctx, `${match.teams[best.team].name} · ${best.role}`, 626, 212, 10, '#9fb3c8', 'left', 'normal');
  const facts = [[`${best.rating.toFixed(1)}`, 'RATING'], [`${best.goals}`, 'GOALS'], [`${best.assists}`, 'ASSISTS'], [`${best.touches}`, 'TOUCHES']];
  facts.forEach(([v, l], i) => {
    text(ctx, v, 600 + i * 76, 252, 20, i === 0 ? '#4ade80' : '#fff', 'center');
    text(ctx, l, 600 + i * 76, 274, 9, '#9fb3c8', 'center');
  });

  // Pass network of the home side.
  panel(ctx, 548, 306, 330, 202, 'rgba(10,16,28,0.92)');
  text(ctx, `${home.short} PASS NETWORK`, 713, 322, 11, '#ffd23f', 'center');
  drawPassNetwork(ctx, match, 0, 562, 336, 302, 160);

  drawBracket(ctx, cup, 896, 136, 354, 372, false);
  drawTimeline(ctx, match, 30, 520, 1220, 92);
  const next = !final ? 'ENTER · SECOND HALF' : cup.champion ? (cup.champion.id === cup.humanId ? 'CHAMPIONS! ENTER · NEW CUP' : 'ENTER · NEW CUP') : cup.eliminated ? 'KNOCKED OUT · ENTER · TRY AGAIN' : `ENTER · ON TO THE ${ROUNDS[cup.round].toUpperCase()}`;
  const pulse = 0.85 + Math.sin(t * 4) * 0.15;
  panel(ctx, SCREEN.w / 2 - 210, 630, 420, 46, `rgba(74,222,128,${pulse})`, null, 10);
  text(ctx, next, SCREEN.w / 2, 653, 17, '#05220f', 'center');
}

function drawPassNetwork(ctx, match, team, x, y, w, h) {
  ctx.fillStyle = '#2f8a43';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  const at = (p) => ({ x: x + p.home.x * w, y: y + p.home.y * h });
  const links = passNetwork(match, team, 16);
  const most = links[0]?.count ?? 1;
  for (const l of links) {
    if (!l.from || !l.to) continue;
    const a = at(l.from);
    const b = at(l.to);
    ctx.strokeStyle = `rgba(255,225,77,${0.35 + (l.count / most) * 0.6})`;
    ctx.lineWidth = 1 + (l.count / most) * 5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const p of match.players.filter((q) => q.team === team)) {
    const c = at(p);
    ctx.fillStyle = match.teams[team].kit.primary;
    ctx.beginPath(); ctx.arc(c.x, c.y, 4 + Math.min(p.touches, 40) / 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, p.name, c.x, c.y + 13, 8, '#fff', 'center', 'bold', 2);
  }
}

/** Minute line of the match with every goal marked for its side. */
function drawTimeline(ctx, match, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(10,16,28,0.92)');
  text(ctx, 'MATCH TIMELINE', x + 16, y + 14, 11, '#ffd23f');
  const lx = x + 40;
  const lw = w - 80;
  const ly = y + h / 2 + 8;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(lx, ly - 1, lw, 2);
  for (const m of [0, 15, 30, 45, 60, 75, 90]) {
    const mx = lx + (m / 90) * lw;
    ctx.fillRect(mx - 0.5, ly - 6, 1, 12);
    text(ctx, `${m}'`, mx, ly + 18, 9, '#7f93a8', 'center');
  }
  for (const g of match.goals) {
    const minute = Number.parseInt(g.minute, 10) + (g.minute.includes('+') ? Number.parseInt(g.minute.split('+')[1], 10) * 0.3 : 0);
    const mx = lx + (Math.min(minute, 93) / 93) * lw;
    const up = g.team === 0 ? -1 : 1;
    const kit = match.teams[g.team].kit;
    ctx.fillStyle = kit.primary;
    ctx.beginPath(); ctx.arc(mx, ly + up * 14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.stroke();
    text(ctx, `${g.own ? 'OG' : g.by.name} ${g.minute}`, mx, ly + up * 28, 9, '#fff', 'center');
  }
  void PITCH;
}

export function drawPause(ctx) {
  shade(ctx, 0.55);
  drawLogo(ctx, SCREEN.w / 2, 200, 1);
  panel(ctx, SCREEN.w / 2 - 170, 280, 340, 120, 'rgba(10,16,28,0.92)');
  text(ctx, 'PAUSED', SCREEN.w / 2, 306, 22, '#fff', 'center');
  text(ctx, 'P / Esc resume · M sound on/off · X quit to cup', SCREEN.w / 2, 340, 11, '#cbd5e1', 'center', 'normal');
  text(ctx, 'Tab shows both team sheets', SCREEN.w / 2, 364, 11, '#cbd5e1', 'center', 'normal');
  drawControls(ctx, 40, 600);
}

export { CLUBS };
