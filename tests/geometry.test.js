// Node self-check of GridMaker's pure geometry.
const fs = require('fs'), assert = require('assert'), path = require('path');
eval(fs.readFileSync(path.join(__dirname, '..', 'GridMaker.jsx'), 'utf8') + ';global.GM=GM;');
const near = (a, b, m) => assert(Math.abs(a - b) < 1e-6, m + ': ' + a + ' vs ' + b);

// SVD reconstructs every plane matrix
for (const deg of [30, Math.atan(0.5) * 180 / Math.PI]) for (const pl of ['Top', 'Left', 'Right']) {
  const M = GM.planeMatrix(pl, deg), s = GM.svd(M);
  const R = t => [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]];
  const mul = (X, Y) => [[X[0][0]*Y[0][0]+X[0][1]*Y[1][0], X[0][0]*Y[0][1]+X[0][1]*Y[1][1]], [X[1][0]*Y[0][0]+X[1][1]*Y[1][0], X[1][0]*Y[0][1]+X[1][1]*Y[1][1]]];
  const P = mul(R(s.r2), mul([[s.sx, 0], [0, s.sy]], R(s.r1)));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) near(P[i][j], M[i][j], pl + deg);
  assert(s.sy > 0, 'no mirror');
}
// Top face of box matches Top plane matrix applied to a w x d square
const f = GM.boxFaces(10, 10, 10, 30), c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
near(f.top[1][0] - f.top[0][0], 10 * c, 'top edge x'); near(f.top[1][1] - f.top[0][1], -10 * s, 'top edge y');

// Columns
const W = 1000, H = 600;
let r = GM.build(GM.merge({ type: 'Column grid', cols: 4, gutter: 20, margin: 50 }), W, H);
const v = r.guides.filter(g => g[0] == 'v').map(g => g[1]);
assert.deepStrictEqual(v, [50, 260, 280, 490, 510, 720, 740, 950]);
assert.throws(() => GM.build(GM.merge({ type: 'Column grid', cols: 100, gutter: 20, margin: 50 }), W, H));

// Isometric: every segment inside the canvas, at +-30 deg or vertical, and lattice crossings shared
r = GM.build(GM.merge({ type: 'Isometric (30 deg)', size: 20 }), W, H);
for (const l of r.lines) {
  for (const p of [[l[0], l[1]], [l[2], l[3]]]) assert(p[0] > -1e-6 && p[0] < W + 1e-6 && p[1] > -1e-6 && p[1] < H + 1e-6, 'inside');
  const a = Math.abs(Math.atan2(l[3] - l[1], l[2] - l[0]) * 180 / Math.PI) % 180;
  assert([30, 150, 90].some(x => Math.abs(a - x) < 1e-6), 'angle ' + a);
}
// a vertical at x = 20/(2tan30) = 17.32 passes the crossing of y=tan30 x and y=-tan30 x + 20
const xv = 20 / (2 * Math.tan(Math.PI / 6));
near(Math.tan(Math.PI / 6) * xv, -Math.tan(Math.PI / 6) * xv + 20, 'crossing');
assert(r.lines.some(l => Math.abs(l[0] - xv) < 1e-6 && Math.abs(l[2] - xv) < 1e-6), 'vertical at crossing');

// Every type builds without error
for (const t of GM.TYPES) { const o = GM.build(GM.merge({ type: t }), W, H); assert(o.guides.length + o.lines.length > 0, t); }
r = GM.build(GM.merge({ type: 'Harmonic armature (diagonals)' }), W, H); assert.strictEqual(r.lines.length, 6);
assert.strictEqual(GM.shade('808080', -0.5), '404040');
console.log('all math checks passed');
