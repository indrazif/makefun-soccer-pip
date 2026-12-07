// Staged moments for the screenshots (?shot=cover, goal, kickoff, fulltime). Each one is a real
// match played by the same simulation from a fixed seed and stopped at the moment described, so a
// screenshot shows exactly what the game draws at that point of a match; nothing is painted in by hand.

import { CLUBS, clubById } from './data/teams.js';
import { STEP } from './core/config.js';
import { createMatch, startSecondHalf, stepMatch } from './sim/match.js';
import { createCup, currentTie, finishRound } from './sim/tournament.js';

const HALF_REAL = 75; // a quick 2.5-minute match for staging

function play(seed, round, stop, away = clubById('tlm')) {
  const m = createMatch({ home: clubById('khu'), away, seed, halfReal: HALF_REAL, round, humanTeam: -1 });
  for (let i = 0; i < 60 * HALF_REAL * 2.6; i += 1) {
    stepMatch(m, STEP, null);
    if (m.phase === 'halftime') startSecondHalf(m);
    m.controlled = m.ball.owner && m.ball.owner.team === 0 ? m.ball.owner : m.controlled;
    if (stop(m)) return m;
    if (m.phase === 'fulltime') return null;
  }
  return null;
}

function nearestHome(m) {
  const home = m.players.filter((p) => p.team === 0 && !p.isKeeper);
  return home.reduce((a, b) => (Math.hypot(a.x - m.ball.x, a.y - m.ball.y) < Math.hypot(b.x - m.ball.x, b.y - m.ball.y) ? a : b));
}

/** Second half, Kopi Hill in possession, a pass in flight above head height toward a runner. */
export function stageCover() {
  for (let seed = 11; seed < 80; seed += 1) {
    const m = play(seed, 'Semi-final', (q) => q.half === 2 && q.clock > 60 * 17 && q.phase === 'play' && !q.ball.owner && q.ball.z > 1.3 && q.ball.vz < 0 && q.lastKick && q.lastKick.by.team === 0 && q.lastKick.kind !== 'shot' && q.score[0] + q.score[1] >= 1 && (q.attackDir[0] > 0 ? 105 - q.ball.x : q.ball.x) < 48);
    if (m) {
      m.humanTeam = 0;
      m.controlled = nearestHome(m);
      const k = m.lastKick;
      return { match: m, view: { guide: k.target ? { x: k.target.x, y: k.target.y, kind: 'lob', power: 0.7 } : null, names: [k.by], charge: { kind: 'through', power: 0.7 } } };
    }
  }
  return null;
}

/** A Kopi Hill goal with the scorer wheeling away, the banner up and the shot's flight traced. */
export function stageGoal() {
  for (let seed = 3; seed < 80; seed += 1) {
    const m = play(seed, 'Semi-final', (q) => q.phase === 'goal' && q.lastGoal.team === 0 && !q.lastGoal.own && q.lastGoal.assist && q.lastGoal.apex > 1 && q.phaseTimer < 2.4 && (q.half === 2 || q.clock > 60 * 25) && q.score[1] >= 1);
    if (m) {
      m.humanTeam = 0;
      m.controlled = m.lastGoal.by;
      return { match: m, view: { names: [m.lastGoal.assist] } };
    }
  }
  return null;
}

/** The pre-match board for the final, with the cup bracket filled in up to it. */
export function stageKickoff() {
  const cup = createCup('khu', 7);
  finishRound(cup, 2, 1, true);
  finishRound(cup, 3, 1, true);
  const tie = currentTie(cup);
  const opponent = tie.a.id === 'khu' ? tie.b : tie.a;
  return { cup, home: clubById('khu'), away: opponent, tie };
}

/** The final played to the whistle and won by Kopi Hill, bracket complete with the champions. */
export function stageFulltime() {
  const cup = createCup('khu', 7);
  finishRound(cup, 2, 1, true);
  finishRound(cup, 3, 1, true);
  const tie = currentTie(cup);
  const opponent = tie.a.id === 'khu' ? tie.b : tie.a;
  for (let seed = 5; seed < 90; seed += 1) {
    const m = play(seed, 'Final', (q) => q.phase === 'fulltime', opponent);
    if (m && m.score[0] > m.score[1] && m.score[0] >= 2 && m.goals.length >= 3 && m.stats[0].tackles >= 2 && m.stats[0].highRegains >= 1) {
      finishRound(cup, m.score[0], m.score[1], true);
      return { match: m, cup };
    }
  }
  return null;
}

export { CLUBS };
