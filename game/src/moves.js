// FORGEFIST DUEL — move resolution: hitboxes, blocking, hit-stop, projectiles.
// This file decides whether an attack lands. It never draws anything.

import { MOVES, PROJECTILE } from './config.js';

/** The attack box of a fighter mid-swing, in world coordinates. Null when idle. */
export function attackBox(fighter) {
  const move = MOVES[fighter.attack];
  if (!fighter.attack || !move || fighter.attackFrame < move.startup) return null;
  if (fighter.attackFrame >= move.startup + move.active) return null;
  const reach = move.reach;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  const x0 = fighter.facing === 1 ? front : front - reach;
  const top = fighter.attack === 'crouchLight' ? fighter.y - 46 : fighter.y - fighter.def.height + 26;
  return { x: x0, y: top, w: reach, h: 52, move, fighter };
}

/** The body box a fighter can be hit in. Crouching and jumping shrink it. */
export function bodyBox(fighter) {
  const w = fighter.def.width;
  const h = fighter.crouching ? fighter.def.height * 0.68 : fighter.def.height;
  return { x: fighter.x - w / 2, y: fighter.y - h, w, h };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Resolve one attack box against its target. Returns an outcome object or null.
 * Blocking only works standing (or crouching vs a low attack); a low attack
 * beats a standing block, a mid attack beats a crouching block.
 */
export function resolveHit(attacker, defender, box) {
  const move = box.move;
  const blocking = defender.state === 'block' || defender.state === 'crouchBlock';
  // Standing guard loses to a low sweep; a crouch guard covers low and mid.
  const lowBeatsStand = move.height === 'low' && defender.state === 'block';
  const blocked = blocking && !lowBeatsStand;
  return {
    hit: true,
    blocked,
    damage: blocked ? move.chip : move.damage,
    knockback: move.knockback * (blocked ? 0.4 : 1),
    hitstop: move.hitstop,
    stun: blocked ? move.blockstun : move.hitstun,
    move,
  };
}

/** Spawn a projectile from a fighter that just finished a special's startup. */
export function spawnProjectile(fighter, projectiles) {
  const speed = MOVES.special.projectileSpeed;
  projectiles.push({
    owner: fighter.side,
    x: fighter.x + fighter.facing * (fighter.def.width / 2 + 18),
    y: fighter.y - fighter.def.height * 0.62,
    vx: fighter.facing * speed,
    radius: PROJECTILE.radius,
    life: PROJECTILE.lifetime,
    color: fighter.def.specialColor,
    name: fighter.def.specialName,
  });
}

/**
 * Step every projectile one frame: move it, test it against the opponent,
 * and let two opposing projectiles cancel each other out.
 * Returns a list of hit events { projectile, target, outcome }.
 */
export function stepProjectiles(projectiles, fighters) {
  const events = [];
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx;
    p.life--;
    if (p.life <= 0 || p.x < 20 || p.x > 940) {
      projectiles.splice(i, 1);
      continue;
    }
    // Clash: opposing projectiles destroy each other.
    let clashed = false;
    for (let j = projectiles.length - 1; j >= 0; j--) {
      if (j === i) continue;
      const q = projectiles[j];
      if (q.owner !== p.owner && Math.abs(q.x - p.x) < p.radius + q.radius && Math.abs(q.y - p.y) < 24) {
        projectiles.splice(Math.max(i, j), 1);
        projectiles.splice(Math.min(i, j), 1);
        clashed = true;
        break;
      }
    }
    if (clashed) continue;
    const target = fighters.find((f) => f.side !== p.owner);
    if (!target || target.state === 'ko') continue;
    const body = bodyBox(target);
    const near = Math.abs(p.x - target.x) < body.w / 2 + p.radius
      && p.y > body.y - 6 && p.y < body.y + body.h + 6;
    if (near) {
      const move = MOVES.special;
      const blocking = target.state === 'block' || target.state === 'crouchBlock';
      events.push({
        projectile: p,
        target,
        outcome: {
          hit: true,
          blocked: blocking,
          damage: blocking ? move.chip : move.damage,
          knockback: move.knockback * (blocking ? 0.4 : 1),
          hitstop: move.hitstop,
          stun: blocking ? move.blockstun : move.hitstun,
          move,
        },
      });
      projectiles.splice(i, 1);
    }
  }
  return events;
}
