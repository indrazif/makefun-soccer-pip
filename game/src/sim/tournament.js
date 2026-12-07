// The Monsoon Cup: eight clubs, a knockout bracket of quarter-finals, semi-finals and a final. The
// human's ties are played; the others are settled from the clubs' strength with the seeded random
// source, a level tie going to penalties.

import { CLUBS } from '../data/teams.js';
import { createRandom } from '../core/rng.js';

export const ROUNDS = ['Quarter-final', 'Semi-final', 'Final'];

/** A fresh cup with the human's club drawn first, the rest seeded around it. */
export function createCup(humanId, seed = 7) {
  const rng = createRandom(seed);
  const others = CLUBS.filter((c) => c.id !== humanId);
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const human = CLUBS.find((c) => c.id === humanId);
  const draw = [human, ...others];
  return { seed, humanId, round: 0, ties: [pairUp(draw)], champion: null, eliminated: false };
}

function pairUp(list) {
  const ties = [];
  for (let i = 0; i < list.length; i += 2) ties.push({ a: list[i], b: list[i + 1], score: null, pens: null, winner: null });
  return ties;
}

export function currentTie(cup) {
  return cup.ties[cup.round].find((t) => t.a.id === cup.humanId || t.b.id === cup.humanId) ?? null;
}

/** Settles a tie the human did not play. */
function simulateTie(tie, rng) {
  const goals = (s, o) => {
    let g = 0;
    for (let i = 0; i < 6; i += 1) if (rng.chance(0.18 + (s - o) * 0.5)) g += 1;
    return g;
  };
  const a = goals(tie.a.strength, tie.b.strength);
  const b = goals(tie.b.strength, tie.a.strength);
  tie.score = [a, b];
  if (a === b) penalties(tie, rng);
  else tie.winner = a > b ? tie.a : tie.b;
}

function penalties(tie, rng) {
  let pa = 0;
  let pb = 0;
  for (let i = 0; i < 5; i += 1) { if (rng.chance(0.76)) pa += 1; if (rng.chance(0.76)) pb += 1; }
  while (pa === pb) { if (rng.chance(0.7)) pa += 1; if (rng.chance(0.7)) pb += 1; }
  tie.pens = [pa, pb];
  tie.winner = pa > pb ? tie.a : tie.b;
}

/** Records the human's result, settles the other ties of the round and draws the next one. */
export function finishRound(cup, homeGoals, awayGoals, humanWasA = true) {
  const rng = createRandom(cup.seed * 97 + cup.round * 13 + homeGoals * 5 + awayGoals);
  for (const tie of cup.ties[cup.round]) {
    if (tie === currentTie(cup)) {
      const humanScore = humanWasA ? [homeGoals, awayGoals] : [awayGoals, homeGoals];
      tie.score = humanScore;
      if (humanScore[0] === humanScore[1]) penalties(tie, rng);
      else tie.winner = humanScore[0] > humanScore[1] ? tie.a : tie.b;
      if (tie.winner.id !== cup.humanId) cup.eliminated = true;
    } else simulateTie(tie, rng);
  }
  const winners = cup.ties[cup.round].map((t) => t.winner);
  if (winners.length === 1) { cup.champion = winners[0]; return cup; }
  cup.ties.push(pairUp(winners));
  cup.round += 1;
  return cup;
}
