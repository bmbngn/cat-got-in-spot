// SEASON SWAP local test suite — scene validity, decor density,
// mode/difficulty logic, scoring, combo, hints, seeded rounds.
// Run: node test.mjs   (exit 1 on any failure)

import assert from 'node:assert/strict';
import { SCENES, SEASONS, TOTAL_DIFFS } from './game/src/scenes.js';
import { PROP_KINDS } from './game/src/art.js';
import {
  MODES, DIFFICULTIES, createRound, applyClick, applyHint, diffAt,
  starsFor, accuracy, seededRound, buildDecor,
} from './game/src/engine.js';
import { dailySeed } from './game/src/rng.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok -', name);
}

// ---- scene data validity ---------------------------------------------
check('12 scenes, 132 authored diffs', () => {
  assert.equal(SCENES.length, 12);
  assert.equal(TOTAL_DIFFS, 132);
  for (const s of SCENES) assert.equal(s.diffs.length, 11, s.name);
});

check('every diff is a real shape change with a label, in bounds', () => {
  const kinds = new Set(PROP_KINDS);
  for (const s of SCENES) {
    assert.ok(SEASONS[s.from] && SEASONS[s.to] && s.from !== s.to, s.name);
    const labels = new Set();
    for (const d of s.diffs) {
      assert.notEqual(d.a, d.b, `${s.name}: ${d.label}`);
      assert.ok(kinds.has(d.a), `${s.name}: unknown kind ${d.a}`);
      assert.ok(kinds.has(d.b), `${s.name}: unknown kind ${d.b}`);
      assert.ok(d.x >= 8 && d.x <= 92 && d.y >= 14 && d.y <= 92, `${s.name}: ${d.label} out of bounds`);
      assert.ok(d.s >= 0.9 && d.s <= 1.6, `${s.name}: ${d.label} scale`);
      assert.ok(d.label.length > 12 && d.label.endsWith('!'), d.label);
      assert.ok(!labels.has(d.label), `duplicate label ${d.label}`);
      labels.add(d.label);
    }
    for (const k of s.decor) assert.ok(kinds.has(k), `${s.name}: decor ${k}`);
  }
});

check('diffs are spaced apart (no overlapping hit circles)', () => {
  for (const s of SCENES) {
    for (let i = 0; i < s.diffs.length; i++) {
      for (let j = i + 1; j < s.diffs.length; j++) {
        const a = s.diffs[i], b = s.diffs[j];
        const dist = Math.hypot(a.x - b.x, (a.y - b.y) * 1.12);
        assert.ok(dist > 11, `${s.name}: ${a.label} vs ${b.label} dist ${dist.toFixed(1)}`);
      }
    }
  }
});

check('hero diff in every scene is big (scale >= 1.45)', () => {
  for (const s of SCENES) {
    assert.ok(Math.max(...s.diffs.map((d) => d.s)) >= 1.45, s.name);
  }
});

// ---- decor diorama ----------------------------------------------------
check('decor is dense (>= 52 props) and deterministic per seed', () => {
  for (let i = 0; i < SCENES.length; i++) {
    const a = buildDecor(SCENES[i], 42);
    const b = buildDecor(SCENES[i], 42);
    assert.ok(a.length >= 52, `${SCENES[i].name}: ${a.length} decor`);
    assert.deepEqual(a, b);
  }
});

check('decor keeps clear of diff centres', () => {
  for (const s of SCENES) {
    for (const p of buildDecor(s, 7)) {
      for (const d of s.diffs) {
        assert.ok(Math.hypot(d.x - p.x, (d.y - p.y) * 1.15) >= 11.4,
          `${s.name}: decor on ${d.label}`);
      }
    }
  }
});

// ---- modes & difficulties ---------------------------------------------
check('6 modes, 3 difficulties', () => {
  assert.equal(MODES.length, 6);
  assert.deepEqual(DIFFICULTIES.map((d) => d.diffs), [5, 8, 99]);
});

check('difficulty picks the biggest diffs first', () => {
  const sprout = createRound({ sceneIndex: 0, difficulty: 'sprout', seed: 1 });
  const warden = createRound({ sceneIndex: 0, difficulty: 'warden', seed: 1 });
  assert.equal(sprout.diffs.length, 5);
  assert.equal(warden.diffs.length, 11);
  const minSprout = Math.min(...sprout.diffs.map((d) => d.s));
  const excluded = warden.diffs.filter((d) => !sprout.diffs.some((x) => x.id === d.id));
  assert.ok(excluded.every((d) => d.s <= minSprout));
  assert.ok(sprout.diffs.some((d) => d.label.includes('pumpkin')));
});

// ---- gameplay ----------------------------------------------------------
check('clicking a diff finds it, combo chains, label is told', () => {
  const r = createRound({ sceneIndex: 0, difficulty: 'warden', seed: 3 });
  const hero = r.diffs.find((d) => d.label.includes('pumpkin'));
  const res1 = applyClick(r, hero.x, hero.y, 1000);
  assert.equal(res1.type, 'found');
  assert.equal(res1.gained, 300);
  assert.equal(r.lastLabel, 'The pumpkin became a snowman!');
  const next = r.diffs.find((d) => !d.found);
  const res2 = applyClick(r, next.x, next.y, 3000);
  assert.equal(res2.combo, 2);
  assert.equal(res2.gained, 600);
  const third = r.diffs.find((d) => !d.found);
  const res3 = applyClick(r, third.x, third.y, 3000 + 7000); // combo expired
  assert.equal(res3.combo, 1);
  assert.equal(res3.gained, 300);
});

check('wrong click penalises and breaks combo; zen does not', () => {
  const r = createRound({ sceneIndex: 1, difficulty: 'warden', seed: 3, mode: 'classic' });
  const d = r.diffs[0];
  applyClick(r, d.x, d.y, 0);
  const before = r.score;
  const res = applyClick(r, 50, 8, 1000); // empty sky
  assert.equal(res.type, 'wrong');
  assert.equal(r.score, before - 150);
  assert.equal(r.combo, 0);

  const z = createRound({ sceneIndex: 1, difficulty: 'warden', seed: 3, mode: 'zen' });
  applyClick(z, z.diffs[0].x, z.diffs[0].y, 0);
  const zBefore = z.score;
  applyClick(z, 50, 8, 1000);
  assert.equal(z.score, zBefore);
});

check('clearing a round finishes it and awards stars', () => {
  const r = createRound({ sceneIndex: 2, difficulty: 'sprout', seed: 5 });
  let t = 0, last;
  for (const d of r.diffs.slice()) { last = applyClick(r, d.x, d.y, t += 1000); }
  assert.equal(last.cleared, true);
  assert.ok(r.finishedAt !== null);
  assert.equal(starsFor(r), 3);
  assert.equal(accuracy(r), 1);
  assert.equal(applyClick(r, 50, 50, t + 1000).type, 'ignored');
});

check('hint rings the biggest remaining diff and costs 200', () => {
  const r = createRound({ sceneIndex: 0, difficulty: 'warden', seed: 1 });
  applyClick(r, r.diffs[0].x, r.diffs[0].y, 0);
  const before = r.score;
  const target = applyHint(r);
  assert.ok(target && !target.found);
  const biggest = Math.max(...r.diffs.filter((d) => !d.found).map((d) => d.s));
  assert.equal(target.s, biggest);
  assert.equal(r.score, Math.max(0, before - 200));
});

check('diffAt respects found state', () => {
  const r = createRound({ sceneIndex: 3, difficulty: 'warden', seed: 1 });
  const d = r.diffs[0];
  assert.equal(diffAt(r, d.x, d.y), d);
  d.found = true;
  assert.notEqual(diffAt(r, d.x, d.y), d);
});

check('seeded endless/daily rounds are reproducible', () => {
  const a = seededRound(12345, 2, 'gardener', 'endless');
  const b = seededRound(12345, 2, 'gardener', 'endless');
  assert.equal(a.sceneIndex, b.sceneIndex);
  assert.deepEqual(a.diffs.map((d) => d.id), b.diffs.map((d) => d.id));
  assert.deepEqual(a.decor, b.decor);
  assert.equal(dailySeed(new Date(2026, 11, 16)), dailySeed(new Date(2026, 11, 16)));
  assert.notEqual(dailySeed(new Date(2026, 11, 16)), dailySeed(new Date(2026, 11, 17)));
});

check('every scene is clearable by clicking its diffs (bot playthrough)', () => {
  for (let i = 0; i < SCENES.length; i++) {
    const r = createRound({ sceneIndex: i, difficulty: 'warden', seed: 99 });
    let t = 0;
    for (const d of r.diffs.slice()) {
      const res = applyClick(r, d.x, d.y, t += 800);
      assert.equal(res.type, 'found', `${SCENES[i].name}: ${d.label}`);
    }
    assert.equal(r.foundCount, 11);
    assert.ok(r.score > 0);
  }
});

console.log(`\n${passed} tests passed`);
