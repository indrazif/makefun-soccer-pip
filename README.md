# makefun-soccer-pip

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/indrazif/makefun-soccer-pip/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/indrazif/makefun-soccer-pip/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**Monsoon Cup** — a top-down knockout football game for the browser, entered in the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600).

Pick one of eight original clubs (Kopi Hill United, Teluk Mariners, Gunung Ravens, Sawah Harvesters,
Rantau Comets, Lembah Fireflies, Pelabuhan Anchors, Kabut Wanderers), set the press and tempo, and play
a quarter-final, semi-final and final — level ties go to penalties — against AI sides that press,
mark, play through balls and lobs, and have keepers who read shots.

- Eleven named players a side in real formations (4-3-3, 4-4-2, 3-5-2), each with pace, passing,
  shooting, tackling and an engine; stamina drains with sprinting and pressing and over the match.
- Passes that travel, through balls into space, lofted balls with height, and shots that rise —
  hold the button for power; the aim guide shows where it is going.
- Broadcast HUD: scoreboard with clock, half and stoppage time, possession bar, both team sheets with
  stamina, the controlled player's card and power meter, match facts and a live commentary ticker.
- GOAL! banner with scorer, assist, km/h, peak height and xG, the shot's flight traced, net shake,
  confetti, and a crowd in both clubs' colours that rises and roars.
- Half-time and full-time report: stats with xG, pass accuracy and high regains, Player of the Match,
  pass network, match timeline and the cup bracket.
- Sound is synthesised with WebAudio (whistle, kicks, net, crowd). No libraries, no network.

## Controls

WASD / arrows run · Shift sprint · Space pass (hold = harder; tackle when defending) · E through ball
(call a team-mate to press when defending) · R lofted pass · F shoot (hold = rises) · Q switch player ·
mouse aims, left click passes to a spot, right click shoots · Tab team sheets · P / Esc pause · M mute.

## Run

Open `game/index.html` through any static server, e.g. `python3 -m http.server -d game`.
Screenshots are real renders of staged moments: `game/index.html?shot=cover|goal|kickoff|fulltime`.

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` and writes
`dossier.json` with the kit's unchanged `vendor/makefun-game.ts`.

## Layout

- `game/src/core` — config, seeded random, vector maths
- `game/src/data` — clubs, squads, formations, commentary lines
- `game/src/sim` — ball physics, players, formation shape, AI, actions, human control, match, stats, cup
- `game/src/render` — view, pitch, crowd, players and ball, HUD, effects, screens, scene
- `game/src/input`, `game/src/audio` — controls and synthesised sound

MIT licensed.
