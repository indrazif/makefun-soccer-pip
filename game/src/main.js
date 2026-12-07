// Monsoon Cup: the game loop and the screens. Pre-match board → first half → half-time report →
// second half → full-time report → next round of the cup (or a new cup). The simulation steps at a
// fixed 1/60 s whatever the frame rate. `?shot=cover|goal|kickoff|fulltime` stages a screenshot.

import { CLUBS, clubById } from './data/teams.js';
import { MATCH_LENGTHS, SAVE_KEY, STEP } from './core/config.js';
import { createMatch, startSecondHalf, stepMatch } from './sim/match.js';
import { ROUNDS, createCup, currentTie, finishRound } from './sim/tournament.js';
import { createControls, endFrame, readIntents, wasPressed } from './input/controls.js';
import { createSound } from './audio/sound.js';
import { drawMatchScene } from './render/scene.js';
import { drawPause, drawPrematch, drawSummary } from './render/screens.js';
import { drawCrowd } from './render/crowd.js';
import { drawPitch } from './render/pitch.js';
import { SCREEN } from './render/view.js';
import { stageCover, stageFulltime, stageGoal, stageKickoff } from './shots.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
canvas.width = SCREEN.w;
canvas.height = SCREEN.h;

const controls = createControls(canvas);
const sound = createSound();

function loadSave() {
  try { return JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? 'null'); } catch { return null; }
}
function save(data) {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* private mode: play on */ }
}

const saved = loadSave();
const ui = {
  screen: 'prematch',
  t: 0,
  focus: 0,
  clubIndex: Math.max(0, CLUBS.findIndex((c) => c.id === (saved?.club ?? 'khu'))),
  tactics: { press: 'high', tempo: 'short' },
  lengthIndex: saved?.lengthIndex ?? 1,
  cup: null,
  match: null,
  sheets: true,
  trophies: saved?.trophies ?? 0,
};

function newCup() {
  const home = CLUBS[ui.clubIndex];
  ui.cup = createCup(home.id, 7 + ui.trophies * 11);
  ui.tactics = { ...home.tactics };
  refreshTie();
}

function refreshTie() {
  ui.home = CLUBS[ui.clubIndex];
  ui.tie = currentTie(ui.cup);
  ui.away = ui.tie.a.id === ui.home.id ? ui.tie.b : ui.tie.a;
}

function kickOff() {
  const halfReal = (MATCH_LENGTHS[ui.lengthIndex] * 60) / 2;
  const seed = 1000 + ui.cup.round * 77 + ui.clubIndex * 7 + Math.floor(performance.now()) % 997;
  ui.match = createMatch({ home: ui.home, away: ui.away, seed, halfReal, round: ROUNDS[ui.cup.round], humanTeam: 0 });
  ui.match.teams[0].tactics = { ...ui.tactics };
  ui.seenTicker = 0;
  ui.screen = 'match';
  sound.unlock();
  sound.whistle();
  save({ club: ui.home.id, lengthIndex: ui.lengthIndex, trophies: ui.trophies });
}

function prematchInput() {
  const rows = 3;
  if (wasPressed(controls, 'KeyW', 'ArrowUp')) ui.focus = (ui.focus + rows - 1) % rows;
  if (wasPressed(controls, 'KeyS', 'ArrowDown')) ui.focus = (ui.focus + 1) % rows;
  const step = wasPressed(controls, 'KeyD', 'ArrowRight') ? 1 : wasPressed(controls, 'KeyA', 'ArrowLeft') ? -1 : 0;
  if (step) {
    if (ui.focus === 0) cycle('press', ['high', 'mid', 'low'], step);
    if (ui.focus === 1) cycle('tempo', ['short', 'direct'], step);
    if (ui.focus === 2) ui.lengthIndex = (ui.lengthIndex + MATCH_LENGTHS.length + step) % MATCH_LENGTHS.length;
  }
  if (wasPressed(controls, 'KeyC') && ui.cup.round === 0 && !ui.played) {
    ui.clubIndex = (ui.clubIndex + 1) % CLUBS.length;
    newCup();
  }
  if (wasPressed(controls, 'Enter', 'NumpadEnter') || controls.clicked) kickOff();
}

function cycle(key, values, step) {
  const i = values.indexOf(ui.tactics[key]);
  ui.tactics[key] = values[(i + values.length + step) % values.length];
}

function matchInput(dt) {
  const m = ui.match;
  if (wasPressed(controls, 'KeyP', 'Escape')) { ui.screen = 'pause'; return null; }
  if (wasPressed(controls, 'Tab')) ui.sheets = !ui.sheets;
  if (wasPressed(controls, 'KeyM')) sound.toggleMute();
  const defending = !(m.ball.owner && m.ball.owner.team === 0);
  return readIntents(controls, dt, defending);
}

function playSounds(m) {
  for (let i = ui.seenTicker; i < m.ticker.length; i += 1) {
    const kind = m.ticker[i].kind;
    if (kind === 'shot') sound.kick(0.9, true);
    else if (kind === 'goal') { sound.net(); sound.whistle(); }
    else if (kind === 'post') sound.post();
    else if (kind === 'half' || kind === 'full') sound.whistle(true);
    else if (kind === 'through' || kind === 'lob' || kind === 'pass') sound.kick(0.5);
  }
  ui.seenTicker = m.ticker.length;
  sound.crowd(m.excitement, m.phase === 'goal' ? 1 : 0);
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  ui.t += dt;
  if (ui.screen === 'prematch') {
    prematchInput();
    drawCrowd(ctx, [ui.home.kit, ui.away.kit], ui.t, 0.4);
    drawPitch(ctx, 0);
    drawPrematch(ctx, ui);
  } else if (ui.screen === 'match') {
    const m = ui.match;
    acc += dt;
    while (acc >= STEP) {
      const intents = matchInput(STEP);
      if (ui.screen !== 'match') break;
      stepMatch(m, STEP, intents);
      acc -= STEP;
      if (m.phase === 'halftime') { ui.screen = 'halftime'; break; }
      if (m.phase === 'fulltime') { finishMatch(); break; }
    }
    playSounds(m);
    if (ui.match) drawMatchScene(ctx, m, { sheets: ui.sheets, charge: controls.charge, guide: guideFor(m) });
  } else if (ui.screen === 'pause') {
    drawMatchScene(ctx, ui.match, { sheets: true });
    drawPause(ctx);
    if (wasPressed(controls, 'KeyP', 'Escape')) ui.screen = 'match';
    if (wasPressed(controls, 'KeyM')) sound.toggleMute();
    if (wasPressed(controls, 'KeyX')) { ui.screen = 'prematch'; ui.match = null; }
  } else if (ui.screen === 'halftime' || ui.screen === 'fulltime') {
    drawMatchScene(ctx, ui.match, { overlay: false });
    drawSummary(ctx, ui.match, ui.cup, ui.screen === 'fulltime', ui.t);
    if (wasPressed(controls, 'Enter', 'NumpadEnter') || controls.clicked) {
      if (ui.screen === 'halftime') { startSecondHalf(ui.match); ui.screen = 'match'; sound.whistle(); }
      else nextAfterFulltime();
    }
  }
  endFrame(controls);
  requestAnimationFrame(frame);
}

function finishMatch() {
  const m = ui.match;
  finishRound(ui.cup, m.score[0], m.score[1], ui.tie.a.id === ui.home.id);
  ui.played = true;
  if (ui.cup.champion && ui.cup.champion.id === ui.home.id) ui.trophies += 1;
  save({ club: ui.home.id, lengthIndex: ui.lengthIndex, trophies: ui.trophies });
  ui.screen = 'fulltime';
}

function nextAfterFulltime() {
  if (ui.cup.champion || ui.cup.eliminated) { ui.played = false; newCup(); }
  else refreshTie();
  ui.match = null;
  ui.screen = 'prematch';
}

/** While a kick is charging, show where it is going. */
function guideFor(m) {
  const c = controls.charge;
  if (!c || !m.controlled || m.ball.owner !== m.controlled) return null;
  const aim = controls.aim;
  if (aim) return { x: aim.x, y: aim.y, kind: c.kind === 'shot' ? 'shot' : c.kind, power: c.power };
  const f = m.controlled.face;
  const reach = 8 + c.power * 24;
  return { x: m.controlled.x + f.x * reach, y: m.controlled.y + f.y * reach, kind: c.kind, power: c.power };
}

/** Screenshot staging: build the requested moment, draw it once, and flag the page as ready. */
function stage(name) {
  document.body.dataset.shot = name;
  ui.t = 2.2;
  if (name === 'kickoff') {
    const k = stageKickoff();
    ui.cup = k.cup;
    ui.home = k.home;
    ui.away = k.away;
    ui.tie = k.tie;
    ui.focus = 0;
    drawCrowd(ctx, [ui.home.kit, ui.away.kit], 3.1, 0.6);
    drawPitch(ctx, 0);
    drawPrematch(ctx, ui);
  } else if (name === 'fulltime') {
    const f = stageFulltime();
    drawMatchScene(ctx, f.match, { overlay: false });
    drawSummary(ctx, f.match, f.cup, true, 0);
  } else {
    const s = name === 'goal' ? stageGoal() : stageCover();
    drawMatchScene(ctx, s.match, s.view);
  }
  document.body.dataset.ready = '1';
}

const shot = new URLSearchParams(window.location.search).get('shot');
window.monsoonCup = ui;
if (shot) stage(shot);
else {
  newCup();
  document.body.dataset.ready = '1';
  requestAnimationFrame(frame);
}
void clubById;
