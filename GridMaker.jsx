/*  GridMaker.jsx  -  layout grids, saved grid presets and isometric drawing tools.
    Works in Adobe Photoshop and Adobe Illustrator (ExtendScript, CC 2020+).
    Run it from File > Scripts > GridMaker (after install) or File > Scripts > Browse...
    Units: pixels in Photoshop, points in Illustrator.                                  */

var GM = {};

GM.TYPES = [
    'Column grid', 'Row grid', 'Modular grid', 'Manuscript (single column)', 'Baseline grid',
    'Square grid', 'Rule of thirds', 'Golden ratio (phi grid)', 'Harmonic armature (diagonals)',
    'Isometric (30 deg)', 'Dimetric 2:1 (pixel art)', 'Custom axonometric'
];

// Which number fields each grid type uses; the rest are greyed out in the dialog.
GM.USES = {
    'Column grid': ['cols', 'gutter', 'margin'],
    'Row grid': ['rows', 'gutter', 'margin'],
    'Modular grid': ['cols', 'rows', 'gutter', 'margin'],
    'Manuscript (single column)': ['margin'],
    'Baseline grid': ['size', 'margin'],
    'Square grid': ['size'],
    'Rule of thirds': [],
    'Golden ratio (phi grid)': [],
    'Harmonic armature (diagonals)': [],
    'Isometric (30 deg)': ['size'],
    'Dimetric 2:1 (pixel art)': ['size'],
    'Custom axonometric': ['size', 'angle']
};

GM.DEFAULTS = { type: 'Column grid', cols: 12, rows: 6, gutter: 20, margin: 40, size: 20, angle: 30,
                lw: 1, color: '00AEEF', output: 'Guides', verticals: true };

GM.BUILTIN = {
    '12-column web': { type: 'Column grid', cols: 12, gutter: 24, margin: 80 },
    '6 x 4 modular': { type: 'Modular grid', cols: 6, rows: 4, gutter: 20, margin: 40 },
    'Baseline 8': { type: 'Baseline grid', size: 8, margin: 0 },
    'Rule of thirds': { type: 'Rule of thirds' },
    'Golden ratio': { type: 'Golden ratio (phi grid)' },
    'Isometric 20': { type: 'Isometric (30 deg)', size: 20, output: 'Lines', color: 'C8C8C8' },
    'Pixel art 2:1, 32 px tile': { type: 'Dimetric 2:1 (pixel art)', size: 16, output: 'Lines', color: 'C8C8C8' }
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

GM.axoAngle = function (s) {
    if (s.type == 'Isometric (30 deg)') return 30;
    if (s.type == 'Dimetric 2:1 (pixel art)') return Math.atan(0.5) * 180 / Math.PI; // 26.565
    return s.angle;
};

// Returns { guides: [['v'|'h', pos]...], lines: [[x1,y1,x2,y2]...] } for settings s on a W x H canvas.
GM.build = function (s, W, H) {
    var g = [], L = [], t = s.type, e, i, x, y, seen = {};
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
    return { guides: g, lines: L };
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
            ox = -dy / l * h; oy = dx / l * h;
            doc.selection.select([[s[0] + ox, s[1] + oy], [s[2] + ox, s[3] + oy], [s[2] - ox, s[3] - oy], [s[0] - ox, s[1] - oy]],
                SelectionType.EXTEND, 0, true);
        }
        doc.selection.fill(GM.ps.color(hex));
        doc.selection.deselect();
    },
    render: function (s) {
        GM.ps.inPx(function () {
            var doc = app.activeDocument, W = doc.width.as('px'), H = doc.height.as('px');
            var r = GM.build(s, W, H), segs = r.lines.slice(0), i, gd;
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
            for (i = 0; i < segs.length; i++) {
                p = lay.pathItems.add();
                p.setEntirePath([[b.l + segs[i][0], b.t - segs[i][1]], [b.l + segs[i][2], b.t - segs[i][3]]]);
                p.filled = false;
                if (s.output == 'Guides') p.guides = true;   // Illustrator guides may be angled: snap with Smart Guides
                else { p.stroked = true; p.strokeWidth = s.lw; p.strokeColor = col; }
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
    num('Columns', 'cols'); num('Rows', 'rows'); num('Gutter', 'gutter'); num('Margin / top offset', 'margin');
    num('Size / step', 'size'); num('Angle (deg)', 'angle'); num('Line width', 'lw'); num('Line colour (hex)', 'color');
    var ro = tg.add('group'); ro.add('statictext', [0, 0, 150, 20], 'Output');
    var odd = ro.add('dropdownlist', undefined, ['Guides', 'Lines']);
    var cbV = tg.add('checkbox', undefined, 'Vertical lines on axonometric grids');
    tg.add('statictext', undefined, isPS ? 'Angled lines are always drawn on a layer (Photoshop guides are straight only).'
                                         : 'Tip: turn on View > Smart Guides to snap to angled guides.');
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
        odd.selection = s.output == 'Lines' ? 1 : 0; cbV.value = !!s.verticals; enable();
    }
    function enable() {
        var u = GM.USES[tdd.selection.text], k, i, on;
        for (k in F) {
            on = k == 'lw' || k == 'color';
            for (i = 0; i < u.length; i++) if (u[i] == k) on = true;
            F[k].enabled = on;
        }
        cbV.enabled = /axo|Iso|Dim/.test(tdd.selection.text);
    }
    function read() {
        var s = { type: tdd.selection.text, output: odd.selection.text, verticals: cbV.value, color: GM.cleanHex(F.color.text) };
        for (var k in F) if (k != 'color') {
            s[k] = parseFloat(F[k].text);
            if (isNaN(s[k]) || s[k] < 0) throw new Error(k + ' must be a positive number.');
        }
        if (!(s.lw > 0)) throw new Error('Line width must be above 0.');
        return s;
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
