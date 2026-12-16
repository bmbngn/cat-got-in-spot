// CAT GOT IN — local test suite. Drives the pure engine headlessly:
// scene/diff validity for all 12 rooms, difficulty selection, click
// scoring + combo + penalties, hint, stars, campaign unlocks,
// endless/daily determinism and blitz timing.
//   node test.mjs        (exit 1 on any failure)

import { SCENES, MODES, DIFFICULTIES } from './game/src/scenes.js';
import { PROP_NAMES } from './game/src/art.js';
import {
  createRun, clickAt, useHint, starsFor, accuracy, foundCount,
  isComplete, campaignState, totalStars, endlessRoom, dailyRoom,
  blitzTick, blitzBonus, selectDiffs, validateScenes,
  BASE_POINTS, WRONG_PENALTY, HINT_COST, BLITZ_SECONDS,
} from './game/src/engine.js';
import { mulberry32, hashString, shuffled } from './game/src/rng.js';

let pass = 0, fail = 0;
const failures = [];
function check(name, cond) {
  if (cond) pass++;
  else { fail++; failures.push(name); }
}
function eq(name, a, b) { check(`${name} (${a} !== ${b})`, a === b); }

// ---- catalogue shape ----
eq('12 scenes', SCENES.length, 12);
eq('6 modes', MODES.length, 6);
eq('3 difficulties', DIFFICULTIES.length, 3);
const problems = validateScenes(PROP_NAMES);
check('validateScenes clean: ' + problems.join('; '), problems.length === 0);
const totalDiffs = SCENES.reduce((s, x) => s + x.diffs.length, 0);
check(`authored diffs >= 120 (got ${totalDiffs})`, totalDiffs >= 120);
for (const scene of SCENES) {
  check(`${scene.id} has decor`, scene.decor.length >= 4);
  check(`${scene.id} palette set`, /^#/.test(scene.wall) && /^#/.test(scene.floor));
}

// ---- difficulty selection ----
for (const scene of SCENES) {
  for (const d of DIFFICULTIES) {
    const sel = selectDiffs(scene, d.id, 1234);
    eq(`${scene.id}/${d.id} count`, sel.length, Math.min(d.targets, scene.diffs.length));
    check(`${scene.id}/${d.id} unique`, new Set(sel.map((x) => x.idx)).size === sel.length);
    check(`${scene.id}/${d.id} all unfound`, sel.every((x) => !x.found));
  }
  // deterministic for a fixed seed, varies across seeds somewhere
  const a = selectDiffs(scene, 'cat', 99).map((x) => x.idx).join(',');
  const b = selectDiffs(scene, 'cat', 99).map((x) => x.idx).join(',');
  eq(`${scene.id} selection deterministic`, a, b);
}
check('kitten picks big wrecks', (() => {
  const sel = selectDiffs(SCENES[0], 'kitten', 5);
  return sel.every((d) => d.r >= 7);
})());

// ---- clicking, combo, penalties ----
{
  const run = createRun({ mode: 'classic', sceneId: 'living', difficulty: 'cat', seed: 1 });
  eq('classic run diffs', run.diffs.length, 8);
  const [d0, d1, d2] = run.diffs;
  let r = clickAt(run, d0.x, d0.y, 1000);
  check('hit registers', r.hit && r.points === BASE_POINTS && r.combo === 1);
  r = clickAt(run, d1.x, d1.y, 3000);
  check('combo x2 inside window', r.hit && r.combo === 2 && r.points === BASE_POINTS * 2);
  r = clickAt(run, d2.x, d2.y, 3000 + 6001);
  check('combo resets after window', r.hit && r.combo === 1);
  eq('score so far', run.score, BASE_POINTS * (1 + 2 + 1));
  const before = run.score;
  r = clickAt(run, 2, 90, 20000);
  check('wrong click penalised', !r.hit && r.penalty === WRONG_PENALTY);
  eq('score after penalty', run.score, before - WRONG_PENALTY);
  eq('wrong counted', run.wrong, 1);
  eq('combo cleared by wrong', run.combo, 0);
  // clicking an already-found diff is a wrong click, not a re-find
  r = clickAt(run, d0.x, d0.y, 21000);
  check('re-click found diff misses', !r.hit);
  eq('found count stable', foundCount(run), 3);
}
{
  const zen = createRun({ mode: 'zen', sceneId: 'garden', difficulty: 'kitten', seed: 3 });
  const r = clickAt(zen, 2, 90, 0);
  check('zen wrong click free', !r.hit && r.penalty === 0 && zen.score === 0);
  const h = useHint(zen);
  check('zen hint free', h && zen.score === 0 && zen.hintsUsed === 1);
}
{
  const run = createRun({ mode: 'classic', sceneId: 'kitchen', difficulty: 'cat', seed: 7 });
  run.score = 1000;
  const h = useHint(run);
  check('hint returns a diff', !!h && !h.found);
  eq('hint cost', run.score, 1000 - HINT_COST);
  check('hint picks biggest remaining',
    h.r === Math.max(...run.diffs.filter((d) => !d.found).map((d) => d.r)));
}
// ---- completion, stars, accuracy ----
for (const scene of SCENES) {
  const run = createRun({ mode: 'campaign', sceneId: scene.id, difficulty: 'panther', seed: 42 });
  let now = 0;
  for (const d of run.diffs) { now += 1000; clickAt(run, d.x, d.y, now); }
  check(`${scene.id} completable`, isComplete(run));
  eq(`${scene.id} clean run stars`, starsFor(run), 3);
  eq(`${scene.id} perfect accuracy`, accuracy(run), 1);
  check(`${scene.id} combo chained`, run.bestCombo === run.diffs.length);
}
{
  const run = createRun({ mode: 'classic', sceneId: 'living', difficulty: 'kitten', seed: 2 });
  clickAt(run, 2, 90, 0); clickAt(run, 98, 90, 1);
  let now = 100;
  for (const d of run.diffs) { now += 100; clickAt(run, d.x, d.y, now); }
  eq('two slips = 2 stars', starsFor(run), 2);
  const run2 = createRun({ mode: 'classic', sceneId: 'living', difficulty: 'kitten', seed: 2 });
  for (let i = 0; i < 5; i++) clickAt(run2, 2, 90, i);
  now = 100;
  for (const d of run2.diffs) { now += 100; clickAt(run2, d.x, d.y, now); }
  eq('many slips = 1 star', starsFor(run2), 1);
  check('accuracy below 1', accuracy(run2) < 1);
  const partial = createRun({ mode: 'classic', sceneId: 'living', difficulty: 'kitten', seed: 2 });
  eq('unfinished = 0 stars', starsFor(partial), 0);
}
// ---- campaign progression ----
{
  const fresh = campaignState({});
  check('first room unlocked', fresh[0].unlocked);
  check('second room locked fresh', !fresh[1].unlocked);
  const prog = { living: 3, kitchen: 2 };
  const st = campaignState(prog);
  check('unlock chain', st[1].unlocked && st[2].unlocked && !st[3].unlocked);
  eq('total stars', totalStars(prog), 5);
  eq('max stars 36', SCENES.length * 3, 36);
}
// ---- endless + daily determinism ----
{
  const seqA = Array.from({ length: 30 }, (_, i) => endlessRoom(777, i).sceneId);
  const seqB = Array.from({ length: 30 }, (_, i) => endlessRoom(777, i).sceneId);
  eq('endless deterministic', seqA.join(','), seqB.join(','));
  check('endless never repeats back-to-back',
    seqA.every((id, i) => i === 0 || id !== seqA[i - 1]));
  check('endless covers many rooms', new Set(seqA).size >= 8);
  const d1 = dailyRoom('2026-12-16'), d2 = dailyRoom('2026-12-16');
  eq('daily same day same room', d1.sceneId + d1.seed, d2.sceneId + d2.seed);
  check('daily scene exists', SCENES.some((s) => s.id === d1.sceneId));
  const days = new Set(Array.from({ length: 14 }, (_, i) =>
    dailyRoom(`2026-12-${String(i + 1).padStart(2, '0')}`).sceneId));
  check('daily varies across days', days.size >= 4);
}
// ---- blitz timing ----
{
  const run = createRun({ mode: 'blitz', sceneId: 'living', difficulty: 'cat', seed: 1 });
  eq('blitz starts at 90', run.timeLeft, BLITZ_SECONDS);
  check('tick not expired', blitzTick(run, 30) === false && run.timeLeft === 60);
  const wrong = clickAt(run, 2, 90, 0);
  eq('blitz wrong burns 5s (reported)', wrong.timePenalty, 5);
  check('tick expires', blitzTick(run, 999) === true && run.timeLeft === 0);
  run.timeLeft = 40;
  blitzBonus(run);
  eq('blitz bonus time', run.timeLeft, 60);
  eq('blitz bonus points', run.score, 500); // wrong-click penalty floored at 0 first
  eq('blitz rooms cleared', run.roomsCleared, 1);
  const zen = createRun({ mode: 'zen', sceneId: 'living', difficulty: 'cat', seed: 1 });
  check('zen has no timer', zen.timeLeft === null && blitzTick(zen, 10) === false);
}
// ---- rng sanity ----
{
  const a = mulberry32(9), b = mulberry32(9);
  eq('rng deterministic', a(), b());
  const rng = mulberry32(1);
  let inRange = true;
  for (let i = 0; i < 5000; i++) { const v = rng(); if (v < 0 || v >= 1) inRange = false; }
  check('rng in [0,1)', inRange);
  check('hash differs', hashString('living') !== hashString('kitchen'));
  const sh = shuffled([1, 2, 3, 4, 5], mulberry32(3));
  eq('shuffle is permutation', sh.slice().sort().join(','), '1,2,3,4,5');
}
// ---- simulated full games, every mode ----
for (const mode of MODES) {
  const run = createRun({ mode: mode.id, sceneId: 'market', difficulty: 'cat', seed: 11 });
  const rng = mulberry32(5);
  let now = 0, guard = 0;
  while (!isComplete(run) && guard++ < 500) {
    now += 700;
    if (rng() < 0.75) {
      const left = run.diffs.filter((d) => !d.found);
      const d = left[Math.floor(rng() * left.length)];
      clickAt(run, d.x, d.y, now);
    } else {
      clickAt(run, rng() * 100, rng() * 92, now);
    }
  }
  check(`${mode.id} simulated game completes`, isComplete(run));
  check(`${mode.id} score non-negative`, run.score >= 0);
}

console.log(`\nCAT GOT IN tests: ${pass} passed, ${fail} failed`);
if (fail) {
  for (const f of failures) console.log('  FAIL: ' + f);
  process.exit(1);
}
