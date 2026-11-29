# FORGEFIST DUEL — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alim-14-code/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alim-14-code/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**FORGEFIST DUEL** is a complete two-player fighting game that runs in a desktop
browser from static files — no build step, no network request. **EMBER**, the
Forge Brawler, faces **GALE**, the Wind Blade, in a blacksmith's forge at dusk.
Best of 3 rounds, 60-second timer, health and meter bars, and a winner banner
when the forge is taken.

## How to play

Run `node serve.ts`, then open http://localhost:8080 in desktop Chrome.
All files are static under `game/`; nothing is fetched from the network.

1. **2 PLAYERS — FIGHT** (or Enter): Ember vs Gale on one keyboard.
2. **VS CPU — PRACTICE** (or C): Gale is driven by a simple AI so you can
   learn the moves solo.
3. **HOW TO PLAY** (or H): the full controls and move list in-game.
4. First to 2 rounds wins the match. **R** rematches, **P** pauses,
   **Esc** goes back to the menu.

## Controls

| Player | Move | Jump | Block / crouch | Light | Heavy | Special |
| --- | --- | --- | --- | --- | --- | --- |
| P1 — EMBER | A / D | W | S (or hold away) | F | G | H |
| P2 — GALE | ← / → | ↑ | ↓ (or hold away) | , | . | / |

## Moves

| Move | Reach | Damage | Notes |
| --- | --- | --- | --- |
| Jab (light) | Short | 6 | Fast, safe — your pressure tool |
| Forge Kick (heavy) | Long | 12 | Slow, big knockback, long recovery |
| Low Sweep (crouch + light) | Medium | 8 | Beats a standing guard |
| Cinder Bolt / Gale Slash (special) | Full screen | 10 | Projectile, costs 25 meter; two fireballs clash and cancel |

Blocking: hold **S / ↓** for a crouch guard (covers low and mid) or hold away
from your opponent for a standing guard (loses to a low sweep). Blocked hits
deal 1–2 chip damage and build meter. Hits freeze the action for a few
frames (hit-stop), throw sparks, and knock the defender back.

## Files

| File | Job |
| --- | --- |
| `game/src/main.js` | Game loop and match state machine |
| `game/src/config.js` | Constants and the move table |
| `game/src/fighter.js` | Fighter physics, states, damage, meter |
| `game/src/moves.js` | Hitboxes, blocking, projectiles |
| `game/src/input.js` | Keyboard and mouse input |
| `game/src/ai.js` | Practice opponent |
| `game/src/stage.js` | The forge arena background |
| `game/src/render.js` | Fighters, HUD, particles, banners, menu |
| `game/src/audio.js` | Synthesized sound effects (WebAudio) |
| `game/src/shots.js` | Screenshot states (`?shot=menu\|fight\|ko\|win`) |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/` to `/output` |
