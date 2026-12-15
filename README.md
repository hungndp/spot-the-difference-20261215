# Echo Atelier — Blink Echo Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/hungndp/spot-the-difference-20261215/rank.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/hungndp/spot-the-difference-20261215/reward.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)

Entry for the [make.fun competition](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)
"Make the best spot the difference game".

**Echo Atelier**: 24 painted scenes, 168 differences (7 hidden in every
twin picture), 12 mutation kinds, 4 modes, 72 stars to earn. The signature
mechanic is **Blink Echo** — hold **B** (or the button) and the twin picture
flashes over the original four times a second: everything honest stands
still, only the seven lies appear to jump. Blink Master mode rations it to
3 charges a scene.

Scenes climb three tiers — Gentle, Keen, Master — with quieter mutations,
denser paintings and tighter clocks (par times per scene). Wrong clicks
cost 5 seconds and one of three hearts; hints pulse the quadrant hiding a
difference for 150 points; streaks multiply the score. Modes: Story 24,
Sprint 90s, Zen (no clock), Blink Master. Keyboard lens with arrows +
Enter, H hint, P pause, R restart, N next. Every scene is painted in code
(canvas, no image assets) from a fixed seed, so the 168 differences are the
same for every player; chimes are synthesized with WebAudio.

Play it: serve `game/` with any static server and open `index.html`
(no network requests, no build step). Source is split by job:
`game/src/scenes.js` (the 24-scene atlas), `paint.js` (every motif
painter), `engine.js` (layout, the 7 mutations, click judging),
`ui.js` (HUD, Blink Echo, input, sound).

Hand-in: `main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
