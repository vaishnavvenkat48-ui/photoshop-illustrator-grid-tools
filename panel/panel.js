/* GridMaker panel: the UI runs here (Chromium), the drawing runs in Photoshop/Illustrator
   through GM.api(...) in GridMaker.jsx. The same GridMaker.jsx is loaded here too, so the
   preview uses exactly the geometry the app will draw. */
(function () {
  'use strict';
  const cep = window.__adobe_cep__;
  const $ = id => document.getElementById(id);
  const FIELDS = [
    ['cols', 'Columns', 'number'], ['rows', 'Rows', 'number'],
    ['colRatios', 'Column ratios', 'text', 'e.g. 1,2,3,5,8'], ['rowRatios', 'Row ratios', 'text', 'empty = margins only'],
    ['gutter', 'Gutter', 'number'], ['margin', 'Margin', 'number'],
    ['size', 'Step', 'number'], ['angle', 'Angle °', 'number']
  ];
  const CHECKS = [['verticals', 'Vertical lines'], ['keepRatio', 'Keep golden ratio'], ['flipH', 'Flip horizontal'], ['flipV', 'Flip vertical']];

  let info = { app: null, unit: 'px', size: null, builtin: GM.BUILTIN, user: {}, styles: [] };
  let s = GM.merge({});
  let presetName = '';

  /* ---------- host bridge ---------- */
  function call(req) {
    return new Promise(resolve => {
      const done = r => {
        if (!r || r === 'EvalScript error.') return resolve({ err: 'GridMaker did not load in the app. Restart it.' });
        if (r.slice(0, 3) === 'ERR') return resolve({ err: r.slice(3) });
        const src = r.slice(2);
        resolve({ data: src ? Function('return ' + src)() : null });   // ExtendScript toSource() output
      };
      if (cep) cep.evalScript('GM.api(' + JSON.stringify(req) + ')', done);
      else done(mock(req));
    });
  }
  function mock(req) {   // lets the panel be opened in a plain browser for design work
    if (req.cmd === 'info') return 'OK' + JSON.stringify({ app: 'Browser preview', unit: 'px', size: [1600, 1000], builtin: GM.BUILTIN, user: {}, styles: ['Soft shadow', 'Neon stroke'] });
    return 'OK';
  }
  function status(msg, kind) { const el = $('status'); el.textContent = msg || ''; el.className = 'status ' + (kind || ''); }
  async function run(req, okMsg) {
    status('Working…');
    const r = await call(req);
    if (r.err) { status(r.err, 'err'); return null; }
    status(okMsg, 'ok');
    return r;
  }

  /* ---------- info / canvas ---------- */
  async function refresh() {
    const r = await call({ cmd: 'info' });
    if (r.err) { status(r.err, 'err'); return; }
    info = r.data;
    $('canvasInfo').textContent = info.size
      ? `${info.app} · ${info.app === 'Illustrator' ? 'artboard' : 'canvas'} ${Math.round(info.size[0])} × ${Math.round(info.size[1])} ${info.unit}`
      : `${info.app} · no document open`;
    const isAI = info.app === 'Illustrator';
    $('fxAddWrap').hidden = !isAI;
    $('projHint').textContent = isAI ? 'Select the flat artwork, then pick a face.' : 'Pick the layer with the flat art, then a face.';
    $('fxHint').textContent = isAI ? 'Select one object with the look, save it, then select others and apply.'
                                   : 'Select one layer with effects, save it, then select other layers and apply.';
    fillPresets(); fillStyles(); draw();
  }

  /* ---------- grid form ---------- */
  function buildForm() {
    const type = $('type');
    for (const [group, list] of GM.GROUPS) {
      const og = document.createElement('optgroup'); og.label = group;
      for (const t of list) og.appendChild(new Option(t, t));
      type.appendChild(og);
    }
    const f = $('fields');
    for (const [k, label, kind, ph] of FIELDS) {
      const l = document.createElement('label'); l.className = 'field' + (kind === 'text' ? ' wide' : ''); l.dataset.key = k;
      l.innerHTML = `<span>${label}</span><input type="${kind}" ${kind === 'number' ? 'min="0" step="any"' : ''} placeholder="${ph || ''}">`;
      l.querySelector('input').addEventListener('input', e => { s[k] = e.target.value; presetName = ''; draw(); });
      f.appendChild(l);
    }
    const c = $('checks');
    for (const [k, label] of CHECKS) {
      const l = document.createElement('label'); l.className = 'check'; l.dataset.key = k;
      l.innerHTML = `<input type="checkbox"> ${label}`;
      l.querySelector('input').addEventListener('change', e => { s[k] = e.target.checked; draw(); });
      c.appendChild(l);
    }
    type.addEventListener('change', () => { s.type = type.value; presetName = ''; show(); });
    $('lw').addEventListener('input', e => { s.lw = e.target.value; draw(); });
    $('color').addEventListener('input', e => { s.color = e.target.value.slice(1); draw(); });
    for (const b of $('output').children) b.addEventListener('click', () => { s.output = b.dataset.v; show(); });
  }
  function show() {   // settings -> form
    $('type').value = s.type;
    for (const l of $('fields').children) {
      const k = l.dataset.key, on = GM.uses(s.type, k);
      l.hidden = !on;
      l.querySelector('span').textContent = (GM.LABELS[s.type] || {})[k] || FIELDS.find(x => x[0] === k)[1];
      l.querySelector('input').value = s[k];
    }
    for (const l of $('checks').children) { l.hidden = !GM.uses(s.type, l.dataset.key); l.querySelector('input').checked = !!s[l.dataset.key]; }
    for (const b of $('output').children) b.classList.toggle('on', b.dataset.v === s.output);
    $('lw').value = s.lw; $('color').value = '#' + String(s.color).toLowerCase();
    const curved = /Golden (spiral|circles|composite)|Radial/.test(s.type), angled = curved || /Iso|Dim|axo|Harmonic|triangles|Fibonacci rect/.test(s.type);
    $('hint').textContent = info.app === 'Photoshop' && s.output === 'Guides' && angled
      ? 'Photoshop guides are straight only: the angled/curved parts go on a “Grid” layer.'
      : info.app === 'Illustrator' && s.output === 'Guides' ? 'Turn on View › Smart Guides to snap to every line and curve.' : '';
    $('deletePreset').hidden = !(presetName && info.user && info.user[presetName]);
    draw();
  }

  /* ---------- live preview, sized to the real canvas ---------- */
  function draw() {
    const [W, H] = info.size || [1600, 1000], svg = $('preview'), err = $('previewErr');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const box = svg.parentNode, k = Math.min((box.clientWidth - 22) / W, (box.clientHeight - 22) / H);   // exact canvas shape
    svg.style.width = Math.max(10, W * k) + 'px'; svg.style.height = Math.max(10, H * k) + 'px';
    let g;
    try { g = GM.build(GM.validate(s), W, H); err.hidden = true; }
    catch (e) { err.textContent = e.message; err.hidden = false; svg.innerHTML = ''; return; }
    const col = '#' + GM.cleanHex(s.color), guide = '#00aeef', sw = 1.4, out = [];
    const ln = (a, c) => `<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}" stroke="${c}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
    for (const q of g.guides) out.push(ln(q[0] === 'v' ? [q[1], 0, q[1], H] : [0, q[1], W, q[1]], s.output === 'Guides' ? guide : col));
    const lc = info.app === 'Illustrator' && s.output === 'Guides' ? guide : col;
    for (const l of g.lines) out.push(ln(l, lc));
    for (const cv of g.curves) {
      let d = `M${cv[0][0][0]} ${cv[0][0][1]}`;
      for (const c of cv) d += `C${c[1][0]} ${c[1][1]} ${c[2][0]} ${c[2][1]} ${c[3][0]} ${c[3][1]}`;
      out.push(`<path d="${d}" fill="none" stroke="${lc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`);
    }
    svg.innerHTML = out.join('');
  }

  /* ---------- presets ---------- */
  function fillPresets() {
    const sel = $('preset'); sel.innerHTML = '';
    sel.appendChild(new Option('— choose a preset —', ''));
    for (const [label, set] of [['Built in', info.builtin || GM.BUILTIN], ['My presets', info.user || {}]]) {
      const names = Object.keys(set); if (!names.length) continue;
      const og = document.createElement('optgroup'); og.label = label;
      for (const n of names) og.appendChild(new Option(n, n));
      sel.appendChild(og);
    }
    sel.value = presetName;
  }
  $('preset').addEventListener('change', e => {
    const n = e.target.value; if (!n) return;
    presetName = n; s = GM.merge((info.user && info.user[n]) || GM.BUILTIN[n]); show();
  });
  $('savePreset').addEventListener('click', () => { $('saveRow').hidden = !$('saveRow').hidden; $('presetName').focus(); });
  $('savePresetOk').addEventListener('click', async () => {
    const name = $('presetName').value.trim();
    let v; try { v = GM.validate(s); } catch (e) { return status(e.message, 'err'); }
    const r = await run({ cmd: 'savePreset', name, s: v }, `Saved preset “${name}”`);
    if (r) { info.user = r.data || {}; presetName = name; $('saveRow').hidden = true; $('presetName').value = ''; fillPresets(); show(); }
  });
  $('deletePreset').addEventListener('click', async () => {
    const r = await run({ cmd: 'deletePreset', name: presetName }, `Deleted “${presetName}”`);
    if (r) { info.user = r.data || {}; presetName = ''; fillPresets(); show(); }
  });

  /* ---------- actions ---------- */
  $('create').addEventListener('click', async () => {
    let v; try { v = GM.validate(s); } catch (e) { return status(e.message, 'err'); }
    await run({ cmd: 'render', s: v }, `${v.type} created`);
  });
  $('clear').addEventListener('click', async () => {
    const r = await run({ cmd: 'clear' }, '');
    if (r) status(info.app === 'Photoshop' ? 'Removed grid layers and all guides' : 'Removed grid layers', 'ok');
  });
  for (const b of document.querySelectorAll('.face'))
    b.addEventListener('click', () => run({ cmd: 'project', plane: b.dataset.plane, deg: +$('proj').value }, `Projected onto the ${b.dataset.plane.toLowerCase()} face`));
  $('box').addEventListener('click', () => {
    const b = { w: +$('bw').value, d: +$('bd').value, h: +$('bh').value, color: $('bcolor').value.slice(1).toUpperCase(), deg: +$('proj').value };
    if (!(b.w > 0 && b.d > 0 && b.h > 0)) return status('Width, depth and height must be above 0.', 'err');
    run({ cmd: 'box', b }, 'Box drawn');
  });

  /* ---------- effects ---------- */
  function fillStyles() {
    const sel = $('styles'), keep = sel.value; sel.innerHTML = '';
    for (const n of info.styles || []) sel.appendChild(new Option(n, n));
    if (keep) sel.value = keep;
  }
  async function fx(op, name, msg) {
    const r = await run({ cmd: 'effect', op, name, add: $('fxAdd').checked }, msg);
    if (r) { info.styles = r.data || []; fillStyles(); if (op === 'save') $('styles').value = name; }
  }
  $('fxSave').addEventListener('click', () => { const n = $('fxName').value.trim(); fx('save', n, `Saved “${n}”`).then(() => { $('fxName').value = ''; }); });
  $('fxApply').addEventListener('click', () => fx('apply', $('styles').value, `Applied “${$('styles').value}”`));
  $('fxDelete').addEventListener('click', () => {
    const n = $('styles').value;
    if (n && confirm(`Delete the preset “${n}”?`)) fx('remove', n, `Deleted “${n}”`);
  });

  /* ---------- tabs, theme, start ---------- */
  for (const t of document.querySelectorAll('.tabs button')) t.addEventListener('click', () => {
    for (const x of document.querySelectorAll('.tabs button')) x.classList.toggle('on', x === t);
    for (const x of document.querySelectorAll('.tab')) x.classList.toggle('on', x.id === 'tab-' + t.dataset.tab);
  });
  $('refresh').addEventListener('click', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('resize', draw);   // pick up a newly activated document / resized canvas
  document.addEventListener('mouseenter', refresh);
  if (cep) {   // match the app's panel brightness
    try {
      const c = JSON.parse(cep.getHostEnvironment()).appSkinInfo.panelBackgroundColor.color;
      if (c.red + c.green + c.blue < 384)   // dark UI only: the panel's text colours are made for dark
        document.documentElement.style.setProperty('--bg', `rgb(${c.red | 0},${c.green | 0},${c.blue | 0})`);
    } catch (e) { /* keep the default dark theme */ }
  }
  buildForm(); show(); refresh();
})();
