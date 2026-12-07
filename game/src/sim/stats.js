// Match numbers: possession, passes and completion, shots on and off target, expected goals,
// tackles, high regains, saves and corners, the pass network between team-mates, and the player
// ratings behind the Player of the Match award.

export function emptyStats() {
  return { possession: 0, passes: 0, completed: 0, shots: 0, onTarget: 0, xg: 0, tackles: 0, interceptions: 0, highRegains: 0, saves: 0, corners: 0 };
}

export function recordPassLink(match, from, to) {
  const key = `${from.team}:${from.slot}-${to.slot}`;
  match.passLinks[key] = (match.passLinks[key] ?? 0) + 1;
}

/** The strongest passing links of one team, heaviest first: [{from, to, count}]. */
export function passNetwork(match, team, limit = 12) {
  const byId = (slot) => match.players.find((p) => p.team === team && p.slot === slot);
  return Object.entries(match.passLinks)
    .filter(([key]) => key.startsWith(`${team}:`))
    .map(([key, count]) => {
      const [a, b] = key.slice(2).split('-').map(Number);
      return { from: byId(a), to: byId(b), count };
    })
    .sort((x, y) => y.count - x.count)
    .slice(0, limit);
}

export function possessionShare(match) {
  const a = match.stats[0].possession;
  const b = match.stats[1].possession;
  const total = a + b || 1;
  return [Math.round((a / total) * 100), 100 - Math.round((a / total) * 100)];
}

/** Ratings out of 10 from what each player did; the best of them is Player of the Match. */
export function rateMatch(match) {
  const goalsBy = new Map();
  const assistsBy = new Map();
  for (const g of match.goals) {
    if (g.by) goalsBy.set(g.by, (goalsBy.get(g.by) ?? 0) + 1);
    if (g.assist) assistsBy.set(g.assist, (assistsBy.get(g.assist) ?? 0) + 1);
  }
  for (const p of match.players) {
    const won = match.score[p.team] > match.score[1 - p.team] ? 0.4 : match.score[p.team] === match.score[1 - p.team] ? 0.1 : -0.2;
    const conceded = match.score[1 - p.team];
    let r = 6.2 + won + (goalsBy.get(p) ?? 0) * 1.1 + (assistsBy.get(p) ?? 0) * 0.7 + Math.min(p.touches, 60) * 0.012;
    if (p.isKeeper) r += match.stats[p.team].saves * 0.3 - conceded * 0.35;
    else if (p.home.x < 0.3) r -= conceded * 0.15;
    p.rating = Math.max(4, Math.min(10, Math.round(r * 10) / 10));
    p.goals = goalsBy.get(p) ?? 0;
    p.assists = assistsBy.get(p) ?? 0;
  }
  return [...match.players].sort((a, b) => b.rating - a.rating)[0];
}

/** Rows of the stat table, each [label, home value, away value, home share 0..1]. */
export function statRows(match) {
  const s = match.stats;
  const [ph, pa] = possessionShare(match);
  const acc = (t) => (s[t].passes ? Math.round((s[t].completed / s[t].passes) * 100) : 0);
  const share = (a, b) => (a + b > 0 ? a / (a + b) : 0.5);
  return [
    ['Possession', `${ph}%`, `${pa}%`, ph / 100],
    ['Shots (on target)', `${s[0].shots} (${s[0].onTarget})`, `${s[1].shots} (${s[1].onTarget})`, share(s[0].shots, s[1].shots)],
    ['Expected goals', s[0].xg.toFixed(2), s[1].xg.toFixed(2), share(s[0].xg, s[1].xg)],
    ['Passes completed', `${s[0].completed}/${s[0].passes}`, `${s[1].completed}/${s[1].passes}`, share(s[0].completed, s[1].completed)],
    ['Pass accuracy', `${acc(0)}%`, `${acc(1)}%`, share(acc(0), acc(1))],
    ['Tackles won', `${s[0].tackles}`, `${s[1].tackles}`, share(s[0].tackles, s[1].tackles)],
    ['High regains (press)', `${s[0].highRegains}`, `${s[1].highRegains}`, share(s[0].highRegains, s[1].highRegains)],
    ['Saves', `${s[0].saves}`, `${s[1].saves}`, share(s[0].saves, s[1].saves)],
    ['Corners', `${s[0].corners}`, `${s[1].corners}`, share(s[0].corners, s[1].corners)],
  ];
}
