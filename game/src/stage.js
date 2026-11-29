// FORGEFIST DUEL — the forge arena: dusk sky, anvil, furnace glow, embers.
// Drawn in flat, dark tones so the fighters always read against it.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

// Pre-placed embers drift up the screen; seeded positions keep every frame stable.
const EMBERS = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 173 + 41) % VIEW_W,
  y: (i * 97 + 60) % VIEW_H,
  r: 1 + (i % 3) * 0.8,
  speed: 0.25 + (i % 5) * 0.12,
  sway: (i % 7) * 0.9,
}));

export function drawStage(ctx, frame) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1030');
  sky.addColorStop(0.55, '#3a1c33');
  sky.addColorStop(0.85, '#57231f');
  sky.addColorStop(1, '#241016');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Far rooftops and chimney silhouettes.
  ctx.fillStyle = '#170d20';
  const roofs = [[0, 300, 150, 60], [130, 320, 180, 40], [300, 290, 140, 70], [430, 315, 200, 45], [620, 295, 150, 65], [760, 318, 200, 42]];
  for (const [x, y, w, h] of roofs) ctx.fillRect(x, y, w, h);
  ctx.fillRect(180, 250, 18, 70);
  ctx.fillRect(700, 240, 18, 80);

  // Furnace glow behind the arena's centre.
  const glow = ctx.createRadialGradient(480, 330, 10, 480, 330, 260);
  glow.addColorStop(0, 'rgba(255, 122, 24, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 90, 20, 0.18)');
  glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(200, 60, 560, 420);

  // The forge: stone arch, anvil, furnace mouth, chimney.
  ctx.fillStyle = '#241a26';
  ctx.fillRect(380, 210, 200, 190);
  ctx.fillRect(452, 120, 56, 90); // chimney
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.moveTo(372, 214);
  ctx.lineTo(480, 168);
  ctx.lineTo(588, 214);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.arc(480, 300, 62, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.arc(480, 300, 46, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(480, 300, 26, Math.PI, 0);
  ctx.fill();
  // Anvil.
  ctx.fillStyle = '#3d3340';
  ctx.fillRect(446, 372, 68, 12);
  ctx.fillRect(466, 384, 28, 34);
  ctx.fillRect(448, 418, 64, 10);
  // Hanging chains.
  ctx.strokeStyle = '#241a26';
  ctx.lineWidth = 4;
  for (const x of [300, 660]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 120);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d3340';
  ctx.beginPath();
  ctx.arc(300, 132, 10, 0, Math.PI * 2);
  ctx.arc(660, 132, 10, 0, Math.PI * 2);
  ctx.fill();

  // Stone floor.
  ctx.fillStyle = '#33272e';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#3d2f36';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  ctx.strokeStyle = '#2a2026';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 84, GROUND_Y + 8);
    ctx.lineTo(i * 84 + 40, VIEW_H);
    ctx.stroke();
  }

  // Drifting embers.
  for (const e of EMBERS) {
    const y = ((e.y - frame * e.speed) % VIEW_H + VIEW_H) % VIEW_H;
    const x = e.x + Math.sin((frame + e.sway * 40) * 0.02) * 8;
    ctx.fillStyle = `rgba(255, ${150 + (e.sway % 3) * 30}, 40, ${0.35 + (e.r % 2) * 0.2})`;
    ctx.beginPath();
    ctx.arc(x, y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
