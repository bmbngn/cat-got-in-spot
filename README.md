# cat-got-in-spot

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bmbngn/cat-got-in-spot/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bmbngn/cat-got-in-spot/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**SEASON SWAP — spot what the year changed.** You spot what one season changed; colours don't count, objects do. Left panel: Pumpkin Village in autumn. Right panel: the same village in winter — every colour changed, but the pumpkin became a snowman, the kite became a sled, the dog grew antlers. Click what became something else, on either panel, and every find tells you the story.

1. **12 places, 132 authored changes** — Pumpkin Village, Lakeside, Market Square, Orchard Hill, Beach Cove, Mountain Camp, Garden Party, Harbor Town, Sunny Farm, Forest Clearing, Town Square, Riverside Picnic; 11 big funny transformations each, every one labelled ("The duck became a penguin!").
2. **Dense layered dioramas** — ~64 decor props per panel in sky/hill/ground bands around the changes, identical in both panels except palette, so colour is pure misdirection.
3. **6 modes** — Campaign (unlock places, earn 36 stars), Classic, Blitz (90 seconds, chain places, +20s per clear), Zen (no timer, no penalties), Endless (seeded places forever), Daily (one seed for everyone today).
4. **3 difficulties** — Sprout (5 biggest changes), Gardener (8), Warden (every last change).
5. **Combo scoring** — finds chained inside 6 seconds multiply: 300, 600, 900…; wrong clicks cost 150 (and 5 seconds in Blitz), hints cost 200 and ring the biggest remaining change.
6. **Blink-compare** — hold B (or the button) and the later panel flashes back to the earlier season; whatever flickers changed.
7. **Magnifier** — a ×2.1 lens follows your cursor over either panel (M to toggle).
8. **Fully procedural art** — 50+ saturated storybook props, seasons, snow and petals all drawn in canvas code; no image assets, no network, works offline.
9. **Keyboard play** — arrows move a mirrored reticle on both panels, Enter clicks, H hint, B blink, M magnifier, Esc menu.
10. **Sound, particles, persistence** — WebAudio pops that rise with your combo, star bursts and confetti; stars, unlocks and best scores saved in localStorage.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand in the dossier (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run the local test suite (scene validity, mode logic, scoring):

```sh
node test.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
