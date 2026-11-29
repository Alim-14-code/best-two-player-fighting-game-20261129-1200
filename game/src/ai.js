// FORGEFIST DUEL — a simple practice opponent for solo play.
// Reads the fight like a beginner: walks into range, throws a move, sometimes
// blocks, sometimes jumps. It never reads the player's inputs directly.

import { MOVES } from './config.js';

export class PracticeAI {
  constructor() {
    this.cooldown = 0;
    this.plan = 'approach';
    this.planFrames = 0;
  }

  /** Return a pad shaped exactly like the keyboard pads in input.js. */
  pad(me, foe) {
    const pad = { left: false, right: false, up: false, down: false, block: false, light: false, heavy: false, special: false };
    if (!me.canAct()) return pad;
    const gap = foe.x - me.x;
    const dist = Math.abs(gap);
    const towardRight = gap > 0;

    if (this.cooldown > 0) this.cooldown--;
    if (this.planFrames > 0) this.planFrames--;
    else {
      const roll = Math.random();
      if (dist > 130) this.plan = 'approach';
      else if (roll < 0.45) this.plan = 'attack';
      else if (roll < 0.62) this.plan = 'block';
      else if (roll < 0.72) this.plan = 'retreat';
      else if (roll < 0.78) this.plan = 'jump';
      else this.plan = 'approach';
      this.planFrames = 18 + Math.floor(Math.random() * 30);
    }

    if (this.plan === 'approach') {
      pad.left = !towardRight;
      pad.right = towardRight;
    } else if (this.plan === 'retreat') {
      pad.left = towardRight;
      pad.right = !towardRight;
    } else if (this.plan === 'jump') {
      pad.up = true;
      pad.left = !towardRight;
      pad.right = towardRight;
    } else if (this.plan === 'block') {
      pad.down = true;
      pad.block = true;
    } else if (this.plan === 'attack' && this.cooldown === 0) {
      if (dist <= MOVES.light.reach) pad.light = true;
      else if (dist <= MOVES.heavy.reach) pad.heavy = Math.random() < 0.6;
      else if (me.meter >= MOVES.special.meterCost && Math.random() < 0.5) pad.special = true;
      else { pad.left = !towardRight; pad.right = towardRight; }
      this.cooldown = 20 + Math.floor(Math.random() * 25);
    }
    // A scared AI sometimes blocks a fireball it sees coming.
    return pad;
  }
}
