// Procedural canvas art for CAT GOT IN. No image assets, no network:
// every room, prop and the cat herself are drawn from primitives in
// panel space (100 x 92 units). The brief from the top-games research
// is baked in here: saturated colour, mid-bright light, near-black
// kept to thin outlines only, one big subject (the cat) centre frame,
// and a dense layered diorama behind her so the first screenshot
// reads in two seconds: neat room, wrecked room, guilty cat.

import { mulberry32, hashString } from './rng.js';

export const INK = '#53335e';
export const CORAL = '#ff4d6d';
export const TEAL = '#06d6a0';
export const GOLD = '#ffd60a';

export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
export function circ(c, x, y, r, fill, stroke) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 0.55; c.stroke(); }
}
export function ell(c, x, y, rx, ry, fill, stroke, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 0.55; c.stroke(); }
}
export function poly(c, pts, fill, stroke) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 0.55; c.lineJoin = 'round'; c.stroke(); }
}
export function line(c, x1, y1, x2, y2, color, w = 0.7) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
export function star(c, x, y, r, fill, rot = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.4; c.stroke();
}
export function pawPrint(c, x, y, s, color, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  ell(c, 0, s * 0.35, s * 0.62, s * 0.5, color);
  for (const [dx, dy] of [[-0.75, -0.35], [-0.28, -0.62], [0.28, -0.62], [0.75, -0.35]])
    ell(c, dx * s, dy * s, s * 0.24, s * 0.32, color);
  c.restore();
}
function cloud(c, x, y, s, fill = '#ffffff') {
  ell(c, x, y, 4.6 * s, 2.1 * s, fill);
  ell(c, x - 3 * s, y + 0.7 * s, 3 * s, 1.6 * s, fill);
  ell(c, x + 3.2 * s, y + 0.7 * s, 3.2 * s, 1.7 * s, fill);
}
function sun(c, x, y, r) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15,
      x + Math.cos(a) * r * 1.55, y + Math.sin(a) * r * 1.55, '#ffb703', 0.8);
  }
  circ(c, x, y, r, GOLD, INK);
  circ(c, x - r * 0.32, y - r * 0.1, r * 0.1, INK);
  circ(c, x + r * 0.32, y - r * 0.1, r * 0.1, INK);
  c.beginPath(); c.arc(x, y + r * 0.12, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
  c.strokeStyle = INK; c.lineWidth = 0.5; c.stroke();
}
function bunting(c, x1, x2, y, sag, colors) {
  c.beginPath(); c.moveTo(x1, y);
  c.quadraticCurveTo((x1 + x2) / 2, y + sag * 2, x2, y);
  c.strokeStyle = INK; c.lineWidth = 0.45; c.stroke();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const bx = x1 + (x2 - x1) * t;
    const by = y + sag * 2 * t * (1 - t) * 2 - sag * 0.0 + sag * 0.55;
    poly(c, [[bx - 2.4, by - 1.6], [bx + 2.4, by - 1.6], [bx, by + 2.6]],
      colors[i % colors.length], INK);
  }
}

// ---- backdrops: dense layered diorama behind the props ----
export function drawBackdrop(c, scene, wrecked) {
  const rng = mulberry32(hashString(scene.id));
  if (scene.kind === 'room') {
    c.fillStyle = scene.wall; c.fillRect(0, 0, 100, 92);
    // wallpaper: polka dots + stripes, two saturated tones
    for (let gx = 4; gx < 100; gx += 8)
      for (let gy = 4; gy < 64; gy += 8)
        circ(c, gx + ((gy / 8) % 2) * 4, gy, 1.15, 'rgba(255,255,255,0.35)');
    c.fillStyle = 'rgba(255,255,255,0.16)';
    for (let gx = 0; gx < 100; gx += 16) c.fillRect(gx, 0, 5, 66);
    // window with sky, sun, clouds (curtain prop draws over it)
    rr(c, 36, 6, 28, 34, 2); c.fillStyle = scene.sky; c.fill();
    c.strokeStyle = INK; c.lineWidth = 0.8; c.stroke();
    sun(c, 57, 14, 3.4); cloud(c, 44, 15, 0.8); cloud(c, 52, 30, 0.65);
    ell(c, 42, 39, 9, 3.4, '#7bc950'); ell(c, 59, 40, 8, 3, '#5aa843');
    line(c, 50, 6, 50, 40, INK, 0.7); line(c, 36, 23, 64, 23, INK, 0.7);
    rr(c, 34.5, 39.5, 31, 2.4, 1); c.fillStyle = '#fff3e2'; c.fill(); c.stroke();
    // wainscot + floorboards
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(0, 62, 100, 5);
    line(c, 0, 62, 100, 62, INK, 0.6);
    c.fillStyle = scene.floor; c.fillRect(0, 67, 100, 25);
    for (let i = 0; i < 7; i++) line(c, 0, 70.5 + i * 3.4, 100, 70.5 + i * 3.4, 'rgba(83,51,94,0.35)', 0.45);
    for (let i = 0; i < 26; i++)
      line(c, rng() * 100, 68 + rng() * 23, rng() * 100, 68 + rng() * 23, 'rgba(255,255,255,0.18)', 0.5);
    bunting(c, 2, 98, 2.5, 3.2, [CORAL, GOLD, TEAL, '#4cc9f0', '#f72585']);
  } else if (scene.kind === 'garden' || scene.kind === 'beach') {
    const g = c.createLinearGradient(0, 0, 0, 60);
    g.addColorStop(0, scene.sky); g.addColorStop(1, '#e0fbfc');
    c.fillStyle = g; c.fillRect(0, 0, 100, 92);
    sun(c, 86, 12, 5); cloud(c, 18, 12, 1.1); cloud(c, 52, 8, 0.85); cloud(c, 70, 22, 0.7);
    if (scene.kind === 'beach') {
      c.fillStyle = '#00b4d8'; c.fillRect(0, 34, 100, 18);
      for (let i = 0; i < 16; i++) {
        const wx = rng() * 100, wy = 37 + rng() * 13;
        c.beginPath(); c.arc(wx, wy, 2.6, Math.PI * 1.08, Math.PI * 1.92);
        c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.6; c.stroke();
      }
      c.fillStyle = scene.floor; c.fillRect(0, 52, 100, 40);
      ell(c, 50, 53, 56, 4.5, '#fff3b0');
      for (let i = 0; i < 40; i++) circ(c, rng() * 100, 56 + rng() * 34, 0.5, 'rgba(202,103,2,0.4)');
    } else {
      ell(c, 16, 58, 34, 13, '#74c69d'); ell(c, 84, 58, 34, 14, '#52b788');
      c.fillStyle = scene.floor; c.fillRect(0, 60, 100, 32);
      ell(c, 50, 61, 58, 5, '#95d5b2');
      for (let i = 0; i < 90; i++) {
        const gx = rng() * 100, gy = 63 + rng() * 28;
        line(c, gx, gy, gx + (rng() - 0.5) * 1.6, gy - 2 - rng() * 2,
          rng() > 0.5 ? '#2d6a4f' : '#40916c', 0.45);
      }
      for (let i = 0; i < 22; i++)
        circ(c, rng() * 100, 64 + rng() * 26, 0.75,
          [CORAL, GOLD, '#ffffff', '#f72585'][i % 4]);
    }
    bunting(c, 2, 98, 2.5, 3, [CORAL, GOLD, TEAL, '#4cc9f0']);
  } else { // market
    const g = c.createLinearGradient(0, 0, 0, 55);
    g.addColorStop(0, scene.sky); g.addColorStop(1, '#fef9ef');
    c.fillStyle = g; c.fillRect(0, 0, 100, 92);
    sun(c, 12, 11, 4.4); cloud(c, 78, 10, 0.9); cloud(c, 46, 16, 0.7);
    ell(c, 8, 46, 16, 9, '#f4a261'); ell(c, 94, 46, 15, 10, '#e76f51');
    c.fillStyle = '#e9c46a'; c.fillRect(0, 62, 100, 30);
    for (let i = 0; i < 5; i++) line(c, 0, 67 + i * 5.4, 100, 67 + i * 5.4, 'rgba(83,51,94,0.3)', 0.5);
    for (let i = 0; i < 30; i++) ell(c, rng() * 100, 64 + rng() * 27, 2.4, 1.1, 'rgba(255,255,255,0.35)');
    bunting(c, 2, 98, 3, 3.4, [CORAL, GOLD, TEAL, '#f72585', '#4cc9f0']);
  }
  if (wrecked) {
    // paw-print trail across the floor: she was here, everywhere
    const trail = [[14, 88], [26, 84], [38, 89], [62, 85], [74, 89], [86, 84]];
    trail.forEach(([x, y], i) =>
      pawPrint(c, x, y, 1.7, 'rgba(83,51,94,0.45)', (i % 2 ? 0.5 : -0.5)));
  }
}

// ---- the suspect: one big orange tabby, centre frame ----
// mode 'innocent': sitting pretty, halo, eyes closed.
// mode 'wrecked': same cat five minutes later — fish tail in mouth,
// yarn on one ear, feather on her head, guilty side-eye.
export function drawCat(c, x, y, s, mode, t = 0) {
  const fur = '#ff9f1c', furDark = '#e07b00', cream = '#fff3e2';
  c.save(); c.translate(x, y); c.scale(s, s);
  const bob = Math.sin(t * 2.2) * 0.12;
  // tail, big curl with stripes
  c.beginPath();
  c.moveTo(6.5, 6);
  c.bezierCurveTo(14, 7, 15.5, -2, 12.5, -7 + bob);
  c.strokeStyle = fur; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke();
  c.beginPath();
  c.moveTo(6.5, 6);
  c.bezierCurveTo(14, 7, 15.5, -2, 12.5, -7 + bob);
  c.strokeStyle = INK; c.lineWidth = 3.9; c.globalAlpha = 0.0; c.stroke();
  c.globalAlpha = 1;
  for (const [tx, ty] of [[13.6, 2.5], [14.2, -1.5], [13.2, -5]])
    line(c, tx - 1.4, ty, tx + 1.2, ty - 0.8, furDark, 1.1);
  // body: round, sitting
  ell(c, 0, 4.5, 7.6, 6.4, fur, INK);
  ell(c, 0, 6.4, 4.6, 4.4, cream);
  for (const sx of [-6.4, 6.4]) {
    line(c, sx, 1.5, sx * 0.82, 3.4, furDark, 1.2);
    line(c, sx, 4.6, sx * 0.85, 6.2, furDark, 1.2);
  }
  // front paws
  ell(c, -3.1, 10.2, 2.5, 1.7, fur, INK);
  ell(c, 3.1, 10.2, 2.5, 1.7, fur, INK);
  line(c, -3.1, 9.2, -3.1, 10.8, INK, 0.45);
  line(c, 3.1, 9.2, 3.1, 10.8, INK, 0.45);
  if (mode === 'wrecked') {
    // one paw raised, mid-swat, claws out
    c.beginPath(); c.moveTo(6.8, 2); c.quadraticCurveTo(11.5, -1, 12.6, -5.4);
    c.strokeStyle = fur; c.lineWidth = 3.1; c.lineCap = 'round'; c.stroke();
    circ(c, 12.8, -6, 2.1, fur, INK);
    for (const a of [-0.7, -0.25, 0.25])
      line(c, 12.8 + Math.sin(a) * 2, -7.6, 12.8 + Math.sin(a) * 3.1, -9.4, '#ffffff', 0.55);
  }
  // head
  const hy = -5.6 + bob;
  poly(c, [[-5.6, hy - 3.4], [-6.4, hy - 8.6], [-1.8, hy - 5.6]], fur, INK);
  poly(c, [[5.6, hy - 3.4], [6.4, hy - 8.6], [1.8, hy - 5.6]], fur, INK);
  poly(c, [[-5.2, hy - 4.6], [-5.7, hy - 7.6], [-2.8, hy - 5.4]], '#ffb3c6');
  poly(c, [[5.2, hy - 4.6], [5.7, hy - 7.6], [2.8, hy - 5.4]], '#ffb3c6');
  circ(c, 0, hy, 6.3, fur, INK);
  ell(c, 0, hy + 2.6, 3.9, 2.9, cream);
  for (const sx of [-2.6, 0, 2.6]) line(c, sx, hy - 6.1, sx, hy - 4.2, furDark, 1.1);
  for (const sx of [-5.9, 5.9]) {
    line(c, sx, hy - 0.6, sx * 0.8, hy + 0.4, furDark, 1);
    line(c, sx, hy + 1.6, sx * 0.82, hy + 2.4, furDark, 1);
  }
  // eyes
  if (mode === 'innocent') {
    for (const sx of [-2.7, 2.7]) {
      c.beginPath(); c.arc(sx, hy - 0.6, 1.35, Math.PI * 1.12, Math.PI * 1.88);
      c.strokeStyle = INK; c.lineWidth = 0.75; c.lineCap = 'round'; c.stroke();
    }
    ell(c, 0, hy - 10.6, 3.6, 1.05, null, GOLD);
    c.strokeStyle = GOLD; c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(0, hy - 10.6, 3.6, 1.05, 0, 0, Math.PI * 2); c.stroke();
  } else {
    for (const sx of [-2.7, 2.7]) {
      ell(c, sx, hy - 0.7, 1.5, 1.75, '#ffffff', INK);
      circ(c, sx + 0.75, hy - 0.5, 0.72, INK); // side-eye: looking away
      circ(c, sx + 0.95, hy - 0.85, 0.26, '#ffffff');
    }
    line(c, -4.2, hy - 3.4, -1.6, hy - 2.7, INK, 0.6); // guilty brows
    line(c, 4.2, hy - 3.4, 1.6, hy - 2.7, INK, 0.6);
  }
  // nose, mouth, whiskers
  poly(c, [[-0.85, hy + 1.7], [0.85, hy + 1.7], [0, hy + 2.6]], '#ff5d8f', INK);
  if (mode === 'wrecked') {
    // fish tail sticking out of her mouth: the smoking gun
    poly(c, [[0.4, hy + 3.1], [4.3, hy + 1.6], [4.0, hy + 5.0]], '#4cc9f0', INK);
    line(c, 1.2, hy + 3.2, 3, hy + 3.2, '#118ab2', 0.5);
    // yarn draped over one ear + a feather on her head
    c.beginPath(); c.arc(-6.1, hy - 6.4, 2.2, 0, Math.PI * 2);
    c.strokeStyle = CORAL; c.lineWidth = 0.8; c.stroke();
    c.beginPath(); c.moveTo(-6.1, hy - 4.2);
    c.quadraticCurveTo(-9.5, hy + 1, -7.6, hy + 6);
    c.stroke();
    ell(c, 3.4, hy - 6.8, 0.9, 2.6, '#ffffff', INK, 0.7);
    line(c, 2.4, hy - 4.8, 4.4, hy - 8.8, '#adb5bd', 0.45);
  } else {
    c.beginPath(); c.arc(-0.85, hy + 2.7, 0.85, 0.1 * Math.PI, 0.9 * Math.PI);
    c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
    c.beginPath(); c.arc(0.85, hy + 2.7, 0.85, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
  }
  for (const dir of [-1, 1])
    for (let i = 0; i < 3; i++)
      line(c, dir * 3.4, hy + 1.8 + i * 0.9, dir * 8.6, hy + 0.9 + i * 1.15,
        'rgba(83,51,94,0.65)', 0.42);
  // blush
  ell(c, -4.7, hy + 2.2, 1.25, 0.8, 'rgba(255,93,143,0.55)');
  ell(c, 4.7, hy + 2.2, 1.25, 0.8, 'rgba(255,93,143,0.55)');
  // collar with bell
  c.beginPath(); c.arc(0, hy + 4.4, 4.5, 0.25 * Math.PI, 0.75 * Math.PI);
  c.strokeStyle = '#4361ee'; c.lineWidth = 1.15; c.stroke();
  circ(c, 0, hy + 8.6, 1.05, GOLD, INK);
  c.restore();
}

// ---- props. state 0 = neat (left), state 1 = cat got to it (right).
// Each is drawn centred near (x, y) with overall size ~s units.
const P = {};
P.fishbowl = (c, x, y, s, st) => {
  ell(c, x, y + s * 0.52, s * 0.52, s * 0.14, 'rgba(83,51,94,0.25)');
  c.beginPath(); c.arc(x, y, s * 0.68, Math.PI * 0.08, Math.PI * 0.92, false);
  c.closePath();
  c.fillStyle = st ? 'rgba(173,232,244,0.55)' : '#48cae4'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  ell(c, x, y - s * 0.34, s * 0.62, s * 0.16, st ? '#caf0f8' : '#90e0ef', INK);
  if (!st) {
    // goldfish, alive and unsuspecting
    ell(c, x - s * 0.1, y + s * 0.1, s * 0.38, s * 0.24, '#ff8500', INK);
    poly(c, [[x + s * 0.2, y + s * 0.08], [x + s * 0.44, y - s * 0.12],
             [x + s * 0.44, y + s * 0.28]], '#ffb703', INK);
    circ(c, x - s * 0.24, y + s * 0.02, s * 0.055, INK);
    for (const [bx, by] of [[-0.34, -0.18], [-0.2, -0.3], [0.3, -0.05]])
      circ(c, x + bx * s, y + by * s, s * 0.07, 'rgba(255,255,255,0.8)');
    line(c, x - s * 0.3, y + s * 0.42, x - s * 0.18, y + s * 0.2, '#2d6a4f', 0.7);
    line(c, x + s * 0.28, y + s * 0.42, x + s * 0.36, y + s * 0.16, '#40916c', 0.7);
  } else {
    // empty bowl, one fin, splash marks, paw print on the glass
    poly(c, [[x, y + s * 0.34], [x + s * 0.3, y + s * 0.14], [x + s * 0.28, y + s * 0.44]], '#ffb703', INK);
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9])
      line(c, x + Math.sin(a) * s * 0.55, y - s * 0.34,
        x + Math.sin(a) * s * 0.78, y - s * 0.62, '#48cae4', 0.65);
    pawPrint(c, x - s * 0.22, y + s * 0.05, s * 0.22, 'rgba(255,255,255,0.85)', 0.4);
  }
};
P.plant = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); if (st) c.rotate(1.25);
  poly(c, [[-s * 0.34, s * 0.1], [s * 0.34, s * 0.1], [s * 0.26, s * 0.62], [-s * 0.26, s * 0.62]], '#e76f51', INK);
  rr(c, -s * 0.4, -s * 0.02, s * 0.8, s * 0.18, s * 0.06);
  c.fillStyle = '#f4a261'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  const leaf = (lx, ly, a, col) => {
    c.save(); c.translate(lx, ly); c.rotate(a);
    ell(c, 0, -s * 0.3, s * 0.13, s * 0.34, col, INK);
    c.restore();
  };
  leaf(0, 0, 0, '#2d6a4f'); leaf(-s * 0.2, s * 0.05, -0.7, '#40916c');
  leaf(s * 0.2, s * 0.05, 0.7, '#40916c'); leaf(-s * 0.34, s * 0.12, -1.25, '#74c69d');
  leaf(s * 0.34, s * 0.12, 1.25, '#74c69d');
  circ(c, 0, -s * 0.52, s * 0.11, CORAL, INK);
  c.restore();
  if (st) { // spilled soil + scattered leaves
    ell(c, x - s * 0.55, y + s * 0.62, s * 0.5, s * 0.16, '#7f5539');
    ell(c, x - s * 0.9, y + s * 0.5, s * 0.14, s * 0.3, '#40916c', INK, 1.1);
    ell(c, x + s * 0.75, y + s * 0.66, s * 0.14, s * 0.3, '#74c69d', INK, -1.2);
  }
};
P.curtain = (c, x, y, s, st) => {
  // two curtain panels over the window; wrecked = clawed ribbons
  line(c, x - s * 1.05, y - s * 0.95, x + s * 1.05, y - s * 0.95, '#bc6c25', 1);
  circ(c, x - s * 1.1, y - s * 0.95, s * 0.11, GOLD, INK);
  circ(c, x + s * 1.1, y - s * 0.95, s * 0.11, GOLD, INK);
  for (const dir of [-1, 1]) {
    const cx = x + dir * s * 0.92;
    if (!st) {
      c.beginPath();
      c.moveTo(cx - s * 0.42, y - s * 0.92);
      c.quadraticCurveTo(cx - s * 0.1, y, cx - s * 0.3, y + s * 0.95);
      c.lineTo(cx + s * 0.38, y + s * 0.95);
      c.quadraticCurveTo(cx + s * 0.14, y, cx + s * 0.42, y - s * 0.92);
      c.closePath(); c.fillStyle = CORAL; c.fill();
      c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
      for (let i = -1; i <= 1; i++)
        line(c, cx + i * s * 0.17, y - s * 0.85, cx + i * s * 0.15, y + s * 0.88, '#d90452', 0.55);
      circ(c, cx, y + s * 0.3, s * 0.1, GOLD, INK);
    } else {
      for (let i = 0; i < 5; i++) {
        const rx = cx - s * 0.32 + i * s * 0.16;
        const len = s * (0.55 + ((i * 37) % 10) / 14);
        c.beginPath(); c.moveTo(rx, y - s * 0.92);
        c.quadraticCurveTo(rx + s * 0.14, y - s * 0.92 + len * 0.6, rx - s * 0.04, y - s * 0.92 + len);
        c.lineTo(rx + s * 0.13, y - s * 0.92 + len * 0.94);
        c.quadraticCurveTo(rx + s * 0.2, y - s * 0.4, rx + s * 0.14, y - s * 0.92);
        c.closePath(); c.fillStyle = i % 2 ? CORAL : '#ff758f'; c.fill();
        c.strokeStyle = INK; c.lineWidth = 0.45; c.stroke();
      }
      pawPrint(c, cx, y + s * 0.75, s * 0.2, 'rgba(83,51,94,0.5)', dir * 0.4);
    }
  }
};
P.cake = (c, x, y, s, st) => {
  ell(c, x, y + s * 0.58, s * 0.72, s * 0.16, '#ffffff', INK);
  rr(c, x - s * 0.58, y + s * 0.05, s * 1.16, s * 0.5, s * 0.08);
  c.fillStyle = '#ff8fab'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  rr(c, x - s * 0.44, y - s * 0.38, s * 0.88, s * 0.46, s * 0.08);
  c.fillStyle = '#ffc2d1'; c.fill(); c.stroke();
  for (let i = 0; i < 6; i++)
    circ(c, x - s * 0.48 + i * s * 0.19, y + s * 0.08, s * 0.09, '#ffffff');
  for (const dx of [-0.3, 0, 0.3]) {
    circ(c, x + dx * s, y - s * 0.46, s * 0.13, '#d90429', INK);
    line(c, x + dx * s, y - s * 0.56, x + dx * s + s * 0.08, y - s * 0.72, '#2d6a4f', 0.5);
  }
  if (st) {
    pawPrint(c, x + s * 0.12, y - s * 0.16, s * 0.34, '#a4133c', 0.35);
    ell(c, x - s * 0.72, y + s * 0.62, s * 0.2, s * 0.1, '#ff8fab');
    ell(c, x + s * 0.78, y + s * 0.6, s * 0.16, s * 0.09, '#ffc2d1');
  }
};
P.yarn = (c, x, y, s, st) => {
  if (!st) {
    circ(c, x, y, s * 0.42, '#7209b7', INK);
    for (const a of [0.4, 1.1, 1.9, 2.7]) {
      c.beginPath(); c.ellipse(x, y, s * 0.42, s * 0.17, a, 0, Math.PI * 2);
      c.strokeStyle = '#b5179e'; c.lineWidth = 0.6; c.stroke();
    }
    line(c, x + s * 0.3, y + s * 0.3, x + s * 0.85, y + s * 0.55, '#7209b7', 0.7);
    line(c, x - s * 0.1, y - s * 0.4, x + s * 0.55, y - s * 0.95, '#adb5bd', 0.55);
    circ(c, x + s * 0.58, y - s * 0.98, s * 0.09, GOLD, INK);
  } else {
    circ(c, x - s * 0.45, y + s * 0.25, s * 0.3, '#7209b7', INK);
    c.beginPath(); c.ellipse(x - s * 0.45, y + s * 0.25, s * 0.3, s * 0.12, 0.8, 0, Math.PI * 2);
    c.strokeStyle = '#b5179e'; c.lineWidth = 0.6; c.stroke();
    // unravelled loops everywhere
    c.strokeStyle = '#7209b7'; c.lineWidth = 0.75; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - s * 0.2, y + s * 0.35);
    c.bezierCurveTo(x + s * 0.5, y - s * 0.7, x + s * 1.1, y + s * 0.6, x + s * 0.45, y + s * 0.55);
    c.bezierCurveTo(x - s * 0.1, y + s * 0.5, x + s * 0.2, y - s * 0.5, x + s * 0.95, y - s * 0.55);
    c.stroke();
    c.beginPath();
    c.moveTo(x - s * 0.6, y + s * 0.5);
    c.quadraticCurveTo(x, y + s * 0.95, x + s * 0.8, y + s * 0.7);
    c.stroke();
    line(c, x + s * 0.7, y - s * 0.8, x + s * 0.2, y - s * 0.2, '#adb5bd', 0.55);
  }
};
P.birdcage = (c, x, y, s, st) => {
  line(c, x, y - s * 1.05, x, y - s * 0.72, INK, 0.6);
  c.beginPath(); c.arc(x, y - s * 0.3, s * 0.55, Math.PI, 0);
  c.fillStyle = 'rgba(255,214,10,0.35)'; c.fill();
  rr(c, x - s * 0.55, y - s * 0.32, s * 1.1, s * 0.95, s * 0.06);
  c.fillStyle = 'rgba(255,214,10,0.3)'; c.fill();
  c.strokeStyle = '#bc6c25'; c.lineWidth = 0.65; c.stroke();
  for (let i = -2; i <= 2; i++)
    line(c, x + i * s * 0.22, y - s * 0.78 + Math.abs(i) * s * 0.09, x + i * s * 0.22, y + s * 0.6, '#bc6c25', 0.5);
  line(c, x - s * 0.55, y + s * 0.15, x + s * 0.55, y + s * 0.15, '#bc6c25', 0.7);
  ell(c, x, y + s * 0.72, s * 0.62, s * 0.13, '#e76f51', INK);
  if (!st) {
    ell(c, x, y - s * 0.02, s * 0.26, s * 0.32, '#4cc9f0', INK);
    circ(c, x + s * 0.1, y - s * 0.36, s * 0.2, '#4361ee', INK);
    poly(c, [[x + s * 0.28, y - s * 0.36], [x + s * 0.46, y - s * 0.3], [x + s * 0.28, y - s * 0.24]], '#ffb703', INK);
    circ(c, x + s * 0.16, y - s * 0.4, s * 0.05, '#ffffff');
    poly(c, [[x - s * 0.2, y + s * 0.2], [x - s * 0.42, y + s * 0.48], [x - s * 0.05, y + s * 0.34]], '#4361ee', INK);
  } else {
    // door swung open, feathers drifting, bird gone
    rr(c, x + s * 0.5, y - s * 0.25, s * 0.42, s * 0.55, s * 0.05);
    c.strokeStyle = '#bc6c25'; c.lineWidth = 0.6; c.stroke();
    for (const [fx, fy, a] of [[-0.3, 0.3, 0.6], [0.15, 0.48, -0.5], [0.75, -0.5, 0.9], [1.0, 0.1, 0.2]])
      ell(c, x + fx * s, y + fy * s, s * 0.09, s * 0.26, '#a2d2ff', INK, a);
    pawPrint(c, x - s * 0.25, y + s * 0.42, s * 0.2, 'rgba(83,51,94,0.55)', -0.3);
  }
};
P.vase = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); if (st) c.rotate(0.5);
  c.beginPath();
  c.moveTo(-s * 0.18, -s * 0.55); c.lineTo(s * 0.18, -s * 0.55);
  c.bezierCurveTo(s * 0.5, -s * 0.1, s * 0.42, s * 0.55, s * 0.2, s * 0.62);
  c.lineTo(-s * 0.2, s * 0.62);
  c.bezierCurveTo(-s * 0.42, s * 0.55, -s * 0.5, -s * 0.1, -s * 0.18, -s * 0.55);
  c.closePath(); c.fillStyle = '#06d6a0'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  line(c, -s * 0.34, s * 0.12, s * 0.34, s * 0.12, '#ffffff', 0.7);
  line(c, -s * 0.3, s * 0.34, s * 0.3, s * 0.34, GOLD, 0.7);
  for (const [dx, col] of [[-0.3, CORAL], [0, '#f72585'], [0.3, GOLD]]) {
    line(c, 0, -s * 0.5, dx * s, -s * 0.95, '#2d6a4f', 0.55);
    circ(c, dx * s, -s * 1.0, s * 0.16, col, INK);
    circ(c, dx * s, -s * 1.0, s * 0.07, '#ffffff');
  }
  c.restore();
  if (st) ell(c, x + s * 0.55, y + s * 0.68, s * 0.5, s * 0.13, 'rgba(72,202,228,0.8)');
};
P.mouse = (c, x, y, s, st) => {
  const mx = st ? x + s * 0.55 : x, my = st ? y - s * 0.3 : y;
  c.save(); c.translate(mx, my); if (st) c.rotate(2.6);
  ell(c, 0, 0, s * 0.42, s * 0.28, '#adb5bd', INK);
  circ(c, -s * 0.3, -s * 0.26, s * 0.17, '#adb5bd', INK);
  circ(c, -s * 0.3, -s * 0.26, s * 0.09, '#ffb3c6');
  circ(c, s * 0.34, -s * 0.05, s * 0.07, INK);
  poly(c, [[s * 0.4, s * 0.08], [s * 0.58, s * 0.16], [s * 0.38, s * 0.22]], '#ff8fab', INK);
  c.beginPath(); c.moveTo(-s * 0.42, s * 0.1);
  c.quadraticCurveTo(-s * 0.95, s * 0.3, -s * 0.85, -s * 0.35);
  c.strokeStyle = '#ff8fab'; c.lineWidth = 0.65; c.stroke();
  c.restore();
  if (st) pawPrint(c, x - s * 0.4, y + s * 0.3, s * 0.24, 'rgba(83,51,94,0.5)', 0.8);
};
P.picture = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); if (st) c.rotate(0.42);
  rr(c, -s * 0.62, -s * 0.5, s * 1.24, s * 1.0, s * 0.06);
  c.fillStyle = '#bc6c25'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  rr(c, -s * 0.48, -s * 0.37, s * 0.96, s * 0.74, s * 0.04);
  c.fillStyle = '#caf0f8'; c.fill();
  circ(c, s * 0.24, -s * 0.16, s * 0.15, GOLD, INK);
  poly(c, [[-s * 0.48, s * 0.37], [-s * 0.12, -s * 0.05], [s * 0.14, s * 0.37]], '#40916c', INK);
  poly(c, [[-s * 0.05, s * 0.37], [s * 0.26, s * 0.02], [s * 0.48, s * 0.37]], '#2d6a4f', INK);
  if (st) pawPrint(c, -s * 0.2, s * 0.05, s * 0.22, 'rgba(83,51,94,0.55)', 0.3);
  c.restore();
};
P.books = (c, x, y, s, st) => {
  const cols = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f15bb5'];
  if (!st) {
    cols.forEach((col, i) => {
      const bx = x - s * 0.62 + i * s * 0.21;
      rr(c, bx, y - s * 0.5 + (i % 3) * s * 0.05, s * 0.18, s * 1.0 - (i % 3) * s * 0.05, s * 0.03);
      c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.45; c.stroke();
      line(c, bx + s * 0.03, y - s * 0.3, bx + s * 0.15, y - s * 0.3, '#ffffff', 0.5);
    });
  } else {
    cols.forEach((col, i) => {
      c.save();
      c.translate(x - s * 0.7 + i * s * 0.28, y + s * 0.28 - (i % 2) * s * 0.22);
      c.rotate(-0.9 + i * 0.36);
      rr(c, -s * 0.1, -s * 0.5, s * 0.2, s * 1.0, s * 0.03);
      c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.45; c.stroke();
      c.restore();
    });
  }
  line(c, x - s * 0.85, y + s * 0.55, x + s * 0.85, y + s * 0.55, '#bc6c25', 0.9);
};
P.milkbowl = (c, x, y, s, st) => {
  c.beginPath();
  c.moveTo(x - s * 0.6, y - s * 0.1);
  c.quadraticCurveTo(x, y + s * 0.75, x + s * 0.6, y - s * 0.1);
  c.closePath(); c.fillStyle = '#4361ee'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  ell(c, x, y - s * 0.1, s * 0.6, s * 0.17, st ? '#4361ee' : '#ffffff', INK);
  if (!st) ell(c, x - s * 0.18, y - s * 0.14, s * 0.2, s * 0.07, '#e0fbfc');
  else {
    pawPrint(c, x + s * 0.85, y + s * 0.35, s * 0.26, 'rgba(255,255,255,0.9)', 0.7);
    pawPrint(c, x + s * 1.25, y + s * 0.05, s * 0.24, 'rgba(255,255,255,0.75)', 0.7);
    ell(c, x - s * 0.75, y + s * 0.3, s * 0.22, s * 0.09, 'rgba(255,255,255,0.85)');
  }
  pawPrint(c, x, y + s * 0.28, s * 0.2, '#ffffff');
};
P.cushion = (c, x, y, s, st) => {
  rr(c, x - s * 0.62, y - s * 0.45, s * 1.24, s * 0.9, s * 0.3);
  c.fillStyle = '#f72585'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  rr(c, x - s * 0.45, y - s * 0.3, s * 0.9, s * 0.6, s * 0.22);
  c.strokeStyle = '#ff8fab'; c.lineWidth = 0.6; c.stroke();
  circ(c, x, y, s * 0.11, GOLD, INK);
  if (st) {
    poly(c, [[x - s * 0.1, y - s * 0.4], [x + s * 0.35, y - s * 0.05], [x - s * 0.05, y + s * 0.2]], '#fff3e2', INK);
    for (const [fx, fy, a] of [[-0.8, -0.5, 0.7], [0.75, -0.65, -0.6], [0.9, 0.3, 1.2], [-0.7, 0.55, -1.1], [0.2, -0.85, 0.2]])
      ell(c, x + fx * s, y + fy * s, s * 0.1, s * 0.3, '#ffffff', INK, a);
  }
};
P.lamp = (c, x, y, s, st) => {
  line(c, x, y + s * 0.9, x, y - s * 0.25, INK, 0.8);
  ell(c, x, y + s * 0.95, s * 0.42, s * 0.13, '#4361ee', INK);
  c.save(); c.translate(x, y - s * 0.5); if (st) c.rotate(0.55);
  poly(c, [[-s * 0.55, s * 0.3], [-s * 0.34, -s * 0.45], [s * 0.34, -s * 0.45], [s * 0.55, s * 0.3]], GOLD, INK);
  ell(c, 0, s * 0.3, s * 0.55, s * 0.13, '#fff3b0', INK);
  c.restore();
  if (!st) for (const a of [-0.8, -0.4, 0, 0.4, 0.8])
    line(c, x + Math.sin(a) * s * 0.75, y - s * 0.15, x + Math.sin(a) * s * 1.05, y + s * 0.25, 'rgba(255,183,3,0.8)', 0.6);
  else pawPrint(c, x + s * 0.5, y + s * 0.75, s * 0.22, 'rgba(83,51,94,0.5)', 0.4);
};
P.clock = (c, x, y, s, st) => {
  circ(c, x, y, s * 0.58, '#ffffff', INK);
  circ(c, x, y, s * 0.66, null, '#bc6c25');
  c.strokeStyle = '#bc6c25'; c.lineWidth = 1.1;
  c.beginPath(); c.arc(x, y, s * 0.63, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, x + Math.cos(a) * s * 0.46, y + Math.sin(a) * s * 0.46,
      x + Math.cos(a) * s * 0.54, y + Math.sin(a) * s * 0.54, INK, 0.5);
  }
  const ha = st ? 4.2 : -1.1, ma = st ? 2.4 : 0.5;
  line(c, x, y, x + Math.cos(ha) * s * 0.32, y + Math.sin(ha) * s * 0.32, INK, 0.8);
  line(c, x, y, x + Math.cos(ma) * s * 0.46, y + Math.sin(ma) * s * 0.46, CORAL, 0.65);
  circ(c, x, y, s * 0.09, GOLD, INK);
  if (st) pawPrint(c, x + s * 0.3, y + s * 0.34, s * 0.2, 'rgba(83,51,94,0.55)', 0.5);
};
P.hat = (c, x, y, s, st) => {
  const hy = st ? y + s * 0.55 : y;
  c.save(); c.translate(x, hy); if (st) c.rotate(0.35);
  ell(c, 0, s * 0.18, s * 0.85, s * 0.24, '#f4d35e', INK);
  c.beginPath(); c.arc(0, s * 0.16, s * 0.48, Math.PI, 0); c.closePath();
  c.fillStyle = '#ffe66d'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  c.beginPath(); c.arc(0, s * 0.16, s * 0.48, Math.PI * 1.08, Math.PI * 1.92);
  c.strokeStyle = CORAL; c.lineWidth = s * 0.16; c.stroke();
  circ(c, s * 0.42, -s * 0.12, s * 0.13, CORAL, INK);
  c.restore();
  if (!st) line(c, x, y + s * 0.4, x, y + s * 0.95, '#bc6c25', 0.8);
  else pawPrint(c, x - s * 0.7, y + s * 0.8, s * 0.22, 'rgba(83,51,94,0.5)', -0.4);
};
P.teapot = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); if (st) c.rotate(-0.28);
  ell(c, 0, s * 0.12, s * 0.55, s * 0.44, '#9b5de5', INK);
  poly(c, [[-s * 0.48, -s * 0.05], [-s * 0.92, -s * 0.42], [-s * 0.78, s * 0.08]], '#9b5de5', INK);
  c.beginPath(); c.arc(s * 0.62, s * 0.05, s * 0.3, -1.2, 1.2);
  c.strokeStyle = '#9b5de5'; c.lineWidth = s * 0.16; c.stroke();
  ell(c, 0, -s * 0.34, s * 0.34, s * 0.13, '#c77dff', INK);
  circ(c, 0, -s * 0.48, s * 0.11, GOLD, INK);
  for (const dx of [-0.3, 0, 0.3]) circ(c, dx * s, s * 0.18, s * 0.09, '#ffffff');
  c.restore();
  if (st) {
    ell(c, x - s * 0.85, y + s * 0.55, s * 0.42, s * 0.12, 'rgba(188,108,37,0.75)');
    pawPrint(c, x + s * 0.7, y + s * 0.5, s * 0.2, 'rgba(83,51,94,0.5)', 0.6);
  } else {
    for (const dx of [-0.15, 0.15]) {
      c.beginPath(); c.moveTo(x + dx * s, y - s * 0.72);
      c.quadraticCurveTo(x + dx * s + s * 0.14, y - s * 0.95, x + dx * s, y - s * 1.15);
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 0.6; c.stroke();
    }
  }
};
P.fruitbowl = (c, x, y, s, st) => {
  c.beginPath();
  c.moveTo(x - s * 0.68, y + s * 0.05);
  c.quadraticCurveTo(x, y + s * 0.8, x + s * 0.68, y + s * 0.05);
  c.closePath(); c.fillStyle = '#118ab2'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  const fruits = [[-0.38, -0.12, '#ff8500'], [-0.12, -0.3, '#d90429'], [0.16, -0.32, '#ffb703'],
    [0.42, -0.12, '#80b918'], [0.02, -0.08, '#f15bb5']];
  if (!st) fruits.forEach(([dx, dy, col]) => {
    circ(c, x + dx * s, y + dy * s, s * 0.21, col, INK);
    line(c, x + dx * s, y + dy * s - s * 0.2, x + dx * s + s * 0.07, y + dy * s - s * 0.34, '#2d6a4f', 0.5);
  });
  else {
    circ(c, x - s * 0.1, y - s * 0.14, s * 0.21, '#d90429', INK);
    fruits.slice(0, 4).forEach(([dx, , col], i) => {
      const fx = x + (dx * 2.4) * s, fy = y + s * (0.62 + (i % 2) * 0.22);
      circ(c, fx, fy, s * 0.2, col, INK);
    });
    pawPrint(c, x + s * 0.3, y + s * 0.3, s * 0.2, 'rgba(255,255,255,0.85)', 0.4);
  }
};
P.kite = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); c.rotate(st ? 1.15 : 0.18);
  poly(c, [[0, -s * 0.75], [s * 0.52, 0], [0, s * 0.85], [-s * 0.52, 0]], CORAL, INK);
  poly(c, [[0, -s * 0.75], [s * 0.52, 0], [0, 0]], GOLD, INK);
  poly(c, [[0, s * 0.85], [-s * 0.52, 0], [0, 0]], '#4cc9f0', INK);
  line(c, 0, -s * 0.75, 0, s * 0.85, INK, 0.45);
  c.restore();
  c.beginPath();
  c.moveTo(x, y + s * (st ? 0.3 : 0.85));
  c.quadraticCurveTo(x - s * 0.5, y + s * 1.3, x + s * 0.15, y + s * 1.75);
  c.strokeStyle = INK; c.lineWidth = 0.5; c.stroke();
  for (let i = 0; i < 3; i++)
    poly(c, [[x - s * 0.28 + i * s * 0.14, y + s * (1.15 + i * 0.28)],
             [x + s * 0.05 + i * s * 0.14, y + s * (1.28 + i * 0.28)],
             [x - s * 0.28 + i * s * 0.14, y + s * (1.42 + i * 0.28)]],
      [TEAL, GOLD, '#f72585'][i], INK);
};
P.balloon = (c, x, y, s, st) => {
  if (!st) {
    ell(c, x, y - s * 0.25, s * 0.5, s * 0.62, '#f72585', INK);
    ell(c, x - s * 0.18, y - s * 0.48, s * 0.16, s * 0.26, 'rgba(255,255,255,0.65)');
    poly(c, [[x - s * 0.1, y + s * 0.36], [x + s * 0.1, y + s * 0.36], [x, y + s * 0.52]], '#f72585', INK);
    c.beginPath(); c.moveTo(x, y + s * 0.52);
    c.quadraticCurveTo(x + s * 0.3, y + s * 0.85, x, y + s * 1.2);
    c.strokeStyle = INK; c.lineWidth = 0.5; c.stroke();
  } else {
    // popped: sad rubber shreds on the string
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      poly(c, [[x, y], [x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55],
               [x + Math.cos(a + 0.5) * s * 0.3, y + Math.sin(a + 0.5) * s * 0.3]], '#f72585', INK);
    }
    c.beginPath(); c.moveTo(x, y + s * 0.15);
    c.quadraticCurveTo(x + s * 0.3, y + s * 0.6, x, y + s * 1.0);
    c.strokeStyle = INK; c.lineWidth = 0.5; c.stroke();
    for (const [dx, dy] of [[-0.8, -0.6], [0.85, -0.45], [0.6, 0.65]])
      star(c, x + dx * s, y + dy * s, s * 0.18, GOLD);
  }
};
P.globe = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); if (st) c.rotate(0.3);
  circ(c, 0, -s * 0.15, s * 0.58, '#48cae4', INK);
  ell(c, -s * 0.2, -s * 0.35, s * 0.26, s * 0.18, '#80b918', null, 0.5);
  ell(c, s * 0.24, s * 0.05, s * 0.2, s * 0.3, '#55a630', null, -0.4);
  ell(c, -s * 0.32, s * 0.22, s * 0.16, s * 0.12, '#aacc00');
  c.beginPath(); c.arc(0, -s * 0.15, s * 0.66, Math.PI * 0.65, Math.PI * 1.85);
  c.strokeStyle = '#bc6c25'; c.lineWidth = 0.7; c.stroke();
  c.restore();
  poly(c, [[x - s * 0.4, y + s * 0.72], [x + s * 0.4, y + s * 0.72], [x + s * 0.18, y + s * 0.45], [x - s * 0.18, y + s * 0.45]], '#bc6c25', INK);
  if (st) pawPrint(c, x + s * 0.55, y + s * 0.55, s * 0.2, 'rgba(83,51,94,0.5)', 0.5);
};
P.mirror = (c, x, y, s, st) => {
  rr(c, x - s * 0.55, y - s * 0.75, s * 1.1, s * 1.5, s * 0.5);
  c.fillStyle = '#bc6c25'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  rr(c, x - s * 0.43, y - s * 0.63, s * 0.86, s * 1.26, s * 0.42);
  c.fillStyle = '#caf0f8'; c.fill();
  line(c, x - s * 0.25, y + s * 0.4, x + s * 0.18, y - s * 0.45, 'rgba(255,255,255,0.85)', 1.1);
  line(c, x + s * 0.05, y + s * 0.5, x + s * 0.34, y - s * 0.2, 'rgba(255,255,255,0.6)', 0.8);
  if (st) {
    pawPrint(c, x - s * 0.15, y - s * 0.25, s * 0.3, 'rgba(83,51,94,0.6)', 0.3);
    pawPrint(c, x + s * 0.2, y + s * 0.28, s * 0.26, 'rgba(83,51,94,0.5)', -0.4);
  }
};
P.towel = (c, x, y, s, st) => {
  line(c, x - s * 0.7, y - s * 0.55, x + s * 0.7, y - s * 0.55, '#adb5bd', 0.8);
  if (!st) {
    rr(c, x - s * 0.55, y - s * 0.55, s * 1.1, s * 1.25, s * 0.08);
    c.fillStyle = '#ff8fab'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
    for (let i = 0; i < 3; i++)
      line(c, x - s * 0.55, y + s * (0.25 + i * 0.18), x + s * 0.55, y + s * (0.25 + i * 0.18), '#ffffff', 0.7);
  } else {
    rr(c, x - s * 0.55, y - s * 0.55, s * 0.5, s * 0.85, s * 0.08);
    c.fillStyle = '#ff8fab'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
    ell(c, x + s * 0.35, y + s * 0.62, s * 0.62, s * 0.3, '#ff8fab', INK);
    ell(c, x + s * 0.3, y + s * 0.48, s * 0.45, s * 0.24, '#ffb3c6', INK);
    pawPrint(c, x + s * 0.35, y + s * 0.55, s * 0.22, 'rgba(83,51,94,0.45)');
  }
};
P.duck = (c, x, y, s, st) => {
  const dy = st ? y + s * 0.85 : y;
  c.save(); c.translate(x, dy); if (st) c.rotate(2.4);
  ell(c, 0, s * 0.15, s * 0.52, s * 0.38, GOLD, INK);
  circ(c, s * 0.34, -s * 0.3, s * 0.3, GOLD, INK);
  ell(c, s * 0.66, -s * 0.24, s * 0.2, s * 0.11, '#ff8500', INK);
  circ(c, s * 0.42, -s * 0.38, s * 0.06, INK);
  ell(c, -s * 0.08, s * 0.12, s * 0.3, s * 0.18, '#ffb703', INK, -0.3);
  c.restore();
  if (!st) for (const r of [0.75, 1.05]) {
    c.beginPath(); c.ellipse(x, y + s * 0.55, s * r, s * r * 0.24, 0, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(72,202,228,0.9)'; c.lineWidth = 0.55; c.stroke();
  } else pawPrint(c, x - s * 0.7, y + s * 0.9, s * 0.22, 'rgba(83,51,94,0.45)', 0.5);
};
P.sandcastle = (c, x, y, s, st) => {
  poly(c, [[x - s * 0.75, y + s * 0.65], [x - s * 0.5, y - s * 0.1], [x + s * 0.5, y - s * 0.1], [x + s * 0.75, y + s * 0.65]], '#f4d35e', INK);
  rr(c, x - s * 0.32, y - s * 0.72, s * 0.64, s * 0.68, s * 0.06);
  c.fillStyle = '#ffe66d'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  for (let i = 0; i < 3; i++) {
    rr(c, x - s * 0.32 + i * s * 0.24, y - s * 0.92, s * 0.16, s * 0.24, s * 0.03);
    c.fillStyle = '#ffe66d'; c.fill(); c.stroke();
  }
  c.beginPath(); c.arc(x, y + s * 0.65, s * 0.2, Math.PI, 0); c.closePath();
  c.fillStyle = '#bc6c25'; c.fill(); c.stroke();
  if (!st) {
    line(c, x, y - s * 0.92, x, y - s * 1.35, INK, 0.55);
    poly(c, [[x, y - s * 1.35], [x + s * 0.5, y - s * 1.2], [x, y - s * 1.05]], CORAL, INK);
    circ(c, x - s * 0.55, y + s * 0.35, s * 0.11, '#ff8fab', INK);
    circ(c, x + s * 0.55, y + s * 0.35, s * 0.11, '#4cc9f0', INK);
  } else {
    poly(c, [[x + s * 0.05, y - s * 0.72], [x + s * 0.55, y - s * 0.35], [x + s * 0.2, y - s * 0.05]], '#f4d35e', INK);
    pawPrint(c, x - s * 0.25, y + s * 0.3, s * 0.3, 'rgba(188,108,37,0.8)', 0.3);
    line(c, x + s * 0.3, y - s * 0.6, x + s * 0.75, y - s * 0.95, INK, 0.55);
    poly(c, [[x + s * 0.75, y - s * 0.95], [x + s * 1.05, y - s * 0.72], [x + s * 0.62, y - s * 0.6]], CORAL, INK);
  }
};
P.bucket = (c, x, y, s, st) => {
  c.save(); c.translate(x, y); if (st) c.rotate(1.9);
  poly(c, [[-s * 0.5, -s * 0.45], [s * 0.5, -s * 0.45], [s * 0.38, s * 0.55], [-s * 0.38, s * 0.55]], '#4361ee', INK);
  ell(c, 0, -s * 0.45, s * 0.5, s * 0.14, '#4cc9f0', INK);
  line(c, -s * 0.42, -s * 0.05, s * 0.42, -s * 0.05, GOLD, 0.9);
  star(c, 0, s * 0.22, s * 0.2, '#ffffff');
  c.restore();
  if (st) for (const [dx, dy, col] of [[-0.8, 0.5, '#ff8fab'], [-0.45, 0.75, '#ffffff'], [0.7, 0.65, '#ffd6a5']])
    ell(c, x + dx * s, y + dy * s, s * 0.18, s * 0.13, col, INK, dx);
};
P.toolbox = (c, x, y, s, st) => {
  rr(c, x - s * 0.7, y - s * 0.05, s * 1.4, s * 0.62, s * 0.08);
  c.fillStyle = '#d90429'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  if (!st) {
    rr(c, x - s * 0.7, y - s * 0.38, s * 1.4, s * 0.36, s * 0.08);
    c.fillStyle = '#ef476f'; c.fill(); c.stroke();
    c.beginPath(); c.arc(x, y - s * 0.38, s * 0.32, Math.PI, 0);
    c.strokeStyle = INK; c.lineWidth = 0.8; c.stroke();
    rr(c, x - s * 0.14, y - s * 0.16, s * 0.28, s * 0.26, s * 0.05);
    c.fillStyle = GOLD; c.fill(); c.stroke();
  } else {
    c.save(); c.translate(x - s * 0.7, y - s * 0.05); c.rotate(-1.9);
    rr(c, 0, -s * 0.34, s * 1.4, s * 0.34, s * 0.08);
    c.fillStyle = '#ef476f'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
    c.restore();
    for (let i = 0; i < 7; i++) {
      const sx = x - s * 0.9 + i * s * 0.3, sy = y + s * (0.72 + (i % 2) * 0.18);
      circ(c, sx, sy, s * 0.09, '#adb5bd', INK);
      line(c, sx - s * 0.05, sy, sx + s * 0.05, sy, INK, 0.4);
    }
    line(c, x - s * 0.2, y - s * 0.1, x + s * 0.45, y - s * 0.65, '#bc6c25', 0.9);
    circ(c, x + s * 0.5, y - s * 0.7, s * 0.14, '#adb5bd', INK);
  }
};
P.tire = (c, x, y, s, st) => {
  const tx = st ? x + s * 0.85 : x;
  circ(c, tx, y, s * 0.58, '#6c757d', INK);
  circ(c, tx, y, s * 0.34, '#adb5bd', INK);
  circ(c, tx, y, s * 0.15, GOLD, INK);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + (st ? 0.9 : 0);
    circ(c, tx + Math.cos(a) * s * 0.24, y + Math.sin(a) * s * 0.24, s * 0.06, INK);
  }
  if (st) {
    c.beginPath(); c.moveTo(x - s * 0.7, y + s * 0.58);
    c.quadraticCurveTo(x, y + s * 0.4, tx - s * 0.4, y + s * 0.58);
    c.strokeStyle = 'rgba(83,51,94,0.55)'; c.lineWidth = 0.8; c.stroke();
    pawPrint(c, x - s * 0.55, y + s * 0.3, s * 0.22, 'rgba(83,51,94,0.5)', 0.9);
  }
};
// ---- decor: identical in both panels, fills the diorama ----
P.sofa = (c, x, y, s) => {
  rr(c, x - 17 * s, y - 9 * s, 34 * s, 13 * s, 3.4 * s);
  c.fillStyle = '#4361ee'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  rr(c, x - 19 * s, y - 4 * s, 6 * s, 10 * s, 2.6 * s);
  c.fillStyle = '#3a0ca3'; c.fill(); c.stroke();
  rr(c, x + 13 * s, y - 4 * s, 6 * s, 10 * s, 2.6 * s);
  c.fillStyle = '#3a0ca3'; c.fill(); c.stroke();
  for (const dx of [-8.5, 0, 8.5]) {
    rr(c, x + (dx - 4) * s, y - 1 * s, 8 * s, 6.4 * s, 1.8 * s);
    c.fillStyle = '#4cc9f0'; c.fill(); c.stroke();
  }
  for (const dx of [-15, 15]) line(c, x + dx * s, y + 6 * s, x + dx * s, y + 8.4 * s, INK, 0.9);
};
P.shelf = (c, x, y, s) => {
  for (let r = 0; r < 3; r++) {
    const sy = y - 8 * s + r * 8 * s;
    line(c, x - 8 * s, sy + 3.4 * s, x + 8 * s, sy + 3.4 * s, '#bc6c25', 1.1);
    const cols = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f15bb5'];
    cols.forEach((col, i) => {
      if ((i + r) % 4 === 3) { circ(c, x - 6 * s + i * 3 * s, sy + 1.6 * s, 1.5 * s, col, INK); return; }
      rr(c, x - 7 * s + i * 3 * s, sy - 2.6 * s, 2.2 * s, 6 * s, 0.4 * s);
      c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.4; c.stroke();
    });
  }
};
P.bookshelf = (c, x, y, s) => {
  rr(c, x - 9 * s, y - 17 * s, 18 * s, 36 * s, 1.2 * s);
  c.fillStyle = '#9c6644'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.65; c.stroke();
  for (let r = 0; r < 4; r++) {
    const sy = y - 13 * s + r * 8.6 * s;
    const cols = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f15bb5'];
    cols.forEach((col, i) => {
      rr(c, x - 7.6 * s + i * 2.6 * s, sy - 3.4 * s + (i % 2) * s, 2.1 * s, 7 * s - (i % 2) * s, 0.35 * s);
      c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.38; c.stroke();
    });
    line(c, x - 9 * s, sy + 3.8 * s, x + 9 * s, sy + 3.8 * s, '#7f5539', 1.2);
  }
};
P.rug = (c, x, y, s) => {
  ell(c, x, y, 24 * s, 5.2 * s, '#f72585', INK);
  ell(c, x, y, 19 * s, 3.9 * s, '#ff8fab');
  ell(c, x, y, 13 * s, 2.6 * s, '#ffd166');
  ell(c, x, y, 7 * s, 1.5 * s, '#06d6a0');
};
P.table = (c, x, y, s) => {
  rr(c, x - 15 * s, y - 4 * s, 30 * s, 3.2 * s, 1.2 * s);
  c.fillStyle = '#bc6c25'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  for (const dx of [-13, 13]) line(c, x + dx * s, y - s, x + dx * s, y + 7 * s, '#9c6644', 1.6);
  line(c, x - 13 * s, y + 4.5 * s, x + 13 * s, y + 4.5 * s, '#9c6644', 1);
};
P.desk = (c, x, y, s) => {
  rr(c, x - 16 * s, y - 5 * s, 32 * s, 3.4 * s, 1.2 * s);
  c.fillStyle = '#9c6644'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  rr(c, x - 15 * s, y - 1.6 * s, 9 * s, 9 * s, 0.8 * s);
  c.fillStyle = '#bc6c25'; c.fill(); c.stroke();
  rr(c, x + 6 * s, y - 1.6 * s, 9 * s, 9 * s, 0.8 * s);
  c.fillStyle = '#bc6c25'; c.fill(); c.stroke();
  for (const dx of [-10.5, 10.5]) circ(c, x + dx * s, y + 2.6 * s, 0.9 * s, GOLD, INK);
};
P.bed = (c, x, y, s) => {
  rr(c, x - 20 * s, y - 12 * s, 5 * s, 18 * s, 2 * s);
  c.fillStyle = '#9c6644'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  rr(c, x - 20 * s, y - 2 * s, 40 * s, 8 * s, 2 * s);
  c.fillStyle = '#ffffff'; c.fill(); c.stroke();
  rr(c, x - 6 * s, y - 2 * s, 26 * s, 8 * s, 2 * s);
  c.fillStyle = '#7209b7'; c.fill(); c.stroke();
  for (let i = 0; i < 5; i++) star(c, x - 2 * s + i * 5 * s, y + 2 * s, 1.3 * s, GOLD);
  rr(c, x - 18 * s, y - 5.4 * s, 10 * s, 5 * s, 2 * s);
  c.fillStyle = '#ffc2d1'; c.fill(); c.stroke();
};
P.fridge = (c, x, y, s) => {
  rr(c, x - 7 * s, y - 16 * s, 14 * s, 32 * s, 1.6 * s);
  c.fillStyle = '#e0fbfc'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.65; c.stroke();
  line(c, x - 7 * s, y - 6 * s, x + 7 * s, y - 6 * s, INK, 0.6);
  line(c, x + 5 * s, y - 13 * s, x + 5 * s, y - 9 * s, '#adb5bd', 1.1);
  line(c, x + 5 * s, y - 3 * s, x + 5 * s, y + 3 * s, '#adb5bd', 1.1);
  const cols = [CORAL, GOLD, TEAL, '#f72585'];
  cols.forEach((col, i) => circ(c, x - 3.4 * s + (i % 2) * 4.4 * s, y - 12 * s + Math.floor(i / 2) * 4.6 * s, 1.05 * s, col, INK));
  pawPrint(c, x - 1 * s, y + 9 * s, 2.4 * s, 'rgba(83,51,94,0.35)', 0.3);
};
P.stove = (c, x, y, s) => {
  rr(c, x - 9 * s, y - 8 * s, 18 * s, 17 * s, 1.4 * s);
  c.fillStyle = '#f8f9fa'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.65; c.stroke();
  for (const [dx, dy] of [[-4.5, -5], [4.5, -5], [-4.5, 0.5], [4.5, 0.5]])
    circ(c, x + dx * s, y + dy * s, 2.6 * s, '#6c757d', INK);
  rr(c, x - 7 * s, y + 3.6 * s, 14 * s, 4.6 * s, 0.8 * s);
  c.fillStyle = '#343a40'; c.fill(); c.stroke();
  ell(c, x - 4.5 * s, y - 6.4 * s, 3.4 * s, 1.6 * s, '#e63946', INK);
};
P.tree = (c, x, y, s) => {
  poly(c, [[x - 2.2 * s, y + 16 * s], [x - 1.2 * s, y], [x + 1.2 * s, y], [x + 2.2 * s, y + 16 * s]], '#9c6644', INK);
  circ(c, x, y - 9 * s, 10 * s, '#2d6a4f', INK);
  circ(c, x - 8 * s, y - 3 * s, 7 * s, '#40916c', INK);
  circ(c, x + 8 * s, y - 3 * s, 7 * s, '#40916c', INK);
  circ(c, x, y - 14 * s, 6.4 * s, '#74c69d', INK);
  const cols = [CORAL, GOLD, '#f15bb5'];
  for (let i = 0; i < 9; i++)
    circ(c, x + Math.cos(i * 2.4) * 7.6 * s, y - 8 * s + Math.sin(i * 2.4) * 6 * s, 1.15 * s, cols[i % 3], INK);
};
P.fence = (c, x, y, s) => {
  for (let i = -6; i <= 6; i++) {
    const fx = x + i * 7.4 * s;
    poly(c, [[fx - 2.4 * s, y + 6 * s], [fx - 2.4 * s, y - 4 * s], [fx, y - 7 * s],
             [fx + 2.4 * s, y - 4 * s], [fx + 2.4 * s, y + 6 * s]], '#ffffff', INK);
  }
  line(c, x - 48 * s, y - 1 * s, x + 48 * s, y - 1 * s, '#e9ecef', 1.6);
  line(c, x - 48 * s, y + 3.6 * s, x + 48 * s, y + 3.6 * s, '#e9ecef', 1.6);
};
P.flowers = (c, x, y, s) => {
  const cols = [CORAL, GOLD, '#f15bb5', '#ffffff', '#ff8500'];
  for (let i = 0; i < 7; i++) {
    const fx = x - 9 * s + i * 3 * s, fh = (5 + (i % 3) * 2) * s;
    line(c, fx, y + 4 * s, fx, y + 4 * s - fh, '#2d6a4f', 0.7);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circ(c, fx + Math.cos(a) * 1.3 * s, y + 4 * s - fh + Math.sin(a) * 1.3 * s, 1.15 * s, cols[(i + p) % 5]);
    }
    circ(c, fx, y + 4 * s - fh, 1.05 * s, GOLD, INK);
  }
  ell(c, x, y + 4.6 * s, 11 * s, 2 * s, '#40916c');
};
P.basket = (c, x, y, s) => {
  poly(c, [[x - 7 * s, y - 2 * s], [x + 7 * s, y - 2 * s], [x + 5.4 * s, y + 6 * s], [x - 5.4 * s, y + 6 * s]], '#d4a373', INK);
  for (let i = 0; i < 3; i++) line(c, x - 6.4 * s, y + (0.6 + i * 2.2) * s, x + 6.4 * s, y + (0.6 + i * 2.2) * s, '#bc6c25', 0.8);
  c.beginPath(); c.arc(x, y - 2 * s, 6.4 * s, Math.PI, 0);
  c.strokeStyle = '#bc6c25'; c.lineWidth = 1.1; c.stroke();
  circ(c, x - 3 * s, y - 3.4 * s, 2.2 * s, '#d90429', INK);
  circ(c, x + 2.6 * s, y - 3.8 * s, 2.2 * s, '#ff8500', INK);
};
P.umbrella = (c, x, y, s) => {
  line(c, x, y - 8 * s, x + 2 * s, y + 14 * s, '#bc6c25', 1.1);
  for (let i = 0; i < 4; i++) {
    const a1 = Math.PI + (i / 4) * Math.PI, a2 = Math.PI + ((i + 1) / 4) * Math.PI;
    c.beginPath(); c.moveTo(x, y - 8 * s);
    c.arc(x, y - 8 * s, 15 * s, a1, a2); c.closePath();
    c.fillStyle = i % 2 ? '#ffffff' : CORAL; c.fill();
    c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
  }
  circ(c, x, y - 23.6 * s, 1.2 * s, GOLD, INK);
};
P.blanket = (c, x, y, s) => {
  poly(c, [[x - 20 * s, y + 4 * s], [x - 14 * s, y - 4 * s], [x + 16 * s, y - 4 * s], [x + 22 * s, y + 4 * s]], '#ffffff', INK);
  for (let i = 0; i < 5; i++)
    line(c, x - 18 * s + i * 8.6 * s, y + 3.6 * s, x - 12.4 * s + i * 8.6 * s, y - 3.6 * s, CORAL, 1.5);
  for (let i = 0; i < 3; i++)
    line(c, x - 17 * s + i * 2 * s, y + (1.6 - i * 2.4) * s, x + 19 * s - i * 2 * s, y + (1.6 - i * 2.4) * s, '#ffd166', 1.1);
};
P.stall = (c, x, y, s) => {
  for (const dx of [-19, 19]) line(c, x + dx * s, y - 12 * s, x + dx * s, y + 14 * s, '#9c6644', 1.8);
  for (let i = 0; i < 6; i++) {
    const ax = x - 22 * s + i * 7.4 * s;
    poly(c, [[ax, y - 12 * s], [ax + 7.4 * s, y - 12 * s], [ax + 9.4 * s, y - 20 * s], [ax + 2 * s, y - 20 * s]],
      i % 2 ? '#ffffff' : '#e63946', INK);
    ell(c, ax + 3.7 * s, y - 12 * s, 3.7 * s, 1.7 * s, i % 2 ? '#ffffff' : '#e63946', INK);
  }
  rr(c, x - 20 * s, y + 2 * s, 40 * s, 4 * s, 1 * s);
  c.fillStyle = '#bc6c25'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  rr(c, x - 20 * s, y + 6 * s, 40 * s, 8 * s, 1 * s);
  c.fillStyle = '#d4a373'; c.fill(); c.stroke();
};
P.crates = (c, x, y, s) => {
  for (const [dx, dy] of [[-5, 2], [5.4, 2], [0, -6.4]]) {
    rr(c, x + (dx - 5) * s, y + (dy - 4) * s, 10 * s, 8.4 * s, 0.7 * s);
    c.fillStyle = '#d4a373'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.55; c.stroke();
    line(c, x + (dx - 5) * s, y + dy * s, x + (dx + 5) * s, y + dy * s, '#bc6c25', 0.9);
  }
  circ(c, x - 2.4 * s, y - 11.4 * s, 2 * s, '#ff8500', INK);
  circ(c, x + 2.2 * s, y - 11.8 * s, 2 * s, '#d90429', INK);
};
P.bathtub = (c, x, y, s) => {
  rr(c, x - 19 * s, y - 5 * s, 38 * s, 11 * s, 4.4 * s);
  c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.65; c.stroke();
  ell(c, x, y - 4.4 * s, 17.4 * s, 3.2 * s, '#90e0ef', INK);
  for (let i = 0; i < 9; i++)
    circ(c, x - 14 * s + i * 3.5 * s, y - 5.6 * s - (i % 3) * 1.1 * s, (1.5 + (i % 2)) * s, '#ffffff', INK);
  for (const dx of [-15, 15]) line(c, x + dx * s, y + 6 * s, x + dx * s, y + 8.6 * s, GOLD, 1.4);
  line(c, x - 17 * s, y - 5 * s, x - 17 * s, y - 11 * s, '#adb5bd', 1.3);
  ell(c, x - 15.4 * s, y - 11.4 * s, 2.4 * s, 1.2 * s, '#adb5bd', INK);
};
P.ladder = (c, x, y, s) => {
  line(c, x - 3.4 * s, y + 15 * s, x - 1.6 * s, y - 15 * s, '#bc6c25', 1.4);
  line(c, x + 3.4 * s, y + 15 * s, x + 5.2 * s, y - 15 * s, '#bc6c25', 1.4);
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    line(c, x + (-3.2 + t * 1.8) * s, y + (12 - i * 5.2) * s,
      x + (3.6 + t * 1.8) * s, y + (12 - i * 5.2) * s, '#d4a373', 1.3);
  }
};

export const PROP_NAMES = Object.keys(P);
export function drawProp(c, name, x, y, s, state) {
  const fn = P[name];
  if (fn) fn(c, x, y, s, state);
}

// Draw one panel: backdrop, decor, diffs (neat or wrecked), the cat.
// diffsToShow: array of diff objects with .found flag for rings.
export function drawPanel(c, scene, wrecked, diffsToShow, t = 0) {
  drawBackdrop(c, scene, wrecked);
  const sorted = scene.decor.slice().sort((a, b) => a[2] - b[2]);
  for (const [name, x, y, s] of sorted) drawProp(c, name, x, y, s, 0);
  for (const d of diffsToShow) drawProp(c, d.prop, d.x, d.y, d.r * 1.0, wrecked ? 1 : 0);
  // soft shadow, then the star of the show, big and centre
  ell(c, 50, 85.5, 13, 2.6, 'rgba(83,51,94,0.28)');
  drawCat(c, 50, 71, 1.38, wrecked ? 'wrecked' : 'innocent', t);
  for (const d of diffsToShow) if (d.found) foundRing(c, d.x, d.y, d.r);
}

export function foundRing(c, x, y, r) {
  c.beginPath(); c.arc(x, y, r * 0.98, 0, Math.PI * 2);
  c.strokeStyle = CORAL; c.lineWidth = 1.7; c.stroke();
  c.beginPath(); c.arc(x, y, r * 0.98, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.55;
  c.setLineDash([2.2, 1.6]); c.stroke(); c.setLineDash([]);
  const bx = x + r * 0.72, by = y - r * 0.72;
  circ(c, bx, by, 3.1, TEAL, INK);
  line(c, bx - 1.5, by + 0.1, bx - 0.4, by + 1.4, '#ffffff', 1.05);
  line(c, bx - 0.4, by + 1.4, bx + 1.7, by - 1.3, '#ffffff', 1.05);
  star(c, x - r * 0.8, y - r * 0.75, 2.1, GOLD, 0.4);
  star(c, x + r * 0.55, y + r * 0.85, 1.6, '#f15bb5', 1.1);
}

export function confetti(c, seed, count, w, h, t) {
  const rng = mulberry32(seed);
  const cols = [CORAL, GOLD, TEAL, '#4cc9f0', '#f15bb5', '#ff8500'];
  for (let i = 0; i < count; i++) {
    const x = rng() * w, baseY = rng() * h;
    const y = (baseY + t * (26 + rng() * 30)) % (h + 30) - 15;
    c.save(); c.translate(x, y); c.rotate(rng() * 6.28 + t * 2);
    c.fillStyle = cols[i % cols.length];
    if (i % 3) c.fillRect(-4, -2.4, 8, 4.8);
    else { c.beginPath(); c.arc(0, 0, 3.6, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
}
