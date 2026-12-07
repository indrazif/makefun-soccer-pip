// Keyboard and mouse to match intents. Holding Space, E, R or F charges a power meter that the kick
// uses on release; a tap is a soft pass, a full meter a driven one. The mouse, when it has moved over
// the pitch, aims passes and shots; left click passes to a spot and right click shoots at it.

import { toPitch } from '../render/view.js';

const CHARGE_TIME = 0.9; // seconds to fill the meter
const KICK_KEYS = { Space: 'pass', KeyE: 'through', KeyR: 'lob', KeyF: 'shot' };

export function createControls(canvas) {
  const held = new Set();
  const pressed = new Set();
  const state = { held, pressed, charge: null, aim: null, mouseActive: false, clickPass: null, clickShoot: null };

  window.addEventListener('keydown', (e) => {
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
    if (KICK_KEYS[e.code] && !state.charge) state.charge = { key: e.code, kind: KICK_KEYS[e.code], power: 0 };
  });
  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
    if (state.charge && state.charge.key === e.code) state.charge.released = true;
  });
  window.addEventListener('blur', () => { held.clear(); state.charge = null; });

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
  };
  canvas.addEventListener('mousemove', (e) => {
    const c = toCanvas(e);
    state.screen = c;
    state.aim = toPitch(c.x, c.y);
    state.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const c = toCanvas(e);
    state.screen = c;
    const p = toPitch(c.x, c.y);
    if (e.button === 2) state.clickShoot = p;
    else state.clickPass = p;
    state.clicked = c;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return state;
}

/** Edge-triggered key test: true once per press. */
export function wasPressed(state, ...codes) {
  return codes.some((c) => state.pressed.has(c));
}

export function endFrame(state) {
  state.pressed.clear();
  state.clicked = null;
}

/** Builds this step's intents for the human and advances the power meter. */
export function readIntents(state, dt, defending) {
  const h = state.held;
  const x = (h.has('KeyD') || h.has('ArrowRight') ? 1 : 0) - (h.has('KeyA') || h.has('ArrowLeft') ? 1 : 0);
  const y = (h.has('KeyS') || h.has('ArrowDown') ? 1 : 0) - (h.has('KeyW') || h.has('ArrowUp') ? 1 : 0);
  const intents = {
    move: { x, y },
    sprint: h.has('ShiftLeft') || h.has('ShiftRight'),
    switchPlayer: state.pressed.has('KeyQ'),
    aim: state.mouseActive ? state.aim : null,
  };
  const c = state.charge;
  if (c) {
    if (defending) {
      // Without the ball the kick buttons defend: Space tackles, E calls a team-mate to press.
      if (c.kind === 'pass') intents.tackle = true;
      if (c.kind === 'through') intents.press = true;
      if (c.released) state.charge = null;
    } else {
      c.power = Math.min(1, c.power + dt / CHARGE_TIME);
      if (c.released) {
        if (c.kind === 'shot') intents.shoot = { power: c.power };
        else intents.pass = { kind: c.kind, power: Math.max(0.25, c.power) };
        state.charge = null;
      }
    }
  }
  if (h.has('KeyE') && defending) intents.press = true;
  if (state.clickPass) { if (!defending) intents.clickPass = state.clickPass; state.clickPass = null; }
  if (state.clickShoot) { if (!defending) intents.clickShoot = state.clickShoot; state.clickShoot = null; }
  return intents;
}
