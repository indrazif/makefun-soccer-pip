// Every tuning number of Monsoon Cup in one place: the pitch in metres, the fixed step, the match
// clock, and how the ball and the players move. The simulation works in metres and seconds; only the
// renderer turns metres into pixels.

/** Pitch geometry in metres (FIFA proportions). x runs goal to goal, y touchline to touchline. */
export const PITCH = {
  length: 105,
  width: 68,
  goalWidth: 7.32,
  goalDepth: 2.2,
  crossbar: 2.44,
  boxDepth: 16.5,
  boxWidth: 40.32,
  sixDepth: 5.5,
  sixWidth: 18.32,
  spot: 11,
  circle: 9.15,
};

/** The simulation advances in fixed steps of 1/60 s. */
export const STEP = 1 / 60;

/** A half lasts `halfReal` real seconds and shows 45 minutes on the clock. */
export const CLOCK = {
  halfReal: 150,
  halfGame: 45 * 60,
  stoppageMax: 3 * 60,
};

export const BALL = {
  radius: 0.11,
  gravity: 9.81,
  rollDecay: 0.9, // per second, on the grass
  airDecay: 0.08, // per second, in flight
  bounce: 0.52, // vertical restitution
  bounceGrip: 0.82, // horizontal speed kept on a bounce
  controlHeight: 1.25, // highest ball a player can bring down
  keeperReach: 2.7,
};

export const PLAYER = {
  radius: 0.55,
  jog: 5.4,
  sprint: 7.8,
  dribble: 0.86, // share of top speed kept while carrying the ball
  accel: 16,
  control: 1.05, // distance at which a loose ball is collected
  tackleReach: 1.7,
  sprintDrain: 0.07, // stamina per real second of sprinting
  pressDrain: 0.025,
  recover: 0.035,
  matchFatigue: 0.18, // the most stamina a full match takes from the ceiling
  kickCooldown: 0.32,
};

/** How hard the AI and the human may kick, in metres per second. */
export const KICK = {
  passMin: 8,
  passMax: 27,
  arrive: 4.5,
  shotMin: 19,
  shotMax: 33,
  lobRise: 7.5,
};

export const MATCH_LENGTHS = [3, 5, 8]; // real minutes per match the player may pick
export const SAVE_KEY = 'monsoon-cup-save-v1';
