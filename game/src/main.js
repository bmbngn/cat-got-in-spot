// CAT GOT IN — browser UI. Canvas 1280x800, all art procedural.
// Left panel: the room as you left it. Right panel: five minutes
// later. Every difference is something the cat did; click either
// panel to accuse. Modes: Campaign (12 rooms, 36 stars), Classic,
// Timed Blitz, Zen, Endless (seeded), Daily. Blink-compare, a
// shrinking hint ring and a magnifier help; wrong clicks cost points
// (never in Zen). ?shot=cover|blitz|map|garden freezes a staged
// frame for the dossier screenshots.

import { SCENES, MODES, DIFFICULTIES, sceneById } from './scenes.js';
import {
  createRun, clickAt, useHint, starsFor, accuracy, foundCount,
  isComplete, campaignState, totalStars, endlessRoom, dailyRoom,
  blitzTick, blitzBonus, BLITZ_SECONDS,
} from './engine.js';
import { drawPanel, drawCat, confetti, pawPrint, star, INK, CORAL, TEAL, GOLD } from './art.js';
import { mulberry32, hashString, clamp } from './rng.js';

const W = 1280, H = 800;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 1);

const PANEL = { y: 132, h: 584, w: 604, leftX: 18, rightX: 658 };
const SCALE = PANEL.w / 100; // panel space 100x92 -> 604x556

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('catgotin:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('catgotin:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const app = {
  screen: 'title',
  mode: 'campaign',
  difficulty: 'cat',
  run: null,
  progress: store.get('progress', {}),
  stats: store.get('stats', { played: 0, found: 0, wrong: 0, bestCombo: 0, rooms: 0 }),
  popups: [], particles: [], shake: 0, hintRing: null,
  blink: false, magnifier: false, mouse: { x: -99, y: -99 },
  reticle: { x: 50, y: 46, panel: 1 },
  lastLabel: 'Spot everything she wrecked. Click either panel.',
  endlessStep: 0, endlessSeed: SEED * 7919 + 13,
  finished: false, showStats: false, t0: performance.now(),
};

// ---------- sound: tiny WebAudio synth, no assets ----------
let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.16, slide = 0) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* audio is decoration */ }
}
const sfx = {
  find: (combo) => { beep(520 + combo * 90, 0.14, 'triangle', 0.2, 320); beep(1040 + combo * 120, 0.1, 'sine', 0.1); },
  wrong: () => beep(160, 0.18, 'square', 0.08, -70),
  click: () => beep(700, 0.05, 'triangle', 0.08),
  hint: () => beep(880, 0.2, 'sine', 0.12, 440),
  meow: () => { beep(620, 0.32, 'sawtooth', 0.05, 260); setTimeout(() => beep(880, 0.3, 'sawtooth', 0.05, -380), 130); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.16), i * 110)),
};

// ---------- cached panel renders (redrawn only when finds change) ----------
const panelCache = new Map();
function panelCanvas(scene, wrecked, diffs) {
  const key = scene.id + ':' + (wrecked ? 1 : 0) + ':' +
    diffs.map((d) => (d.found ? '1' : '0')).join('');
  let cv = panelCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = PANEL.w; cv.height = Math.round(92 * SCALE);
    const c = cv.getContext('2d');
    c.scale(SCALE, SCALE);
    drawPanel(c, scene, wrecked, diffs, 0);
    if (panelCache.size > 40) panelCache.clear();
    panelCache.set(key, cv);
  }
  return cv;
}
function miniCanvas(scene) {
  const key = 'mini:' + scene.id;
  let cv = panelCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = 288; cv.height = 265;
    const c = cv.getContext('2d');
    c.scale(288 / 100, 288 / 100);
    drawPanel(c, scene, true, [], 0);
    panelCache.set(key, cv);
  }
  return cv;
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, size, color = INK, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function pill(x, y, w, h, fill, stroke = INK, lw = 3) {
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
}
const buttons = [];
function button(id, x, y, w, h, label, fill, fg = '#ffffff', size = 21) {
  pill(x, y, w, h, fill);
  text(label, x + w / 2, y + h / 2 + 1, size, fg);
  buttons.push({ id, x, y, w, h });
}
function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffe29a'); g.addColorStop(0.55, '#ffb26b'); g.addColorStop(1, '#ff8fab');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rng = mulberry32(42);
  for (let i = 0; i < 46; i++) {
    const x = rng() * W, y = rng() * H;
    pawPrint(ctx, x, y, 7 + rng() * 9, 'rgba(255,255,255,0.20)', rng() * 6.28);
  }
}

// ---------- play screen ----------
function drawPanelFrame(x, label, sub, fill) {
  rr(x - 6, PANEL.y - 6, PANEL.w + 12, PANEL.h + 12, 26);
  ctx.fillStyle = '#fff8ec'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  void label; void sub; void fill;
}
function drawPanelLabel(x, label, sub, fill) {
  pill(x + 14, PANEL.y + 34, 330, 40, fill);
  text(label, x + 179, PANEL.y + 55, 21, '#ffffff');
  pill(x + PANEL.w - 150, PANEL.y + 34, 136, 40, '#fff8ec');
  text(sub, x + PANEL.w - 82, PANEL.y + 55, 18, INK, 'center', 800);
}
function drawPlay(now) {
  const run = app.run, scene = sceneById(run.sceneId);
  const found = foundCount(run), total = run.diffs.length;
  // header
  text('CAT GOT IN', 26, 40, 44, INK, 'left', 900);
  pawPrint(ctx, 292, 38, 17, CORAL, 0.4);
  text(`${scene.name} — ${scene.sub}`, 26, 82, 22, '#7a3b5e', 'left', 700);
  pill(430, 16, 420, 62, '#ffffff');
  text(`Found ${found}/${total} · ${total - found} to go`, 640, 48, 32, INK);
  // found pips
  for (let i = 0; i < total; i++)
    pawPrint(ctx, 640 - (total - 1) * 17 + i * 34, 100, 11,
      i < found ? CORAL : 'rgba(83,51,94,0.25)', i % 2 ? 0.4 : -0.4);
  pill(890, 16, 176, 62, INK);
  text(`Score ${run.score}`, 978, 48, 27, GOLD);
  if (run.combo >= 2) {
    pill(1082, 16, 172, 62, CORAL);
    text(`Combo ×${run.combo}`, 1168, 48, 27, '#ffffff');
  } else if (run.mode === 'blitz') {
    pill(1082, 16, 172, 62, run.timeLeft < 15 ? '#d90429' : TEAL);
    text(`${Math.ceil(run.timeLeft)}s`, 1168, 48, 30, '#ffffff');
  } else {
    pill(1082, 16, 172, 62, '#7209b7');
    text(MODES.find((m) => m.id === run.mode).name, 1168, 48, 24, '#ffffff');
  }
  if (run.mode === 'blitz') {
    rr(430, 88, 420, 12, 6); ctx.fillStyle = 'rgba(83,51,94,0.25)'; ctx.fill();
    rr(430, 88, 420 * clamp(run.timeLeft / BLITZ_SECONDS, 0, 1), 12, 6);
    ctx.fillStyle = run.timeLeft < 15 ? '#d90429' : TEAL; ctx.fill();
  }
  // panels
  const shakeX = app.shake > 0 ? Math.sin(now * 0.09) * app.shake : 0;
  ctx.save(); ctx.translate(shakeX, 0);
  drawPanelFrame(PANEL.leftX, 'BEFORE — you stepped out', 'all neat', TEAL);
  drawPanelFrame(PANEL.rightX, '5 MINUTES LATER', app.blink ? 'blink!' : 'she got in', CORAL);
  const imgY = PANEL.y + 24;
  ctx.save();
  rr(PANEL.leftX, imgY, PANEL.w, 92 * SCALE, 18); ctx.clip();
  ctx.drawImage(panelCanvas(scene, false, run.diffs), PANEL.leftX, imgY);
  ctx.restore();
  ctx.save();
  rr(PANEL.rightX, imgY, PANEL.w, 92 * SCALE, 18); ctx.clip();
  ctx.drawImage(panelCanvas(scene, !app.blink, run.diffs), PANEL.rightX, imgY);
  ctx.restore();
  drawPanelLabel(PANEL.leftX, 'BEFORE — you stepped out', 'all neat', TEAL);
  drawPanelLabel(PANEL.rightX, '5 MINUTES LATER', app.blink ? 'blink!' : 'she got in', CORAL);
  // centre badge: the five minutes that ruined everything
  ctx.beginPath(); ctx.arc(640, 430, 40, 0, Math.PI * 2);
  ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  pawPrint(ctx, 640, 424, 19, INK, 0.3);
  text('+5 min', 640, 452, 17, INK);
  // hint ring, shrinking onto the target in both panels
  if (app.hintRing) {
    const k = clamp(1 - (now - app.hintRing.at) / 1400, 0, 1);
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      ctx.beginPath();
      ctx.arc(px + app.hintRing.x * SCALE, imgY + app.hintRing.y * SCALE,
        (app.hintRing.r + 26 * k) * SCALE, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // keyboard reticle, mirrored on both panels
  if (app.reticleOn) {
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      const rx = px + app.reticle.x * SCALE, ry = imgY + app.reticle.y * SCALE;
      ctx.beginPath(); ctx.arc(rx, ry, 30, 0, Math.PI * 2);
      ctx.strokeStyle = '#4361ee'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#4361ee'; ctx.fill();
    }
  }
  ctx.restore();
  // magnifier lens over the hovered panel
  if (app.magnifier && app.mouse.x > 0) drawMagnifier(scene);
  // particles + popups
  for (const p of app.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    star(ctx, p.x, p.y, p.r, p.color, p.rot);
  }
  ctx.globalAlpha = 1;
  for (const p of app.popups) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.font = `900 ${p.size}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,248,236,0.95)';
    ctx.strokeText(p.str, p.x, p.y);
    text(p.str, p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  // bottom bar: last-find ticker + controls
  pill(18, 730, 700, 54, '#fff8ec');
  text(app.lastLabel, 42, 758, 20, INK, 'left', 700);
  button('hint', 736, 730, 128, 54, 'Hint −200', '#7209b7');
  button('blink', 876, 730, 128, 54, 'Hold: Blink', '#118ab2');
  button('mag', 1016, 730, 128, 54, app.magnifier ? 'Lens ON' : 'Magnifier', '#06d6a0', INK);
  button('menu', 1156, 730, 106, 54, 'Menu', INK, GOLD);
  if (app.finished) drawResults(now);
}
function drawMagnifier(scene) {
  const { x, y } = app.mouse;
  const imgY = PANEL.y + 24;
  const side = x < 640 ? PANEL.leftX : PANEL.rightX;
  if (x < side || x > side + PANEL.w || y < imgY || y > imgY + 92 * SCALE) return;
  const zoom = 2.1, R = 118;
  const src = panelCanvas(scene, side === PANEL.rightX && !app.blink, app.run.diffs);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.drawImage(src, x - side - R / zoom, y - imgY - R / zoom, (R * 2) / zoom, (R * 2) / zoom,
    x - R, y - R, R * 2, R * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R - 7, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
  line2(x + R * 0.72, y + R * 0.72, x + R * 1.25, y + R * 1.25, INK, 16);
}
function line2(x1, y1, x2, y2, color, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function drawResults(now) {
  const run = app.run;
  ctx.fillStyle = 'rgba(83,51,94,0.45)'; ctx.fillRect(0, 0, W, H);
  confetti(ctx, 7, 90, W, H, SHOT ? 2.4 : (now - app.t0) / 1000);
  rr(340, 190, 600, 420, 34);
  ctx.fillStyle = '#fff8ec'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  text('Room cleared!', 640, 248, 48, INK, 'center', 900);
  text('She denies everything.', 640, 292, 24, '#7a3b5e', 'center', 700);
  const stars = starsFor(run);
  for (let i = 0; i < 3; i++)
    star(ctx, 560 + i * 80, 356, 34, i < stars ? GOLD : 'rgba(83,51,94,0.2)', i * 0.3);
  text(`Score ${run.score} · accuracy ${Math.round(accuracy(run) * 100)}% · best combo ×${run.bestCombo}`,
    640, 424, 24, INK);
  text(`Wrong clicks ${run.wrong} · hints ${run.hintsUsed}`, 640, 460, 21, '#7a3b5e', 'center', 700);
  button('next', 440, 500, 190, 62, 'Next room', CORAL, '#ffffff', 24);
  button('again', 650, 500, 190, 62, 'Replay', TEAL, INK, 24);
  button('menu2', 545, 576, 190, 50, 'Menu', INK, GOLD, 21);
}

// ---------- title + map ----------
function drawTitle(now) {
  const t = SHOT ? 1.2 : (now - app.t0) / 1000;
  text('CAT GOT IN', 640, 92, 96, INK, 'center', 900);
  pill(390, 140, 500, 52, CORAL);
  text('spot what she wrecked', 640, 167, 30, '#ffffff');
  ctx.save(); ctx.translate(640, 318); ctx.scale(5.1, 5.1);
  drawCat(ctx, 0, 0, 1.38, 'wrecked', t);
  ctx.restore();
  text('You left for five minutes. The fish is gone, the curtains are ribbons,', 640, 492, 24, INK, 'center', 700);
  text('and she is sitting in the middle of it, innocent. Find every wreck.', 640, 524, 24, INK, 'center', 700);
  MODES.forEach((m, i) => {
    const x = 70 + i * 192, sel = app.mode === m.id;
    rr(x, 556, 178, 92, 20);
    ctx.fillStyle = sel ? INK : '#fff8ec'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = sel ? 5 : 3; ctx.stroke();
    text(m.name, x + 89, 588, 23, sel ? GOLD : INK);
    text(m.blurb, x + 89, 620, 14.5, sel ? '#ffffff' : '#7a3b5e', 'center', 700);
    buttons.push({ id: 'mode:' + m.id, x, y: 556, w: 178, h: 92 });
  });
  DIFFICULTIES.forEach((d, i) => {
    const x = 305 + i * 208, sel = app.difficulty === d.id;
    pill(x, 668, 196, 52, sel ? CORAL : '#fff8ec');
    text(`${d.name} · ${d.blurb}`, x + 98, 695, 17.5, sel ? '#ffffff' : INK);
    buttons.push({ id: 'diff:' + d.id, x, y: 668, w: 196, h: 52 });
  });
  button('start', 985, 668, 225, 52, 'Start ▶', TEAL, INK, 26);
  button('stats', 70, 668, 200, 52, `★ ${totalStars(app.progress)}/36 · Stats`, '#7209b7', '#ffffff', 19);
  if (app.showStats) drawStats();
}
function drawStats() {
  ctx.fillStyle = 'rgba(83,51,94,0.5)'; ctx.fillRect(0, 0, W, H);
  rr(390, 210, 500, 380, 30);
  ctx.fillStyle = '#fff8ec'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  text('Evidence locker', 640, 262, 38, INK, 'center', 900);
  const s = app.stats;
  const rows = [
    ['Rooms cleared', s.rooms], ['Wrecks found', s.found],
    ['Wrong accusations', s.wrong], ['Best combo', '×' + s.bestCombo],
    ['Campaign stars', totalStars(app.progress) + ' / 36'],
  ];
  rows.forEach(([k, v], i) => {
    text(k, 450, 330 + i * 48, 23, INK, 'left', 700);
    text(String(v), 830, 330 + i * 48, 23, CORAL, 'right', 900);
  });
  button('closestats', 545, 522, 190, 50, 'Close', INK, GOLD, 21);
}
function drawMap() {
  text(app.mode === 'campaign' ? 'Campaign — 12 rooms she ruined' : 'Pick a room',
    640, 52, 44, INK, 'center', 900);
  text(`Stars ${totalStars(app.progress)}/36 · ${DIFFICULTIES.find((d) => d.id === app.difficulty).name} difficulty`,
    640, 94, 22, '#7a3b5e', 'center', 700);
  const state = campaignState(app.progress);
  SCENES.forEach((scene, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 52 + col * 302, y = 122 + row * 208;
    const locked = app.mode === 'campaign' && !state[i].unlocked;
    rr(x, y, 288, 192, 20);
    ctx.fillStyle = '#fff8ec'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.save();
    rr(x + 6, y + 6, 276, 138, 14); ctx.clip();
    ctx.drawImage(miniCanvas(scene), 0, 52, 288, 144, x + 6, y + 6, 276, 138);
    if (locked) { ctx.fillStyle = 'rgba(83,51,94,0.55)'; ctx.fillRect(x, y, 288, 150); }
    ctx.restore();
    text(`${i + 1}. ${scene.name}`, x + 16, y + 166, 21, INK, 'left', 900);
    if (locked) text('locked', x + 144, y + 76, 30, '#ffffff', 'center', 900);
    else for (let sIdx = 0; sIdx < 3; sIdx++)
      star(ctx, x + 216 + sIdx * 30, y + 166, 13,
        sIdx < state[i].stars ? GOLD : 'rgba(83,51,94,0.2)');
    if (!locked) buttons.push({ id: 'room:' + scene.id, x, y, w: 288, h: 192 });
  });
  button('menu', 565, 752, 150, 42, 'Menu', INK, GOLD, 19);
}

// ---------- flow ----------
function startRun(sceneId, seed) {
  app.run = createRun({
    mode: app.mode, sceneId, difficulty: app.difficulty,
    seed: seed ?? (SEED * 100003 + hashString(sceneId) + app.endlessStep * 131),
  });
  app.run.startedAt = performance.now();
  app.screen = 'play';
  app.finished = false;
  app.popups = []; app.particles = []; app.hintRing = null;
  app.lastLabel = `${sceneById(sceneId).name}: spot everything she wrecked.`;
}
function startMode() {
  sfx.click();
  if (app.mode === 'campaign' || app.mode === 'classic') { app.screen = 'map'; return; }
  if (app.mode === 'daily') {
    const today = new Date().toISOString().slice(0, 10);
    const d = dailyRoom(today);
    app.difficulty = d.difficulty;
    startRun(d.sceneId, d.seed);
    app.lastLabel = `Daily room ${today}: same wreck for everyone.`;
    return;
  }
  if (app.mode === 'endless' || app.mode === 'blitz') {
    app.endlessStep = 0;
    const r = endlessRoom(app.endlessSeed, 0);
    startRun(r.sceneId, r.seed);
    return;
  }
  startRun(SCENES[0].id); // zen starts in the living room, map via Menu
  app.screen = 'map';
}
function nextRoom() {
  const run = app.run;
  if (run.mode === 'endless' || run.mode === 'blitz') {
    app.endlessStep += 1;
    const r = endlessRoom(app.endlessSeed, app.endlessStep);
    const keepScore = run.score, keepTime = run.timeLeft, cleared = run.roomsCleared;
    startRun(r.sceneId, r.seed);
    app.run.score = keepScore;
    app.run.roomsCleared = cleared;
    if (run.mode === 'blitz') app.run.timeLeft = keepTime;
    return;
  }
  const idx = SCENES.findIndex((s) => s.id === run.sceneId);
  const next = SCENES[(idx + 1) % SCENES.length];
  if (run.mode === 'campaign' && idx === SCENES.length - 1) { app.screen = 'map'; return; }
  startRun(next.id);
}
function onRoomCleared() {
  const run = app.run;
  app.stats.rooms += 1;
  app.stats.bestCombo = Math.max(app.stats.bestCombo, run.bestCombo);
  if (run.mode === 'campaign' || run.mode === 'classic') {
    const prev = app.progress[run.sceneId] || 0;
    app.progress[run.sceneId] = Math.max(prev, starsFor(run));
    store.set('progress', app.progress);
  }
  store.set('stats', app.stats);
  sfx.meow(); sfx.win();
  if (run.mode === 'blitz') {
    blitzBonus(run);
    app.lastLabel = `Room cleared! +500 and +20s. ${Math.ceil(run.timeLeft)}s left.`;
    nextRoom();
    return;
  }
  if (run.mode === 'endless') { nextRoom(); return; }
  app.finished = true;
}
function burst(x, y, n = 16) {
  const rng = mulberry32((x * 31 + y * 17) | 0);
  const cols = [CORAL, GOLD, TEAL, '#f15bb5', '#4cc9f0'];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, sp = 1.4 + rng() * 3.4;
    app.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.6,
      r: 5 + rng() * 8, rot: rng() * 6.28, life: 1, color: cols[i % cols.length],
    });
  }
}
function accuse(panelX, px, py, now) {
  const run = app.run;
  if (!run || app.finished) return;
  const imgY = PANEL.y + 24;
  const x = (px - panelX) / SCALE, y = (py - imgY) / SCALE;
  if (x < 0 || x > 100 || y < 0 || y > 92) return;
  const res = clickAt(run, x, y, now);
  if (res.hit) {
    app.stats.found += 1;
    sfx.find(res.combo);
    app.lastLabel = res.diff.label;
    for (const side of [PANEL.leftX, PANEL.rightX])
      burst(side + res.diff.x * SCALE, imgY + res.diff.y * SCALE, 13);
    app.popups.push({
      x: panelX + res.diff.x * SCALE, y: imgY + res.diff.y * SCALE - 44,
      str: `+${res.points}`, size: 40, color: CORAL, life: 1,
    });
    if (res.combo >= 2)
      app.popups.push({
        x: 640, y: 104, str: `COMBO ×${res.combo}`, size: 34, color: '#7209b7', life: 1,
      });
    if (res.complete) onRoomCleared();
  } else if (!res.ignored) {
    app.stats.wrong += 1;
    sfx.wrong();
    app.shake = 5;
    if (res.timePenalty) run.timeLeft = Math.max(0, run.timeLeft - res.timePenalty);
    app.lastLabel = run.mode === 'zen'
      ? 'Not a wreck. She is innocent of that one.'
      : `Wrong accusation −${res.penalty}${res.timePenalty ? ' and −5s' : ''}. She looks offended.`;
    app.popups.push({ x: px, y: py - 30, str: '✗', size: 42, color: '#d90429', life: 0.8 });
  }
  store.set('stats', app.stats);
}
function doHint(now) {
  const d = useHint(app.run);
  if (!d) return;
  sfx.hint();
  app.hintRing = { x: d.x, y: d.y, r: d.r, at: now };
  app.lastLabel = 'Hint: follow the golden ring. ' + (app.run.mode === 'zen' ? '' : '−200 points.');
}

// ---------- input ----------
function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (W / rect.width),
    y: (ev.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('pointermove', (ev) => { app.mouse = canvasPos(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  const p = canvasPos(ev), now = performance.now();
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.id, now);
      return;
    }
  }
  if (app.screen === 'play') {
    if (p.x >= PANEL.leftX && p.x <= PANEL.leftX + PANEL.w) accuse(PANEL.leftX, p.x, p.y, now);
    else if (p.x >= PANEL.rightX && p.x <= PANEL.rightX + PANEL.w) accuse(PANEL.rightX, p.x, p.y, now);
  }
});
canvas.addEventListener('pointerup', () => { if (!keys.has('b')) app.blink = false; });
function handleButton(id, now) {
  if (id.startsWith('mode:')) { app.mode = id.slice(5); sfx.click(); }
  else if (id.startsWith('diff:')) { app.difficulty = id.slice(5); sfx.click(); }
  else if (id.startsWith('room:')) startRun(id.slice(5));
  else if (id === 'start') startMode();
  else if (id === 'stats') app.showStats = true;
  else if (id === 'closestats') app.showStats = false;
  else if (id === 'hint') doHint(now);
  else if (id === 'blink') app.blink = true;
  else if (id === 'mag') { app.magnifier = !app.magnifier; sfx.click(); }
  else if (id === 'next') nextRoom();
  else if (id === 'again') startRun(app.run.sceneId);
  else if (id === 'menu' || id === 'menu2') { app.screen = 'title'; app.finished = false; sfx.click(); }
}
const keys = new Set();
addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  keys.add(k);
  const now = performance.now();
  if (k === 'escape') { app.screen = 'title'; app.finished = false; }
  if (app.screen === 'title' && k >= '1' && k <= '6') app.mode = MODES[Number(k) - 1].id;
  if (app.screen !== 'play') return;
  const step = ev.shiftKey ? 1.2 : 3.2;
  if (k.startsWith('arrow')) {
    app.reticleOn = true;
    if (k === 'arrowleft') app.reticle.x = clamp(app.reticle.x - step, 2, 98);
    if (k === 'arrowright') app.reticle.x = clamp(app.reticle.x + step, 2, 98);
    if (k === 'arrowup') app.reticle.y = clamp(app.reticle.y - step, 2, 90);
    if (k === 'arrowdown') app.reticle.y = clamp(app.reticle.y + step, 2, 90);
    ev.preventDefault();
  }
  if (k === 'enter' || k === ' ') {
    app.reticleOn = true;
    accuse(PANEL.rightX, PANEL.rightX + app.reticle.x * SCALE,
      PANEL.y + 24 + app.reticle.y * SCALE, now);
    ev.preventDefault();
  }
  if (k === 'h') doHint(now);
  if (k === 'b') app.blink = true;
  if (k === 'm') app.magnifier = !app.magnifier;
});
addEventListener('keyup', (ev) => {
  keys.delete(ev.key.toLowerCase());
  if (ev.key.toLowerCase() === 'b') app.blink = false;
});

// ---------- staged screenshot states (frozen, deterministic) ----------
function stageShot() {
  if (SHOT === 'cover') {
    app.mode = 'classic'; app.difficulty = 'cat';
    startRun('living', 1);
    const now = 100000;
    // find the three most readable wrecks: fish, curtains, cake
    for (const prop of ['fishbowl', 'curtain', 'cake']) {
      const d = app.run.diffs.find((x) => x.prop === prop);
      if (d) accuse(PANEL.rightX, PANEL.rightX + d.x * SCALE, PANEL.y + 24 + d.y * SCALE, now);
    }
    app.run.combo = 3;
    app.popups = [{ x: PANEL.rightX + 74 * SCALE, y: PANEL.y + 24 + 47 * SCALE - 66, str: '+900', size: 44, color: CORAL, life: 1 }];
    app.particles = [];
    burst(PANEL.rightX + 50 * SCALE, PANEL.y + 24 + 24 * SCALE, 18);
    app.particles.forEach((p) => { p.life = 0.95; });
    app.lastLabel = 'A paw print in the birthday cake.';
  } else if (SHOT === 'blitz') {
    app.mode = 'blitz'; app.difficulty = 'cat';
    startRun('kitchen', 7);
    app.run.timeLeft = 47;
    const now = 200000;
    for (const prop of ['fishbowl', 'fruitbowl']) {
      const d = app.run.diffs.find((x) => x.prop === prop);
      if (d) accuse(PANEL.rightX, PANEL.rightX + d.x * SCALE, PANEL.y + 24 + d.y * SCALE, now);
    }
    app.run.combo = 2;
    doHint(performance.now());
    app.hintRing.at = performance.now() - 1050;
    app.popups = [{ x: 640, y: 104, str: 'COMBO ×2', size: 34, color: '#7209b7', life: 1 }];
    app.lastLabel = 'Oranges rolled to every corner.';
  } else if (SHOT === 'map') {
    app.mode = 'campaign';
    app.progress = { living: 3, kitchen: 3, garden: 2, library: 3, beach: 2, workshop: 1 };
    app.screen = 'map';
  } else if (SHOT === 'garden') {
    app.mode = 'zen'; app.difficulty = 'panther';
    startRun('garden', 3);
    const now = 300000;
    for (const prop of ['birdcage', 'kite']) {
      const d = app.run.diffs.find((x) => x.prop === prop);
      if (d) accuse(PANEL.rightX, PANEL.rightX + d.x * SCALE, PANEL.y + 24 + d.y * SCALE, now);
    }
    app.magnifier = true;
    app.mouse = { x: PANEL.rightX + 25 * SCALE, y: PANEL.y + 24 + 72 * SCALE };
    app.popups = [];
    app.lastLabel = 'Zen garden: no timer, no penalties, one escaped budgie.';
  }
}
if (SHOT) stageShot();

// ---------- main loop ----------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  buttons.length = 0;
  backdrop();
  if (app.screen === 'title') drawTitle(now);
  else if (app.screen === 'map') drawMap();
  else if (app.screen === 'play') {
    if (!SHOT && app.run && !app.finished && blitzTick(app.run, dt)) {
      app.lastLabel = `Time! ${app.run.roomsCleared} rooms cleared, score ${app.run.score}.`;
      app.finished = true;
      sfx.meow();
    }
    drawPlay(now);
  }
  if (!SHOT) {
    app.shake = Math.max(0, app.shake - dt * 14);
    for (const p of app.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.rot += 0.08; p.life -= dt * 0.9; }
    app.particles = app.particles.filter((p) => p.life > 0);
    for (const p of app.popups) { p.y -= dt * 42; p.life -= dt * 0.75; }
    app.popups = app.popups.filter((p) => p.life > 0);
    if (app.hintRing && now - app.hintRing.at > 1500) app.hintRing = null;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
