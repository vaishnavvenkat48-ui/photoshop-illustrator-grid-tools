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
for (const t of GM.TYPES) { const o = GM.build(GM.merge({ type: t }), W, H); assert(o.guides.length + o.lines.length + o.curves.length > 0, t); }
r = GM.build(GM.merge({ type: 'Harmonic armature (diagonals)' }), W, H); assert.strictEqual(r.lines.length, 6);
assert.strictEqual(GM.shade('808080', -0.5), '404040');
// Every grid fits the canvas: landscape and portrait, stretched and golden-proportioned, mirrored
for (const [cw, ch] of [[1000, 600], [600, 1000], [800, 800]]) for (const keepRatio of [false, true]) for (const flip of [false, true]) {
  for (const t of GM.TYPES) {
    const o = GM.build(GM.merge({ type: t, keepRatio, flipH: flip, flipV: flip }), cw, ch);
    const pts = [];
    o.lines.forEach(l => pts.push([l[0], l[1]], [l[2], l[3]]));
    o.curves.forEach(c => c.forEach(q => pts.push(q[0], q[3], GM.bez(q, 0.5))));
    o.guides.forEach(g => assert(g[1] >= -1e-6 && g[1] <= (g[0] == 'v' ? cw : ch) + 1e-6, t + ' guide inside'));
    for (const p of pts) assert(p[0] > -1e-6 && p[0] < cw + 1e-6 && p[1] > -1e-6 && p[1] < ch + 1e-6, `${t} ${cw}x${ch} point inside: ${p}`);
  }
}
// Golden spiral: one continuous curve that spans the whole canvas when stretched
{
  const o = GM.build(GM.merge({ type: 'Golden spiral (curve only)' }), 1000, 600), sp = o.curves[0];
  for (let i = 1; i < sp.length; i++) { near(sp[i][0][0], sp[i - 1][3][0], 'spiral joins x'); near(sp[i][0][1], sp[i - 1][3][1], 'spiral joins y'); }
  near(sp[0][0][0], 0, 'spiral starts at left edge'); near(sp[0][0][1], 600, 'spiral starts at bottom');
  near(sp[1][0][1], 0, 'spiral touches top edge');
  // keep ratio: frame is 1.618:1, centred
  const k = GM.build(GM.merge({ type: 'Fibonacci rectangles', keepRatio: true }), 1000, 1000);
  near(k.lines[0][1], (1000 - 1000 / GM.PHI) / 2, 'golden frame centred vertically');
}
// Hierarchical: ratios 1,2,3,5,8 split the width proportionally (the Fibonacci progression grid)
{
  const e = GM.ratioEdges(1900, '1,2,3,5,8', 0, 0);
  near(e[1], 100, 'first cell'); near(e[3], 300, 'second cell'); near(e[9], 1900, 'fills the canvas');
  const g = GM.build(GM.merge({ type: 'Hierarchical grid', colRatios: '1,3', rowRatios: '', gutter: 20, margin: 40 }), 1000, 600);
  assert.deepStrictEqual(g.guides.filter(x => x[0] == 'v').map(x => x[1]), [40, 265, 285, 960]);   // 900 usable split 1:3 -> 225 + 675
  assert.throws(() => GM.ratioEdges(100, '1,-2', 0, 0));
}
// Radial: rings centred, outermost touches the shorter side
{
  const r = GM.build(GM.merge({ type: 'Radial grid', rows: 4, cols: 8 }), 1000, 600);
  assert.strictEqual(r.curves.length, 4); assert.strictEqual(r.lines.length, 8);
  near(r.curves[3][0][0][0], 500 + 300, 'outer ring radius');
}
// Rule of triangles: perpendicular feet lie on the diagonal at right angles
{
  const t = GM.build(GM.merge({ type: 'Rule of triangles' }), 1000, 600).lines;
  const d = [1000, 600], v = [t[1][2] - t[1][0], t[1][3] - t[1][1]];
  near(d[0] * v[0] + d[1] * v[1], 0, 'perpendicular');
}
{ // Fibonacci grid matches the reference sheet: 1549 x 2000, lines at 1,3,6,11 units across and 1,3,6,11,19 down
  const r = GM.build(GM.merge({ type: 'Fibonacci grid', colRatios: '1,2,3,5,8' }), 1549, 2000), u = 1549 / 19;
  const xs = r.guides.filter(g => g[0] == 'v').map(g => g[1]), ys = r.guides.filter(g => g[0] == 'h').map(g => g[1]);
  [1, 3, 6, 11].forEach((k, i) => near(xs[i], k * u, 'fib x' + k));
  [1, 3, 6, 11, 19].forEach((k, i) => near(ys[i], k * u, 'fib y' + k));
  if (xs.length != 4 || ys.length != 5) throw new Error('fib line count ' + xs.length + ',' + ys.length);
  const f = GM.build(GM.merge({ type: 'Fibonacci grid', flipH: true }), 1549, 2000);
  near(f.guides[0][1], 1549 - u, 'fib flipH');
}
console.log('all math checks passed');
