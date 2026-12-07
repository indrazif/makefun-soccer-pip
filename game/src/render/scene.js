// One frame of the match broadcast, painted back to front: stands and crowd, pitch, goals, players,
// ball, aim guide and replay trace, then the overlay (scoreboard, team sheets, player card, facts,
// ticker, banners). Screens and staged screenshots all call this, so they show the same game.

import { drawCrowd } from './crowd.js';
import { drawCornerFlags, drawGoal, drawPitch } from './pitch.js';
import { drawBall, drawPlayers } from './actors.js';
import { drawMatchFacts, drawMoment, drawPlayerCard, drawScoreboard, drawTeamSheet, drawTicker } from './hud.js';
import { drawAimGuide, drawConfetti, drawGoalBanner, drawShotTrace } from './effects.js';
import { SCREEN } from './view.js';

export function drawMatchScene(ctx, match, view = {}) {
  const kits = [match.teams[0].kit, match.teams[1].kit];
  const goalPhase = match.phase === 'goal';
  const roar = goalPhase ? Math.min(1, match.phaseTimer / 2) : 0;
  const shake = goalPhase ? Math.sin(match.time * 40) * Math.min(3, match.phaseTimer) : 0;
  ctx.save();
  if (goalPhase && match.phaseTimer > 2.6) ctx.translate(Math.sin(match.time * 70) * 2, 0);
  drawCrowd(ctx, kits, match.time, match.excitement, roar, match.lastGoal?.team ?? 0);
  drawPitch(ctx, match.excitement);
  const netSide = match.lastGoal ? (match.attackDir[match.lastGoal.team] > 0 ? 1 : 0) : -1;
  drawGoal(ctx, 0, netSide === 0 ? shake : 0);
  drawGoal(ctx, 1, netSide === 1 ? shake : 0);
  drawCornerFlags(ctx, match.time);
  if (goalPhase && match.lastGoal) drawShotTrace(ctx, match.lastGoal.path);
  drawPlayers(ctx, match, { names: view.names });
  drawBall(ctx, match);
  drawAimGuide(ctx, match, view.guide);
  ctx.restore();

  drawScoreboard(ctx, match);
  if (view.overlay === false) return;
  if (view.sheets !== false) {
    drawTeamSheet(ctx, match, 0, 6, 104);
    drawTeamSheet(ctx, match, 1, SCREEN.w - 146, 104);
  }
  if (match.humanTeam >= 0 || view.card) drawPlayerCard(ctx, match, view.charge, 6, 466);
  drawMatchFacts(ctx, match, SCREEN.w - 146, 466);
  drawTicker(ctx, match);
  drawMoment(ctx, match);
  if (goalPhase) {
    drawGoalBanner(ctx, match, 1 - match.phaseTimer / 3.4 + (view.bannerBoost ?? 0));
    drawConfetti(ctx, match.time, [kits[match.lastGoal.team].primary, kits[match.lastGoal.team].secondary, '#ffd23f'], roar);
  }
}
