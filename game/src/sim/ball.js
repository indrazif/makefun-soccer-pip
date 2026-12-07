// The ball: position and velocity in three dimensions, rolling friction on the grass, drag and
// gravity in the air, bounces, the posts and the crossbar, the net, and the moment it leaves the pitch.

import { BALL, PITCH } from '../core/config.js';

export function createBall() {
  return { x: PITCH.length / 2, y: PITCH.width / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null, trail: [], inNet: 0, spin: 0 };
}

export function placeBall(ball, x, y) {
  ball.x = x; ball.y = y; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.inNet = 0; ball.trail.length = 0; ball.spin = 0;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

const HALF_GOAL = PITCH.goalWidth / 2;
const MID = PITCH.width / 2;

/**
 * Advances a free ball by dt and reports what it crossed: null, or {type: 'goal'|'byline'|'touch', side, y, z}.
 * `side` is 0 for the x = 0 end and 1 for the x = length end.
 */
export function stepBall(ball, dt) {
  if (ball.owner) return null;
  const prevX = ball.x;
  const airborne = ball.z > 0.02 || ball.vz > 0.01;
  const decay = Math.exp(-(airborne ? BALL.airDecay : BALL.rollDecay) * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  // Swerve: spin bends the ball's path a little while it travels.
  if (ball.spin) {
    const sp = ballSpeed(ball);
    if (sp > 3) {
      const nx = -ball.vy / sp;
      const ny = ball.vx / sp;
      ball.vx += nx * ball.spin * dt;
      ball.vy += ny * ball.spin * dt;
    }
    ball.spin *= Math.exp(-1.2 * dt);
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (airborne) {
    ball.vz -= BALL.gravity * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (ball.vz < -1.6) {
        ball.vz = -ball.vz * BALL.bounce;
        ball.vx *= BALL.bounceGrip;
        ball.vy *= BALL.bounceGrip;
      } else ball.vz = 0;
    }
  }
  if (Math.hypot(ball.vx, ball.vy) < 0.05) { ball.vx = 0; ball.vy = 0; }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  if (ball.inNet) return stepInNet(ball);

  // Crossing a goal line.
  for (const side of [0, 1]) {
    const lineX = side === 0 ? 0 : PITCH.length;
    const crossed = side === 0 ? prevX >= lineX && ball.x < lineX : prevX <= lineX && ball.x > lineX;
    if (!crossed) continue;
    const offset = Math.abs(ball.y - MID);
    const postHit = Math.abs(offset - HALF_GOAL) < 0.16 && ball.z < PITCH.crossbar;
    const barHit = offset < HALF_GOAL && Math.abs(ball.z - PITCH.crossbar) < 0.14;
    if (postHit || barHit) {
      ball.x = lineX + (side === 0 ? 0.2 : -0.2);
      ball.vx = -ball.vx * 0.55;
      if (barHit) ball.vz = -Math.abs(ball.vz) * 0.4 - 1;
      ball.vy += (ball.y > MID ? 1 : -1) * 1.5;
      return { type: 'woodwork', side, y: ball.y, z: ball.z };
    }
    if (offset < HALF_GOAL && ball.z < PITCH.crossbar) {
      ball.inNet = side === 0 ? -1 : 1;
      return { type: 'goal', side, y: ball.y, z: ball.z };
    }
    return { type: 'byline', side, y: ball.y, z: ball.z };
  }
  if (ball.y < -BALL.radius || ball.y > PITCH.width + BALL.radius) {
    return { type: 'touch', side: ball.y < 0 ? 0 : 1, y: ball.y, z: ball.z };
  }
  return null;
}

/** Inside the goal the net soaks up the ball's speed and holds it there. */
function stepInNet(ball) {
  const back = ball.inNet < 0 ? -PITCH.goalDepth + 0.2 : PITCH.length + PITCH.goalDepth - 0.2;
  if ((ball.inNet < 0 && ball.x < back) || (ball.inNet > 0 && ball.x > back)) {
    ball.x = back;
    ball.vx *= -0.15;
    ball.vy *= 0.4;
  }
  const lo = MID - HALF_GOAL + 0.2;
  const hi = MID + HALF_GOAL - 0.2;
  if (ball.y < lo || ball.y > hi) { ball.y = Math.max(lo, Math.min(hi, ball.y)); ball.vy *= -0.3; }
  if (ball.z > PITCH.crossbar - 0.2) { ball.z = PITCH.crossbar - 0.2; ball.vz = -Math.abs(ball.vz) * 0.3; }
  return null;
}

/** Where (y, z) and in how many seconds a ball moving like this would reach the goal line at x = lineX. */
export function predictAtLine(ball, lineX) {
  if (Math.abs(ball.vx) < 0.5) return null;
  const t = (lineX - ball.x) / ball.vx;
  if (t < 0 || t > 3) return null;
  // Drag is light over a second or two: a straight-line estimate with gravity is enough for a keeper.
  const decay = Math.exp(-(ball.z > 0.02 ? BALL.airDecay : BALL.rollDecay) * t * 0.5);
  const y = ball.y + ball.vy * t * decay;
  const z = ball.z > 0.02 || ball.vz > 0 ? Math.max(0, ball.z + ball.vz * t - 0.5 * BALL.gravity * t * t) : 0;
  return { t, y, z };
}
