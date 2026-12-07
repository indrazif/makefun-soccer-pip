// The human's player: which team-mate he controls (it follows the ball, and Q switches), how he
// runs, and what his pass, through ball, lob, shot, tackle and call-to-press buttons do. Passes aim
// at the team-mate closest to the aim direction (the mouse, else the stick), weighted by how open he is.

import { PITCH, PLAYER } from '../core/config.js';
import { clamp, dist, norm } from '../core/vec.js';
import { lobBall, passBall, shootBall, tackle } from './actions.js';
import { passOptions } from './ai.js';

export function applyHuman(match, intents, dt) {
  const ball = match.ball;
  const team = match.humanTeam;
  let c = match.controlled;
  const mates = match.players.filter((p) => p.team === team && !p.isKeeper);

  // Follow the ball: a team-mate who receives it becomes the controlled man.
  if (ball.owner && ball.owner.team === team && !ball.owner.isKeeper) c = ball.owner;
  else if (intents.switchPlayer || !ball.owner || ball.owner.team !== team) {
    match.switchTimer = (match.switchTimer ?? 0) - dt;
    const nearestMate = mates.reduce((a, b) => (dist(a, ball) < dist(b, ball) ? a : b));
    const autoSwitch = match.switchTimer <= 0 && nearestMate !== c && dist(nearestMate, ball) + 4 < dist(c, ball);
    if (intents.switchPlayer) {
      const order = [...mates].sort((a, b) => dist(a, ball) - dist(b, ball));
      c = order[0] === c ? order[1] : order[0];
      match.switchTimer = 0.8;
    } else if (autoSwitch) {
      c = nearestMate;
      match.switchTimer = 0.5;
    }
  }
  match.controlled = c;
  match.humanCallsPress = !!intents.press;

  const move = norm(intents.move ?? { x: 0, y: 0 });
  c.humanMove = move;
  c.sprinting = !!intents.sprint;
  c.pressing = !!intents.press || (!!intents.sprint && ball.owner && ball.owner.team !== team);
  if (ball.owner === c) c.drive = move.x || move.y ? move : { x: 0, y: 0 };

  const aimDir = aimDirection(c, intents, move);
  if (ball.owner === c && c.cooldown <= 0) {
    if (intents.clickShoot) return shootAt(match, c, intents.clickShoot.y, 0.85);
    if (intents.shoot) return shootAt(match, c, intents.aim ? intents.aim.y : PITCH.width / 2 + move.y * 2.6 * match.attackDir[team] * match.attackDir[team], intents.shoot.power);
    if (intents.clickPass) return passTo(match, c, intents.clickPass, 'pass', 0.6);
    if (intents.pass) {
      const pick = pickReceiver(match, c, aimDir, intents.pass.kind);
      const kind = intents.pass.kind;
      if (pick) {
        if (kind === 'lob') lobBall(match, c, pick.target, pick.receiver);
        else passBall(match, c, pick.target, kind, pick.receiver, intents.pass.power);
      } else {
        const reach = 10 + intents.pass.power * 22;
        const spot = { x: clamp(c.x + aimDir.x * reach, 1, PITCH.length - 1), y: clamp(c.y + aimDir.y * reach, 1, PITCH.width - 1) };
        if (kind === 'lob') lobBall(match, c, spot, null);
        else passBall(match, c, spot, kind, null, intents.pass.power);
      }
    }
    return;
  }
  if (intents.tackle && ball.owner && ball.owner.team !== team && dist(c, ball.owner) < PLAYER.tackleReach + 0.3) tackle(match, c, ball.owner);
}

function aimDirection(c, intents, move) {
  if (intents.aim) return norm({ x: intents.aim.x - c.x, y: intents.aim.y - c.y });
  if (move.x || move.y) return move;
  return c.face;
}

/** The team-mate the human means: close to the aim line, open, and not too far. */
export function pickReceiver(match, c, aimDir, kind = 'pass') {
  const wanted = kind === 'lob' ? 'pass' : kind;
  let best = null;
  let bestScore = -Infinity;
  for (const o of passOptions(match, c)) {
    if (o.kind !== wanted && !(kind === 'lob' && o.kind === 'lob')) continue;
    const to = norm({ x: o.target.x - c.x, y: o.target.y - c.y });
    const cos = to.x * aimDir.x + to.y * aimDir.y;
    if (cos < 0.55) continue;
    const s = cos * 2 + o.score * 0.35 - o.d / 90;
    if (s > bestScore) { bestScore = s; best = o; }
  }
  return best;
}

function passTo(match, c, point, kind, power) {
  let receiver = null;
  for (const q of match.players) if (q.team === c.team && q !== c && dist(q, point) < 6 && (!receiver || dist(q, point) < dist(receiver, point))) receiver = q;
  const target = receiver ? { x: receiver.x + receiver.vx * 0.5, y: receiver.y + receiver.vy * 0.5 } : point;
  if (dist(c, target) > 30) lobBall(match, c, target, receiver);
  else passBall(match, c, target, kind, receiver, power);
}

function shootAt(match, c, y, power) {
  const gy = PITCH.width / 2;
  const aimY = clamp(y, gy - PITCH.goalWidth / 2 + 0.4, gy + PITCH.goalWidth / 2 - 0.4);
  shootBall(match, c, aimY, 0.4 + power * 1.3, clamp(power, 0.2, 1));
}
