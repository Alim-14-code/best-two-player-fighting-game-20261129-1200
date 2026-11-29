// FORGEFIST DUEL — shared constants and the move table.
// Every number that shapes how a fight feels lives here, so tuning never
// means hunting through the fighter or render code.

// Canvas and arena
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 890;
export const GRAVITY = 0.9;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -15.5;

// Match rules
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2;
export const INTRO_FRAMES = 100; // "ROUND n" + "FIGHT!"
export const ROUND_END_FRAMES = 150; // K.O. banner hold
export const MATCH_END_FRAMES = 320; // winner banner hold

// Hit-stop (freeze frames) and knockback live on the move, not the fighter.
export const MOVES = {
  light: {
    name: 'Ember Jab',
    startup: 4, active: 4, recovery: 8,
    reach: 72, damage: 6, chip: 0,
    knockback: 3, hitstop: 3, hitstun: 13, blockstun: 8,
    height: 'mid', meterGain: 7,
  },
  heavy: {
    name: 'Forge Kick',
    startup: 10, active: 5, recovery: 17,
    reach: 98, damage: 12, chip: 1,
    knockback: 8, hitstop: 6, hitstun: 20, blockstun: 12,
    height: 'mid', meterGain: 10,
  },
  crouchLight: {
    name: 'Low Sweep',
    startup: 6, active: 4, recovery: 12,
    reach: 78, damage: 8, chip: 0,
    knockback: 4, hitstop: 4, hitstun: 16, blockstun: 9,
    height: 'low', meterGain: 8,
  },
  special: {
    name: 'Cinder Bolt',
    startup: 12, active: 2, recovery: 18,
    reach: 0, damage: 10, chip: 2,
    knockback: 5, hitstop: 4, hitstun: 16, blockstun: 10,
    height: 'mid', meterGain: 0, meterCost: 25,
    projectileSpeed: 7.5,
  },
};

export const PROJECTILE = {
  radius: 13,
  lifetime: 150, // frames before it fizzles
};

// The two fighters: same skeleton, different silhouettes, colours and specials.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Forge Brawler',
    body: '#e8590c', dark: '#8f2f06', light: '#ffb03a',
    accent: '#ffd43b', skin: '#f2c184', trim: '#7a1e05',
    width: 66, height: 138, weight: 1.0,
    specialName: 'Cinder Bolt',
    specialColor: '#ff7a18',
  },
  gale: {
    id: 'gale',
    name: 'GALE',
    title: 'the Wind Blade',
    body: '#0ca678', dark: '#055e46', light: '#63e6be',
    accent: '#99e9f2', skin: '#e8c39a', trim: '#084c3f',
    width: 58, height: 146, weight: 0.92,
    specialName: 'Gale Slash',
    specialColor: '#4dd8c4',
  },
};
