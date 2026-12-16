// Procedural canvas art for SEASON SWAP. Every prop is drawn in code
// in a saturated storybook style: thick dark outline, flat juicy fill,
// one highlight. Props are drawn centred on (0,0) with the ground at
// about y=+30 (unit space, scaled by the caller). Season palettes only
// recolour decor — diff props change SHAPE, which is the whole game.

const OUT = '#3a2b4f';

function shape(ctx, fill, path) {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUT;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
const circ = (ctx, x, y, r, fill) => shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2));
const ell = (ctx, x, y, rx, ry, fill, rot = 0) =>
  shape(ctx, fill, () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2));
const rect = (ctx, x, y, w, h, fill, r = 4) => shape(ctx, fill, () => ctx.roundRect(x, y, w, h, r));
const tri = (ctx, x1, y1, x2, y2, x3, y3, fill) => shape(ctx, fill, () => {
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
});
function line(ctx, pts, color, w = 3.5) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
}
function eye(ctx, x, y, r = 2.6) { circ(ctx, x, y, r, '#2b2135'); }
function smile(ctx, x, y, r = 7) {
  ctx.beginPath(); ctx.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 3; ctx.strokeStyle = '#2b2135'; ctx.lineCap = 'round'; ctx.stroke();
}
function cheeks(ctx, x, y, dx = 13) {
  ctx.globalAlpha = 0.55;
  ell(ctx, x - dx, y, 5, 3.4, '#ff8fab'); ell(ctx, x + dx, y, 5, 3.4, '#ff8fab');
  ctx.globalAlpha = 1;
}

// ---- decor + diff prop painters -------------------------------------
// Each painter takes (ctx, pal) where pal is the season palette.

function pTree(ctx, pal) {
  rect(ctx, -5, 2, 10, 28, '#8a5a33');
  circ(ctx, -16, -12, 17, pal.leaf); circ(ctx, 16, -12, 17, pal.leaf);
  circ(ctx, 0, -28, 21, pal.leaf);
  circ(ctx, -8, -34, 4, '#ffffff55'); circ(ctx, 10, -16, 3.4, '#ff5964');
  circ(ctx, -14, -6, 3.4, '#ffd23f');
}
function pBlossom(ctx) {
  rect(ctx, -5, 2, 10, 28, '#8a5a33');
  circ(ctx, -17, -12, 17, '#ff9ecb'); circ(ctx, 17, -12, 17, '#ffb3d9');
  circ(ctx, 0, -30, 22, '#ff8fc0');
  circ(ctx, -10, -36, 3.5, '#fff'); circ(ctx, 12, -20, 3.5, '#fff'); circ(ctx, 0, -12, 3.5, '#fff');
}
function pAppleTree(ctx) {
  rect(ctx, -5, 2, 10, 28, '#8a5a33');
  circ(ctx, -16, -12, 17, '#e4572e'); circ(ctx, 16, -12, 17, '#f2762e');
  circ(ctx, 0, -28, 21, '#e4572e');
  for (const [x, y] of [[-14, -20], [8, -38], [16, -8], [-4, -14], [2, -26]]) circ(ctx, x, y, 5, '#d90429');
}
function pPine(ctx, pal) {
  rect(ctx, -4, 16, 8, 14, '#7a4a28');
  tri(ctx, -24, 18, 24, 18, 0, -14, pal.leaf);
  tri(ctx, -19, -2, 19, -2, 0, -32, pal.leaf);
  tri(ctx, -13, -20, 13, -20, 0, -46, pal.leaf);
  circ(ctx, 0, -46, 4, '#ffd23f');
}
function pPalm(ctx, pal) {
  line(ctx, [[0, 30], [4, 0], [10, -22]], '#a06a35', 8);
  for (const a of [-2.6, -1.9, -1.2, -0.5, 0.1]) {
    line(ctx, [[10, -22], [10 + Math.cos(a) * 26, -22 + Math.sin(a) * 16 + 8]], pal.leaf, 6);
  }
  circ(ctx, 6, -18, 5, '#8a5a33'); circ(ctx, 15, -17, 5, '#8a5a33');
}
function pHouse(ctx, pal) {
  rect(ctx, -24, -6, 48, 36, '#fff3d6');
  tri(ctx, -30, -6, 30, -6, 0, -34, pal.roof);
  rect(ctx, -7, 8, 14, 22, '#b5651d');
  circ(ctx, 3, 19, 2.2, '#ffd23f');
  rect(ctx, -20, 2, 10, 10, '#aee9ff'); rect(ctx, 11, 2, 10, 10, '#aee9ff');
  rect(ctx, 14, -30, 8, 14, '#c97b5a');
}
function pStall(ctx, pal) {
  rect(ctx, -26, 4, 52, 26, '#c97b5a');
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : pal.roof;
    ctx.beginPath(); ctx.roundRect(-30 + i * 12, -22, 12, 16, 3); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  }
  line(ctx, [[-26, -6], [-26, 30]], '#8a5a33', 5); line(ctx, [[26, -6], [26, 30]], '#8a5a33', 5);
  circ(ctx, -14, 12, 6, '#ff5964'); circ(ctx, 0, 12, 6, '#ffd23f'); circ(ctx, 14, 12, 6, '#6ee06e');
  circ(ctx, -7, 20, 5, '#ff9f1c'); circ(ctx, 8, 20, 5, '#c77dff');
}
function pLamp(ctx) {
  line(ctx, [[0, 30], [0, -18]], '#4a4e69', 5);
  circ(ctx, 0, -26, 11, '#ffe66d');
  circ(ctx, -3, -30, 3.5, '#fff');
  tri(ctx, -13, -34, 13, -34, 0, -46, '#4a4e69');
}
function pFence(ctx) {
  for (let i = -2; i <= 2; i++) rect(ctx, i * 13 - 4, -8, 8, 34, '#e8b06a', 3);
  rect(ctx, -32, 0, 64, 6, '#d99a4e'); rect(ctx, -32, 14, 64, 6, '#d99a4e');
}
function pBush(ctx, pal) {
  circ(ctx, -15, 14, 14, pal.leaf); circ(ctx, 15, 14, 14, pal.leaf); circ(ctx, 0, 4, 17, pal.leaf);
  circ(ctx, -8, 2, 3.2, '#ff8fab'); circ(ctx, 10, 10, 3.2, '#ffd23f'); circ(ctx, 2, 16, 3.2, '#ff5964');
}
function pCloud(ctx) {
  ctx.globalAlpha = 0.95;
  circ(ctx, -16, 0, 13, '#ffffff'); circ(ctx, 14, 0, 15, '#ffffff'); circ(ctx, 0, -10, 17, '#ffffff');
  ctx.globalAlpha = 1;
}
function pFlower(ctx, pal) {
  line(ctx, [[0, 28], [0, 2]], '#2fae4e', 4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(ctx, Math.cos(a) * 11, -10 + Math.sin(a) * 11, 8, 6, pal.roof, a);
  }
  circ(ctx, 0, -10, 7, '#ffd23f');
}
function pSunflower(ctx) {
  line(ctx, [[0, 30], [0, -6]], '#2fae4e', 5);
  ell(ctx, -10, 12, 10, 5, '#37b85c', -0.6); ell(ctx, 10, 18, 10, 5, '#37b85c', 0.6);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ell(ctx, Math.cos(a) * 17, -22 + Math.sin(a) * 17, 10, 5.5, '#ffb703', a);
  }
  circ(ctx, 0, -22, 14, '#7a4a28');
  eye(ctx, -5, -25); eye(ctx, 5, -25); smile(ctx, 0, -20, 6); cheeks(ctx, 0, -18, 9);
}
function pTulip(ctx) {
  for (const [x, c] of [[-16, '#ff5964'], [0, '#ff8fab'], [16, '#ffd23f']]) {
    line(ctx, [[x, 30], [x, 2]], '#2fae4e', 4);
    shape(ctx, c, () => {
      ctx.moveTo(x - 9, -16); ctx.lineTo(x - 9, 2); ctx.quadraticCurveTo(x, 10, x + 9, 2);
      ctx.lineTo(x + 9, -16); ctx.lineTo(x + 4, -8); ctx.lineTo(x, -17); ctx.lineTo(x - 4, -8);
      ctx.closePath();
    });
  }
}
function pPumpkin(ctx) {
  ell(ctx, 0, 6, 27, 23, '#fb8500');
  ell(ctx, -13, 6, 15, 21, '#f97316'); ell(ctx, 13, 6, 15, 21, '#f97316');
  ell(ctx, 0, 6, 11, 22, '#ff9f1c');
  rect(ctx, -4, -24, 8, 10, '#2fae4e', 3);
  tri(ctx, -14, -2, -4, -2, -9, -11, '#3a2b4f'); tri(ctx, 4, -2, 14, -2, 9, -11, '#3a2b4f');
  shape(ctx, '#3a2b4f', () => {
    ctx.moveTo(-14, 10); ctx.lineTo(-7, 16); ctx.lineTo(0, 10); ctx.lineTo(7, 16);
    ctx.lineTo(14, 10); ctx.lineTo(10, 20); ctx.lineTo(-10, 20); ctx.closePath();
  });
  circ(ctx, -18, -8, 3.5, '#ffd23f88');
}
function pSnowman(ctx) {
  circ(ctx, 0, 14, 20, '#ffffff'); circ(ctx, 0, -14, 14, '#ffffff');
  rect(ctx, -12, -38, 24, 5, '#3a2b4f'); rect(ctx, -8, -52, 16, 15, '#3a2b4f');
  rect(ctx, -8, -41, 16, 4, '#ff5964');
  tri(ctx, 0, -13, 15, -10, 0, -8, '#fb8500');
  eye(ctx, -5, -18); eye(ctx, 5, -18); smile(ctx, 0, -9, 5); cheeks(ctx, 0, -10, 10);
  line(ctx, [[-17, 6], [-32, -8]], '#8a5a33', 4); line(ctx, [[17, 6], [32, -12]], '#8a5a33', 4);
  circ(ctx, 0, 6, 3, '#3a2b4f'); circ(ctx, 0, 16, 3, '#3a2b4f');
  rect(ctx, -13, -2, 26, 7, '#ff5964', 3);
}
function pScarecrow(ctx) {
  line(ctx, [[0, 30], [0, -20]], '#8a5a33', 6);
  line(ctx, [[-28, -8], [28, -14]], '#8a5a33', 5);
  tri(ctx, -16, 22, 16, 22, 0, -16, '#4361ee');
  circ(ctx, 0, -28, 12, '#ffd9a0');
  ell(ctx, 0, -38, 20, 6, '#ffd23f'); rect(ctx, -10, -50, 20, 13, '#ffb703');
  eye(ctx, -4, -30); eye(ctx, 4, -30); smile(ctx, 0, -24, 5);
  circ(ctx, -28, -8, 6, '#ffd23f'); circ(ctx, 28, -14, 6, '#ffd23f');
}
function pKite(ctx) {
  shape(ctx, '#ff5964', () => {
    ctx.moveTo(0, -38); ctx.lineTo(24, -12); ctx.lineTo(0, 18); ctx.lineTo(-24, -12); ctx.closePath();
  });
  shape(ctx, '#ffd23f', () => {
    ctx.moveTo(0, -38); ctx.lineTo(24, -12); ctx.lineTo(0, -12); ctx.closePath();
  });
  shape(ctx, '#4cc9f0', () => {
    ctx.moveTo(0, -38); ctx.lineTo(-24, -12); ctx.lineTo(0, -12); ctx.closePath();
  });
  line(ctx, [[0, 18], [-8, 34], [4, 46]], '#3a2b4f', 2.5);
  tri(ctx, -12, 30, -2, 32, -8, 40, '#ff8fab'); tri(ctx, 0, 42, 10, 44, 4, 52, '#6ee06e');
}
function pSled(ctx) {
  rect(ctx, -28, 8, 56, 9, '#d90429', 4);
  rect(ctx, -28, -2, 10, 12, '#ff5964', 3); rect(ctx, -12, -2, 10, 12, '#ffd23f', 3);
  rect(ctx, 4, -2, 10, 12, '#4cc9f0', 3); rect(ctx, 20, -2, 10, 12, '#6ee06e', 3);
  line(ctx, [[-30, 26], [26, 26], [34, 16]], '#8a5a33', 5);
  line(ctx, [[-18, 17], [-18, 26]], '#8a5a33', 4); line(ctx, [[16, 17], [16, 26]], '#8a5a33', 4);
  line(ctx, [[30, 12], [42, 2]], '#3a2b4f', 2.5);
}
function pBalloon(ctx) {
  ell(ctx, 0, -18, 19, 23, '#c77dff');
  ell(ctx, -7, -28, 6, 9, '#e0aaff');
  tri(ctx, -4, 4, 4, 4, 0, 11, '#9d4edd');
  line(ctx, [[0, 11], [-6, 26], [2, 40]], '#3a2b4f', 2.5);
  eye(ctx, -6, -20); eye(ctx, 6, -20); smile(ctx, 0, -14, 6); cheeks(ctx, 0, -13, 12);
}
function pSnowball(ctx) {
  circ(ctx, 0, 2, 24, '#ffffff');
  circ(ctx, -9, -8, 6, '#dff3ff'); circ(ctx, 10, 8, 5, '#dff3ff');
  eye(ctx, -7, -2); eye(ctx, 7, -2); smile(ctx, 0, 3, 7); cheeks(ctx, 0, 5, 14);
  line(ctx, [[-20, 14], [20, 14]], '#bfe6ff', 4);
}
function pBeehive(ctx) {
  ell(ctx, 0, -4, 20, 24, '#ffb703');
  for (const y of [-18, -6, 6, 17]) line(ctx, [[-18, y], [18, y]], '#e07b39', 4);
  ell(ctx, 0, 12, 7, 6, '#7a4a28');
  circ(ctx, 24, -24, 6, '#ffd23f'); ell(ctx, 24, -33, 7, 4, '#ffffff');
  line(ctx, [[20, -24], [28, -24]], '#3a2b4f', 3);
}
function pLantern(ctx) {
  line(ctx, [[0, -46], [0, -34]], '#3a2b4f', 3);
  ell(ctx, 0, -6, 21, 27, '#ff5964');
  ell(ctx, 0, -6, 12, 26, '#ff8fab'); ell(ctx, 0, -6, 5, 25, '#ffd23f');
  rect(ctx, -10, -36, 20, 7, '#ffd23f'); rect(ctx, -10, 19, 20, 7, '#ffd23f');
  line(ctx, [[0, 26], [0, 40]], '#ffd23f', 3);
  circ(ctx, 0, 44, 4, '#ffd23f');
}

function pBike(ctx) {
  circ(ctx, -20, 18, 13, '#ffffff'); circ(ctx, 22, 18, 13, '#ffffff');
  circ(ctx, -20, 18, 4, '#3a2b4f'); circ(ctx, 22, 18, 4, '#3a2b4f');
  line(ctx, [[-20, 18], [-4, -4], [16, -4], [22, 18], [-2, 18], [-20, 18]], '#4361ee', 4.5);
  line(ctx, [[16, -4], [20, -14]], '#3a2b4f', 4); line(ctx, [[13, -15], [27, -15]], '#3a2b4f', 4);
  rect(ctx, -14, -12, 16, 6, '#8a5a33', 3);
  circ(ctx, 24, -4, 6, '#ffd23f');
}
function pCat(ctx) {
  ell(ctx, 0, 12, 20, 16, '#ff9f1c');
  circ(ctx, -14, -8, 14, '#ffb703');
  tri(ctx, -26, -16, -22, -30, -14, -20, '#ffb703');
  tri(ctx, -12, -21, -4, -30, -2, -16, '#ffb703');
  eye(ctx, -19, -9); eye(ctx, -9, -9);
  tri(ctx, -16, -3, -12, -3, -14, 0, '#ff5964');
  line(ctx, [[18, 16], [30, 2], [28, -12]], '#ff9f1c', 7);
  line(ctx, [[-8, 24], [-8, 30]], '#ff9f1c', 6); line(ctx, [[8, 24], [8, 30]], '#ff9f1c', 6);
  for (const x of [-2, 6, 14]) line(ctx, [[x, 2], [x, 12]], '#e07b39', 3.5);
}
function pFox(ctx) {
  ell(ctx, 0, 12, 20, 15, '#f2762e');
  circ(ctx, -15, -8, 14, '#fb8500');
  tri(ctx, -27, -16, -24, -33, -15, -21, '#fb8500');
  tri(ctx, -12, -21, -3, -33, -1, -16, '#fb8500');
  ell(ctx, -15, -1, 8, 6, '#ffffff');
  eye(ctx, -20, -10); eye(ctx, -10, -10); circ(ctx, -15, -4, 2.6, '#2b2135');
  ell(ctx, 26, 8, 15, 9, '#fb8500', -0.7); ell(ctx, 34, 0, 8, 6, '#ffffff', -0.7);
  line(ctx, [[-8, 24], [-8, 30]], '#3a2b4f', 6); line(ctx, [[8, 24], [8, 30]], '#3a2b4f', 6);
}
function pDog(ctx) {
  ell(ctx, 0, 12, 21, 15, '#c98a4b');
  circ(ctx, -16, -6, 14, '#dda15e');
  ell(ctx, -28, -2, 6, 13, '#8a5a33', 0.3); ell(ctx, -5, -16, 6, 11, '#8a5a33', -0.4);
  ell(ctx, -20, 1, 8, 6, '#f3d5a8');
  eye(ctx, -20, -8); eye(ctx, -11, -8); circ(ctx, -25, -1, 3, '#2b2135');
  ell(ctx, -18, 8, 4, 7, '#ff8fab');
  line(ctx, [[19, 8], [31, -6]], '#c98a4b', 7);
  line(ctx, [[-9, 24], [-9, 30]], '#c98a4b', 6); line(ctx, [[9, 24], [9, 30]], '#c98a4b', 6);
  circ(ctx, 6, 6, 6, '#8a5a33');
}
function pReindeer(ctx) {
  ell(ctx, 0, 12, 21, 15, '#a9713f');
  circ(ctx, -16, -6, 13, '#c98a4b');
  for (const s of [-1, 1]) {
    line(ctx, [[-16 + s * 7, -17], [-16 + s * 14, -34]], '#7a4a28', 4);
    line(ctx, [[-16 + s * 11, -27], [-16 + s * 20, -30]], '#7a4a28', 3.5);
    line(ctx, [[-16 + s * 13, -32], [-16 + s * 12, -42]], '#7a4a28', 3.5);
  }
  ell(ctx, -21, 1, 8, 6, '#f3d5a8');
  eye(ctx, -20, -8); eye(ctx, -11, -8); circ(ctx, -26, -1, 4.5, '#d90429');
  rect(ctx, -24, 5, 17, 6, '#d90429', 3); circ(ctx, -15, 14, 4, '#ffd23f');
  line(ctx, [[-9, 24], [-9, 30]], '#a9713f', 6); line(ctx, [[9, 24], [9, 30]], '#a9713f', 6);
}
function pBird(ctx) {
  ell(ctx, 0, 2, 19, 15, '#4cc9f0', -0.3);
  circ(ctx, -14, -12, 11, '#38b6ff');
  tri(ctx, -24, -12, -34, -8, -24, -5, '#ffb703');
  eye(ctx, -16, -14); cheeks(ctx, -13, -7, 7);
  ell(ctx, 4, 0, 12, 7, '#4361ee', -0.5);
  line(ctx, [[16, 6], [30, -4]], '#4361ee', 6); line(ctx, [[16, 10], [30, 6]], '#38b6ff', 6);
  line(ctx, [[-4, 16], [-4, 26]], '#ffb703', 3.5); line(ctx, [[6, 16], [6, 26]], '#ffb703', 3.5);
  line(ctx, [[-16, 27], [16, 27]], '#8a5a33', 4.5);
}
function pOwl(ctx) {
  ell(ctx, 0, 2, 19, 24, '#8a5a33');
  ell(ctx, 0, 10, 12, 15, '#f3d5a8');
  tri(ctx, -16, -16, -10, -30, -4, -18, '#8a5a33');
  tri(ctx, 16, -16, 10, -30, 4, -18, '#8a5a33');
  circ(ctx, -8, -10, 8, '#ffffff'); circ(ctx, 8, -10, 8, '#ffffff');
  eye(ctx, -8, -10, 3.6); eye(ctx, 8, -10, 3.6);
  tri(ctx, -4, -2, 4, -2, 0, 4, '#ffb703');
  ell(ctx, -19, 6, 6, 14, '#7a4a28', 0.3); ell(ctx, 19, 6, 6, 14, '#7a4a28', -0.3);
  line(ctx, [[-18, 28], [18, 28]], '#8a5a33', 4.5);
}
function pButterfly(ctx) {
  ell(ctx, -16, -14, 16, 11, '#c77dff', -0.6); ell(ctx, 16, -14, 16, 11, '#ff8fab', 0.6);
  ell(ctx, -14, 6, 13, 9, '#ff8fab', 0.5); ell(ctx, 14, 6, 13, 9, '#c77dff', -0.5);
  circ(ctx, -18, -16, 4, '#ffd23f'); circ(ctx, 18, -16, 4, '#4cc9f0');
  ell(ctx, 0, -2, 5, 18, '#3a2b4f');
  circ(ctx, 0, -22, 6, '#3a2b4f');
  line(ctx, [[-3, -26], [-14, -38]], '#3a2b4f', 2.5); line(ctx, [[3, -26], [14, -38]], '#3a2b4f', 2.5);
  circ(ctx, -14, -38, 3, '#ffd23f'); circ(ctx, 14, -38, 3, '#ffd23f');
}
function pSnowflake(ctx) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 26, y = -6 + Math.sin(a) * 26;
    line(ctx, [[0, -6], [x, y]], '#38b6ff', 5);
    line(ctx, [[x * 0.62, -6 + (y + 6) * 0.62],
      [x * 0.62 + Math.cos(a + 0.8) * 11, -6 + (y + 6) * 0.62 + Math.sin(a + 0.8) * 11]], '#38b6ff', 4);
    line(ctx, [[x * 0.62, -6 + (y + 6) * 0.62],
      [x * 0.62 + Math.cos(a - 0.8) * 11, -6 + (y + 6) * 0.62 + Math.sin(a - 0.8) * 11]], '#38b6ff', 4);
    circ(ctx, x, y, 4, '#aee9ff');
  }
  circ(ctx, 0, -6, 9, '#ffffff');
  eye(ctx, -3, -8, 2); eye(ctx, 3, -8, 2); smile(ctx, 0, -4, 4);
}
function pDuck(ctx) {
  ell(ctx, 2, 10, 23, 15, '#ffd23f');
  circ(ctx, -16, -8, 12, '#ffe66d');
  ell(ctx, -29, -5, 9, 5, '#fb8500');
  eye(ctx, -19, -11); cheeks(ctx, -14, -3, 8);
  ell(ctx, 6, 8, 13, 8, '#ffb703', -0.4);
  line(ctx, [[22, 4], [33, -6]], '#ffd23f', 8);
  line(ctx, [[-28, 27], [30, 27]], '#38b6ff', 5);
  line(ctx, [[-18, 33], [20, 33]], '#4cc9f0', 4);
}
function pPenguin(ctx) {
  ell(ctx, 0, 4, 19, 25, '#33415c');
  ell(ctx, 0, 10, 12, 17, '#ffffff');
  eye(ctx, -6, -12); eye(ctx, 6, -12);
  tri(ctx, -5, -7, 5, -7, 0, -1, '#fb8500');
  cheeks(ctx, 0, -4, 12);
  ell(ctx, -20, 6, 6, 14, '#33415c', 0.4); ell(ctx, 20, 6, 6, 14, '#33415c', -0.4);
  ell(ctx, -9, 30, 8, 4, '#fb8500'); ell(ctx, 9, 30, 8, 4, '#fb8500');
  rect(ctx, -13, -22, 26, 8, '#ff5964', 4);
  circ(ctx, 0, -26, 5, '#ffd23f');
}
function pBoat(ctx) {
  shape(ctx, '#d90429', () => {
    ctx.moveTo(-32, 12); ctx.lineTo(32, 12); ctx.lineTo(22, 28); ctx.lineTo(-22, 28); ctx.closePath();
  });
  line(ctx, [[0, 12], [0, -34]], '#8a5a33', 5);
  tri(ctx, 3, -34, 3, 6, 26, 6, '#ffffff');
  tri(ctx, -3, -26, -3, 6, -20, 6, '#ffd23f');
  tri(ctx, 0, -34, 14, -30, 0, -25, '#ff5964');
  line(ctx, [[-34, 34], [34, 34]], '#38b6ff', 5);
}
function pIceskate(ctx) {
  shape(ctx, '#4361ee', () => {
    ctx.moveTo(-22, -26); ctx.lineTo(2, -26); ctx.lineTo(2, 4);
    ctx.quadraticCurveTo(28, 8, 30, 18); ctx.lineTo(-22, 18); ctx.closePath();
  });
  for (const y of [-18, -8, 2]) line(ctx, [[-18, y], [-2, y + 5]], '#ffffff', 3.5);
  line(ctx, [[-26, 28], [32, 28], [38, 20]], '#cfe9ff', 5);
  line(ctx, [[-16, 18], [-16, 28]], '#8ec9ff', 4); line(ctx, [[18, 18], [18, 28]], '#8ec9ff', 4);
  circ(ctx, 22, -18, 4, '#aee9ff'); circ(ctx, 30, -6, 3, '#aee9ff');
}
function pUmbrella(ctx) {
  shape(ctx, '#ff5964', () => {
    ctx.arc(0, -6, 32, Math.PI, 0);
    ctx.quadraticCurveTo(21, -16, 11, -6);
    ctx.quadraticCurveTo(0, -16, -11, -6);
    ctx.quadraticCurveTo(-21, -16, -32, -6);
    ctx.closePath();
  });
  shape(ctx, '#ffd23f', () => { ctx.arc(0, -6, 32, Math.PI * 1.25, Math.PI * 1.5); ctx.lineTo(0, -6); ctx.closePath(); });
  shape(ctx, '#4cc9f0', () => { ctx.arc(0, -6, 32, Math.PI * 1.5, Math.PI * 1.75); ctx.lineTo(0, -6); ctx.closePath(); });
  line(ctx, [[0, -38], [0, 24], [10, 30]], '#3a2b4f', 4.5);
}
function pIgloo(ctx) {
  shape(ctx, '#bfe6ff', () => { ctx.arc(0, 26, 34, Math.PI, 0); ctx.closePath(); });
  shape(ctx, '#eaf6ff', () => { ctx.arc(-6, 26, 26, Math.PI, Math.PI * 1.55); ctx.lineTo(-6, 26); ctx.closePath(); });
  line(ctx, [[-31, 8], [31, 8]], '#38b6ff', 4.5);
  line(ctx, [[-24, -10], [24, -10]], '#38b6ff', 4.5);
  line(ctx, [[-13, -24], [-13, 26]], '#38b6ff', 4);
  line(ctx, [[13, -24], [13, 26]], '#38b6ff', 4);
  shape(ctx, '#33415c', () => { ctx.arc(0, 26, 13, Math.PI, 0); ctx.closePath(); });
  circ(ctx, 0, -12, 4, '#ffd23f');
  line(ctx, [[0, -8], [0, 0]], '#ffd23f', 3.5);
}
function pIcecream(ctx) {
  tri(ctx, -15, -2, 15, -2, 0, 34, '#e8b06a');
  line(ctx, [[-10, 8], [6, 22]], '#c98a4b', 3); line(ctx, [[10, 8], [-6, 22]], '#c98a4b', 3);
  circ(ctx, -11, -12, 13, '#ff8fab'); circ(ctx, 11, -12, 13, '#aee9ff'); circ(ctx, 0, -26, 14, '#fff3d6');
  circ(ctx, 0, -42, 6, '#d90429');
  line(ctx, [[0, -47], [6, -54]], '#2fae4e', 3);
}
function pCocoa(ctx) {
  ctx.beginPath(); ctx.arc(22, 3, 10, -1.25, 1.25);
  ctx.lineWidth = 7; ctx.strokeStyle = '#d90429'; ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  ctx.beginPath(); ctx.arc(22, 3, 13.5, -1.1, 1.1); ctx.stroke();
  rect(ctx, -20, -16, 40, 40, '#d90429', 7);
  ell(ctx, 0, -16, 20, 7, '#7a4a28');
  circ(ctx, -8, -18, 6, '#ffffff'); circ(ctx, 7, -17, 5, '#ffffff');
  for (const x of [-9, 6]) {
    ctx.beginPath(); ctx.moveTo(x, -30);
    ctx.quadraticCurveTo(x - 6, -40, x, -50);
    ctx.lineWidth = 4; ctx.strokeStyle = '#bfe6ff'; ctx.lineCap = 'round'; ctx.stroke();
  }
  circ(ctx, 0, 6, 9, '#ffffff');
  eye(ctx, -3, 4, 2); eye(ctx, 3, 4, 2); smile(ctx, 0, 7, 4);
}
function pFrog(ctx) {
  ell(ctx, 0, 12, 23, 16, '#37b85c');
  circ(ctx, -13, -6, 9, '#37b85c'); circ(ctx, 13, -6, 9, '#37b85c');
  circ(ctx, -13, -7, 6, '#ffffff'); circ(ctx, 13, -7, 6, '#ffffff');
  eye(ctx, -13, -7, 3); eye(ctx, 13, -7, 3);
  ell(ctx, 0, 16, 13, 9, '#d8f7c8');
  smile(ctx, 0, 6, 10); cheeks(ctx, 0, 10, 16);
  ell(ctx, -24, 24, 10, 6, '#2fae4e'); ell(ctx, 24, 24, 10, 6, '#2fae4e');
}
function pTurtle(ctx) {
  ell(ctx, 2, 10, 25, 17, '#2e7d6b');
  ell(ctx, 2, 8, 17, 12, '#37b85c');
  for (const [x, y] of [[-8, 2], [8, 2], [0, 14]]) circ(ctx, x, y, 5.5, '#ffd23f');
  circ(ctx, -26, 2, 9, '#6ee06e');
  eye(ctx, -29, 0); smile(ctx, -26, 4, 4);
  ell(ctx, -14, 27, 8, 5, '#6ee06e'); ell(ctx, 16, 27, 8, 5, '#6ee06e');
}
function pHedgehog(ctx) {
  ell(ctx, 4, 10, 24, 17, '#8a5a33');
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    tri(ctx, 4 + Math.cos(a) * 20, 10 + Math.sin(a) * 14,
      4 + Math.cos(a + 0.35) * 20, 10 + Math.sin(a + 0.35) * 14,
      4 + Math.cos(a + 0.17) * 32, 10 + Math.sin(a + 0.17) * 24, '#7a4a28');
  }
  circ(ctx, -22, 6, 11, '#f3d5a8');
  eye(ctx, -25, 3); circ(ctx, -32, 8, 3, '#2b2135'); cheeks(ctx, -20, 11, 7);
  circ(ctx, 10, -8, 6, '#d90429'); line(ctx, [[10, -14], [14, -20]], '#2fae4e', 3);
  ell(ctx, -10, 27, 7, 4.5, '#f3d5a8'); ell(ctx, 14, 27, 7, 4.5, '#f3d5a8');
}
function pSandcastle(ctx) {
  rect(ctx, -26, 2, 52, 28, '#f2c879');
  rect(ctx, -30, -22, 16, 30, '#f7d08a'); rect(ctx, 14, -22, 16, 30, '#f7d08a');
  rect(ctx, -9, -34, 18, 36, '#f2c879');
  for (const x of [-30, -20, 14, 24, -9, 3]) rect(ctx, x, x < -15 || x > 10 ? -28 : -40, 7, 8, '#f7d08a', 2);
  shape(ctx, '#8a5a33', () => { ctx.arc(0, 30, 9, Math.PI, 0); ctx.closePath(); });
  line(ctx, [[0, -40], [0, -56]], '#3a2b4f', 3);
  tri(ctx, 0, -56, 18, -51, 0, -45, '#ff5964');
  circ(ctx, -22, -8, 4, '#ff8fab'); circ(ctx, 22, -8, 4, '#4cc9f0');
}
function pSurfboard(ctx) {
  ell(ctx, 0, -4, 13, 38, '#ff5964', 0.18);
  ell(ctx, 0, -4, 6, 36, '#ffd23f', 0.18);
  ell(ctx, 0, -4, 2.6, 34, '#4cc9f0', 0.18);
}
function pSnowboard(ctx) {
  shape(ctx, '#4361ee', () => {
    ctx.moveTo(-36, 16); ctx.quadraticCurveTo(0, 26, 30, 14);
    ctx.quadraticCurveTo(40, 10, 38, 2); ctx.lineTo(28, 4);
    ctx.quadraticCurveTo(0, 14, -34, 6); ctx.closePath();
  });
  rect(ctx, -16, -4, 12, 12, '#3a2b4f', 3); rect(ctx, 8, -6, 12, 12, '#3a2b4f', 3);
  line(ctx, [[-30, 10], [30, 2]], '#ffd23f', 4);
}
function pTent(ctx) {
  tri(ctx, -34, 28, 34, 28, 0, -30, '#ff9f1c');
  tri(ctx, -14, 28, 14, 28, 0, -8, '#7a4a28');
  tri(ctx, -34, 28, 0, -30, 0, 28, '#fb8500');
  line(ctx, [[0, -30], [0, -46]], '#3a2b4f', 3);
  tri(ctx, 0, -46, 17, -41, 0, -35, '#4cc9f0');
  circ(ctx, -22, 18, 4, '#ffd23f');
}
function pCampfire(ctx) {
  line(ctx, [[-24, 26], [20, 14]], '#8a5a33', 8);
  line(ctx, [[24, 26], [-20, 14]], '#7a4a28', 8);
  shape(ctx, '#fb8500', () => {
    ctx.moveTo(0, -42); ctx.quadraticCurveTo(20, -12, 14, 10);
    ctx.quadraticCurveTo(8, 22, 0, 22); ctx.quadraticCurveTo(-14, 20, -14, 4);
    ctx.quadraticCurveTo(-14, -16, 0, -42); ctx.closePath();
  });
  shape(ctx, '#ffd23f', () => {
    ctx.moveTo(0, -22); ctx.quadraticCurveTo(11, -4, 7, 10);
    ctx.quadraticCurveTo(0, 18, -7, 10); ctx.quadraticCurveTo(-10, -6, 0, -22); ctx.closePath();
  });
  eye(ctx, -3, 2, 2); eye(ctx, 4, 2, 2); smile(ctx, 0, 5, 4);
  circ(ctx, -18, -30, 3, '#ffb703'); circ(ctx, 16, -38, 2.6, '#ff5964');
}
function pLemonade(ctx) {
  rect(ctx, -26, 6, 52, 24, '#c97b5a');
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : '#ffd23f';
    ctx.beginPath(); ctx.roundRect(-30 + i * 12, -26, 12, 15, 3); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  }
  line(ctx, [[-26, -11], [-26, 30]], '#8a5a33', 5); line(ctx, [[26, -11], [26, 30]], '#8a5a33', 5);
  rect(ctx, -9, -8, 18, 16, '#ffe66d', 3);
  circ(ctx, 9, -10, 7, '#ffd23f'); circ(ctx, 9, -10, 4, '#fff3d6');
  line(ctx, [[4, -8], [12, -22]], '#ff5964', 4);
}
function pWatermelon(ctx) {
  shape(ctx, '#2fae4e', () => { ctx.arc(0, -8, 28, 0, Math.PI); ctx.closePath(); });
  shape(ctx, '#ff5964', () => { ctx.arc(0, -8, 23, 0, Math.PI); ctx.closePath(); });
  for (const [x, y] of [[-14, 4], [0, 10], [14, 4], [-7, 14], [8, 15]]) ell(ctx, x, y, 2.4, 3.6, '#3a2b4f');
  line(ctx, [[0, -8], [4, -20]], '#2fae4e', 4);
  ell(ctx, 12, -18, 9, 5, '#37b85c', 0.5);
}
function pMushroom(ctx) {
  rect(ctx, -9, 2, 18, 26, '#fff3d6', 6);
  shape(ctx, '#d90429', () => { ctx.arc(0, 4, 30, Math.PI, 0); ctx.closePath(); });
  circ(ctx, -15, -12, 6, '#ffffff'); circ(ctx, 12, -18, 7, '#ffffff'); circ(ctx, 2, -6, 4.5, '#ffffff');
  eye(ctx, -4, 12, 2.2); eye(ctx, 4, 12, 2.2); smile(ctx, 0, 15, 4.5); cheeks(ctx, 0, 17, 8);
}

// ---- prop registry ---------------------------------------------------
// Variant names (snowman2, kite2...) reuse a painter so two diffs in one
// scene can share a kind without sharing a label or a hit circle.

const PAINTERS = {
  tree: pTree, blossom: pBlossom, appleTree: pAppleTree, pine: pPine,
  palm: pPalm, house: pHouse, stall: pStall, lamp: pLamp, fence: pFence,
  bush: pBush, cloud: pCloud, flower: pFlower, sunflower: pSunflower,
  tulip: pTulip, pumpkin: pPumpkin, snowman: pSnowman,
  scarecrow: pScarecrow, kite: pKite, sled: pSled, balloon: pBalloon,
  snowball: pSnowball, beehive: pBeehive, lantern: pLantern, bike: pBike,
  cat: pCat, fox: pFox, dog: pDog, reindeer: pReindeer, bird: pBird,
  owl: pOwl, butterfly: pButterfly, snowflake: pSnowflake, duck: pDuck,
  penguin: pPenguin, boat: pBoat, iceskate: pIceskate, umbrella: pUmbrella,
  igloo: pIgloo, icecream: pIcecream, cocoa: pCocoa, frog: pFrog,
  turtle: pTurtle, hedgehog: pHedgehog, sandcastle: pSandcastle,
  surfboard: pSurfboard, snowboard: pSnowboard, tent: pTent,
  campfire: pCampfire, lemonade: pLemonade, watermelon: pWatermelon,
  mushroom: pMushroom,
};
for (const base of Object.keys(PAINTERS)) PAINTERS[base + '2'] = PAINTERS[base];

export const PROP_KINDS = Object.keys(PAINTERS);

export function drawProp(ctx, kind, x, y, scale, pal, flip = 1) {
  const painter = PAINTERS[kind] || pBush;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);
  // soft ground shadow so props sit IN the diorama, not on it
  ctx.beginPath();
  ctx.ellipse(0, 31, 24, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(58,43,79,0.18)';
  ctx.fill();
  painter(ctx, pal);
  ctx.restore();
}

// Sun / moon badge that sits in each panel's sky corner and names the
// season by colour alone (colours don't count — the badge says so).
export function drawSkyBadge(ctx, x, y, season) {
  ctx.save();
  ctx.translate(x, y);
  if (season === 'winter') {
    circ(ctx, 0, 0, 17, '#f4fbff');
    circ(ctx, -7, -6, 4, '#cfe9ff'); circ(ctx, 7, 7, 3.4, '#cfe9ff');
    circ(ctx, 8, -8, 2.6, '#cfe9ff');
    eye(ctx, -5, 1, 2.2); eye(ctx, 5, 1, 2.2); smile(ctx, 0, 4, 5);
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, [[Math.cos(a) * 20, Math.sin(a) * 20],
        [Math.cos(a) * 29, Math.sin(a) * 29]], '#ffb703', 5);
    }
    circ(ctx, 0, 0, 18, season === 'autumn' ? '#fb8500' : '#ffd23f');
    eye(ctx, -6, -2); eye(ctx, 6, -2); smile(ctx, 0, 2, 7); cheeks(ctx, 0, 4, 11);
  }
  ctx.restore();
}
