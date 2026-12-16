/*  GridMaker.jsx  -  layout grids, saved grid presets and isometric drawing tools.
    Works in Adobe Photoshop and Adobe Illustrator (ExtendScript, CC 2020+).
    Run it from File > Scripts > GridMaker (after install) or File > Scripts > Browse...
    Units: pixels in Photoshop, points in Illustrator.                                  */

var GM = {};

GM.GROUPS = [
    ['Layout', ['Column grid', 'Row grid', 'Modular grid', 'Hierarchical grid', 'Manuscript (single column)', 'Baseline grid', 'Square grid']],
    ['Composition', ['Rule of thirds', 'Golden ratio (phi grid)', 'Harmonic armature (diagonals)', 'Rule of triangles', 'Radial grid']],
    ['Golden & abstract', ['Golden spiral', 'Golden spiral (curve only)', 'Fibonacci rectangles', 'Fibonacci grid', 'Golden circles', 'Golden composite']],
    ['Isometric', ['Isometric (30 deg)', 'Dimetric 2:1 (pixel art)', 'Custom axonometric']]
];
GM.TYPES = [];
(function () { for (var i = 0; i < GM.GROUPS.length; i++) GM.TYPES = GM.TYPES.concat(GM.GROUPS[i][1]); })();

// Which settings each grid type uses; the rest are greyed out.
GM.FLIP = ['keepRatio', 'flipH', 'flipV'];
GM.USES = {
    'Column grid': ['cols', 'gutter', 'margin'],
    'Row grid': ['rows', 'gutter', 'margin'],
    'Modular grid': ['cols', 'rows', 'gutter', 'margin'],
    'Hierarchical grid': ['colRatios', 'rowRatios', 'gutter', 'margin'],
    'Manuscript (single column)': ['margin'],
    'Baseline grid': ['size', 'margin'],
    'Square grid': ['size'],
    'Rule of thirds': [],
    'Golden ratio (phi grid)': [],
    'Harmonic armature (diagonals)': [],
    'Rule of triangles': ['flipH', 'flipV'],
    'Radial grid': ['rows', 'cols'],
    'Golden spiral': GM.FLIP, 'Golden spiral (curve only)': GM.FLIP, 'Fibonacci rectangles': GM.FLIP,
    'Golden circles': GM.FLIP, 'Golden composite': GM.FLIP,
    'Fibonacci grid': ['colRatios', 'flipH', 'flipV'],
    'Isometric (30 deg)': ['size', 'verticals'],
    'Dimetric 2:1 (pixel art)': ['size', 'verticals'],
    'Custom axonometric': ['size', 'angle', 'verticals']
};
GM.LABELS = {   // field names that read differently per type
    'Radial grid': { rows: 'Rings', cols: 'Spokes' },
    'Baseline grid': { size: 'Line spacing', margin: 'Top offset' },
    'Square grid': { size: 'Cell size' },
    'Fibonacci grid': { colRatios: 'Sequence' }
};

GM.DEFAULTS = { type: 'Column grid', cols: 12, rows: 6, gutter: 20, margin: 40, size: 20, angle: 30,
                colRatios: '1,2,3,5,8', rowRatios: '1,2,3,5,8',
                lw: 1, color: '00AEEF', output: 'Guides', verticals: true, keepRatio: false, flipH: false, flipV: false };

GM.BUILTIN = {
    '12-column web': { type: 'Column grid', cols: 12, gutter: 24, margin: 80 },
    '6 x 4 modular': { type: 'Modular grid', cols: 6, rows: 4, gutter: 20, margin: 40 },
    'Fibonacci grid (square unit)': { type: 'Fibonacci grid', colRatios: '1,2,3,5,8', output: 'Lines', color: '333333', lw: 2 },
    'Fibonacci progression': { type: 'Hierarchical grid', colRatios: '1,2,3,5,8', rowRatios: '1,2,3,5,8', gutter: 0, margin: 0 },
    'Sidebar + content (hierarchical)': { type: 'Hierarchical grid', colRatios: '1,3', rowRatios: '1,6,1', gutter: 20, margin: 40 },
    'Baseline 8': { type: 'Baseline grid', size: 8, margin: 0 },
    'Rule of thirds': { type: 'Rule of thirds' },
    'Golden spiral': { type: 'Golden spiral', output: 'Lines', color: '888888' },
    'Golden composite': { type: 'Golden composite', output: 'Lines', color: '888888' },
    'Isometric 20': { type: 'Isometric (30 deg)', size: 20, output: 'Lines', color: 'C8C8C8' },
    'Pixel art 2:1, 32 px tile': { type: 'Dimetric 2:1 (pixel art)', size: 16, output: 'Lines', color: 'C8C8C8' }
};

GM.uses = function (type, key) {
    var u = GM.USES[type] || [], i;
    for (i = 0; i < u.length; i++) if (u[i] == key) return true;
    return false;
};

GM.MAX_LINES = 3000;

GM.merge = function (o) {
    var s = {}, k;
    for (k in GM.DEFAULTS) s[k] = GM.DEFAULTS[k];
    for (k in o) s[k] = o[k];
    return s;
};

/* ---------- pure geometry (no Adobe API; y points DOWN, origin top-left) ---------- */

// Edges of n equal cells across `total` with gutters and outer margins.
GM.edges = function (total, n, gutter, margin) {
    n = Math.round(n);
    var cell = (total - 2 * margin - (n - 1) * gutter) / n, e = [], i, a;
    if (!(n >= 1) || !(cell > 0)) throw new Error('Grid does not fit: lower the count, gutter or margin.');
    for (i = 0; i < n; i++) { a = margin + i * (cell + gutter); e.push(a, a + cell); }
    return e;
};

// Segment of the line nx*x + ny*y = c inside the W x H rectangle, or null.
GM.clip = function (nx, ny, c, W, H) {
    var pts = [], eps = 1e-7, best = null, bd = eps, i, j, d;
    function add(x, y) { if (x >= -eps && x <= W + eps && y >= -eps && y <= H + eps) pts.push([x, y]); }
    if (Math.abs(ny) > eps) { add(0, c / ny); add(W, (c - nx * W) / ny); }
    if (Math.abs(nx) > eps) { add(c / nx, 0); add((c - ny * H) / nx, H); }
    for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
        d = Math.abs(pts[i][0] - pts[j][0]) + Math.abs(pts[i][1] - pts[j][1]);
        if (d > bd) { bd = d; best = [pts[i][0], pts[i][1], pts[j][0], pts[j][1]]; }
    }
    return best;
};

// Line through (px,py) with direction (dx,dy), clipped to the rectangle.
GM.through = function (px, py, dx, dy, W, H) {
    var l = Math.sqrt(dx * dx + dy * dy), nx = -dy / l, ny = dx / l;
    return GM.clip(nx, ny, nx * px + ny * py, W, H);
};

// All parallel lines n.p = k*step (n is a unit normal) that cross the rectangle.
GM.family = function (nx, ny, step, W, H, out) {
    var cs = [0, nx * W, ny * H, nx * W + ny * H], lo = Math.min.apply(null, cs), hi = Math.max.apply(null, cs), k, seg;
    if ((hi - lo) / step > GM.MAX_LINES) throw new Error('Too many lines: increase the size.');
    for (k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9; k++) {
        seg = GM.clip(nx, ny, k * step, W, H);
        if (seg) out.push(seg);
    }
};

// Edges of cells whose widths follow ratios like "1,2,3,5,8" (hierarchical grids).
GM.ratioEdges = function (total, ratios, gutter, margin) {
    var r = String(ratios).split(/[\s,;]+/), w = [], sum = 0, i, e = [], a;
    for (i = 0; i < r.length; i++) if (r[i] !== '') {
        var v = parseFloat(r[i]);
        if (!(v > 0)) throw new Error('Ratios must be positive numbers like 1,2,3,5,8.');
        w.push(v); sum += v;
    }
    if (!w.length) return null;
    var avail = total - 2 * margin - (w.length - 1) * gutter;
    if (!(avail > 0)) throw new Error('Grid does not fit: lower the gutter or margin.');
    a = margin;
    for (i = 0; i < w.length; i++) { e.push(a, a + avail * w[i] / sum); a += avail * w[i] / sum + gutter; }
    return e;
};

// Fibonacci grid: one square unit sized so the sequence spans the short side, lines at the
// running sums; on the long side the sequence keeps growing (a+b) until it leaves the canvas.
GM.fibLines = function (W, H, seq) {
    var r = String(seq).split(/[\s,;]+/), q = [], sum = 0, i, v;
    for (i = 0; i < r.length; i++) if (r[i] !== '') {
        v = parseFloat(r[i]);
        if (!(v > 0)) throw new Error('Sequence must be positive numbers like 1,2,3,5,8.');
        q.push(v); sum += v;
    }
    if (!q.length) throw new Error('Enter a sequence like 1,2,3,5,8.');
    var u = Math.min(W, H) / sum;
    function run(total) {
        var out = [], a = 0, k = 0, s = q.slice(0);
        while (true) {
            if (k >= s.length) { if (s.length < 2) break; s.push(s[k - 1] + s[k - 2]); }
            a += s[k++] * u;
            if (a >= total - 0.5) break;   // the edge itself is not a line
            out.push(a);
        }
        return out;
    }
    return { x: run(W), y: run(H), unit: u };
};

GM.PHI = (1 + Math.sqrt(5)) / 2;
GM.K = 0.5522847498;   // cubic Bezier handle length for a quarter circle

// Quarter arc from S to E around centre C, as one cubic [p0, c1, c2, p3].
GM.quarter = function (S, E, C) {
    var k = GM.K;
    return [S, [S[0] + k * (E[0] - C[0]), S[1] + k * (E[1] - C[1])], [E[0] + k * (S[0] - C[0]), E[1] + k * (S[1] - C[1])], E];
};
GM.circle = function (cx, cy, r) {
    var p = [[cx + r, cy], [cx, cy + r], [cx - r, cy], [cx, cy - r]], C = [cx, cy], out = [], i;
    for (i = 0; i < 4; i++) out.push(GM.quarter(p[i], p[(i + 1) % 4], C));
    return out;
};

// Squares cut from a PHI x 1 golden rectangle, spiralling inward: left, top, right, bottom...
GM.goldenTiles = function (n) {
    var x = 0, y = 0, w = GM.PHI, h = 1, out = [], i, d, s, sq;
    for (i = 0; i < n; i++) {
        d = i % 4;
        if (d == 0) { s = h; sq = [x, y, s]; x += s; w -= s; }
        else if (d == 1) { s = w; sq = [x, y, s]; y += s; h -= s; }
        else if (d == 2) { s = h; sq = [x + w - s, y, s]; w -= s; }
        else { s = w; sq = [x, y + h - s, s]; h -= s; }
        out.push({ d: d, sq: sq, rest: [x, y, w, h] });
    }
    return out;
};

// Golden family, drawn in a PHI x 1 frame, then mapped onto the canvas (see GM.frameMap).
GM.golden = function (t, s, map, L, CV) {
    var tiles = GM.goldenTiles(t == 'Golden circles' ? 7 : 11), i, q, x, y, z, d, P = GM.PHI;
    var wantRect = t != 'Golden spiral (curve only)', wantSpiral = t != 'Fibonacci rectangles' && t != 'Golden circles';
    var wantCircles = t == 'Golden circles' || t == 'Golden composite', spiral = [];
    function seg(a, b, c, e) { var p = map(a, b), r = map(c, e); L.push([p[0], p[1], r[0], r[1]]); }
    function curve(cubics) {
        var out = [], j, k;
        for (j = 0; j < cubics.length; j++) { out.push([]); for (k = 0; k < 4; k++) out[j].push(map(cubics[j][k][0], cubics[j][k][1])); }
        CV.push(out);
    }
    for (i = 0; i < tiles.length; i++) {
        q = tiles[i]; x = q.sq[0]; y = q.sq[1]; z = q.sq[2]; d = q.d;
        if (wantRect) {   // the cut between this square and the rest
            if (d == 0) seg(x + z, y, x + z, y + z); else if (d == 1) seg(x, y + z, x + z, y + z);
            else if (d == 2) seg(x, y, x, y + z); else seg(x, y, x + z, y);
        }
        if (d == 0) spiral.push(GM.quarter([x, y + z], [x + z, y], [x + z, y + z]));
        else if (d == 1) spiral.push(GM.quarter([x, y], [x + z, y + z], [x, y + z]));
        else if (d == 2) spiral.push(GM.quarter([x + z, y], [x, y + z], [x, y]));
        else spiral.push(GM.quarter([x + z, y + z], [x, y], [x + z, y]));
        if (wantCircles && (t == 'Golden circles' || i < 4)) curve(GM.circle(x + z / 2, y + z / 2, z / 2));
    }
    if (wantSpiral) curve(spiral);
    if (t == 'Golden composite') {   // the two diagonals that cross at the spiral's eye
        var r = tiles[tiles.length - 1].rest, eye = [r[0] + r[2] / 2, r[1] + r[3] / 2];
        var rects = [[0, 0, P, 1], tiles[0].rest], j, best, bd, c, n, len, dist, sg;
        for (j = 0; j < 2; j++) {
            q = rects[j]; best = null; bd = 1e9;
            for (c = 0; c < 2; c++) {   // pick whichever diagonal of this rect passes the eye
                var A = [q[0], q[1] + (c ? q[3] : 0)], B = [q[0] + q[2], q[1] + (c ? 0 : q[3])];
                n = [-(B[1] - A[1]), B[0] - A[0]]; len = Math.sqrt(n[0] * n[0] + n[1] * n[1]);
                dist = Math.abs((eye[0] - A[0]) * n[0] + (eye[1] - A[1]) * n[1]) / len;
                if (dist < bd) { bd = dist; best = [n[0] / len, n[1] / len, (A[0] * n[0] + A[1] * n[1]) / len]; }
            }
            sg = GM.clip(best[0], best[1], best[2], P, 1);
            if (sg) seg(sg[0], sg[1], sg[2], sg[3]);
        }
    }
};

// Maps the PHI x 1 golden frame onto the W x H canvas: stretches to fill it (or keeps the
// golden proportion, centred), turns upright on portrait canvases, and mirrors on request.
GM.frameMap = function (s, W, H) {
    var P = GM.PHI, land = W >= H, bw = W, bh = H, ox = 0, oy = 0, ar = land ? P : 1 / P;
    if (s.keepRatio) {
        if (W / H > ar) { bw = H * ar; ox = (W - bw) / 2; } else { bh = W / ar; oy = (H - bh) / 2; }
    }
    return function (u, v) {
        var a = land ? u / P : v, b = land ? v : u / P;   // 0..1 across and down the target box
        if (s.flipH) a = 1 - a;
        if (s.flipV) b = 1 - b;
        return [ox + a * bw, oy + b * bh];
    };
};

// Point on a cubic at t, and a cubic turned into short straight segments (Photoshop has no curve stroke).
GM.bez = function (c, t) {
    var u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
};
GM.flatten = function (curves, steps) {
    var segs = [], i, j, k, prev, p;
    for (i = 0; i < curves.length; i++) for (j = 0; j < curves[i].length; j++) {
        prev = curves[i][j][0];
        for (k = 1; k <= steps; k++) { p = GM.bez(curves[i][j], k / steps); segs.push([prev[0], prev[1], p[0], p[1]]); prev = p; }
    }
    return segs;
};

GM.axoAngle = function (s) {
    if (s.type == 'Isometric (30 deg)') return 30;
    if (s.type == 'Dimetric 2:1 (pixel art)') return Math.atan(0.5) * 180 / Math.PI; // 26.565
    return s.angle;
};

// Returns { guides: [['v'|'h', pos]...], lines: [[x1,y1,x2,y2]...], curves: [[cubic...]...] }
// for settings s on a W x H canvas. Everything is computed from W and H, so it always fills the canvas.
GM.build = function (s, W, H) {
    var g = [], L = [], CV = [], t = s.type, e, i, x, y, seen = {};
    if (!(W > 0 && H > 0)) throw new Error('The canvas has no size.');
    function vg(p) { if (!seen['v' + p]) { seen['v' + p] = 1; g.push(['v', p]); } }
    function hg(p) { if (!seen['h' + p]) { seen['h' + p] = 1; g.push(['h', p]); } }
    function needSize() { if (!(s.size >= 1)) throw new Error('Size must be at least 1.'); }

    if (t == 'Column grid' || t == 'Modular grid') {
        e = GM.edges(W, s.cols, s.gutter, s.margin);
        for (i = 0; i < e.length; i++) vg(e[i]);
        hg(s.margin); hg(H - s.margin);
    }
    if (t == 'Row grid' || t == 'Modular grid') {
        e = GM.edges(H, s.rows, s.gutter, s.margin);
        for (i = 0; i < e.length; i++) hg(e[i]);
        vg(s.margin); vg(W - s.margin);
    }
    if (t == 'Hierarchical grid') {
        e = GM.ratioEdges(W, s.colRatios, s.gutter, s.margin) || [s.margin, W - s.margin];
        for (i = 0; i < e.length; i++) vg(e[i]);
        e = GM.ratioEdges(H, s.rowRatios, s.gutter, s.margin) || [s.margin, H - s.margin];
        for (i = 0; i < e.length; i++) hg(e[i]);
    }
    if (t == 'Fibonacci grid') {
        var fl = GM.fibLines(W, H, s.colRatios);
        for (i = 0; i < fl.x.length; i++) vg(s.flipH ? W - fl.x[i] : fl.x[i]);
        for (i = 0; i < fl.y.length; i++) hg(s.flipV ? H - fl.y[i] : fl.y[i]);
    }
    if (t == 'Rule of triangles') {   // one diagonal plus perpendiculars from the other two corners
        var A = [0, 0], B = [W, H], P2 = [[W, 0], [0, H]], dd = W * W + H * H, k2, ft, fx = function (p) {
            return [s.flipH ? W - p[0] : p[0], s.flipV ? H - p[1] : p[1]];
        };
        var a1 = fx(A), b1 = fx(B); L.push([a1[0], a1[1], b1[0], b1[1]]);
        for (k2 = 0; k2 < 2; k2++) {
            ft = ((P2[k2][0] - A[0]) * W + (P2[k2][1] - A[1]) * H) / dd;
            a1 = fx(P2[k2]); b1 = fx([A[0] + ft * W, A[1] + ft * H]); L.push([a1[0], a1[1], b1[0], b1[1]]);
        }
    }
    if (t == 'Radial grid') {   // concentric rings and spokes, centred and sized to fit the canvas
        var rings = Math.round(s.rows), spokes = Math.round(s.cols), R = Math.min(W, H) / 2, cx = W / 2, cy = H / 2, an;
        if (!(rings >= 1 && rings <= 200 && spokes >= 0 && spokes <= 720)) throw new Error('Use 1-200 rings and 0-720 spokes.');
        for (i = 1; i <= rings; i++) CV.push(GM.circle(cx, cy, R * i / rings));
        for (i = 0; i < spokes; i++) { an = -Math.PI / 2 + 2 * Math.PI * i / spokes; L.push([cx, cy, cx + R * Math.cos(an), cy + R * Math.sin(an)]); }
    }
    if (/^Golden (spiral|circles|composite)|^Fibonacci rectangles/.test(t)) GM.golden(t, s, GM.frameMap(s, W, H), L, CV);
    if (t == 'Manuscript (single column)') {
        e = GM.edges(W, 1, 0, s.margin); vg(e[0]); vg(e[1]);
        hg(s.margin); hg(H - s.margin);
    }
    if (t == 'Baseline grid') {
        needSize();
        if (H / s.size > GM.MAX_LINES) throw new Error('Too many lines: increase the size.');
        for (y = s.margin; y <= H + 1e-9; y += s.size) hg(y);
    }
    if (t == 'Square grid') {
        needSize();
        if ((W + H) / s.size > GM.MAX_LINES) throw new Error('Too many lines: increase the size.');
        for (x = 0; x <= W + 1e-9; x += s.size) vg(x);
        for (y = 0; y <= H + 1e-9; y += s.size) hg(y);
    }
    if (t == 'Rule of thirds') { vg(W / 3); vg(2 * W / 3); hg(H / 3); hg(2 * H / 3); }
    if (t == 'Golden ratio (phi grid)') {
        var phi = 0.6180339887;
        vg(W * (1 - phi)); vg(W * phi); hg(H * (1 - phi)); hg(H * phi);
    }
    if (t == 'Harmonic armature (diagonals)') {
        L.push(GM.through(0, 0, W, H, W, H), GM.through(W, 0, -W, H, W, H));       // the two diagonals
        L.push(GM.through(0, 0, H, W, W, H), GM.through(W, H, H, W, W, H));        // reciprocals of the anti-diagonal
        L.push(GM.through(W, 0, -H, W, W, H), GM.through(0, H, -H, W, W, H));      // reciprocals of the main diagonal
        vg(W / 2); hg(H / 2);
    }
    if (t == 'Isometric (30 deg)' || t == 'Dimetric 2:1 (pixel art)' || t == 'Custom axonometric') {
        needSize();
        var deg = GM.axoAngle(s);
        if (!(deg > 1 && deg < 89)) throw new Error('Angle must be between 1 and 89 degrees.');
        var tn = Math.tan(deg * Math.PI / 180), r = Math.sqrt(1 + tn * tn);
        // lines y = +-tan*x + k*size; size is the vertical distance between parallel lines
        GM.family(-tn / r, 1 / r, s.size / r, W, H, L);
        GM.family(tn / r, 1 / r, s.size / r, W, H, L);
        if (s.verticals) GM.family(1, 0, s.size / (2 * tn), W, H, L);   // verticals pass through every crossing
    }
    for (i = 0; i < L.length; i++) if (!L[i]) { L.splice(i, 1); i--; }
    return { guides: g, lines: L, curves: CV };
};

/* ---------- isometric math ---------- */

// 2x2 matrix [[a,b],[c,d]] (y down) that lays flat, front-view art onto a cube face.
GM.planeMatrix = function (plane, deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    if (plane == 'Right') return [[c, 0], [-s, 1]];
    if (plane == 'Left') return [[c, 0], [s, 1]];
    if (plane == 'Top') return [[c, c], [-s, s]];
    throw new Error('Unknown plane ' + plane);
};

// M = Rot(r2) * diag(sx, sy) * Rot(r1): lets Photoshop do any 2x2 transform as rotate, scale, rotate.
GM.svd = function (M) {
    var a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    var E = (a + d) / 2, F = (a - d) / 2, G = (c + b) / 2, H = (c - b) / 2;
    var Q = Math.sqrt(E * E + H * H), R = Math.sqrt(F * F + G * G);
    var a1 = Math.atan2(G, F), a2 = Math.atan2(H, E);
    return { r1: (a2 - a1) / 2, sx: Q + R, sy: Q - R, r2: (a2 + a1) / 2 };
};

// Faces of a w x d x h box (y down), front-bottom corner at the origin.
GM.boxFaces = function (w, d, h, deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    function p(i, j, k) { return [i * w * c - j * d * c, -i * w * s - j * d * s - k * h]; } // i: width, j: depth, k: height
    return {
        top: [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)],
        left: [p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1)],
        right: [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]
    };
};

GM.shade = function (hex, f) { // f > 0 lightens, f < 0 darkens
    var n = parseInt(hex, 16), out = '', i, v;
    for (i = 16; i >= 0; i -= 8) {
        v = (n >> i) & 255;
        v = Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f));
        out += (v < 16 ? '0' : '') + v.toString(16);
    }
    return out.toUpperCase();
};

GM.cleanHex = function (h) {
    h = String(h).replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('Colour must be a 6-digit hex value like 00AEEF.');
    return h.toUpperCase();
};

/* ---------- presets on disk ---------- */

GM.presetFile = function () {
    var f = new Folder(Folder.userData + '/GridMaker');
    if (!f.exists) f.create();
    return new File(f.fsName + '/presets.txt');
};
GM.loadPresets = function () {
    var f = GM.presetFile(), txt;
    if (!f.exists) return {};
    f.encoding = 'UTF-8'; f.open('r'); txt = f.read(); f.close();
    try { return eval(txt) || {}; } catch (e) { return {}; }
};
GM.savePresets = function (p) {
    var f = GM.presetFile();
    f.encoding = 'UTF-8'; f.open('w'); f.write(p.toSource()); f.close();
};

/* ---------- Photoshop ---------- */

GM.ps = {
    inPx: function (fn) {
        if (!app.documents.length) throw new Error('Open a document first.');
        var ru = app.preferences.rulerUnits;
        app.preferences.rulerUnits = Units.PIXELS;
        try { GM._job = fn; app.activeDocument.suspendHistory('GridMaker', 'GM._job()'); }
        finally { app.preferences.rulerUnits = ru; }
    },
    color: function (hex) { var c = new SolidColor(); c.rgb.hexValue = hex; return c; },
    fillSegs: function (doc, segs, lw, hex) {
        var i, s, dx, dy, l, ox, oy, h = lw / 2;
        doc.selection.deselect();
        for (i = 0; i < segs.length; i++) {
            s = segs[i]; dx = s[2] - s[0]; dy = s[3] - s[1]; l = Math.sqrt(dx * dx + dy * dy);
            if (l < 1e-6) continue;
            ox = -dy / l * h; oy = dx / l * h;
            var ex = dx / l * h, ey = dy / l * h;   // overlap the ends so curve pieces join without gaps
            doc.selection.select([[s[0] - ex + ox, s[1] - ey + oy], [s[2] + ex + ox, s[3] + ey + oy], [s[2] + ex - ox, s[3] + ey - oy], [s[0] - ex - ox, s[1] - ey - oy]],
                SelectionType.EXTEND, 0, true);
        }
        doc.selection.fill(GM.ps.color(hex));
        doc.selection.deselect();
    },
    render: function (s) {
        GM.ps.inPx(function () {
            var doc = app.activeDocument, W = doc.width.as('px'), H = doc.height.as('px');
            var r = GM.build(s, W, H), segs = r.lines.concat(GM.flatten(r.curves, 24)), i, gd;
            for (i = 0; i < r.guides.length; i++) {
                gd = r.guides[i];
                if (s.output == 'Guides') doc.guides.add(gd[0] == 'v' ? Direction.VERTICAL : Direction.HORIZONTAL, new UnitValue(gd[1], 'px'));
                else segs.push(gd[0] == 'v' ? [gd[1], 0, gd[1], H] : [0, gd[1], W, gd[1]]);
            }
            if (segs.length) {   // angled lines can't be Photoshop guides, so they always go on a layer
                var lay = doc.artLayers.add(); lay.name = 'Grid - ' + s.type;
                GM.ps.fillSegs(doc, segs, s.lw, s.color);
            }
        });
    },
    project: function (plane, deg) {
        GM.ps.inPx(function () {
            var lay = app.activeDocument.activeLayer;
            if (lay.isBackgroundLayer) throw new Error('Pick a normal layer (not the Background) to project.');
            if (lay.kind != LayerKind.SMARTOBJECT) {   // smart object = one clean resample, re-editable later
                executeAction(stringIDToTypeID('newPlacedLayer'), undefined, DialogModes.NO);
                lay = app.activeDocument.activeLayer;
            }
            var m = GM.svd(GM.planeMatrix(plane, deg)), k = 180 / Math.PI;
            lay.rotate(m.r1 * k, AnchorPosition.MIDDLECENTER);   // Photoshop: positive = clockwise = y-down math angle
            lay.resize(m.sx * 100, m.sy * 100, AnchorPosition.MIDDLECENTER);
            lay.rotate(m.r2 * k, AnchorPosition.MIDDLECENTER);
            lay.name = lay.name + ' (iso ' + plane + ')';
        });
    },
    box: function (b) {
        GM.ps.inPx(function () {
            var doc = app.activeDocument, f = GM.boxFaces(b.w, b.d, b.h, b.deg), c = GM.centerOffset(f, doc.width.as('px'), doc.height.as('px'));
            var lay = doc.artLayers.add(); lay.name = 'Iso box ' + b.w + 'x' + b.d + 'x' + b.h;
            var faces = [['top', 0.25], ['left', 0], ['right', -0.3]], i, j, pts;
            for (i = 0; i < 3; i++) {
                pts = [];
                for (j = 0; j < 4; j++) pts.push([f[faces[i][0]][j][0] + c[0], f[faces[i][0]][j][1] + c[1]]);
                doc.selection.select(pts, SelectionType.REPLACE, 0, true);
                doc.selection.fill(GM.ps.color(GM.shade(b.color, faces[i][1])));
            }
            doc.selection.deselect();
        });
    }
};

// Offset that centres the box's faces in a W x H area (y down).
GM.centerOffset = function (f, W, H) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, k, i, p;
    for (k in f) for (i = 0; i < f[k].length; i++) {
        p = f[k][i];
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
    }
    return [W / 2 - (x0 + x1) / 2, H / 2 - (y0 + y1) / 2];
};

/* ---------- Illustrator ---------- */

GM.ai = {
    doc: function () { if (!app.documents.length) throw new Error('Open a document first.'); return app.activeDocument; },
    rgb: function (hex) {
        var c = new RGBColor(), n = parseInt(hex, 16);
        c.red = (n >> 16) & 255; c.green = (n >> 8) & 255; c.blue = n & 255; return c;
    },
    // Active artboard as {l, t, W, H}; converts our y-down coordinates to Illustrator's y-up ones.
    board: function (doc) {
        app.coordinateSystem = CoordinateSystem.DOCUMENTCOORDINATESYSTEM;
        var r = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
        return { l: r[0], t: r[1], W: r[2] - r[0], H: r[1] - r[3] };
    },
    render: function (s) {
        var doc = GM.ai.doc(), cs = app.coordinateSystem;
        try {
            var b = GM.ai.board(doc), r = GM.build(s, b.W, b.H), segs = r.lines.slice(0), i, g, p, col = GM.ai.rgb(s.color);
            for (i = 0; i < r.guides.length; i++) {
                g = r.guides[i];
                segs.push(g[0] == 'v' ? [g[1], 0, g[1], b.H] : [0, g[1], b.W, g[1]]);
            }
            var lay = doc.layers.add(); lay.name = 'Grid - ' + s.type;
            function style(p) {
                p.filled = false;
                if (s.output == 'Guides') p.guides = true;   // Illustrator guides may be angled or curved: snap with Smart Guides
                else { p.stroked = true; p.strokeWidth = s.lw; p.strokeColor = col; }
            }
            function pt(q) { return [b.l + q[0], b.t - q[1]]; }
            for (i = 0; i < segs.length; i++) {
                p = lay.pathItems.add();
                p.setEntirePath([pt([segs[i][0], segs[i][1]]), pt([segs[i][2], segs[i][3]])]);
                style(p);
            }
            for (i = 0; i < r.curves.length; i++) {   // real Bezier curves: spirals, circles
                var cv = r.curves[i], n = cv.length, last = cv[n - 1][3];
                var closed = Math.abs(last[0] - cv[0][0][0]) + Math.abs(last[1] - cv[0][0][1]) < 1e-6, j, pp;
                p = lay.pathItems.add();
                for (j = 0; j < (closed ? n : n + 1); j++) {
                    pp = p.pathPoints.add();
                    pp.anchor = pt(j < n ? cv[j][0] : last);
                    pp.rightDirection = pt(j < n ? cv[j][1] : last);
                    pp.leftDirection = pt(j > 0 ? cv[j - 1][2] : (closed ? cv[n - 1][2] : cv[0][0]));
                    pp.pointType = PointType.SMOOTH;
                }
                p.closed = closed;
                style(p);
            }
            if (s.output != 'Guides') lay.locked = true;
        } finally { app.coordinateSystem = cs; }
    },
    project: function (plane, deg) {
        var doc = GM.ai.doc(), sel = doc.selection, i, M = GM.planeMatrix(plane, deg);
        if (!sel || !sel.length) throw new Error('Select the flat artwork to project first.');
        // Illustrator is y-up: flip the y-down matrix, then fill Illustrator's row-vector matrix.
        var A = M[0][0], B = -M[1][0], C = -M[0][1], D = M[1][1];
        var m = app.getIdentityMatrix(); m.mValueA = A; m.mValueB = B; m.mValueC = C; m.mValueD = D;
        var bb = GM.ai.bounds(sel), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, ib, vx, vy;
        for (i = 0; i < sel.length; i++) {
            ib = sel[i].geometricBounds; vx = (ib[0] + ib[2]) / 2 - cx; vy = (ib[1] + ib[3]) / 2 - cy;
            sel[i].transform(m, true, true, true, true, 100, Transformation.CENTER);
            sel[i].translate(A * vx + C * vy - vx, B * vx + D * vy - vy);   // keep items placed relative to each other
        }
    },
    bounds: function (sel) {
        var b = sel[0].geometricBounds.slice(0), i, g;
        for (i = 1; i < sel.length; i++) {
            g = sel[i].geometricBounds;
            b[0] = Math.min(b[0], g[0]); b[1] = Math.max(b[1], g[1]); b[2] = Math.max(b[2], g[2]); b[3] = Math.min(b[3], g[3]);
        }
        return b;
    },
    box: function (bx) {
        var doc = GM.ai.doc(), cs = app.coordinateSystem;
        try {
            var b = GM.ai.board(doc), f = GM.boxFaces(bx.w, bx.d, bx.h, bx.deg), c = GM.centerOffset(f, b.W, b.H);
            var grp = doc.activeLayer.groupItems.add(), faces = [['top', 0.25], ['left', 0], ['right', -0.3]], i, j, pts, p;
            grp.name = 'Iso box ' + bx.w + 'x' + bx.d + 'x' + bx.h;
            for (i = 0; i < 3; i++) {
                pts = [];
                for (j = 0; j < 4; j++) pts.push([b.l + c[0] + f[faces[i][0]][j][0], b.t - (c[1] + f[faces[i][0]][j][1])]);
                p = grp.pathItems.add(); p.setEntirePath(pts); p.closed = true; p.name = faces[i][0];
                p.stroked = false; p.filled = true; p.fillColor = GM.ai.rgb(GM.shade(bx.color, faces[i][1]));
            }
            doc.selection = [grp];
        } finally { app.coordinateSystem = cs; }
    }
};

// Checks and normalises settings coming from the dialog or the panel.
GM.validate = function (o) {
    var s = GM.merge(o), nums = ['cols', 'rows', 'gutter', 'margin', 'size', 'angle', 'lw'], i, k;
    var ok = false;
    for (i = 0; i < GM.TYPES.length; i++) if (GM.TYPES[i] == s.type) ok = true;
    if (!ok) throw new Error('Unknown grid type: ' + s.type);
    for (i = 0; i < nums.length; i++) {
        k = nums[i]; s[k] = parseFloat(s[k]);
        if (isNaN(s[k]) || s[k] < 0) throw new Error(k + ' must be a positive number.');
    }
    if (!(s.lw > 0)) throw new Error('Line width must be above 0.');
    s.color = GM.cleanHex(s.color);
    s.output = s.output == 'Lines' ? 'Lines' : 'Guides';
    s.colRatios = String(s.colRatios); s.rowRatios = String(s.rowRatios);
    s.verticals = !!s.verticals; s.keepRatio = !!s.keepRatio; s.flipH = !!s.flipH; s.flipV = !!s.flipV;
    return s;
};

/* ---------- panel API: one entry point the CEP panel calls through evalScript ---------- */

GM.docSize = function () {
    if (!app.documents.length) return null;
    if (GM.app() === GM.ps) {
        var ru = app.preferences.rulerUnits; app.preferences.rulerUnits = Units.PIXELS;
        try { return [app.activeDocument.width.as('px'), app.activeDocument.height.as('px')]; }
        finally { app.preferences.rulerUnits = ru; }
    }
    var cs = app.coordinateSystem;
    try { var b = GM.ai.board(app.activeDocument); return [b.W, b.H]; } finally { app.coordinateSystem = cs; }
};

// Removes the layers GridMaker drew (and, in Photoshop, all guides).
GM.clear = function () {
    if (!app.documents.length) throw new Error('Open a document first.');
    var doc = app.activeDocument, i, n = 0;
    if (GM.app() === GM.ps) {
        GM.ps.inPx(function () {
            while (doc.guides.length) { doc.guides[0].remove(); n++; }
            for (i = doc.layers.length - 1; i >= 0; i--) if (/^Grid - /.test(doc.layers[i].name)) { doc.layers[i].remove(); n++; }
        });
    } else {
        for (i = doc.layers.length - 1; i >= 0; i--) if (/^Grid - /.test(doc.layers[i].name)) {
            doc.layers[i].locked = false; doc.layers[i].remove(); n++;
        }
    }
    return n;
};

GM.api = function (req) {
    try {
        var A = GM.app(), c = req.cmd, user, out = null;
        if (c == 'info') out = { app: A === GM.ps ? 'Photoshop' : 'Illustrator', unit: A === GM.ps ? 'px' : 'pt',
                                 size: GM.docSize(), builtin: GM.BUILTIN, user: GM.loadPresets(),
                                 styles: (function () { try { return EP.names(); } catch (e) { return []; } })() };
        else if (c == 'render') A.render(GM.validate(req.s));
        else if (c == 'project') A.project(req.plane, req.deg);
        else if (c == 'box') A.box(req.b);
        else if (c == 'clear') out = GM.clear();
        else if (c == 'savePreset' || c == 'deletePreset') {
            if (!req.name) throw new Error('Give the preset a name.');
            if (GM.BUILTIN[req.name]) throw new Error('That name belongs to a built-in preset.');
            user = GM.loadPresets();
            if (c == 'savePreset') user[req.name] = GM.validate(req.s); else delete user[req.name];
            GM.savePresets(user); out = user;
        } else if (c == 'effect') {
            if (typeof EP == 'undefined') throw new Error('EffectPresets.jsx is not loaded.');
            if (!req.name) throw new Error('Pick or name a preset first.');
            if (req.op == 'apply') EP.apply(req.name, req.add); else EP[req.op](req.name);
            out = EP.names();
        } else throw new Error('Unknown command ' + c);
        return 'OK' + (out === null ? '' : out.toSource());
    } catch (e) { return 'ERR' + e.message; }
};

/* ---------- dialog ---------- */

GM.app = function () { return /photoshop/i.test(app.name) ? GM.ps : GM.ai; };

GM.ui = function () {
    var isPS = GM.app() === GM.ps, user = GM.loadPresets(), F = {}, action = null;
    var w = new Window('dialog', 'GridMaker - ' + (isPS ? 'Photoshop (px)' : 'Illustrator (pt)'));
    w.alignChildren = 'fill';
    var tabs = w.add('tabbedpanel'), tg = tabs.add('tab', undefined, 'Grids'), ti = tabs.add('tab', undefined, 'Isometric drawing');
    tg.alignChildren = ti.alignChildren = 'left';

    var rp = tg.add('group'); rp.add('statictext', [0, 0, 90, 20], 'Saved preset:');
    var pdd = rp.add('dropdownlist', [0, 0, 220, 24]);
    var bSave = rp.add('button', undefined, 'Save as...'), bDel = rp.add('button', undefined, 'Delete');
    var rt = tg.add('group'); rt.add('statictext', [0, 0, 90, 20], 'Grid type:');
    var tdd = rt.add('dropdownlist', [0, 0, 220, 24], GM.TYPES);

    function num(label, key) {
        var g = tg.add('group'); g.add('statictext', [0, 0, 150, 20], label);
        F[key] = g.add('edittext', [0, 0, 80, 22], '');
    }
    num('Columns / spokes', 'cols'); num('Rows / rings', 'rows'); num('Column ratios', 'colRatios'); num('Row ratios', 'rowRatios');
    num('Gutter', 'gutter'); num('Margin / top offset', 'margin');
    num('Size / step', 'size'); num('Angle (deg)', 'angle'); num('Line width', 'lw'); num('Line colour (hex)', 'color');
    var ro = tg.add('group'); ro.add('statictext', [0, 0, 150, 20], 'Output');
    var odd = ro.add('dropdownlist', undefined, ['Guides', 'Lines']);
    var CB = {}, cbr = tg.add('group');
    CB.verticals = cbr.add('checkbox', undefined, 'Verticals'); CB.keepRatio = cbr.add('checkbox', undefined, 'Keep golden ratio');
    CB.flipH = cbr.add('checkbox', undefined, 'Flip H'); CB.flipV = cbr.add('checkbox', undefined, 'Flip V');
    tg.add('statictext', undefined, isPS ? 'Angled and curved lines are always drawn on a layer (Photoshop guides are straight only).'
                                         : 'Tip: turn on View > Smart Guides to snap to angled and curved guides.');
    var bGrid = tg.add('button', undefined, 'Create grid');

    function refreshPresets(sel) {
        pdd.removeAll(); var k;
        pdd.add('item', '(choose)');
        for (k in GM.BUILTIN) pdd.add('item', k);
        for (k in user) pdd.add('item', k);
        pdd.selection = 0;
        if (sel) for (k = 0; k < pdd.items.length; k++) if (pdd.items[k].text == sel) pdd.selection = k;
    }
    function show(s) {
        for (var k in F) F[k].text = s[k];
        for (var i = 0; i < GM.TYPES.length; i++) if (GM.TYPES[i] == s.type) tdd.selection = i;
        odd.selection = s.output == 'Lines' ? 1 : 0;
        for (var c in CB) CB[c].value = !!s[c];
        enable();
    }
    function enable() {
        var t = tdd.selection.text, k;
        for (k in F) F[k].enabled = k == 'lw' || k == 'color' || GM.uses(t, k);
        for (k in CB) CB[k].enabled = GM.uses(t, k);
    }
    function read() {
        var s = { type: tdd.selection.text, output: odd.selection.text }, k;
        for (k in F) s[k] = F[k].text;
        for (k in CB) s[k] = CB[k].value;
        return GM.validate(s);
    }
    tdd.onChange = enable;
    pdd.onChange = function () {
        if (!pdd.selection || pdd.selection.index == 0) return;
        var n = pdd.selection.text; show(GM.merge(user[n] || GM.BUILTIN[n]));
    };
    bSave.onClick = function () {
        try {
            var s = read(), n = prompt('Preset name:', s.type);
            if (!n) return;
            if (GM.BUILTIN[n]) { alert('That name is a built-in preset; pick another.'); return; }
            user[n] = s; GM.savePresets(user); refreshPresets(n);
        } catch (e) { alert(e.message); }
    };
    bDel.onClick = function () {
        var n = pdd.selection && pdd.selection.text;
        if (!user[n]) { alert('Pick one of your own saved presets to delete.'); return; }
        delete user[n]; GM.savePresets(user); refreshPresets();
    };
    bGrid.onClick = function () {
        try { action = { fn: 'render', s: read() }; w.close(); } catch (e) { alert(e.message); }
    };

    // Isometric tab
    var ra = ti.add('group'); ra.add('statictext', [0, 0, 110, 20], 'Projection');
    var add = ra.add('dropdownlist', undefined, ['Isometric 30 deg', 'Dimetric 2:1 (26.565 deg)']); add.selection = 0;
    ti.add('statictext', undefined, isPS ? 'Lay the active layer onto a cube face:' : 'Lay the selected flat artwork onto a cube face:');
    var rpj = ti.add('group'), planes = ['Top', 'Left', 'Right'], i;
    for (i = 0; i < 3; i++) (function (pl) {
        rpj.add('button', undefined, pl).onClick = function () { action = { fn: 'project', plane: pl }; w.close(); };
    })(planes[i]);
    ti.add('panel', [0, 0, 380, 2]);
    ti.add('statictext', undefined, 'Draw an isometric box (shaded faces):');
    var B = {};
    function bnum(label, key, v) {
        var g = ti.add('group'); g.add('statictext', [0, 0, 110, 20], label); B[key] = g.add('edittext', [0, 0, 80, 22], v);
    }
    bnum('Width', 'w', '100'); bnum('Depth', 'd', '100'); bnum('Height', 'h', '100'); bnum('Colour (hex)', 'color', '4A90E2');
    ti.add('button', undefined, 'Draw box').onClick = function () {
        try {
            var b = { w: parseFloat(B.w.text), d: parseFloat(B.d.text), h: parseFloat(B.h.text), color: GM.cleanHex(B.color.text) };
            if (!(b.w > 0 && b.d > 0 && b.h > 0)) throw new Error('Width, depth and height must be above 0.');
            action = { fn: 'box', b: b }; w.close();
        } catch (e) { alert(e.message); }
    };

    w.add('button', undefined, 'Close', { name: 'cancel' });
    refreshPresets(); show(GM.merge({}));
    w.show();

    if (!action) return;
    var deg = add.selection.index == 0 ? 30 : Math.atan(0.5) * 180 / Math.PI, A = GM.app();
    try {
        if (action.fn == 'render') A.render(action.s);
        if (action.fn == 'project') A.project(action.plane, deg);
        if (action.fn == 'box') { action.b.deg = deg; A.box(action.b); }
    } catch (e) { alert('GridMaker: ' + e.message); }
};

if (typeof GM_NO_UI == 'undefined' && typeof app != 'undefined') GM.ui();
