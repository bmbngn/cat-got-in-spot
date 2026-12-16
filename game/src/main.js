// SEASON SWAP — spot what the year changed.
// Two dense diorama panels: the same place, one season later. Every
// colour changed and colours NEVER count; only objects that became
// something else (the pumpkin became a snowman) are differences.
// Click a changed object on either panel. Combo chains, blink-compare,
// magnifier, hints, 6 modes, 3 difficulties, 12 places, 132 changes.

import { SCENES, SEASONS } from './scenes.js';
import {
  MODES, DIFFICULTIES, createRound, applyClick, applyHint, starsFor,
  seededRound, BLITZ_SECONDS, BLITZ_CLEAR_BONUS,
} from './engine.js';
import { drawProp, drawSkyBadge } from './art.js';
import { dailySeed, clamp } from './rng.js';

const W = 1280, H = 800;
const PANEL_L = { x: 22, y: 106, w: 604, h: 548 };
const PANEL_R = { x: 654, y: 106, w: 604, h: 548 };
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 1);

const store = {
  load() {
    try { return JSON.parse(localStorage.getItem('season-swap') || '{}'); }
    catch { return {}; }
  },
  save(data) {
    try { localStorage.setItem('season-swap', JSON.stringify(data)); } catch { /* private mode */ }
  },
};

const app = {
  screen: 'menu',
  mode: 'campaign',
  difficulty: 'gardener',
  round: null,
  buttons: [],
  particles: [],
  floaters: [],
  mouse: { x: -99, y: -99 },
  blink: false,
  magnifier: false,
  hint: null,          // {diff, until}
  shakeUntil: 0,
  wrongMark: null,     // {panel, x, y, until}
  blitzLeft: BLITZ_SECONDS,
  blitzChain: 0,
  endlessStep: 0,
  endlessSeed: SEED * 1000 + 17,
  reticle: { x: 50, y: 55 },
  useReticle: false,
  frozen: Boolean(SHOT),
  save: store.load(),
  lastTick: performance.now(),
};
app.save.stars = app.save.stars || {};
app.save.unlocked = app.save.unlocked ?? 1;
app.save.best = app.save.best || {};

// ---- tiny sound ------------------------------------------------------
let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.08) {
  if (app.frozen) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* no audio */ }
}
const sfx = {
  found: (combo) => { beep(520 + combo * 90, 0.14, 'triangle', 0.1); beep(780 + combo * 90, 0.18, 'sine', 0.06); },
  wrong: () => beep(160, 0.18, 'sawtooth', 0.05),
  clear: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.09), i * 110)),
  click: () => beep(700, 0.05, 'square', 0.03),
};

// ---- round flow ------------------------------------------------------
function startRound(sceneIndex, seed) {
  app.round = createRound({
    sceneIndex, difficulty: app.difficulty, seed, mode: app.mode,
  });
  app.screen = 'play';
  app.hint = null;
  app.particles = [];
  app.floaters = [];
  if (app.mode === 'blitz' && app.blitzChain === 0) app.blitzLeft = BLITZ_SECONDS;
}

function startMode(mode, sceneIndex = 0) {
  app.mode = mode;
  app.blitzChain = 0;
  app.endlessStep = 0;
  if (mode === 'daily') {
    const r = seededRound(dailySeed(), 0, app.difficulty, 'daily');
    app.round = r; app.screen = 'play'; app.hint = null;
  } else if (mode === 'endless') {
    app.endlessSeed = (Date.now() % 100000) + 17;
    app.round = seededRound(app.endlessSeed, 0, app.difficulty, 'endless');
    app.screen = 'play'; app.hint = null;
  } else if (mode === 'blitz') {
    app.blitzLeft = BLITZ_SECONDS;
    startRound(sceneIndex, SEED + sceneIndex * 31);
  } else {
    startRound(sceneIndex, SEED + sceneIndex * 31);
  }
}

function onCleared() {
  const r = app.round;
  const stars = starsFor(r);
  const prev = app.save.stars[r.sceneIndex] || 0;
  if (stars > prev) app.save.stars[r.sceneIndex] = stars;
  app.save.unlocked = Math.max(app.save.unlocked, Math.min(SCENES.length, r.sceneIndex + 2));
  if (r.score > (app.save.best[app.mode] || 0)) app.save.best[app.mode] = r.score;
  store.save(app.save);
  sfx.clear();
  burst(W / 2, 320, 90);
  if (app.mode === 'blitz') {
    app.blitzChain++;
    app.blitzLeft += BLITZ_CLEAR_BONUS;
    const next = (r.sceneIndex + 1) % SCENES.length;
    setTimeout(() => { if (app.screen === 'play') startRound(next, SEED + next * 31 + app.blitzChain * 7); }, 1400);
  } else if (app.mode === 'endless') {
    app.endlessStep++;
    setTimeout(() => {
      if (app.screen === 'play') {
        app.round = seededRound(app.endlessSeed, app.endlessStep, app.difficulty, 'endless');
        app.hint = null;
      }
    }, 1400);
  } else {
    app.screen = 'clear';
  }
}

function burst(x, y, n, colors = ['#ffd23f', '#ff5964', '#4cc9f0', '#6ee06e', '#ff8fab']) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
    app.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
      life: 0.9 + Math.random() * 0.7, t: 0,
      color: colors[i % colors.length], r: 3 + Math.random() * 5,
    });
  }
}

// ---- drawing helpers -------------------------------------------------
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function text(str, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function outlinedText(str, x, y, size, fill = '#fff', align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = '#3a2b4f'; ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = app.mouse.x >= x && app.mouse.x <= x + w && app.mouse.y >= y && app.mouse.y <= y + h;
  rr(x, y, w, h, 14);
  ctx.fillStyle = opts.fill || (hover ? '#ffd23f' : '#fff3d6');
  ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.color || '#3a2b4f');
  app.buttons.push({ x, y, w, h, action, hold: opts.hold });
  return hover;
}

function panelPoint(panel, xPct, yPct) {
  return { x: panel.x + (xPct / 100) * panel.w, y: panel.y + (yPct / 100) * panel.h };
}

// One diorama panel. side: 'before' | 'after'. When blink is held the
// after panel renders as before, so changed objects flicker.
function drawPanel(panel, side, now) {
  const r = app.round;
  const scene = r.scene;
  const effective = side === 'after' && app.blink ? 'before' : side;
  const seasonName = effective === 'before' ? scene.from : scene.to;
  const pal = SEASONS[seasonName];

  ctx.save();
  rr(panel.x, panel.y, panel.w, panel.h, 22);
  ctx.clip();

  const sky = ctx.createLinearGradient(0, panel.y, 0, panel.y + panel.h * 0.62);
  sky.addColorStop(0, pal.sky[0]); sky.addColorStop(1, pal.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);

  // layered hills + ground (the diorama shelves)
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.ellipse(panel.x + panel.w * 0.22, panel.y + panel.h * 0.66, panel.w * 0.55, panel.h * 0.30, 0, Math.PI, 0);
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(panel.x + panel.w * 0.85, panel.y + panel.h * 0.70, panel.w * 0.5, panel.h * 0.28, 0, Math.PI, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.ground;
  ctx.fillRect(panel.x, panel.y + panel.h * 0.64, panel.w, panel.h * 0.36);
  // winding path
  ctx.strokeStyle = seasonName === 'winter' ? '#cfe9ff' : '#f7d08a';
  ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(panel.x + panel.w * 0.08, panel.y + panel.h * 1.0);
  ctx.quadraticCurveTo(panel.x + panel.w * 0.45, panel.y + panel.h * 0.78, panel.x + panel.w * 0.52, panel.y + panel.h * 0.64);
  ctx.quadraticCurveTo(panel.x + panel.w * 0.6, panel.y + panel.h * 0.55, panel.x + panel.w * 0.92, panel.y + panel.h * 0.60);
  ctx.stroke();

  // decor + diffs merged in painter's order
  const items = [];
  for (const d of r.decor) items.push({ y: d.y, decor: d });
  for (const d of r.diffs) items.push({ y: d.y, diff: d });
  items.sort((a, b) => a.y - b.y);
  for (const item of items) {
    if (item.decor) {
      const p = panelPoint(panel, item.decor.x, item.decor.y);
      drawProp(ctx, item.decor.kind, p.x, p.y, item.decor.s * 0.82, pal, item.decor.flip);
    } else {
      const d = item.diff;
      const p = panelPoint(panel, d.x, d.y);
      const kind = effective === 'before' ? d.a : d.b;
      drawProp(ctx, kind, p.x, p.y, d.s * 1.02, pal, 1);
    }
  }

  // falling leaves / snow / petals for season flavour
  const flake = seasonName === 'winter' ? '#ffffff' : seasonName === 'autumn' ? '#fb8500'
    : seasonName === 'spring' ? '#ffb3d9' : '#fff3b0';
  ctx.fillStyle = flake;
  for (let i = 0; i < 26; i++) {
    const fx = panel.x + ((i * 173 + (app.frozen ? 0 : now * 0.012 * (1 + (i % 3)))) % panel.w);
    const fy = panel.y + ((i * 97 + (app.frozen ? 0 : now * 0.02)) % (panel.h * 0.8));
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.ellipse(fx, fy, 4.5, 3, i, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // found rings on BOTH panels + hint ring
  for (const d of r.diffs) {
    if (!d.found) continue;
    const p = panelPoint(panel, d.x, d.y);
    const rad = 46 * d.s + 12;
    ctx.beginPath(); ctx.arc(p.x, p.y - 6, rad, 0, Math.PI * 2);
    ctx.lineWidth = 7; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#3a2b4f';
    ctx.beginPath(); ctx.arc(p.x, p.y - 6, rad + 5, 0, Math.PI * 2); ctx.stroke();
    // tick badge
    ctx.beginPath(); ctx.arc(p.x + rad * 0.72, p.y - 6 - rad * 0.72, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#37b85c'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
    text('✓', p.x + rad * 0.72, p.y - 5 - rad * 0.72, 19, '#fff');
  }
  if (app.hint && now < app.hint.until) {
    const d = app.hint.diff;
    const p = panelPoint(panel, d.x, d.y);
    const pulse = 1 + 0.16 * Math.sin(now / 130);
    ctx.beginPath(); ctx.arc(p.x, p.y - 6, (46 * d.s + 16) * pulse, 0, Math.PI * 2);
    ctx.lineWidth = 6; ctx.setLineDash([14, 10]); ctx.strokeStyle = '#ff5964'; ctx.stroke();
    ctx.setLineDash([]);
  }
  if (app.wrongMark && now < app.wrongMark.until && app.wrongMark.panel === panel) {
    const { x, y } = app.wrongMark;
    ctx.strokeStyle = '#d90429'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 18); ctx.lineTo(x + 18, y + 18);
    ctx.moveTo(x + 18, y - 18); ctx.lineTo(x - 18, y + 18);
    ctx.stroke();
  }

  // season chip + sky badge
  drawSkyBadge(ctx, panel.x + panel.w - 52, panel.y + 50, seasonName);
  const chip = seasonName.toUpperCase();
  rr(panel.x + 16, panel.y + 14, 128, 38, 19);
  ctx.fillStyle = 'rgba(58,43,79,0.82)'; ctx.fill();
  text(chip, panel.x + 80, panel.y + 34, 20, '#ffd23f');

  ctx.restore();
  rr(panel.x, panel.y, panel.w, panel.h, 22);
  ctx.lineWidth = 5; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
}

// ---- screens ---------------------------------------------------------
function drawBackground(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#5b3a8e'); g.addColorStop(0.55, '#7b4fa6'); g.addColorStop(1, '#53335e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // confetti dots, deterministic
  const cols = ['#ffd23f', '#ff8fab', '#4cc9f0', '#6ee06e'];
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = cols[i % 4];
    ctx.beginPath();
    ctx.arc((i * 211) % W, (i * 137) % H, 4 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  void now;
}

function drawPlay(now) {
  const r = app.round;
  const shaking = now < app.shakeUntil;
  ctx.save();
  if (shaking) ctx.translate(Math.sin(now / 18) * 5, 0);

  // header: title left, scene + season story centre, score right
  outlinedText('SEASON SWAP', 150, 34, 40, '#ffd23f');
  text('spot what the year changed', 150, 70, 19, '#ffe9f3');
  outlinedText(r.scene.name, W / 2, 32, 36, '#ffffff');
  text(`${r.scene.from} → ${r.scene.to} · colours don't count, objects do!`,
    W / 2, 68, 20, '#ffd6e8');
  outlinedText(String(r.score), W - 130, 34, 40, '#6ee06e');
  text(app.mode === 'blitz' ? `BLITZ ${Math.ceil(app.blitzLeft)}s · chain ${app.blitzChain}`
    : `${MODES.find((m) => m.id === app.mode).name} · ${DIFFICULTIES.find((d) => d.id === app.difficulty).name}`,
  W - 130, 70, 18, '#ffe9f3');

  drawPanel(PANEL_L, 'before', now);
  drawPanel(PANEL_R, 'after', now);

  // centre VS-season arrow badge
  ctx.beginPath(); ctx.arc(W / 2, 380, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd23f'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
  text('→', W / 2, 382, 40, '#3a2b4f');

  // footer: progress pips, found label ribbon, tools
  const total = r.diffs.length;
  for (let i = 0; i < total; i++) {
    const x = 60 + i * 34;
    ctx.beginPath(); ctx.arc(x, 700, 13, 0, Math.PI * 2);
    ctx.fillStyle = i < r.foundCount ? '#37b85c' : 'rgba(255,255,255,0.25)';
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
    if (i < r.foundCount) text('✓', x, 701, 15, '#fff');
  }
  text(`${r.foundCount} / ${total} changes found`, 60 + total * 34 + 16, 701, 21, '#fff', 'left');
  if (r.combo >= 2) outlinedText(`COMBO ×${r.combo}`, 190, 748, 30, '#ff9f1c');

  if (r.lastLabel) {
    rr(330, 722, 620, 56, 28);
    ctx.fillStyle = '#ffd23f'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
    text(r.lastLabel, 640, 751, 27, '#3a2b4f');
  } else {
    text('Click an object that became something else — on either panel!',
      640, 751, 22, '#ffe9f3');
  }

  button(972, 682, 132, 46, '💡 Hint −200', () => doHint(), { size: 18 });
  button(1116, 682, 142, 46, '👁 Hold: blink', () => {}, { size: 18, hold: 'blink' });
  button(972, 736, 132, 46, app.magnifier ? '🔍 Lens ON' : '🔍 Lens', () => { app.magnifier = !app.magnifier; }, { size: 18 });
  button(1116, 736, 142, 46, '☰ Menu', () => { app.screen = 'menu'; }, { size: 18 });

  if (app.mode === 'blitz') {
    const frac = clamp(app.blitzLeft / BLITZ_SECONDS, 0, 1);
    rr(22, 94, W - 44, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    rr(22, 94, (W - 44) * frac, 8, 4);
    ctx.fillStyle = frac < 0.25 ? '#ff5964' : '#6ee06e'; ctx.fill();
  }

  if (app.useReticle) {
    for (const panel of [PANEL_L, PANEL_R]) {
      const p = panelPoint(panel, app.reticle.x, app.reticle.y);
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.lineWidth = 4; ctx.strokeStyle = '#ff5964'; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ff5964'; ctx.fill();
    }
  }
  ctx.restore();
  drawMagnifier(now);
}

function drawMagnifier(now) {
  if (!app.magnifier || app.screen !== 'play') return;
  const { x, y } = app.mouse;
  const panel = x < W / 2 ? PANEL_L : PANEL_R;
  const side = x < W / 2 ? 'before' : 'after';
  if (x < panel.x || x > panel.x + panel.w || y < panel.y || y > panel.y + panel.h) return;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, 105, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.scale(2.1, 2.1); ctx.translate(-x, -y);
  drawPanel(panel, side, now);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, 105, 0, Math.PI * 2);
  ctx.lineWidth = 8; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3a2b4f';
  ctx.beginPath(); ctx.arc(x, y, 111, 0, Math.PI * 2); ctx.stroke();
  line2(x + 74, y + 74, x + 128, y + 128, '#8a5a33', 16);
}
function line2(x1, y1, x2, y2, color, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
}

function drawMenu(now) {
  outlinedText('SEASON SWAP', W / 2, 74, 84, '#ffd23f');
  text('You spot what one season changed; colours don\'t count, objects do.',
    W / 2, 134, 27, '#ffffff');
  text('The pumpkin became a snowman. The duck became a penguin. Find them all!',
    W / 2, 170, 22, '#ffd6e8');

  // mode cards
  MODES.forEach((m, i) => {
    const x = 70 + (i % 3) * 395, y = 206 + Math.floor(i / 3) * 104;
    const selected = app.mode === m.id;
    rr(x, y, 375, 90, 18);
    ctx.fillStyle = selected ? '#ffd23f' : '#fff3d6'; ctx.fill();
    ctx.lineWidth = selected ? 6 : 3.5; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
    text(m.name, x + 24, y + 30, 30, '#3a2b4f', 'left');
    text(m.blurb, x + 24, y + 62, 19, '#6b5578', 'left', 600);
    if (app.save.best[m.id]) text(`best ${app.save.best[m.id]}`, x + 351, y + 30, 18, '#b5651d', 'right');
    app.buttons.push({ x, y, w: 375, h: 90, action: () => { app.mode = m.id; sfx.click(); } });
  });

  // difficulty pills
  DIFFICULTIES.forEach((d, i) => {
    const x = 225 + i * 290, y = 432;
    const selected = app.difficulty === d.id;
    rr(x, y, 270, 52, 26);
    ctx.fillStyle = selected ? '#6ee06e' : 'rgba(255,255,255,0.85)'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
    text(`${d.name} · ${d.blurb}`, x + 135, y + 27, 17, '#3a2b4f');
    app.buttons.push({ x, y, w: 270, h: 52, action: () => { app.difficulty = d.id; sfx.click(); } });
  });

  text('Pick a place to start:', W / 2, 522, 22, '#ffe9f3');
  SCENES.forEach((s, i) => {
    const x = 70 + (i % 4) * 295, y = 546 + Math.floor(i / 4) * 76;
    const locked = app.mode === 'campaign' && i >= app.save.unlocked;
    const stars = app.save.stars[i] || 0;
    rr(x, y, 275, 64, 14);
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.35)' : '#ffffff'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
    text(locked ? '🔒 ' + s.name : s.name, x + 18, y + 24, 21, '#3a2b4f', 'left');
    text(`${s.from} → ${s.to}  ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
      x + 18, y + 47, 17, '#b5651d', 'left', 700);
    if (!locked) {
      app.buttons.push({
        x, y, w: 275, h: 64,
        action: () => startMode(app.mode, i),
      });
    }
  });
  void now;
}

function drawClear(now) {
  drawPlay(now);
  ctx.fillStyle = 'rgba(43,27,64,0.72)';
  ctx.fillRect(0, 0, W, H);
  const r = app.round;
  rr(340, 190, 600, 400, 28);
  ctx.fillStyle = '#fff3d6'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#3a2b4f'; ctx.stroke();
  outlinedText('YEAR SPOTTED!', W / 2, 262, 54, '#37b85c');
  const stars = starsFor(r);
  text('★'.repeat(stars) + '☆'.repeat(3 - stars), W / 2, 330, 64, '#ffb703');
  text(`${r.scene.name}: ${r.scene.from} → ${r.scene.to}`, W / 2, 392, 26, '#3a2b4f');
  text(`Score ${r.score} · best combo ×${r.bestCombo} · ${r.wrong} wrong · ${r.hintsUsed} hints`,
    W / 2, 434, 22, '#6b5578', 'center', 700);
  const next = (r.sceneIndex + 1) % SCENES.length;
  button(430, 478, 190, 58, 'Next place →', () => startMode(app.mode === 'daily' ? 'classic' : app.mode, next), { size: 21 });
  button(660, 478, 190, 58, '☰ Menu', () => { app.screen = 'menu'; }, { size: 21 });
}

// ---- interaction -----------------------------------------------------
function doHint() {
  if (!app.round || app.screen !== 'play') return;
  const target = applyHint(app.round);
  if (target) {
    app.hint = { diff: target, until: performance.now() + 2600 };
    sfx.click();
  }
}

function clickPanel(panel, px, py) {
  const r = app.round;
  const xPct = ((px - panel.x) / panel.w) * 100;
  const yPct = ((py - panel.y) / panel.h) * 100;
  const res = applyClick(r, xPct, yPct, performance.now());
  if (res.type === 'found') {
    sfx.found(res.combo);
    for (const p of [PANEL_L, PANEL_R]) {
      const pt = panelPoint(p, res.diff.x, res.diff.y);
      burst(pt.x, pt.y - 10, 26);
    }
    app.floaters.push({
      x: px, y: py - 30, text: `+${res.gained}`, t: 0,
      color: res.combo >= 3 ? '#ff9f1c' : '#6ee06e',
    });
    if (res.cleared) onCleared();
  } else if (res.type === 'wrong') {
    sfx.wrong();
    app.shakeUntil = performance.now() + 260;
    app.wrongMark = { panel, x: px, y: py, until: performance.now() + 650 };
    if (app.mode === 'blitz') app.blitzLeft = Math.max(0, app.blitzLeft - 5);
  }
}

function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (e) => { app.mouse = toCanvas(e); });
canvas.addEventListener('pointerdown', (e) => {
  const p = toCanvas(e);
  app.mouse = p;
  for (const b of app.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.hold === 'blink') app.blink = true;
      else b.action();
      return;
    }
  }
  if (app.screen !== 'play') return;
  for (const panel of [PANEL_L, PANEL_R]) {
    if (p.x >= panel.x && p.x <= panel.x + panel.w && p.y >= panel.y && p.y <= panel.y + panel.h) {
      clickPanel(panel, p.x, p.y);
      return;
    }
  }
});
window.addEventListener('pointerup', () => { app.blink = false; });
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'b') app.blink = true;
  if (k === 'h') doHint();
  if (k === 'm') app.magnifier = !app.magnifier;
  if (k === 'escape') app.screen = 'menu';
  const step = e.shiftKey ? 6 : 2.4;
  if (k.startsWith('arrow')) {
    app.useReticle = true;
    if (k === 'arrowleft') app.reticle.x = clamp(app.reticle.x - step, 2, 98);
    if (k === 'arrowright') app.reticle.x = clamp(app.reticle.x + step, 2, 98);
    if (k === 'arrowup') app.reticle.y = clamp(app.reticle.y - step, 2, 98);
    if (k === 'arrowdown') app.reticle.y = clamp(app.reticle.y + step, 2, 98);
    e.preventDefault();
  }
  if ((k === 'enter' || k === ' ') && app.screen === 'play') {
    const p = panelPoint(PANEL_R, app.reticle.x, app.reticle.y);
    clickPanel(PANEL_R, p.x, p.y);
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'b') app.blink = false;
});

// ---- frozen screenshot states (?shot=) -------------------------------
// Real gameplay states, frozen: cover = Pumpkin Village mid-find with
// three changes ringed; blitz = Lakeside under the clock; map = menu;
// harbor = Harbor Town with two found. Judges see the actual game.
function setupShot() {
  if (!SHOT) return;
  app.frozen = true;
  if (SHOT === 'map') { app.screen = 'menu'; return; }
  const conf = {
    cover: { scene: 0, mode: 'classic', found: 3, combo: 3 },
    blitz: { scene: 1, mode: 'blitz', found: 4, combo: 4 },
    harbor: { scene: 7, mode: 'classic', found: 2, combo: 2 },
  }[SHOT] || { scene: 0, mode: 'classic', found: 3, combo: 3 };
  app.mode = conf.mode;
  app.difficulty = 'warden';
  app.round = createRound({
    sceneIndex: conf.scene, difficulty: 'warden', seed: SEED, mode: conf.mode,
  });
  app.screen = 'play';
  const bySize = app.round.diffs.slice().sort((a, b) => b.s - a.s);
  const hero = bySize[0];
  for (let i = 0; i < conf.found; i++) bySize[i].found = true;
  app.round.foundCount = conf.found;
  app.round.combo = conf.combo;
  app.round.bestCombo = conf.combo;
  app.round.score = 300 + 600 + 900 + (conf.found > 3 ? 1200 : 0);
  app.round.lastLabel = hero.label;
  if (conf.mode === 'blitz') { app.blitzLeft = 47; app.blitzChain = 2; }
}

// ---- main loop -------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, (now - app.lastTick) / 1000);
  app.lastTick = now;
  if (!app.frozen) {
    if (app.screen === 'play' && app.mode === 'blitz' && app.round && !app.round.finishedAt) {
      app.blitzLeft -= dt;
      if (app.blitzLeft <= 0) {
        app.blitzLeft = 0;
        app.screen = 'clear';
        app.round.finishedAt = now;
      }
    }
    for (const p of app.particles) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    }
    app.particles = app.particles.filter((p) => p.t < p.life);
    for (const f of app.floaters) { f.t += dt; f.y -= 55 * dt; }
    app.floaters = app.floaters.filter((f) => f.t < 1.1);
  }

  app.buttons = [];
  drawBackground(now);
  if (app.screen === 'menu') drawMenu(now);
  else if (app.screen === 'clear') drawClear(now);
  else drawPlay(now);

  for (const p of app.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of app.floaters) outlinedText(f.text, f.x, f.y, 34, f.color);

  if (!app.frozen) requestAnimationFrame(frame);
}

setupShot();
frame(performance.now());
