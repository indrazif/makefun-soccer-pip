// The commentary box: one short line per match event, picked by the seeded random source and
// filled with the players' names. The ticker shows the last few; the full-time screen keeps the goals.

const LINES = {
  kickoff: ['{team} get us under way at the Monsoon Bowl.', 'Whistle! {team} roll it back and we are off.'],
  pass: ['{a} finds {b}.', '{a} slides it into {b}.', 'Neat from {a} to {b}.'],
  through: ['{a} threads it through for {b}!', 'Defence split: {a} slips {b} in!'],
  lob: ['{a} lifts it over the top for {b}.', 'Long, high ball from {a} towards {b}.'],
  shot: ['{a} shoots!', '{a} lets fly from {d} metres!', 'Rising drive from {a}!'],
  save: ['Saved! {k} gets down to keep out {a}.', 'What a stop by {k}!', '{k} tips {a}\'s effort away!'],
  wide: ['{a} drags it wide.', 'Off target from {a}.'],
  over: ['{a} skies it over the bar.', 'That one rose too much: over from {a}.'],
  post: ['Off the woodwork! {a} so close!'],
  goal: ['GOAL! {a} scores for {team}!', 'GOAL! {a} buries it! {nick} end erupts!', 'GOAL! {a} with a finish to remember!'],
  assist: ['Made by {b}.', 'The assist from {b}.'],
  tackle: ['Strong tackle from {a}.', '{a} wins it cleanly.', '{a} nicks it off {b}.'],
  press: ['The press pays off: {a} wins it high!', '{team} hunt in packs and {a} steals it.'],
  intercept: ['{a} reads it and intercepts.', 'Cut out by {a}.'],
  corner: ['Corner to {team}.'],
  goalkick: ['Goal kick, {team}.'],
  throwin: ['Throw-in, {team}.'],
  tired: ['{a} is running on empty.'],
  half: ['Half-time: {score}.'],
  full: ['Full-time! {score}.'],
};

export function commentaryLine(rng, kind, fields) {
  const options = LINES[kind];
  if (!options) return '';
  const template = rng.pick(options);
  return template.replace(/\{(\w+)\}/g, (_, key) => (fields[key] ?? '').toString());
}
