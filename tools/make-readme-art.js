// Redraws the animated README artwork in assets/ from GridMaker's own geometry.
// Usage: node tools/make-readme-art.js
// Animations are plain CSS inside each SVG (GitHub plays them in <img>); with
// prefers-reduced-motion they are switched off and every image shows its finished state.
const fs = require('fs'), path = require('path');
const repo = process.argv[2] || path.join(__dirname, '..');
eval(fs.readFileSync(path.join(repo, 'GridMaker.jsx'), 'utf8') + ';global.GM=GM;');
const out = path.join(repo, 'assets');

const BG = '#0D0F14', CARD = '#151922', LINE = '#2A3140', ACC = '#4C9BFF', ACC2 = '#FF8A3D', GOLD = '#F2C46D', TXT = '#E8ECF3', MUTED = '#8A94A6';
const FONT = "font-family=\"-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif\"";
const f = n => +n.toFixed(2);
const pts = p => p.map(q => f(q[0]) + ',' + f(q[1])).join(' ');
const poly = (p, fill, extra = '') => `<polygon points="${pts(p)}" fill="${fill}" ${extra}/>`;
const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';
// A line drawn as a path so it can "draw itself" (pathLength=1 makes the dash maths size-free).
const dline = (s, col, w, op, cls, dl) => `<path class="${cls}" style="animation-delay:${f(dl)}s" pathLength="1" d="M${f(s[0])} ${f(s[1])}L${f(s[2])} ${f(s[3])}" stroke="${col}" stroke-width="${w}" stroke-opacity="${op}" fill="none"/>`;
const dcurve = (cv, col, w, cls, dl) => {
  let d = `M${f(cv[0][0][0])} ${f(cv[0][0][1])}`;
  for (const c of cv) d += `C${f(c[1][0])} ${f(c[1][1])} ${f(c[2][0])} ${f(c[2][1])} ${f(c[3][0])} ${f(c[3][1])}`;
  return `<path class="${cls}" style="animation-delay:${f(dl)}s" pathLength="1" d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
};

/* ---------- grid gallery: every grid draws itself, holds, fades, repeats ---------- */
const W = 320, H = 200, LOOP = 7;
const specs = {
  'Column grid': { cols: 6, gutter: 10, margin: 18 },
  'Row grid': { rows: 4, gutter: 10, margin: 18 },
  'Modular grid': { cols: 4, rows: 3, gutter: 10, margin: 18 },
  'Manuscript (single column)': { margin: 34 },
  'Baseline grid': { size: 12, margin: 16 },
  'Square grid': { size: 20 },
  'Isometric (30 deg)': { size: 22 }, 'Dimetric 2:1 (pixel art)': { size: 14 },
  'Custom axonometric': { size: 22, angle: 15 },
  'Hierarchical grid': { colRatios: '1,2,3,5,8', rowRatios: '1,2,3,5', gutter: 0, margin: 0 },
  'Radial grid': { rows: 5, cols: 12 },
  'Fibonacci grid': { colRatios: '1,2,3,5,8' }
};
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GALLERY_CSS = `<style>
.d{stroke-dasharray:1;stroke-dashoffset:0;animation:draw ${LOOP}s cubic-bezier(.6,0,.3,1) infinite backwards}
@keyframes draw{0%{stroke-dashoffset:1;opacity:1}22%{stroke-dashoffset:0}84%{opacity:1}94%,100%{stroke-dashoffset:0;opacity:0}}
.fa{animation:fade ${LOOP}s ease infinite backwards}
@keyframes fade{0%,14%{opacity:0}30%,84%{opacity:1}94%,100%{opacity:0}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop ${LOOP}s cubic-bezier(.3,1.6,.5,1) infinite backwards}
@keyframes pop{0%,24%{transform:scale(0);opacity:0}34%,84%{transform:scale(1);opacity:1}94%,100%{transform:scale(1);opacity:0}}
.rise{animation:rise ${LOOP}s cubic-bezier(.2,1.3,.4,1) infinite backwards}
@keyframes rise{0%,22%{transform:translateY(40px);opacity:0}36%,84%{transform:translateY(0);opacity:1}94%,100%{opacity:0}}
${REDUCED}</style>`;
function cells(t, s) {   // tinted column/row areas, like a layout overlay
  const r = [];
  const cx = (t == 'Column grid' || t == 'Modular grid') ? GM.edges(W, s.cols, s.gutter, s.margin)
           : t == 'Manuscript (single column)' ? GM.edges(W, 1, 0, s.margin)
           : t == 'Hierarchical grid' ? GM.ratioEdges(W, s.colRatios, 0, 0) : [s.margin, W - s.margin];
  const cy = (t == 'Row grid' || t == 'Modular grid') ? GM.edges(H, s.rows, s.gutter, s.margin)
           : t == 'Hierarchical grid' ? GM.ratioEdges(H, s.rowRatios, 0, 0) : [s.margin, H - s.margin];
  let k = 0;
  for (let i = 0; i < cx.length; i += 2) for (let j = 0; j < cy.length; j += 2, k++) {
    const op = t == 'Hierarchical grid' ? 0.05 + 0.04 * ((i + j) / 2 % 4) : 0.13;
    r.push(`<rect class="fa" style="animation-delay:${f(0.03 * k)}s" x="${f(cx[i])}" y="${f(cy[j])}" width="${f(cx[i + 1] - cx[i])}" height="${f(cy[j + 1] - cy[j])}" rx="2" fill="${ACC}" fill-opacity="${f(op)}"/>`);
  }
  return r.join('');
}
fs.rmSync(path.join(out, 'grids'), { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'grids'), { recursive: true });
for (const t of GM.TYPES) {
  const s = GM.merge(Object.assign({ type: t }, specs[t])), r = GM.build(s, W, H);
  const axo = /Iso|Dim|axo/.test(t), gold = /Golden (spiral|circles|composite)|Fibonacci/.test(t);
  const lineCol = axo ? '#5B6B86' : gold ? '#C9A45C' : ACC2, items = [];
  let body = '';
  if (/Column|Row|Modular|Manuscript|Hierarchical/.test(t)) body += cells(t, s);
  if (/Golden ratio/.test(t)) body += `<rect class="fa" x="${f(W * 0.382)}" y="0" width="${f(W * 0.618)}" height="${H}" fill="${ACC}" fill-opacity="0.1"/>`;
  for (const g of r.guides) items.push(['l', g[0] == 'v' ? [g[1], 0, g[1], H] : [0, g[1], W, g[1]], ACC, 0.8]);
  for (const l of r.lines) items.push(['l', l, lineCol, axo ? 0.55 : 0.9]);
  for (const c of r.curves) items.push(['c', c, gold ? GOLD : ACC2]);
  const n = items.length, spread = Math.min(1.4, 0.06 * n);   // stagger, capped so big grids still finish in time
  items.forEach((it, i) => {
    const dl = n > 1 ? spread * i / (n - 1) : 0;
    body += it[0] == 'l' ? dline(it[1], it[2], 1.1, it[3], 'd', dl) : dcurve(it[1], it[2], 1.5, 'd', dl + (gold ? 0.3 : 0));
  });
  if (/thirds/.test(t)) [[W / 3, H / 3], [2 * W / 3, H / 3], [W / 3, 2 * H / 3], [2 * W / 3, 2 * H / 3]].forEach(([x, y], i) =>
    body += `<circle class="pop" style="animation-delay:${0.1 * i}s" cx="${f(x)}" cy="${f(y)}" r="5" fill="${BG}" stroke="${ACC2}" stroke-width="1.5"/>`);
  if (axo) { // a small box rises onto the lattice to show what the grid is for
    const deg = GM.axoAngle(s), tn = Math.tan(deg * Math.PI / 180), L = s.size / (2 * Math.sin(deg * Math.PI / 180));
    const m = Math.round(W / 2 / (s.size / (2 * tn))), x = m * s.size / (2 * tn), y = (m / 2 + Math.round(H * 0.72 / s.size - m / 2)) * s.size;
    const fc = GM.boxFaces(2 * L, 2 * L, 2 * s.size, deg);
    body += '<g class="rise" style="animation-delay:.4s">' + [['top', 0.3], ['left', 0], ['right', -0.35]]
      .map(([k, sh]) => poly(fc[k].map(p => [p[0] + x, p[1] + y]), '#' + GM.shade('4C9BFF', sh))).join('') + '</g>';
  }
  fs.writeFileSync(path.join(out, 'grids', slug(t) + '.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${GALLERY_CSS}` +
    `<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs>` +
    `<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${CARD}"/>${body}</g>` +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${LINE}"/></svg>`);
}

/* ---------- banner: the grid draws in, the city rises, then floats; a light sweeps the lattice ---------- */
{
  const BW = 1280, BH = 420, v = 32, deg = 30, tn = Math.tan(Math.PI / 6), L = v;   // L = v at 30 deg
  const grid = GM.build(GM.merge({ type: 'Isometric (30 deg)', size: v }), BW, BH);
  let g = grid.lines.map((l, i) => dline(l, '#222A38', 1, 1, 'gl', 0.6 * ((l[0] + l[2]) / 2) / BW)).join('');
  const lat = (m, r) => [m * v / (2 * tn), (r + (m % 2) / 2) * v];
  const boxes = [
    [29, 8, 2, 2, 4, '3A6FD8'], [34, 8, 2, 2, 3, 'FF8A3D'], [38, 9, 2, 2, 5, '7B61FF'],
    [27, 10, 2, 2, 2, '2BB5A0'], [32, 11, 3, 3, 6, '4C9BFF'], [37, 11, 2, 3, 3, 'FFB547'],
    [29, 12, 2, 2, 3, 'FF8A3D'], [35, 13, 3, 2, 2, '2BB5A0'], [24, 12, 2, 2, 1, '3A6FD8']
  ].sort((A, B) => lat(A[0], A[1])[1] - lat(B[0], B[1])[1]);
  let city = '';
  boxes.forEach(([m, r, w, d, h, c], i) => {
    const [x, y] = lat(m, r), fc = GM.boxFaces(w * L, d * L, h * v, deg), at = q => q.map(p => [p[0] + x, p[1] + y]);
    city += `<g class="up" style="animation-delay:${f(0.9 + 0.12 * i)}s"><g class="bob" style="animation-delay:${f(-0.7 * i)}s;animation-duration:${f(5 + (i % 3))}s">` +
      poly(at(fc.left), '#' + c) + poly(at(fc.right), '#' + GM.shade(c, -0.35)) + poly(at(fc.top), '#' + GM.shade(c, 0.3)) + '</g></g>';
  });
  fs.writeFileSync(path.join(out, 'banner.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">
<style>
.gl{stroke-dasharray:1;animation:gl 10s cubic-bezier(.5,0,.2,1) infinite backwards}
@keyframes gl{0%{stroke-dashoffset:1}16%,100%{stroke-dashoffset:0}}
.up{animation:up 10s cubic-bezier(.2,1.25,.35,1) infinite backwards}
@keyframes up{0%{transform:translateY(90px);opacity:0}11%,84%{transform:none;opacity:1}94%,100%{transform:translateY(-40px);opacity:0}}
.bob{animation:bob 6s ease-in-out infinite}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
.sweep{animation:sweep 7s ease-in-out infinite}
@keyframes sweep{0%{transform:translateX(-500px)}100%{transform:translateX(1500px)}}
.glow{animation:glow 5s ease-in-out infinite}
@keyframes glow{0%,100%{opacity:.75}50%{opacity:1}}
.t1,.t2,.t3,.t4{animation:fu .9s cubic-bezier(.2,.8,.2,1) backwards}
.t2{animation-delay:.15s}.t3{animation-delay:.3s}.t4{animation-delay:.5s}
@keyframes fu{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
${REDUCED}</style>
<defs>
 <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${BG}"/><stop offset="0.45" stop-color="${BG}" stop-opacity="0.85"/><stop offset="0.7" stop-color="${BG}" stop-opacity="0"/></linearGradient>
 <radialGradient id="glow" cx="0.72" cy="0.55" r="0.45"><stop offset="0" stop-color="#4C9BFF" stop-opacity="0.24"/><stop offset="1" stop-color="#4C9BFF" stop-opacity="0"/></radialGradient>
 <linearGradient id="beam" x1="0" x2="1"><stop offset="0" stop-color="#4C9BFF" stop-opacity="0"/><stop offset="0.5" stop-color="#4C9BFF" stop-opacity="0.10"/><stop offset="1" stop-color="#4C9BFF" stop-opacity="0"/></linearGradient>
 <linearGradient id="title" x1="0" x2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#A9CBFF"/></linearGradient>
 <clipPath id="c"><rect width="${BW}" height="${BH}" rx="18"/></clipPath>
</defs>
<g clip-path="url(#c)">
 <rect width="${BW}" height="${BH}" fill="${BG}"/><rect class="glow" width="${BW}" height="${BH}" fill="url(#glow)"/>
 ${g}
 <rect class="sweep" x="0" y="0" width="420" height="${BH}" fill="url(#beam)"/>
 ${city}
 <rect width="${BW}" height="${BH}" fill="url(#fade)"/>
 <text class="t1" x="72" y="168" ${FONT} font-size="76" font-weight="800" fill="url(#title)" letter-spacing="-2">GridMaker</text>
 <text class="t2" x="76" y="214" ${FONT} font-size="26" font-weight="500" fill="${MUTED}">Layout grids, golden spirals, isometric drawing</text>
 <text class="t3" x="76" y="248" ${FONT} font-size="26" font-weight="500" fill="${MUTED}">and effect presets for Photoshop &amp; Illustrator</text>
 <g class="t4" ${FONT} font-size="17" font-weight="600">
  <rect x="76" y="292" width="124" height="38" rx="19" fill="#31A8FF" fill-opacity="0.14" stroke="#31A8FF" stroke-opacity="0.5"/><text x="138" y="317" text-anchor="middle" fill="#7CC7FF">Photoshop</text>
  <rect x="212" y="292" width="124" height="38" rx="19" fill="#FF9A00" fill-opacity="0.14" stroke="#FF9A00" stroke-opacity="0.5"/><text x="274" y="317" text-anchor="middle" fill="#FFC266">Illustrator</text>
  <rect x="348" y="292" width="112" height="38" rx="19" fill="#FFFFFF" fill-opacity="0.06" stroke="#FFFFFF" stroke-opacity="0.18"/><text x="404" y="317" text-anchor="middle" fill="${TXT}">21 grids</text>
  <rect x="472" y="292" width="112" height="38" rx="19" fill="#FFFFFF" fill-opacity="0.06" stroke="#FFFFFF" stroke-opacity="0.18"/><text x="528" y="317" text-anchor="middle" fill="${TXT}">Live panel</text>
 </g>
</g></svg>`);
}

/* ---------- golden spiral hero strip: spiral draws itself across Fibonacci tiles ---------- */
{
  const SW = 1280, SH = 300, gw = SH * GM.PHI, ox = (SW - gw) / 2;
  const r = GM.build(GM.merge({ type: 'Golden composite' }), gw, SH);
  let body = '';
  r.lines.forEach((l, i) => body += dline([l[0] + ox, l[1], l[2] + ox, l[3]], '#3A4256', 1.2, 1, 'd', 0.12 * i));
  r.curves.forEach((cv, i) => {
    const moved = cv.map(c => c.map(p => [p[0] + ox, p[1]]));
    const spiral = cv.length > 4;
    body += dcurve(moved, spiral ? GOLD : '#2E5C9E', spiral ? 2.6 : 1.4, spiral ? 'sp' : 'd', spiral ? 0.8 : 0.3 + 0.15 * i);
  });
  fs.writeFileSync(path.join(out, 'golden.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" width="${SW}" height="${SH}">
<style>
.d{stroke-dasharray:1;animation:draw 9s cubic-bezier(.6,0,.3,1) infinite backwards}
@keyframes draw{0%{stroke-dashoffset:1;opacity:1}18%{stroke-dashoffset:0}86%{opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}
.sp{stroke-dasharray:1;animation:spiral 9s cubic-bezier(.45,0,.2,1) infinite backwards;filter:drop-shadow(0 0 6px rgba(242,196,109,.55))}
@keyframes spiral{0%,8%{stroke-dashoffset:1;opacity:1}40%{stroke-dashoffset:0}86%{opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}
${REDUCED}</style>
<defs><clipPath id="c"><rect width="${SW}" height="${SH}" rx="18"/></clipPath>
<radialGradient id="g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#F2C46D" stop-opacity="0.10"/><stop offset="1" stop-color="#F2C46D" stop-opacity="0"/></radialGradient></defs>
<g clip-path="url(#c)"><rect width="${SW}" height="${SH}" fill="${BG}"/><rect width="${SW}" height="${SH}" fill="url(#g)"/>${body}
<text x="40" y="${SH - 28}" ${FONT} font-size="20" font-weight="600" fill="${MUTED}">Golden composite · drawn by GridMaker</text></g></svg>`);
}

/* ---------- isometric demo: flat cards fly onto the cube faces and back ---------- */
{
  const DW = 1280, DH = 380, deg = 30, S = 120, c = Math.cos(Math.PI / 6), sn = 0.5, LOOPI = 7;
  const art = (label, col) => `<rect width="${S}" height="${S}" rx="14" fill="${col}"/><circle cx="${S / 2}" cy="${S / 2 - 8}" r="26" fill="#fff" fill-opacity="0.92"/>` +
    `<text x="${S / 2}" y="${S - 16}" text-anchor="middle" ${FONT} font-size="18" font-weight="700" fill="#fff">${label}</text>`;
  const cx = 930, cy = 330, fc = GM.boxFaces(S, S, S, deg);
  const cards = [
    ['TOP', '#4C9BFF', 90, 'Top', [cx - S * c, cy - S - S * sn]],
    ['LEFT', '#2BB5A0', 240, 'Left', [cx - S * c, cy - S * sn - S]],
    ['RIGHT', '#FF8A3D', 390, 'Right', [cx, cy - S]]
  ];
  let css = '', ghosts = '', flying = '';
  cards.forEach(([label, col, fx, plane, o], i) => {
    const M = GM.planeMatrix(plane, deg);
    const onFace = `matrix(${f(M[0][0])},${f(M[1][0])},${f(M[0][1])},${f(M[1][1])},${f(o[0])},${f(o[1])})`, flat = `matrix(1,0,0,1,${fx},120)`;
    const a = 12 + i * 5, b = a + 16;   // staggered take-off
    css += `.k${i}{transform:${onFace};animation:k${i} ${LOOPI}s cubic-bezier(.65,0,.25,1) infinite backwards}
@keyframes k${i}{0%,${a}%{transform:${flat}}${b}%,78%{transform:${onFace}}92%,100%{transform:${flat}}}\n`;
    ghosts += `<rect x="${fx}" y="120" width="${S}" height="${S}" rx="14" fill="none" stroke="#2E3748" stroke-width="2" stroke-dasharray="6 6"/>`;
    flying += `<g class="k${i}">${art(label, col)}</g>`;
  });
  const cube = poly(fc.left.map(p => [p[0] + cx, p[1] + cy]), '#1C2230', 'stroke="#2E3748"') +
               poly(fc.right.map(p => [p[0] + cx, p[1] + cy]), '#161B26', 'stroke="#2E3748"') +
               poly(fc.top.map(p => [p[0] + cx, p[1] + cy]), '#232A3A', 'stroke="#2E3748"');
  fs.writeFileSync(path.join(out, 'isometric.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DW} ${DH}" width="${DW}" height="${DH}">
<style>${css}
.ar{stroke-dasharray:6 6;animation:march 1s linear infinite}@keyframes march{to{stroke-dashoffset:-12}}
${REDUCED}</style>
<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${MUTED}"/></marker>
<clipPath id="c"><rect width="${DW}" height="${DH}" rx="18"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${DW}" height="${DH}" fill="${BG}"/>
${ghosts}${cube}
<line class="ar" x1="560" y1="180" x2="700" y2="180" stroke="${MUTED}" stroke-width="2" marker-end="url(#ar)"/>
<text x="630" y="150" text-anchor="middle" ${FONT} font-size="24" font-weight="600" fill="${TXT}">Top · Left · Right</text>
<text x="320" y="310" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">Draw it flat…</text>
<text x="930" y="368" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">…one click puts it on the cube</text>
${flying}
</g></svg>`);
}

/* ---------- effect presets demo: the look travels from one shape to the others ---------- */
{
  const EW = 1280, EH = 300, LOOPE = 6;
  const shapes = [
    '<rect width="120" height="120" rx="24" fill="FILL" STROKE/>',
    '<circle cx="60" cy="60" r="60" fill="FILL" STROKE/>',
    '<polygon points="60,0 120,104 0,104" fill="FILL" STROKE stroke-linejoin="round"/>',
    '<path d="M60 108 C-30 50 20 -20 60 25 C100 -20 150 50 60 108z" fill="FILL" STROKE/>'
  ];
  const styled = sh => sh.replace('FILL', 'url(#gr)').replace('STROKE', 'stroke="#FFD08A" stroke-width="5"');
  const plain = sh => sh.replace('FILL', '#232A36').replace('STROKE', 'stroke="#2E3748" stroke-width="2"');
  let s = `<g transform="translate(110,90)" filter="url(#sh)">${styled(shapes[0])}</g>`;
  s += `<text x="170" y="272" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">Save once</text>`;
  s += `<line class="ar" x1="300" y1="150" x2="420" y2="150" stroke="${MUTED}" stroke-width="2" marker-end="url(#ar)"/>`;
  s += `<circle class="spark" cx="300" cy="150" r="6" fill="#FFD08A"/>`;
  [1, 2, 3].forEach((i, k) => {
    s += `<g transform="translate(${480 + k * 170},90)">${plain(shapes[i])}<g class="on" style="animation-delay:${f(0.35 * k)}s" filter="url(#sh)">${styled(shapes[i])}</g></g>`;
  });
  s += `<text x="735" y="272" text-anchor="middle" ${FONT} font-size="30" fill="${MUTED}">Apply to any selection</text>`;
  fs.writeFileSync(path.join(out, 'presets.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${EW} ${EH}" width="${EW}" height="${EH}">
<style>
.on{transform-box:fill-box;transform-origin:center;animation:on ${LOOPE}s cubic-bezier(.3,1.5,.5,1) infinite backwards}
@keyframes on{0%,22%{opacity:0;transform:scale(.85)}32%,82%{opacity:1;transform:scale(1)}92%,100%{opacity:0;transform:scale(1)}}
.spark{animation:spark ${LOOPE}s ease-in infinite}
@keyframes spark{0%{transform:translateX(0);opacity:0}4%{opacity:1}20%{transform:translateX(120px);opacity:1}24%,100%{transform:translateX(130px);opacity:0}}
.ar{stroke-dasharray:6 6;animation:march 1s linear infinite}@keyframes march{to{stroke-dashoffset:-12}}
${REDUCED}</style>
<defs>
 <linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6B9A"/><stop offset="1" stop-color="#7B61FF"/></linearGradient>
 <filter id="sh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#7B61FF" flood-opacity="0.45"/></filter>
 <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${MUTED}"/></marker>
 <clipPath id="c"><rect width="${EW}" height="${EH}" rx="18"/></clipPath>
</defs>
<g clip-path="url(#c)"><rect width="${EW}" height="${EH}" fill="${BG}"/>${s}</g></svg>`);
}
console.log('written:', fs.readdirSync(out).join(', '), '+', fs.readdirSync(path.join(out, 'grids')).length, 'grid thumbnails');
