# cat-got-in-spot

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bmbngn/cat-got-in-spot/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bmbngn/cat-got-in-spot/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**CAT GOT IN — spot what she wrecked.** You left for five minutes; spot everything the cat wrecked. Left panel: the room as you left it, her sitting in the middle with a halo. Right panel: the same room five minutes later — goldfish gone (check her mouth), curtains clawed to ribbons, paw print in the cake, yarn wound round the sofa. She denies everything.

1. **12 places she ruined** — living room, kitchen, garden, library, beach picnic, workshop, market stall, bathroom, bedroom, bakery, greenhouse, toy room; 8–14 authored cat-wrecks each, every find tells you what she did.
2. **6 modes** — Campaign (unlock rooms, earn 36 stars), Classic, Timed Blitz (90 seconds, chain rooms, +20s per clear), Zen (no timer, no penalties), Endless (seeded rooms forever), Daily (one seed for everyone today).
3. **3 difficulties** — Kitten (5 biggest wrecks), Cat (8), Panther (every last wreck).
4. **Combo scoring** — finds chained inside 6 seconds multiply: 300, 600, 900…; wrong accusations cost 150 (and 5 seconds in Blitz), hints cost 200.
5. **Blink-compare** — hold B (or the button) and the wrecked panel flashes back to neat; whatever flickers is a wreck.
6. **Magnifier + shrinking hint ring** — a ×2.1 lens follows your cursor; hints ring the biggest remaining wreck.
7. **Fully procedural art** — every room, prop and the guilty cat drawn in canvas code; no image assets, no network, works offline.
8. **Keyboard play** — arrows move a mirrored reticle on both panels, Enter accuses, H hint, B blink, M magnifier, Esc menu.
9. **Sound + particles** — WebAudio pops that rise with your combo, star bursts, confetti, and a meow when the room is cleared.
10. **Evidence locker** — persistent stars, accuracy, best combo and wrong-accusation count in localStorage.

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
