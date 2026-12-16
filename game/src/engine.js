// CAT GOT IN — pure game logic. No DOM, no canvas: the browser UI in
// main.js renders this state, and test.mjs drives the same functions
// headlessly to prove scene validity, mode rules and scoring.

import { SCENES, DIFFICULTIES, sceneById } from './scenes.js';
import { mulberry32, hashString, shuffled, clamp } from './rng.js';

export const BASE_POINTS = 300;
export const WRONG_PENALTY = 150;
export const HINT_COST = 200;
export const COMBO_WINDOW_MS = 6000;
export const BLITZ_SECONDS = 90;

// Choose which authored differences are live for a difficulty.
// Kitten/Cat take the biggest wrecks first (readable, fair); the
// seed shuffles ties so endless/daily runs vary. Panther = all.
export function selectDiffs(scene, difficultyId, seed) {
  const diff = DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[1];
  const rng = mulberry32(seed >>> 0);
  const ranked = scene.diffs
    .map((d, i) => ({ prop: d[0], x: d[1], y: d[2], r: d[3], label: d[4], idx: i, jitter: rng() }))
    .sort((a, b) => (b.r + b.jitter * 1.6) - (a.r + a.jitter * 1.6));
  const chosen = ranked.slice(0, Math.min(diff.targets, ranked.length));
  return chosen
    .sort((a, b) => a.idx - b.idx)
    .map((d) => ({ ...d, found: false }));
}

export function createRun({ mode, sceneId, difficulty, seed }) {
  const scene = sceneById(sceneId);
  return {
    mode,
    sceneId: scene.id,
    difficulty,
    seed: seed >>> 0,
    diffs: selectDiffs(scene, difficulty, seed),
    score: 0,
    combo: 0,
    bestCombo: 0,
    lastFindAt: -Infinity,
    wrong: 0,
    hintsUsed: 0,
    startedAt: null,
    finishedAt: null,
    timeLeft: mode === 'blitz' ? BLITZ_SECONDS : null,
    roomsCleared: 0,
  };
}

export function foundCount(run) {
  return run.diffs.filter((d) => d.found).length;
}
export function isComplete(run) {
  return run.diffs.length > 0 && run.diffs.every((d) => d.found);
}

// A click in panel space. Returns {hit, diff?, points?, combo?}.
// Zen mode never punishes; blitz wrong clicks also burn 5 seconds
// (applied by the caller via result.timePenalty).
export function clickAt(run, x, y, nowMs) {
  if (isComplete(run)) return { hit: false, ignored: true };
  let best = null, bestDist = Infinity;
  for (const d of run.diffs) {
    if (d.found) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = d; bestDist = dist; }
  }
  if (best) {
    best.found = true;
    run.combo = nowMs - run.lastFindAt <= COMBO_WINDOW_MS ? run.combo + 1 : 1;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    run.lastFindAt = nowMs;
    const points = BASE_POINTS * run.combo;
    run.score += points;
    if (isComplete(run)) run.finishedAt = nowMs;
    return { hit: true, diff: best, points, combo: run.combo, complete: isComplete(run) };
  }
  run.wrong += 1;
  run.combo = 0;
  if (run.mode !== 'zen') run.score = Math.max(0, run.score - WRONG_PENALTY);
  return {
    hit: false,
    penalty: run.mode === 'zen' ? 0 : WRONG_PENALTY,
    timePenalty: run.mode === 'blitz' ? 5 : 0,
  };
}

// Hint: reveal the largest remaining wreck with a shrinking ring.
// Costs points except in Zen. Returns the diff or null.
export function useHint(run) {
  const left = run.diffs.filter((d) => !d.found);
  if (!left.length) return null;
  run.hintsUsed += 1;
  if (run.mode !== 'zen') run.score = Math.max(0, run.score - HINT_COST);
  return left.slice().sort((a, b) => b.r - a.r)[0];
}

// Stars for a finished room: 3 = clean, 2 = a few slips, 1 = done.
export function starsFor(run) {
  if (!isComplete(run)) return 0;
  const slips = run.wrong + run.hintsUsed * 2;
  if (slips === 0) return 3;
  if (slips <= 3) return 2;
  return 1;
}

export function accuracy(run) {
  const tries = foundCount(run) + run.wrong;
  return tries === 0 ? 1 : foundCount(run) / tries;
}

// Campaign progression: rooms unlock in order, stars persist.
export function campaignState(progress) {
  return SCENES.map((scene, i) => ({
    sceneId: scene.id,
    stars: progress[scene.id] || 0,
    unlocked: i === 0 || (progress[SCENES[i - 1].id] || 0) > 0,
  }));
}
export function totalStars(progress) {
  return SCENES.reduce((sum, s) => sum + (progress[s.id] || 0), 0);
}

// Endless: an infinite seeded sequence of (scene, seed) pairs that
// never repeats the previous room.
export function endlessRoom(seed, step) {
  const rng = mulberry32((seed ^ Math.imul(step + 1, 2654435761)) >>> 0);
  let idx = Math.floor(rng() * SCENES.length);
  if (step > 0) {
    const prev = endlessRoomIndex(seed, step - 1);
    if (idx === prev) idx = (idx + 1 + Math.floor(rng() * (SCENES.length - 1))) % SCENES.length;
  }
  return { sceneId: SCENES[idx].id, seed: Math.floor(rng() * 2 ** 31) };
}
function endlessRoomIndex(seed, step) {
  // Recompute the index endlessRoom would choose, without recursion
  // into its own previous-step check more than one level deep.
  const rng = mulberry32((seed ^ Math.imul(step + 1, 2654435761)) >>> 0);
  let idx = Math.floor(rng() * SCENES.length);
  if (step > 0) {
    const prevRng = mulberry32((seed ^ Math.imul(step, 2654435761)) >>> 0);
    let prev = Math.floor(prevRng() * SCENES.length);
    if (step > 1) {
      const ppRng = mulberry32((seed ^ Math.imul(step - 1, 2654435761)) >>> 0);
      const pp = Math.floor(ppRng() * SCENES.length);
      if (prev === pp) prev = (prev + 1 + Math.floor(prevRng() * (SCENES.length - 1))) % SCENES.length;
    }
    if (idx === prev) idx = (idx + 1 + Math.floor(rng() * (SCENES.length - 1))) % SCENES.length;
  }
  return idx;
}

// Daily: same room + seed for everyone on a given date string.
export function dailyRoom(dateString) {
  const seed = hashString('cat-got-in:' + dateString);
  const rng = mulberry32(seed);
  const scene = SCENES[Math.floor(rng() * SCENES.length)];
  return { sceneId: scene.id, seed, difficulty: 'cat' };
}

export function blitzTick(run, dtSeconds) {
  if (run.mode !== 'blitz' || run.timeLeft === null) return false;
  run.timeLeft = Math.max(0, run.timeLeft - dtSeconds);
  return run.timeLeft <= 0;
}
export function blitzBonus(run) {
  // Clearing a blitz room banks time and points.
  run.roomsCleared += 1;
  run.timeLeft = clamp((run.timeLeft || 0) + 20, 0, BLITZ_SECONDS + 30);
  run.score += 500;
  return run.timeLeft;
}

export function validateScenes(propNames) {
  const problems = [];
  const known = new Set(propNames);
  if (SCENES.length !== 12) problems.push(`expected 12 scenes, got ${SCENES.length}`);
  const ids = new Set();
  for (const scene of SCENES) {
    if (ids.has(scene.id)) problems.push(`duplicate scene id ${scene.id}`);
    ids.add(scene.id);
    if (scene.diffs.length < 8 || scene.diffs.length > 14)
      problems.push(`${scene.id}: ${scene.diffs.length} diffs, want 8..14`);
    const labels = new Set();
    scene.diffs.forEach(([prop, x, y, r, label], i) => {
      if (!known.has(prop)) problems.push(`${scene.id}[${i}]: unknown prop ${prop}`);
      if (x < 4 || x > 96 || y < 4 || y > 90) problems.push(`${scene.id}[${i}]: out of panel ${x},${y}`);
      if (r < 5 || r > 12) problems.push(`${scene.id}[${i}]: radius ${r}`);
      if (!label || label.length < 12) problems.push(`${scene.id}[${i}]: weak label`);
      if (labels.has(label)) problems.push(`${scene.id}: duplicate label`);
      labels.add(label);
      // The cat occupies the centre; no diff may hide under her.
      if (Math.hypot(x - 50, y - 72) < 13) problems.push(`${scene.id}[${i}]: under the cat`);
    });
    for (const [name, x, y] of scene.decor) {
      if (!known.has(name)) problems.push(`${scene.id}: unknown decor ${name}`);
      if (x < 0 || x > 100 || y < 0 || y > 92) problems.push(`${scene.id}: decor ${name} out of panel`);
    }
    // No two diffs may overlap so much that a click is ambiguous.
    for (let i = 0; i < scene.diffs.length; i++)
      for (let j = i + 1; j < scene.diffs.length; j++) {
        const a = scene.diffs[i], b = scene.diffs[j];
        const d = Math.hypot(a[1] - b[1], a[2] - b[2]);
        if (d < Math.min(a[3], b[3]) * 0.9)
          problems.push(`${scene.id}: diffs ${i}/${j} overlap (${d.toFixed(1)})`);
      }
  }
  return problems;
}

export { shuffled };
