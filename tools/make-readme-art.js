// Redraws the README artwork in assets/ from GridMaker's own geometry. Usage: node tools/make-readme-art.js
const fs = require('fs'), path = require('path');
const repo = process.argv[2] || path.join(__dirname, '..');
eval(fs.readFileSync(path.join(repo, 'GridMaker.jsx'), 'utf8') + ';global.GM=GM;');
const out = path.join(repo, 'assets'); fs.mkdirSync(path.join(out, 'grids'), { recursive: true });

const BG = '#0D0F14', CARD = '#151922', LINE = '#2A3140', ACC = '#4C9BFF', ACC2 = '#FF8A3D', TXT = '#E8ECF3', MUTED = '#8A94A6';
const FONT = "font-family=\"-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif\"";
const f = n => +n.toFixed(2);
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="${fill}" ${extra}/>`;
const seg = (s, col, w, op) => `<line x1="${f(s[0])}" y1="${f(s[1])}" x2="${f(s[2])}" y2="${f(s[3])}" stroke="${col}" stroke-width="${w}" stroke-opacity="${op}"/>`;

/* ---------- grid gallery: 12 thumbnails ---------- */
const W = 320, H = 200;
const specs = {
  'Column grid': { cols: 6, gutter: 10, margin: 18 },
  'Row grid': { rows: 4, gutter: 10, margin: 18 },
  'Modular grid': { cols: 4, rows: 3, gutter: 10, margin: 18 },
  'Manuscript (single column)': { margin: 34 },
  'Baseline grid': { size: 12, margin: 16 },
  'Square grid': { size: 20 },
  'Rule of thirds': {}, 'Golden ratio (phi grid)': {}, 'Harmonic armature (diagonals)': {},
  'Isometric (30 deg)': { size: 22 }, 'Dimetric 2:1 (pixel art)': { size: 14 },
  'Custom axonometric': { size: 22, angle: 15 },
  'Hierarchical grid': { colRatios: '1,2,3,5,8', rowRatios: '1,2,3,5', gutter: 0, margin: 0 },
  'Radial grid': { rows: 5, cols: 12 }
};
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
fs.rmSync(path.join(out, 'grids'), { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'grids'));
function cells(t, s) {   // tinted column/row areas, like a layout overlay
  const r = [];
  const cx = (t == 'Column grid' || t == 'Modular grid') ? GM.edges(W, s.cols, s.gutter, s.margin)
           : t == 'Manuscript (single column)' ? GM.edges(W, 1, 0, s.margin) : [s.margin, W - s.margin];
  const cy = (t == 'Row grid' || t == 'Modular grid') ? GM.edges(H, s.rows, s.gutter, s.margin) : [s.margin, H - s.margin];
  for (let i = 0; i < cx.length; i += 2) for (let j = 0; j < cy.length; j += 2)
    r.push(`<rect x="${f(cx[i])}" y="${f(cy[j])}" width="${f(cx[i + 1] - cx[i])}" height="${f(cy[j + 1] - cy[j])}" rx="2" fill="${ACC}" fill-opacity="0.13"/>`);
  return r.join('');
}
for (const t of GM.TYPES) {
  const s = GM.merge(Object.assign({ type: t }, specs[t])), r = GM.build(s, W, H);
  let body = '';
  if (/Column|Row|Modular|Manuscript/.test(t)) body += cells(t, s);
  if (/Golden ratio/.test(t))
    body += `<rect x="${f(W * 0.382)}" y="0" width="${f(W * 0.618)}" height="${H}" fill="${ACC}" fill-opacity="0.1"/>`;
  const gold = /Golden (spiral|circles|composite)|Fibonacci/.test(t), lineCol = gold ? '#C9A45C' : ACC2;
  for (const cv of r.curves) {
    let d = `M${f(cv[0][0][0])} ${f(cv[0][0][1])}`;
    for (const c of cv) d += `C${f(c[1][0])} ${f(c[1][1])} ${f(c[2][0])} ${f(c[2][1])} ${f(c[3][0])} ${f(c[3][1])}`;
    body += `<path d="${d}" fill="none" stroke="${gold ? '#F2C46D' : ACC2}" stroke-width="1.4" stroke-opacity="0.95"/>`;
  }
  if (/thirds/.test(t)) for (const x of [W / 3, 2 * W / 3]) for (const y of [H / 3, 2 * H / 3])
    body += `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="none" stroke="${ACC2}" stroke-width="1.5"/>`;
  const axo = /Iso|Dim|axo/.test(t);
  for (const l of r.lines) body += seg(l, axo ? '#5B6B86' : lineCol, 1, axo ? 0.55 : 0.85);
  for (const g of r.guides) body += seg(g[0] == 'v' ? [g[1], 0, g[1], H] : [0, g[1], W, g[1]], ACC, 1, 0.75);
  if (axo) { // a small box sitting on the lattice shows what the grid is for
    const deg = GM.axoAngle(s), tn = Math.tan(deg * Math.PI / 180), L = s.size / (2 * Math.sin(deg * Math.PI / 180));
    const m = Math.round(W / 2 / (s.size / (2 * tn))), x = m * s.size / (2 * tn), y = (m / 2 + Math.round(H * 0.72 / s.size - m / 2)) * s.size;
    const fc = GM.boxFaces(2 * L, 2 * L, 2 * s.size, deg);
    [['top', 0.3], ['left', 0], ['right', -0.35]].forEach(([k, sh]) => body += poly(fc[k].map(p => [p[0] + x, p[1] + y]), '#' + GM.shade('4C9BFF', sh)));
  }
  fs.writeFileSync(path.join(out, 'grids', slug(t) + '.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs>` +
    `<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${CARD}"/>${body}</g>` +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${LINE}"/></svg>`);
}

/* ---------- banner: isometric city on the real iso lattice ---------- */
{
  const BW = 1280, BH = 420, v = 32, deg = 30, tn = Math.tan(Math.PI / 6), L = v;   // L = v at 30 deg
  const grid = GM.build(GM.merge({ type: 'Isometric (30 deg)', size: v }), BW, BH);
  let g = grid.lines.map(l => seg(l, '#1F2633', 1, 1)).join('');
  const lat = (m, r) => [m * v / (2 * tn), (r + (m % 2) / 2) * v];   // lattice point: column m, row r
  // [m, r, w, d, h, colour]; drawn back (small y) to front
  const boxes = [
    [29, 8, 2, 2, 4, '3A6FD8'], [34, 8, 2, 2, 3, 'FF8A3D'], [38, 9, 2, 2, 5, '7B61FF'],
    [27, 10, 2, 2, 2, '2BB5A0'], [32, 11, 3, 3, 6, '4C9BFF'], [37, 11, 2, 3, 3, 'FFB547'],
    [29, 12, 2, 2, 3, 'FF8A3D'], [35, 13, 3, 2, 2, '2BB5A0'], [24, 12, 2, 2, 1, '3A6FD8']
  ].sort((A, B) => lat(A[0], A[1])[1] - lat(B[0], B[1])[1]);
  for (const [m, r, w, d, h, c] of boxes) {
    const [x, y] = lat(m, r), fc = GM.boxFaces(w * L, d * L, h * v, deg);
    g += poly(fc.left.map(p => [p[0] + x, p[1] + y]), '#' + c);
    g += poly(fc.right.map(p => [p[0] + x, p[1] + y]), '#' + GM.shade(c, -0.35));
    g += poly(fc.top.map(p => [p[0] + x, p[1] + y]), '#' + GM.shade(c, 0.3));
  }
  fs.writeFileSync(path.join(out, 'banner.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">
<defs>
 <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${BG}"/><stop offset="0.45" stop-color="${BG}" stop-opacity="0.85"/><stop offset="0.7" stop-color="${BG}" stop-opacity="0"/></linearGradient>
 <radialGradient id="glow" cx="0.72" cy="0.55" r="0.45"><stop offset="0" stop-color="#4C9BFF" stop-opacity="0.22"/><stop offset="1" stop-color="#4C9BFF" stop-opacity="0"/></radialGradient>
 <clipPath id="c"><rect width="${BW}" height="${BH}" rx="18"/></clipPath>
</defs>
<g clip-path="url(#c)">
 <rect width="${BW}" height="${BH}" fill="${BG}"/><rect width="${BW}" height="${BH}" fill="url(#glow)"/>
 ${g}
 <rect width="${BW}" height="${BH}" fill="url(#fade)"/>
 <text x="72" y="168" ${FONT} font-size="76" font-weight="800" fill="${TXT}" letter-spacing="-2">GridMaker</text>
 <text x="76" y="214" ${FONT} font-size="26" font-weight="500" fill="${MUTED}">Layout grids, isometric drawing and effect presets</text>
 <text x="76" y="248" ${FONT} font-size="26" font-weight="500" fill="${MUTED}">for Photoshop &amp; Illustrator</text>
 <g ${FONT} font-size="17" font-weight="600">
  <rect x="76" y="292" width="124" height="38" rx="19" fill="#31A8FF" fill-opacity="0.14" stroke="#31A8FF" stroke-opacity="0.5"/><text x="138" y="317" text-anchor="middle" fill="#7CC7FF">Photoshop</text>
  <rect x="212" y="292" width="124" height="38" rx="19" fill="#FF9A00" fill-opacity="0.14" stroke="#FF9A00" stroke-opacity="0.5"/><text x="274" y="317" text-anchor="middle" fill="#FFC266">Illustrator</text>
  <rect x="348" y="292" width="112" height="38" rx="19" fill="#FFFFFF" fill-opacity="0.06" stroke="#FFFFFF" stroke-opacity="0.18"/><text x="404" y="317" text-anchor="middle" fill="${TXT}">20 grids</text>
 </g>
</g></svg>`);
}

/* ---------- isometric projection demo: flat art -> cube faces ---------- */
{
  const DW = 1280, DH = 380, deg = 30, S = 120;
  const flat = (x, y, label, col) => `<g transform="translate(${x},${y})"><rect width="${S}" height="${S}" rx="14" fill="${col}"/>` +
    `<circle cx="${S / 2}" cy="${S / 2 - 8}" r="26" fill="#fff" fill-opacity="0.92"/>` +
    `<text x="${S / 2}" y="${S - 16}" text-anchor="middle" ${FONT} font-size="18" font-weight="700" fill="#fff">${label}</text></g>`;
  const art = (label, col) => `<rect width="${S}" height="${S}" rx="14" fill="${col}"/><circle cx="${S / 2}" cy="${S / 2 - 8}" r="26" fill="#fff" fill-opacity="0.92"/>` +
    `<text x="${S / 2}" y="${S - 16}" text-anchor="middle" ${FONT} font-size="18" font-weight="700" fill="#fff">${label}</text>`;
  const onFace = (plane, ox, oy, label, col) => {   // SVG matrix(a b c d e f): x' = a x + c y + e
    const M = GM.planeMatrix(plane, deg);
    return `<g transform="matrix(${f(M[0][0])} ${f(M[1][0])} ${f(M[0][1])} ${f(M[1][1])} ${f(ox)} ${f(oy)})">${art(label, col)}</g>`;
  };
  const cx = 930, cy = 330, fc = GM.boxFaces(S, S, S, deg), c = Math.cos(Math.PI / 6), sn = 0.5;
  let cube = poly(fc.left.map(p => [p[0] + cx, p[1] + cy]), '#1C2230', 'stroke="#2E3748"') +
             poly(fc.right.map(p => [p[0] + cx, p[1] + cy]), '#161B26', 'stroke="#2E3748"') +
             poly(fc.top.map(p => [p[0] + cx, p[1] + cy]), '#232A3A', 'stroke="#2E3748"');
  // art origin (its top-left corner) on each face
  cube += onFace('Left', cx - S * c, cy - S * sn - S, 'LEFT', '#2BB5A0');
  cube += onFace('Right', cx, cy - S, 'RIGHT', '#FF8A3D');
  cube += onFace('Top', cx - S * c, cy - S - S * sn, 'TOP', '#4C9BFF');
  fs.writeFileSync(path.join(out, 'isometric.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DW} ${DH}" width="${DW}" height="${DH}">
<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${MUTED}"/></marker>
<clipPath id="c"><rect width="${DW}" height="${DH}" rx="18"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${DW}" height="${DH}" fill="${BG}"/>
${flat(90, 120, 'TOP', '#4C9BFF')}${flat(240, 120, 'LEFT', '#2BB5A0')}${flat(390, 120, 'RIGHT', '#FF8A3D')}
<text x="320" y="310" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">Draw it flat…</text>
<line x1="560" y1="180" x2="700" y2="180" stroke="${MUTED}" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#ar)"/>
<text x="630" y="150" text-anchor="middle" ${FONT} font-size="24" font-weight="600" fill="${TXT}">Top · Left · Right</text>
${cube}
<text x="930" y="368" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">…one click puts it on the cube</text>
</g></svg>`);
}

/* ---------- effect presets demo ---------- */
{
  const EW = 1280, EH = 300;
  const styled = (x, y, shape) => `<g transform="translate(${x},${y})" filter="url(#sh)">${shape.replace('FILL', 'url(#gr)').replace('STROKE', 'stroke="#FFD08A" stroke-width="5"')}</g>`;
  const plain = (x, y, shape) => `<g transform="translate(${x},${y})">${shape.replace('FILL', '#2A3140').replace('STROKE', '')}</g>`;
  const shapes = [
    '<rect width="120" height="120" rx="24" fill="FILL" STROKE/>',
    '<circle cx="60" cy="60" r="60" fill="FILL" STROKE/>',
    '<polygon points="60,0 120,104 0,104" fill="FILL" STROKE stroke-linejoin="round"/>',
    '<path d="M60 108 C-30 50 20 -20 60 25 C100 -20 150 50 60 108z" fill="FILL" STROKE/>'
  ];
  let s = styled(110, 90, shapes[0]);
  s += `<text x="170" y="272" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">Save once</text>`;
  s += `<line x1="300" y1="150" x2="420" y2="150" stroke="${MUTED}" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#ar)"/>`;
  [1, 2, 3].forEach((i, k) => s += styled(480 + k * 170, 90, shapes[i]));
  s += `<text x="735" y="272" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">Apply to any selection</text>`;
  fs.writeFileSync(path.join(out, 'presets.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${EW} ${EH}" width="${EW}" height="${EH}">
<defs>
 <linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6B9A"/><stop offset="1" stop-color="#7B61FF"/></linearGradient>
 <filter id="sh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#7B61FF" flood-opacity="0.45"/></filter>
 <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${MUTED}"/></marker>
 <clipPath id="c"><rect width="${EW}" height="${EH}" rx="18"/></clipPath>
</defs>
<g clip-path="url(#c)"><rect width="${EW}" height="${EH}" fill="${BG}"/>${s}</g></svg>`);
}
console.log('written:', fs.readdirSync(out), fs.readdirSync(path.join(out, 'grids')));
