// FORGEFIST DUEL — everything the player sees: fighters, HUD, particles,
// banners and the menu. The game state lives in main.js; this file only draws it.

import { GROUND_Y, MAX_HEALTH, MAX_METER, MOVES, VIEW_H, VIEW_W } from './config.js';
import { drawStage } from './stage.js';

// ---- menu button layout (canvas space) ----
export const MENU = {
  fight2p: { x: 330, y: 330, w: 300, h: 52 },
  practice: { x: 330, y: 394, w: 300, h: 52 },
  help: { x: 330, y: 458, w: 300, h: 44 },
  rematch: { x: 330, y: 400, w: 300, h: 52 },
  menu: { x: 330, y: 464, w: 300, h: 44 },
};

// ---- tiny drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 700, font = 'Arial, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---- fighter drawing (local space faces +x, origin at the feet) ----
function drawFighter(ctx, f, frame) {
  const d = f.def;
  const isEmber = d.id === 'ember';
  const h = d.height;
  const squash = f.crouching || f.state === 'crouch' || f.state === 'crouchBlock' || f.attack === 'crouchLight' ? 0.72 : 1;
  const lean = f.state === 'hitstun' ? -0.22 : f.state === 'block' || f.state === 'blockstun' || f.state === 'crouchBlock' ? 0.08 : 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') {
    // Lying flat, head toward the side they were facing away from.
    ctx.rotate(-Math.PI / 2 * 0.94 * f.koFall);
    ctx.translate(0, -6 * (1 - f.koFall));
  } else {
    ctx.rotate(lean);
    ctx.scale(1, squash);
  }
  const bob = f.state === 'idle' ? Math.sin(frame * 0.06 + f.side * 2) * 2 : 0;
  const airLift = f.state === 'jump' ? 0 : 0;
  void airLift;

  // Shadow (drawn in world space before the flip would be nicer; here it is cheap).
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') {
    ctx.rotate(-Math.PI / 2 * 0.94 * f.koFall);
  } else {
    ctx.rotate(lean);
    ctx.scale(1, squash);
  }

  const hipY = -h * 0.48 + bob;
  const shoulderY = -h * 0.82 + bob;
  const headY = -h * 0.94 + bob;

  // --- legs ---
  const legColor = isEmber ? '#5b2d18' : '#0b3d33';
  const boot = isEmber ? '#3a1c0e' : '#083028';
  if (f.attack === 'heavy' && f.state === 'attack') {
    // Forge Kick: front leg snaps out, body leans back.
    const prog = attackProgress(f, 'heavy');
    const ext = 26 + prog * 52;
    limb(ctx, 0, hipY, -14, -6, 13, legColor); // standing leg
    limb(ctx, 0, hipY, ext, -h * 0.3, 13, legColor); // kicking leg
    ctx.fillStyle = boot;
    ctx.beginPath(); ctx.arc(ext + 6, -h * 0.3, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, -4, 8, 0, Math.PI * 2); ctx.fill();
  } else if (f.attack === 'crouchLight' && f.state === 'attack') {
    const prog = attackProgress(f, 'crouchLight');
    const ext = 20 + prog * 48;
    limb(ctx, 0, hipY, -12, -6, 13, legColor);
    limb(ctx, 0, hipY + 6, ext, -8, 12, legColor);
    ctx.fillStyle = boot;
    ctx.beginPath(); ctx.arc(ext + 5, -8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-14, -4, 8, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === 'walk') {
    const s = Math.sin(f.walkCycle * 2);
    limb(ctx, 0, hipY, s * 16, -4, 13, legColor);
    limb(ctx, 0, hipY, -s * 16, -4, 13, legColor);
    ctx.fillStyle = boot;
    ctx.beginPath(); ctx.arc(s * 18, -3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-s * 18, -3, 8, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === 'jump') {
    limb(ctx, 0, hipY, 12, -26, 13, legColor);
    limb(ctx, 0, hipY, -10, -18, 13, legColor);
    ctx.fillStyle = boot;
    ctx.beginPath(); ctx.arc(14, -28, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-12, -20, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    limb(ctx, 0, hipY, 10, -4, 13, legColor);
    limb(ctx, 0, hipY, -10, -4, 13, legColor);
    ctx.fillStyle = boot;
    ctx.beginPath(); ctx.arc(12, -3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-12, -3, 8, 0, Math.PI * 2); ctx.fill();
  }

  // --- torso ---
  const torsoW = isEmber ? 40 : 30;
  ctx.fillStyle = d.body;
  rr(ctx, -torsoW / 2, shoulderY - 8, torsoW, hipY - shoulderY + 14, 9);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-torsoW / 2, hipY - 2, torsoW, 7);
  // Chest emblem.
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.arc(2, shoulderY + 14, isEmber ? 6 : 5, 0, Math.PI * 2);
  ctx.fill();

  // --- arms ---
  const armColor = d.body;
  const fist = d.skin;
  if (f.state === 'block' || f.state === 'blockstun' || f.state === 'crouchBlock') {
    // Guard up, forearms crossed in front of the face.
    limb(ctx, 0, shoulderY, 22, shoulderY + 6, 11, armColor);
    limb(ctx, 0, shoulderY, 24, shoulderY - 14, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath(); ctx.arc(24, shoulderY + 6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, shoulderY - 14, 7, 0, Math.PI * 2); ctx.fill();
  } else if (f.attack === 'light' && f.state === 'attack') {
    const prog = attackProgress(f, 'light');
    const ext = 14 + prog * 44;
    limb(ctx, 0, shoulderY, ext, shoulderY + 2, 11, armColor);
    limb(ctx, 0, shoulderY, 10, shoulderY + 18, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath(); ctx.arc(ext + 4, shoulderY + 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, shoulderY + 20, 7, 0, Math.PI * 2); ctx.fill();
  } else if (f.attack === 'special' && f.state === 'attack') {
    const prog = attackProgress(f, 'special');
    const ext = 12 + prog * 26;
    limb(ctx, 0, shoulderY, ext, shoulderY - 2, 11, armColor);
    limb(ctx, 0, shoulderY, ext, shoulderY + 12, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath(); ctx.arc(ext + 3, shoulderY - 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ext + 3, shoulderY + 12, 7, 0, Math.PI * 2); ctx.fill();
    // Charging glow between the palms.
    ctx.fillStyle = d.specialColor;
    ctx.globalAlpha = 0.35 + prog * 0.6;
    ctx.beginPath(); ctx.arc(ext + 14, shoulderY + 5, 8 + prog * 8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (f.state === 'win') {
    const raise = Math.min(1, f.winPose);
    limb(ctx, 0, shoulderY, 8, shoulderY - 34 * raise, 11, armColor);
    limb(ctx, 0, shoulderY, 12, shoulderY + 18, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath(); ctx.arc(8, shoulderY - 36 * raise, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, shoulderY + 20, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    // Ready guard: fists up, elbows in.
    const sway = Math.sin(frame * 0.06 + f.side * 2) * 2;
    limb(ctx, 0, shoulderY, 20, shoulderY + 6 + sway, 11, armColor);
    limb(ctx, 0, shoulderY, 14, shoulderY + 20, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath(); ctx.arc(22, shoulderY + 6 + sway, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, shoulderY + 22, 7, 0, Math.PI * 2); ctx.fill();
  }

  // --- head ---
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  if (isEmber) {
    // Horned forge helmet.
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(4, headY - 2, 13.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 10);
    ctx.lineTo(-16, headY - 24);
    ctx.lineTo(-2, headY - 14);
    ctx.closePath();
    ctx.moveTo(14, headY - 10);
    ctx.lineTo(24, headY - 24);
    ctx.lineTo(10, headY - 14);
    ctx.closePath();
    ctx.fill();
    // Eyes under the helm.
    ctx.fillStyle = '#1a0b06';
    ctx.fillRect(8, headY - 2, 5, 3);
  } else {
    // Headband with a trailing scarf.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-9, headY - 9, 26, 5);
    const wave = Math.sin(frame * 0.12 + f.side) * 5;
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, headY - 6);
    ctx.quadraticCurveTo(-26, headY - 2 + wave, -40, headY + 8 + wave);
    ctx.stroke();
    // Eyes.
    ctx.fillStyle = '#08231c';
    ctx.fillRect(8, headY - 2, 5, 3);
    // Topknot.
    ctx.fillStyle = '#20242a';
    ctx.beginPath();
    ctx.arc(2, headY - 13, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 0 at startup, 1 at the end of the active window, eased for the limb. */
function attackProgress(f, kind) {
  const move = MOVES[kind];
  const t = (f.attackFrame - move.startup) / Math.max(1, move.active);
  return Math.max(0, Math.min(1, t));
}

// ---- particles ----
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = p.angle + (i * Math.PI) / 3;
        const r0 = 3 + p.life * 0.3;
        const r1 = 8 + p.life * 0.9;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0);
        ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'emberBurst') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawProjectiles(ctx, projectiles, frame) {
  for (const p of projectiles) {
    const pulse = 1 + Math.sin(frame * 0.3) * 0.15;
    const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.radius * 2 * pulse);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2 * pulse, 0, Math.PI * 2);
    ctx.fill();
    // Motion trail.
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(p.x - Math.sign(p.vx) * 22, p.y, p.radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---- HUD ----
function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Damage flash: a pale segment shows the health just lost.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, 3);
}

function meterBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 4);
  ctx.fill();
  ctx.fillStyle = '#12202a';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  if (frac >= 0.25) {
    // Beside the bar, never under it: the fighter names sit below.
    if (flip) text(ctx, 'SPECIAL READY', x - 8, y + h / 2, 10, color, 'right');
    else text(ctx, 'SPECIAL READY', x + w + 8, y + h / 2, 10, color, 'left');
  }
}

export function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  const barW = 380;
  const barY = 26;
  healthBar(ctx, 40, barY, barW, 22, a.health / MAX_HEALTH, '#ffcf3f', false);
  healthBar(ctx, VIEW_W - 40 - barW, barY, barW, 22, b.health / MAX_HEALTH, '#ffcf3f', true);
  meterBar(ctx, 40, barY + 32, 200, 10, a.meter / MAX_METER, a.def.specialColor, false);
  meterBar(ctx, VIEW_W - 240, barY + 32, 200, 10, b.meter / MAX_METER, b.def.specialColor, true);
  text(ctx, a.def.name, 40, 76, 20, a.def.light, 'left');
  text(ctx, b.def.name, VIEW_W - 40, 76, 20, b.def.light, 'right');
  text(ctx, a.def.title, 40, 94, 11, '#cbb8a8', 'left', 400);
  text(ctx, b.def.title, VIEW_W - 40, 94, 11, '#cbb8a8', 'right', 400);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd43b' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(52 + i * 22, 112, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd43b' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(VIEW_W - 52 - i * 22, 112, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 44, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 44, 30, 0, Math.PI * 2); ctx.stroke();
  const secs = Math.max(0, Math.ceil(match.timeLeft));
  text(ctx, String(secs), VIEW_W / 2, 45, 26, secs <= 10 ? '#ff6b6b' : '#ffffff');
  text(ctx, `ROUND ${match.round}`, VIEW_W / 2, 88, 13, '#e8dcc8');
}

// ---- banners ----
function banner(ctx, main, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 190, VIEW_W, 130);
  text(ctx, main, VIEW_W / 2, 235, 64, color, 'center', 900);
  if (sub) text(ctx, sub, VIEW_W / 2, 290, 20, '#f5ead9', 'center', 600);
}

function button(ctx, rect, label, hover, sub = null) {
  ctx.fillStyle = hover ? '#ff8c1a' : 'rgba(20,12,10,0.85)';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.strokeStyle = hover ? '#ffd43b' : '#8a6a4a';
  ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 8 : 0), 20, hover ? '#1a0b06' : '#ffd9a0');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 14, 11, hover ? '#3a1c0e' : '#b89a7a', 'center', 400);
}

// ---- screens ----
export function drawMenu(ctx, input, frame) {
  drawStage(ctx, frame);
  ctx.fillStyle = 'rgba(10,6,8,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'FORGEFIST', VIEW_W / 2, 92, 72, '#ffd43b', 'center', 900);
  text(ctx, 'D U E L', VIEW_W / 2, 148, 30, '#ff8c1a', 'center', 900);
  text(ctx, 'Two fighters. One forge. Best of three rounds.', VIEW_W / 2, 192, 17, '#f5ead9', 'center', 500);

  // Fighter cards.
  const cards = [
    { def: 'ember', x: 120, name: 'EMBER', title: 'the Forge Brawler', color: '#e8590c', move: 'Cinder Bolt — a fireball' },
    { def: 'gale', x: 660, name: 'GALE', title: 'the Wind Blade', color: '#0ca678', move: 'Gale Slash — a wind blade' },
  ];
  for (const c of cards) {
    ctx.fillStyle = 'rgba(20,12,10,0.8)';
    rr(ctx, c.x, 220, 180, 92, 10);
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2;
    rr(ctx, c.x, 220, 180, 92, 10);
    ctx.stroke();
    text(ctx, c.name, c.x + 90, 244, 24, c.color);
    text(ctx, c.title, c.x + 90, 270, 12, '#cbb8a8', 'center', 400);
    text(ctx, c.move, c.x + 90, 294, 11, '#e8dcc8', 'center', 400);
  }

  button(ctx, MENU.fight2p, '⚔  2 PLAYERS — FIGHT', input.hoverIn(MENU.fight2p), 'Enter — same keyboard, two fighters');
  button(ctx, MENU.practice, 'VS CPU — PRACTICE', input.hoverIn(MENU.practice), 'C — Gale fights back on her own');
  button(ctx, MENU.help, 'HOW TO PLAY  (H)', input.hoverIn(MENU.help));
  text(ctx, 'No accounts. No network. Just the forge.', VIEW_W / 2, 522, 12, '#8a7a6a', 'center', 400);
}

export function drawHelp(ctx, input) {
  ctx.fillStyle = 'rgba(8,5,6,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'HOW TO PLAY', VIEW_W / 2, 52, 36, '#ffd43b', 'center', 900);
  const rows = [
    ['P1 — EMBER', 'A / D move · W jump · S block & crouch', 'F jab · G heavy kick · H Cinder Bolt'],
    ['P2 — GALE', '← / → move · ↑ jump · ↓ block & crouch', ', jab · . heavy kick · / Gale Slash'],
    ['Blocking', 'Hold S / ↓ (crouch guard) or hold away', 'Standing guard loses to a low sweep'],
    ['Special', 'Costs 25 meter — meter grows when you hit or get hit', 'Fireballs clash and cancel each other'],
    ['Winning', 'Best of 3 rounds · 60-second timer', 'Most health left wins a timed-out round'],
  ];
  let y = 110;
  for (const [a, b, c] of rows) {
    text(ctx, a, 90, y, 16, '#ff8c1a', 'left');
    text(ctx, b, 300, y, 15, '#f5ead9', 'left', 500);
    text(ctx, c, 300, y + 22, 13, '#cbb8a8', 'left', 400);
    y += 56;
  }
  text(ctx, 'First to 2 rounds takes the forge.  P pauses.  R rematches.  Esc goes back.', VIEW_W / 2, 420, 15, '#e8dcc8', 'center', 500);
  button(ctx, MENU.menu, 'BACK TO MENU  (Esc)', input.hoverIn(MENU.menu));
}

export function drawFight(ctx, match, frame) {
  drawStage(ctx, frame);
  drawProjectiles(ctx, match.projectiles, frame);
  // Far fighter first so the near one overlaps when they cross.
  const order = [...match.fighters].sort((a, b) => a.y - b.y);
  for (const f of order) drawFighter(ctx, f, frame);
  drawParticles(ctx, match.particles);
  drawHud(ctx, match);
  if (match.phase === 'intro') {
    const n = match.round;
    if (match.phaseFrame < 55) banner(ctx, `ROUND ${n}`, 'First to 2 rounds takes the forge', '#ffd43b');
    else banner(ctx, 'FIGHT!', '', '#ff6b6b');
  } else if (match.phase === 'roundEnd') {
    if (match.roundWinner) banner(ctx, match.endReason === 'time' ? 'TIME UP!' : 'K.O.!', `${match.roundWinner.def.name} takes round ${match.round}`, '#ff6b6b');
    else banner(ctx, 'DRAW', 'Nobody takes the round', '#e8dcc8');
  } else if (match.phase === 'matchEnd') {
    const w = match.matchWinner;
    banner(ctx, `${w.def.name} WINS!`, `${w.def.name} takes the forge ${match.fighters[0].roundsWon} – ${match.fighters[1].roundsWon}  ·  R rematches`, '#ffd43b');
    button(ctx, MENU.rematch, 'REMATCH  (R)', false);
    button(ctx, MENU.menu, 'MENU  (Esc)', false);
  } else if (match.paused) {
    banner(ctx, 'PAUSED', 'P resumes · Esc quits to menu', '#e8dcc8');
  }
}

// ---- main entry: one call draws the whole frame ----
export function render(ctx, game, input) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'menu') drawMenu(ctx, input, game.frame);
  else if (game.screen === 'help') drawHelp(ctx, input);
  else drawFight(ctx, game.match, game.frame);
}
