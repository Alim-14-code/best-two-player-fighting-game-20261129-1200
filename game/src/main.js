// FORGEFIST DUEL — the game loop and match state machine.
// Screens: menu → help → fight (intro → fight → roundEnd → matchEnd).
// The match owns two Fighters, the projectiles and the particles; render.js draws it.

import { FIGHTERS, GROUND_Y, INTRO_FRAMES, MATCH_END_FRAMES, MAX_HEALTH, MOVES, ROUNDS_TO_WIN, ROUND_END_FRAMES, ROUND_TIME, VIEW_H, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { attackBox, bodyBox, boxesOverlap, resolveHit, spawnProjectile, stepProjectiles } from './moves.js';
import { Input } from './input.js';
import { PracticeAI } from './ai.js';
import { SoundBank } from './audio.js';
import { MENU, render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const sounds = new SoundBank();
const ai = new PracticeAI();

const game = {
  screen: 'menu', // 'menu' | 'help' | 'fight'
  frame: 0,
  frozen: false, // screenshot mode: render the state, never advance it
  match: null,
};

function newMatch(vsCpu) {
  const fighters = [
    new Fighter(FIGHTERS.ember, 0, 330),
    new Fighter(FIGHTERS.gale, 1, 630),
  ];
  return {
    fighters, vsCpu,
    projectiles: [],
    particles: [],
    phase: 'intro', // 'intro' | 'fight' | 'roundEnd' | 'matchEnd'
    phaseFrame: 0,
    round: 1,
    timeLeft: ROUND_TIME,
    roundWinner: null,
    matchWinner: null,
    endReason: null,
    paused: false,
    hitstop: 0,
    shake: 0,
  };
}

function startMatch(vsCpu) {
  game.match = newMatch(vsCpu);
  game.screen = 'fight';
  sounds.ensure();
  sounds.round();
  announce(`Round 1. ${game.match.fighters[0].def.name} versus ${game.match.fighters[1].def.name}. Fight!`);
}

function startRound() {
  const m = game.match;
  m.fighters[0].reset(330);
  m.fighters[1].reset(630);
  m.projectiles.length = 0;
  m.particles.length = 0;
  m.phase = 'intro';
  m.phaseFrame = 0;
  m.timeLeft = ROUND_TIME;
  m.roundWinner = null;
  m.endReason = null;
  m.hitstop = 0;
  sounds.round();
  announce(`Round ${m.round}. Fight!`);
}

function endRound(winner, reason) {
  const m = game.match;
  m.phase = 'roundEnd';
  m.phaseFrame = 0;
  m.roundWinner = winner;
  m.endReason = reason;
  if (winner) {
    winner.roundsWon++;
    winner.state = 'win';
    winner.winPose = 0;
  }
  sounds.ko();
  announce(winner ? `${winner.def.name} takes round ${m.round}.` : 'Draw round.');
}

function endMatch() {
  const m = game.match;
  m.phase = 'matchEnd';
  m.phaseFrame = 0;
  m.matchWinner = m.fighters[0].roundsWon > m.fighters[1].roundsWon ? m.fighters[0] : m.fighters[1];
  m.matchWinner.state = 'win';
  announce(`${m.matchWinner.def.name} wins the match.`);
}

function announce(msg) {
  statusEl.textContent = msg;
}

// ---- particles ----
function spawnSparks(x, y, color, count = 10) {
  const m = game.match;
  for (let i = 0; i < count; i++) {
    m.particles.push({
      kind: 'spark', x, y,
      angle: Math.random() * Math.PI * 2,
      color, life: 10 + Math.random() * 8, maxLife: 18,
    });
  }
  for (let i = 0; i < 6; i++) {
    m.particles.push({
      kind: 'emberBurst', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20,
      color: i % 2 ? '#ffd43b' : color, size: 2 + Math.random() * 3,
      life: 14 + Math.random() * 10, maxLife: 24,
    });
  }
}

function spawnDust(x, y) {
  const m = game.match;
  for (let i = 0; i < 5; i++) {
    m.particles.push({
      kind: 'dust', x: x + (Math.random() - 0.5) * 36, y: y - 2 - Math.random() * 6,
      color: '#8a7a6a', size: 3 + Math.random() * 4,
      life: 12 + Math.random() * 8, maxLife: 20,
    });
  }
}

function stepParticles() {
  const m = game.match;
  for (let i = m.particles.length - 1; i >= 0; i--) {
    const p = m.particles[i];
    p.life--;
    if (p.life <= 0) m.particles.splice(i, 1);
  }
}

// ---- combat ----
function resolveAttacks() {
  const m = game.match;
  const [a, b] = m.fighters;
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (attacker.state !== 'attack' || attacker.attackHasHit) continue;
    // A special fires its projectile at the end of startup, once.
    if (attacker.attack === 'special' && !attacker.attackHasFired
      && attacker.attackFrame >= MOVES.special.startup) {
      attacker.attackHasFired = true;
      spawnProjectile(attacker, m.projectiles);
      sounds.fireball();
      continue;
    }
    const box = attackBox(attacker);
    if (!box) continue;
    if (!boxesOverlap(box, bodyBox(defender))) continue;
    const outcome = resolveHit(attacker, defender, box);
    attacker.attackHasHit = true;
    defender.takeHit(outcome, attacker);
    const hitX = defender.x - defender.facing * (defender.def.width / 2);
    const hitY = defender.y - defender.def.height * 0.6;
    spawnSparks(hitX, hitY, outcome.blocked ? '#9ecbff' : '#ffd43b', outcome.blocked ? 5 : 12);
    m.hitstop = outcome.hitstop;
    m.shake = outcome.blocked ? 2 : attacker.attack === 'heavy' ? 7 : 4;
    if (outcome.blocked) sounds.block();
    else if (attacker.attack === 'heavy') sounds.hitHeavy();
    else sounds.hitLight();
    if (!defender.alive) {
      endRound(attacker, 'ko');
      return;
    }
  }
}

function updateMatch() {
  const m = game.match;
  if (m.phase === 'intro') {
    m.phaseFrame++;
    if (m.phaseFrame >= INTRO_FRAMES) {
      m.phase = 'fight';
      m.phaseFrame = 0;
      sounds.round();
    }
    return;
  }
  if (m.phase === 'roundEnd') {
    m.phaseFrame++;
    const idlePad = { left: false, right: false, up: false, down: false, block: false, light: false, heavy: false, special: false };
    for (const f of m.fighters) f.step(idlePad, m.fighters[1 - f.side]);
    stepParticles();
    if (m.phaseFrame >= ROUND_END_FRAMES) {
      if (m.fighters.some((f) => f.roundsWon >= ROUNDS_TO_WIN)) endMatch();
      else { m.round++; startRound(); }
    }
    return;
  }
  if (m.phase === 'matchEnd') {
    m.phaseFrame++;
    const w = m.matchWinner;
    if (w) w.step({ left: false, right: false, up: false, down: false, light: false, heavy: false, special: false }, m.fighters[1 - w.side]);
    stepParticles();
    return;
  }
  if (m.paused) return;

  // Hit-stop freezes both fighters for a few frames — the punch lands harder.
  if (m.hitstop > 0) {
    m.hitstop--;
    return;
  }

  // Timer.
  m.timeLeft -= 1 / 60;
  if (m.timeLeft <= 0) {
    m.timeLeft = 0;
    const [a, b] = m.fighters;
    if (a.health === b.health) endRound(null, 'time');
    else endRound(a.health > b.health ? a : b, 'time');
    return;
  }

  const pads = input.pads();
  const [a, b] = m.fighters;
  const padB = m.vsCpu ? ai.pad(b, a) : pads[1];
  const wasAirA = !a.onGround;
  const wasAirB = !b.onGround;
  a.step(pads[0], b);
  b.step(padB, a);
  Fighter.separate(a, b);
  if (wasAirA && a.onGround) spawnDust(a.x, GROUND_Y);
  if (wasAirB && b.onGround) spawnDust(b.x, GROUND_Y);

  resolveAttacks();

  const events = stepProjectiles(m.projectiles, m.fighters);
  for (const { target, outcome } of events) {
    if (m.phase !== 'fight') break; // a KO in this same frame already ended the round
    const attacker = m.fighters.find((f) => f.side !== target.side);
    target.takeHit(outcome, attacker);
    spawnSparks(target.x - target.facing * 20, target.y - 70, outcome.blocked ? '#9ecbff' : '#ffd43b', 10);
    m.hitstop = outcome.hitstop;
    m.shake = 4;
    if (outcome.blocked) sounds.block();
    else sounds.hitHeavy();
    if (!target.alive) endRound(attacker, 'ko');
  }
  stepParticles();
  if (m.shake > 0) m.shake *= 0.86;
}

// ---- screens ----
function updateMenu() {
  const keys = input.menuKeys();
  if (input.clickedIn(MENU.fight2p) || keys.start) { sounds.ensure(); sounds.select(); startMatch(false); return; }
  if (input.clickedIn(MENU.practice) || keys.practice) { sounds.ensure(); sounds.select(); startMatch(true); return; }
  if (input.clickedIn(MENU.help) || keys.help) { sounds.select(); game.screen = 'help'; }
}

function updateHelp() {
  const keys = input.menuKeys();
  if (input.clickedIn(MENU.menu) || keys.back) game.screen = 'menu';
}

function updateFight() {
  const keys = input.menuKeys();
  const m = game.match;
  if (m.phase === 'matchEnd') {
    if (input.clickedIn(MENU.rematch) || keys.rematch) { sounds.select(); startMatch(m.vsCpu); return; }
    if (input.clickedIn(MENU.menu) || keys.back) { game.screen = 'menu'; return; }
    updateMatch();
    return;
  }
  if (keys.pause) {
    m.paused = !m.paused;
    announce(m.paused ? 'Paused.' : 'Fight!');
  }
  if (keys.back && m.paused) { game.screen = 'menu'; return; }
  if (!m.paused) updateMatch();
}

function frame() {
  if (!game.frozen) {
    game.frame++;
    if (game.screen === 'menu') updateMenu();
    else if (game.screen === 'help') updateHelp();
    else if (game.screen === 'fight') updateFight();
    input.endFrame();
  }
  ctx.save();
  const m = game.match;
  if (m && m.shake > 1) {
    ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
  }
  render(ctx, game, input);
  ctx.restore();
  requestAnimationFrame(frame);
}

// Boot: screenshot states (?shot=menu|fight|win|ko) drive the game into a
// fixed, renderable state and freeze it; a normal load opens the menu.
applyShot(game, { startMatch, newMatch });
requestAnimationFrame(frame);

// Exposed for play-testing from the console / headless checks.
window.__forgefist = game;
