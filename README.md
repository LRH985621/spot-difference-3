# Second Lantern

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/LRH985621/spot-difference-3/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/LRH985621/spot-difference-3/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

An original spot-the-difference game for the [Make the best spot the difference game](https://make.fun/c/best-spot-the-difference-game-20261216-0400) bounty. Two postcards hang side by side in the lamplight; one of them is quietly lying. Click either card where they disagree, and find every lie before the lamp burns down.

## How to play

- **Mouse or touch** — click either postcard on a difference; gold wax-seal rings mark each find on both panels, and the counter up top always says how many are left
- **H** — ask the atelier cat for a hint (it stares at the right quarter; costs 40 points, never points exactly)
- **Arrow keys + Space** — move the brass magnifier and mark with the keyboard
- **P** pause · **M** mute · **R** restart · **Q** back to the gallery
- A wrong guess costs 5 seconds of lamp oil; chained finds build a combo worth up to +200 extra a find

## What is inside

- **8 painted worlds**, all drawn procedurally on Canvas 2D — Lantern Harbor, Moth Garden, Saffron Market, Pineglass Alps, Amber Oasis, Firefly Festival, Coral Post Office, Windmill Downs — each with its own palette, sky, hills and shelf of 12 props, gently animated (bobbing boats, flapping birds, waving flags, turning windmills, pulsing lamps)
- **16 levels**, two visits per world; lies climb from 5 to 11 while the lamp tightens from 150s to 97s and the props shrink
- **9 kinds of lie**: vanished, appeared, recolored, resized, mirrored, shifted, repatterned, tilted, relit — every find names what changed and tells you how the twin did it
- **4 modes**: Campaign with stars and unlocks saved locally, a Daily Postcard seeded by the date, Zen with no clock, and Blitz — 60 seconds, clear a card and the next one lands
- **Fair by construction**: each level is seeded, targets are spread by farthest-point sampling so no two lies hide behind each other, and both panels are painted by the same code, so the only differences on screen are the intended ones
- **Proven fair**: `node tools/selftest.mjs` plays 3,840 seeded rounds and runs 266,605 checks — diff counts, click rings, panel agreement, determinism — with zero failures
- **Feel**: wax-seal markers with a pulse, particle bursts on both panels, floating score, screen shake and a time penalty on a miss, a lamp-oil timer bar that flashes red under 20 seconds
- **Sound with no files**: a synthesized music-box lullaby, combo chimes that climb the scale, a wooden knock for a wrong guess
- **Zero network**: system fonts, no images, no libraries — open `game/index.html` from any static server and play offline

## Run it

Serve `game/` with any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

## Layout

- `game/index.html` — the page shell
- `game/style.css` — the gallery wall around the canvas
- `game/src/worlds.js` — the eight worlds, the sixteen-level ladder, the nine lie kinds
- `game/src/scenes.js` — seeded scene building, farthest-point lie placement, click testing
- `game/src/painters.js` — every prop kind and postcard background, painted from shapes
- `game/src/game.js` — game state, four modes, HUD, gallery/clear screens, input, the main loop
- `game/src/audio.js` — synthesized music-box loop and sound effects
- `tools/selftest.mjs` — the 266,605-check fairness proof, runnable in Node
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game in a browser
