// FORGEFIST DUEL — the Fighter: physics, states, damage, meter.
// One instance per side; the match owns two of these and steps them.

import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, JUMP_VELOCITY, MAX_HEALTH, MAX_METER, MOVES, WALK_SPEED } from './config.js';

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 0 = left (P1), 1 = right (P2)
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 0 ? 1 : -1;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | crouch | block | crouchBlock | attack | hitstun | blockstun | ko | win
    this.attack = null; // 'light' | 'heavy' | 'crouchLight' | 'special'
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.attackHasFired = false;
    this.stunFrames = 0;
    this.crouching = false;
    this.walkCycle = 0;
    this.onGround = true;
    this.koFall = 0; // 0..1, how far the KO fall has played
    this.winPose = 0;
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === 0 ? 1 : -1;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.state = 'idle';
    this.attack = null;
    this.attackFrame = 0;
    this.stunFrames = 0;
    this.crouching = false;
    this.koFall = 0;
    this.winPose = 0;
  }

  get alive() { return this.health > 0; }

  canAct() {
    return this.state !== 'attack' && this.state !== 'hitstun'
      && this.state !== 'blockstun' && this.state !== 'ko' && this.state !== 'win';
  }

  startAttack(kind) {
    const move = MOVES[kind];
    if (!move) return false;
    if (kind === 'special' && this.meter < move.meterCost) return false;
    if (kind === 'special') this.meter -= move.meterCost;
    this.attack = kind;
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.attackHasFired = false;
    this.state = 'attack';
    this.vx = 0;
    return true;
  }

  /** Apply a resolved hit: damage, knockback, stun, meter for both sides. */
  takeHit(outcome, attacker) {
    if (this.state === 'ko') return;
    this.health = Math.max(0, this.health - outcome.damage);
    this.vx = attacker.facing * outcome.knockback;
    if (this.onGround) this.vx *= 1.6;
    this.meter = Math.min(MAX_METER, this.meter + 4);
    if (attacker) attacker.meter = Math.min(MAX_METER, attacker.meter + outcome.move.meterGain);
    if (this.health <= 0) {
      this.state = 'ko';
      this.attack = null;
      this.koFall = 0.0001;
      return;
    }
    this.state = outcome.blocked ? 'blockstun' : 'hitstun';
    this.stunFrames = outcome.stun;
    this.attack = null;
  }

  /** One frame of input. `pad` is { left, right, up, down, light, heavy, special } (edge-triggered attacks). */
  step(pad, opponent) {
    // Face the opponent while free to act.
    if (this.canAct()) this.facing = opponent.x >= this.x ? 1 : -1;

    if (this.state === 'ko') {
      this.koFall = Math.min(1, this.koFall + 0.03);
      this.x += this.vx;
      this.vx *= 0.86;
      this.clampArena();
      return;
    }
    if (this.state === 'win') {
      this.winPose += 0.02;
      return;
    }
    if (this.state === 'hitstun' || this.state === 'blockstun') {
      this.stunFrames--;
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.stunFrames <= 0) this.state = 'idle';
      this.applyGravity();
      this.clampArena();
      return;
    }
    if (this.state === 'attack') {
      this.attackFrame++;
      const move = MOVES[this.attack];
      if (this.attackFrame >= move.startup + move.active + move.recovery) {
        this.attack = null;
        this.state = 'idle';
      }
      this.applyGravity();
      this.clampArena();
      return;
    }

    // --- grounded, free to act ---
    this.crouching = pad.down && this.onGround;
    if (pad.light && this.canAct()) {
      this.startAttack(this.crouching ? 'crouchLight' : 'light');
      return;
    }
    if (pad.heavy && this.canAct() && !this.crouching) {
      this.startAttack('heavy');
      return;
    }
    if (pad.special && this.canAct()) {
      this.startAttack('special');
      return;
    }
    if (pad.up && this.onGround) {
      this.vy = JUMP_VELOCITY;
      this.onGround = false;
      this.state = 'jump';
    }
    if (!this.onGround) {
      // Air drift only; the jump pose stays until landing.
      if (pad.left) this.x -= WALK_SPEED * 0.8;
      if (pad.right) this.x += WALK_SPEED * 0.8;
    } else if (pad.down && (pad.left || pad.right)) {
      // No walking while crouched.
    } else if (pad.left || pad.right) {
      const dir = pad.left ? -1 : 1;
      // Never walk backwards through the opponent: hold your ground.
      const toward = dir === this.facing;
      const gap = Math.abs(opponent.x - this.x);
      if (!toward || gap > 58) this.x += dir * WALK_SPEED;
      this.state = 'walk';
      this.walkCycle += 0.22;
    } else {
      this.state = 'idle';
    }
    if (this.onGround && pad.down && !pad.left && !pad.right) {
      this.state = 'crouch';
    }
    // Blocking is a stance, not a state machine of its own: hold back + down is crouch-block.
    if (this.onGround && this.isHoldingBlock(pad)) {
      this.state = this.crouching ? 'crouchBlock' : 'block';
      this.vx = 0;
    } else if (this.state === 'block' || this.state === 'crouchBlock') {
      this.state = 'idle';
    }
    this.applyGravity();
    this.clampArena();
  }

  /** Holding away from the opponent is the block input (classic fighting-game hold-back). */
  isHoldingBlock(pad) {
    if (!this.onGround) return false;
    const away = this.facing === 1 ? pad.left : pad.right;
    return away || pad.block;
  }

  applyGravity() {
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.state = 'idle';
      }
    }
  }

  clampArena() {
    const half = this.def.width / 2 - 4;
    this.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, this.x));
  }

  /** Push two overlapping fighters apart so they never stand inside each other. */
  static separate(a, b) {
    const minGap = (a.def.width + b.def.width) / 2 - 6;
    const gap = b.x - a.x;
    if (Math.abs(gap) >= minGap) return;
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.clampArena();
    b.clampArena();
  }
}
