// SEASON SWAP engine — pure logic, no DOM, fully unit-tested.
// A round is one scene in two seasons. Decor props are scattered
// deterministically from the round seed into three diorama bands
// (sky / hills / ground) and are IDENTICAL in both panels except for
// palette — colours never count. Only the authored diffs change shape.

import { SCENES, SEASONS } from './scenes.js';
import { makeRng, shuffle, clamp } from './rng.js';

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '12 places, earn 36 stars' },
  { id: 'classic', name: 'Classic', blurb: 'Pick a place, no clock pressure' },
  { id: 'blitz', name: 'Blitz', blurb: '90 seconds, chain places, +20s a clear' },
  { id: 'zen', name: 'Zen', blurb: 'No timer, no penalties, just looking' },
  { id: 'endless', name: 'Endless', blurb: 'Seeded places forever, streaks count' },
  { id: 'daily', name: 'Daily', blurb: 'One seed for everyone today' },
];

export const DIFFICULTIES = [
  { id: 'sprout', name: 'Sprout', diffs: 5, blurb: '5 biggest changes' },
  { id: 'gardener', name: 'Gardener', diffs: 8, blurb: '8 changes' },
  { id: 'warden', name: 'Warden', diffs: 99, blurb: 'every last change' },
];

export const COMBO_WINDOW_MS = 6000;
export const WRONG_PENALTY = 150;
export const HINT_COST = 200;
export const BLITZ_SECONDS = 90;
export const BLITZ_CLEAR_BONUS = 20;

// Scatter ~64 decor props in layered bands. Positions avoid diff
// centres so a diff prop always stands clear of the crowd, and the
// same layout is reused for both panels (only the palette changes).
export function buildDecor(scene, seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const decor = [];
  const bands = [
    { yMin: 8, yMax: 20, n: 8, sMin: 0.55, sMax: 0.8, kinds: ['cloud', 'cloud', 'bird', 'butterfly'] },
    { yMin: 26, yMax: 44, n: 19, sMin: 0.6, sMax: 0.95, kinds: scene.decor },
    { yMin: 48, yMax: 66, n: 23, sMin: 0.75, sMax: 1.1, kinds: scene.decor },
    { yMin: 70, yMax: 93, n: 24, sMin: 0.9, sMax: 1.3, kinds: scene.decor },
  ];
  for (const band of bands) {
    let placed = 0;
    let guard = 0;
    while (placed < band.n && guard++ < 400) {
      const x = 4 + rng() * 92;
      const y = band.yMin + rng() * (band.yMax - band.yMin);
      const tooClose = scene.diffs.some(
        (d) => Math.hypot(d.x - x, (d.y - y) * 1.15) < 11.5,
      ) || decor.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.15) < 6.2);
      if (tooClose) continue;
      decor.push({
        x, y,
        s: band.sMin + rng() * (band.sMax - band.sMin),
        kind: band.kinds[Math.floor(rng() * band.kinds.length)],
        flip: rng() < 0.5 ? -1 : 1,
        band: band.yMin,
      });
      placed++;
    }
  }
  // painter's order: far band first, near band last
  decor.sort((a, b) => a.y - b.y);
  return decor;
}

export function createRound({ sceneIndex = 0, difficulty = 'gardener', seed = 1, mode = 'classic' } = {}) {
  const scene = SCENES[((sceneIndex % SCENES.length) + SCENES.length) % SCENES.length];
  const diff = DIFFICULTIES.find((d) => d.id === difficulty) || DIFFICULTIES[1];
  const rng = makeRng(seed);
  // Sprout/Gardener take the BIGGEST diffs first (sorted by scale),
  // then present them in scene order; Warden takes them all.
  const bySize = scene.diffs
    .map((d, i) => ({ ...d, id: i }))
    .sort((a, b) => b.s - a.s)
    .slice(0, Math.min(diff.diffs, scene.diffs.length))
    .sort((a, b) => a.id - b.id);
  const diffs = shuffle(rng, bySize).map((d) => ({ ...d, found: false }));
  return {
    sceneIndex: SCENES.indexOf(scene),
    scene,
    mode,
    difficulty: diff.id,
    seed,
    decor: buildDecor(scene, seed),
    diffs,
    foundCount: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    wrong: 0,
    hintsUsed: 0,
    lastFindAt: -Infinity,
    startedAt: null,
    finishedAt: null,
    lastLabel: '',
    message: '',
  };
}

// Hit-test a click in panel-normalised coords (x%, y%). A click on
// either panel counts; radius scales with the diff's authored size.
export function diffAt(round, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of round.diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - x, (d.y - y) * 1.12);
    const radius = 6.2 * d.s + 2.4;
    if (dist < radius && dist < bestDist) { best = d; bestDist = dist; }
  }
  return best;
}

export function applyClick(round, x, y, nowMs) {
  if (round.finishedAt !== null) return { type: 'ignored' };
  if (round.startedAt === null) round.startedAt = nowMs;
  const hit = diffAt(round, x, y);
  if (!hit) {
    round.wrong++;
    round.combo = 0;
    if (round.mode !== 'zen') round.score = Math.max(0, round.score - WRONG_PENALTY);
    round.message = 'Nope — colours don\'t count, objects do!';
    return { type: 'wrong', penalty: round.mode === 'zen' ? 0 : WRONG_PENALTY };
  }
  hit.found = true;
  round.foundCount++;
  const chained = nowMs - round.lastFindAt <= COMBO_WINDOW_MS;
  round.combo = chained ? round.combo + 1 : 1;
  round.bestCombo = Math.max(round.bestCombo, round.combo);
  round.lastFindAt = nowMs;
  const gained = 300 * round.combo;
  round.score += gained;
  round.lastLabel = hit.label;
  round.message = hit.label;
  const cleared = round.foundCount >= round.diffs.length;
  if (cleared) round.finishedAt = nowMs;
  return { type: 'found', diff: hit, gained, combo: round.combo, cleared };
}

// Hint: ring the biggest remaining diff. Costs points outside Zen.
export function applyHint(round) {
  const remaining = round.diffs.filter((d) => !d.found);
  if (!remaining.length) return null;
  const target = remaining.slice().sort((a, b) => b.s - a.s)[0];
  round.hintsUsed++;
  if (round.mode !== 'zen') round.score = Math.max(0, round.score - HINT_COST);
  round.combo = 0;
  return target;
}

export function starsFor(round) {
  if (round.foundCount < round.diffs.length) return 0;
  if (round.wrong === 0 && round.hintsUsed === 0) return 3;
  if (round.wrong <= 3 && round.hintsUsed <= 1) return 2;
  return 1;
}

export function accuracy(round) {
  const tries = round.foundCount + round.wrong;
  return tries === 0 ? 1 : round.foundCount / tries;
}

export function seasonPair(scene) {
  return { before: SEASONS[scene.from], after: SEASONS[scene.to] };
}

// Endless/daily: derive scene + seed from one master seed so a streak
// is reproducible and the daily is identical for everyone.
export function seededRound(masterSeed, step = 0, difficulty = 'gardener', mode = 'endless') {
  const rng = makeRng(masterSeed + step * 7919);
  const sceneIndex = Math.floor(rng() * SCENES.length);
  const seed = Math.floor(rng() * 1e9);
  return createRound({ sceneIndex, difficulty, seed, mode });
}

export function clampPanel(v) { return clamp(v, 0, 100); }
