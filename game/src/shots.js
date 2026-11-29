// FORGEFIST DUEL — screenshot states for the maker's own screenshots.
// ?shot=menu  → the title menu.
// ?shot=fight → mid-fight, round 2, Ember's heavy kick landing on Gale with sparks.
// ?shot=ko    → the round just ended: Gale down, K.O. banner up.
// ?shot=win   → the match is over: Ember wins 2–0, winner banner up.
// Every state is built from the real game objects and drawn by the real
// renderer; the frame is then frozen so the capture is deterministic.

import { MOVES } from './config.js';

function placeFighters(game) {
  const [a, b] = game.match.fighters;
  a.x = 380; a.y = 452; a.facing = 1;
  b.x = 478; b.y = 452; b.facing = -1;
}

function burst(game, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    game.match.particles.push({
      kind: 'spark', x, y,
      angle: (i / count) * Math.PI * 2 + 0.3,
      color, life: 14, maxLife: 18,
    });
  }
  for (let i = 0; i < 6; i++) {
    game.match.particles.push({
      kind: 'emberBurst',
      x: x + (i - 3) * 7, y: y + (i % 3 - 1) * 9,
      color: i % 2 ? '#ffd43b' : color, size: 3,
      life: 18, maxLife: 24,
    });
  }
}

export function applyShot(game, hooks) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  if (shot === 'menu') {
    game.screen = 'menu';
    game.frozen = true;
    return;
  }
  hooks.startMatch(false);
  const m = game.match;
  if (shot === 'fight') {
    m.phase = 'fight';
    m.phaseFrame = 0;
    m.round = 2;
    m.timeLeft = 41;
    const [a, b] = m.fighters;
    a.roundsWon = 1;
    a.health = 62;
    a.meter = 74;
    a.state = 'attack';
    a.attack = 'heavy';
    a.attackFrame = MOVES.heavy.startup + 2;
    b.health = 45;
    b.meter = 31;
    b.state = 'hitstun';
    b.stunFrames = 12;
    placeFighters(game);
    burst(game, 462, 360, '#ffd43b', 10);
    game.frozen = true;
  } else if (shot === 'ko') {
    m.phase = 'roundEnd';
    m.phaseFrame = 40;
    m.round = 1;
    m.timeLeft = 33;
    const [a, b] = m.fighters;
    a.health = 71;
    a.meter = 58;
    a.state = 'idle';
    b.health = 0;
    b.state = 'ko';
    b.koFall = 1;
    m.roundWinner = a;
    m.endReason = 'ko';
    placeFighters(game);
    b.x = 520;
    burst(game, 520, 428, '#ffd43b', 8);
    game.frozen = true;
  } else if (shot === 'win') {
    m.phase = 'matchEnd';
    m.phaseFrame = 60;
    m.round = 2;
    m.timeLeft = 12;
    const [a, b] = m.fighters;
    a.roundsWon = 2;
    a.health = 34;
    a.meter = 88;
    a.state = 'win';
    a.winPose = 1;
    b.health = 0;
    b.state = 'ko';
    b.koFall = 1;
    m.matchWinner = a;
    placeFighters(game);
    b.x = 540;
    burst(game, 540, 428, '#ffd43b', 12);
    burst(game, 380, 300, '#ff8c1a', 8);
    game.frozen = true;
  }
}
