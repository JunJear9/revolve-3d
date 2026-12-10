/* Revolve-3D · Volume Lab and Area Lab: type any curve, see its formula, a value, a slice and a 2D or 3D picture.
   The maths and the 2D plot come from sim-shared.js, the 3D solid from viewer.js, and the formulas are drawn with the
   Derivative Lab's maths renderer. The two labs are built by one factory; the simulators and their pages are unchanged. */
(function (RV) {
  'use strict';

  const I = RV.i18n, h = RV.dom.h, PI = Math.PI;
  const SIM = RV.simTools, E = RV.engine, DE = RV.derivEngine;
  const $ = id => document.getElementById(id);
  const FIELDS = ['f', 'g', 'a', 'b'];

  const TX = {
    vtitle: { en: 'Volume Lab', bm: 'Makmal Isipadu' },
    atitle: { en: 'Area Lab', bm: 'Makmal Luas' },
    vintro: { en: 'Type any curve of x and the limits. The page shows the volume as a formula, a value, a slice and a 2D or 3D picture.', bm: 'Taip mana-mana lengkung bagi x dan had. Halaman ini memaparkan isipadu sebagai formula, nilai, hirisan dan gambar 2D atau 3D.' },
    aintro: { en: 'Type one or two curves of x and the limits. The page shows the area as a formula, a value, a strip and a 2D or 3D picture.', bm: 'Taip satu atau dua lengkung bagi x dan had. Halaman ini memaparkan luas sebagai formula, nilai, jalur dan gambar 2D atau 3D.' },
    f: { en: 'f(x) =', bm: 'f(x) =' },
    g: { en: 'g(x) =', bm: 'g(x) =' },
    gHint: { en: 'Leave blank to use the axis', bm: 'Kosongkan untuk guna paksi' },
    a: { en: 'from a =', bm: 'dari a =' },
    b: { en: 'to b =', bm: 'hingga b =' },
    show: { en: 'Show', bm: 'Papar' },
    keys: { en: 'Keypad', bm: 'Papan kekunci' },
    back: { en: 'Back', bm: 'Undur' },
    clear: { en: 'Clear', bm: 'Kosongkan' },
    axis: { en: 'Revolve about', bm: 'Putar pada' },
    axisX: { en: 'x-axis (disks)', bm: 'paksi-x (cakera)' },
    axisY: { en: 'y-axis (shells)', bm: 'paksi-y (kulit)' },
    examples: { en: 'Examples', bm: 'Contoh' },
    cSetup: { en: 'Setup', bm: 'Persediaan' },
    cVolume: { en: 'Volume', bm: 'Isipadu' },
    cArea: { en: 'Area', bm: 'Luas' },
    cSlice: { en: 'Slice at x', bm: 'Hirisan pada x' },
    cStrip: { en: 'Strip at x', bm: 'Jalur pada x' },
    g2d: { en: '2D graph', bm: 'Graf 2D' },
    g3d: { en: '3D solid', bm: 'Pepejal 3D' },
    g3dA: { en: '3D ribbon', bm: 'Reben 3D' },
    animate: { en: 'Animate', bm: 'Animasi' },
    pause: { en: 'Pause', bm: 'Jeda' },
    reset: { en: 'Reset view', bm: 'Tetap semula pandangan' },
    xLabel: { en: 'x = {x}', bm: 'x = {x}' },
    hint2dV: { en: 'The shaded region turns about the axis. The marked line is the slice at x.', bm: 'Kawasan berlorek berputar pada paksi. Garis yang ditanda ialah hirisan pada x.' },
    hint2dA: { en: 'The shaded region is the area between the curves. The marked line is the strip at x.', bm: 'Kawasan berlorek ialah luas antara lengkung. Garis yang ditanda ialah jalur pada x.' },
    hint3dV: { en: 'Drag to turn the solid.', bm: 'Seret untuk memutar pepejal.' },
    hint3dA: { en: 'Drag to turn. The blue curve is f, the peach curve is g, and the wall joins them.', bm: 'Seret untuk memutar. Lengkung biru ialah f, lengkung oren ialah g, dan dinding menghubungkannya.' },
    defDisk: { en: 'V = π ∫ from a to b of R² dx', bm: 'V = π ∫ dari a hingga b bagi R² dx' },
    defWasher: { en: 'V = π ∫ from a to b of (R² − r²) dx, with r the inner radius', bm: 'V = π ∫ dari a hingga b bagi (R² − r²) dx, dengan r jejari dalam' },
    defShell: { en: 'V = 2π ∫ from a to b of x (upper − lower) dx', bm: 'V = 2π ∫ dari a hingga b bagi x (atas − bawah) dx' },
    defArea: { en: 'A = ∫ from a to b of |f − g| dx', bm: 'L = ∫ dari a hingga b bagi |f − g| dx' },
    mDisk: { en: 'Disks: each slice is a solid disk. R is the curve, and r = 0.', bm: 'Cakera: setiap hirisan ialah cakera pejal. R ialah lengkung, dan r = 0.' },
    mWasher: { en: 'Washers: R is the outer curve and r the inner one, both measured from the axis.', bm: 'Gelang: R ialah lengkung luar dan r lengkung dalam, kedua-duanya diukur dari paksi.' },
    mShell: { en: 'Shells: each strip at x turns into a cylinder of radius x and height upper − lower.', bm: 'Kulit: setiap jalur pada x menjadi silinder berjejari x dan tinggi atas − bawah.' },
    mArea: { en: 'The region lies between f and g. Where they cross, the upper curve changes.', bm: 'Rantau berada antara f dan g. Di tempat mereka bersilang, lengkung atas bertukar.' },
    mAxis: { en: 'Curve 2 is blank, so the region runs down to the x-axis.', bm: 'Lengkung 2 kosong, jadi rantau turun ke paksi-x.' },
    gAxis: { en: 'g(x) = 0 (the x-axis)', bm: 'g(x) = 0 (paksi-x)' },
    crossList: { en: 'The curves meet at ', bm: 'Lengkung bertemu pada ' },
    noCross: { en: 'The curves do not meet inside the limits.', bm: 'Lengkung tidak bertemu dalam had.' },
    numeric: { en: 'Worked out numerically, as a midpoint sum.', bm: 'Dikira secara berangka, sebagai hasil tambah titik tengah.' },
    valV: { en: 'Volume ≈', bm: 'Isipadu ≈' },
    valA: { en: 'Area ≈', bm: 'Luas ≈' },
    unitV: { en: 'cubic units', bm: 'unit padu' },
    unitA: { en: 'square units', bm: 'unit persegi' },
    sDisk: { en: 'R(x) = {R}   r(x) = {r}', bm: 'R(x) = {R}   r(x) = {r}' },
    sShell: { en: 'radius x = {x}   height = {h}', bm: 'jejari x = {x}   tinggi = {h}' },
    sStrip: { en: 'f(x) = {f}   g(x) = {g}', bm: 'f(x) = {f}   g(x) = {g}' },
    sNoteDisk: { en: 'Slice area = π(R² − r²). Volume = slice area × dx, added up from a to b.', bm: 'Luas hirisan = π(R² − r²). Isipadu = luas hirisan × dx, dijumlahkan dari a hingga b.' },
    sNoteShell: { en: 'Shell area = 2πxh. Volume = shell area × dx, added up from a to b.', bm: 'Luas kulit = 2πxh. Isipadu = luas kulit × dx, dijumlahkan dari a hingga b.' },
    sNoteA: { en: 'Strip area = h × dx, where h = |f − g|, added up from a to b.', bm: 'Luas jalur = h × dx, dengan h = |f − g|, dijumlahkan dari a hingga b.' },
    nogl: { en: '3D needs WebGL, which this browser does not offer. The 2D graph still works.', bm: '3D memerlukan WebGL, yang tidak disokong pelayar ini. Graf 2D masih berfungsi.' },
    err_empty: { en: 'Enter a curve.', bm: 'Masukkan lengkung.' },
    err_parse: { en: 'Check the formula. Use x, pi, e, sqrt(x), ln(x), x^2.', bm: 'Semak formula. Guna x, pi, e, sqrt(x), ln(x), x^2.' },
    err_limits: { en: 'Enter both limits as numbers, such as 2 or pi/2.', bm: 'Masukkan kedua-dua had sebagai nombor, seperti 2 atau pi/2.' },
    err_range: { en: 'The upper limit must be larger than the lower one.', bm: 'Had atas mesti lebih besar daripada had bawah.' },
    err_domain: { en: 'The curve must have finite values on these limits.', bm: 'Lengkung mesti bernilai terhingga pada had ini.' },
    err_jump: { en: 'The curve jumps (is discontinuous) on these limits.', bm: 'Lengkung melompat (tidak selanjar) pada had ini.' },
    err_shellNeg: { en: 'Shells need x ≥ 0 across the limits. Start at 0 or above.', bm: 'Kulit memerlukan x ≥ 0 merentasi had. Mula pada 0 atau lebih.' }
  };

  const T = (k, v) => {
    const o = TX[k];
    let s = o ? I.pick(o) : k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, key) => (key in v ? String(v[key]) : m));
    return s;
  };
  const errKey = code => (('err_' + code) in TX ? 'err_' + code : 'err_parse');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const num = v => (isFinite(v) ? v.toFixed(3) : '—');
  const two = v => (isFinite(v) ? v.toFixed(2) : '—');
  const press = (btn, on) => { if (!btn) return; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); };

  // Formula as MathML, like the Derivative Lab. Plain text if the renderer cannot read it.
  function eqHTML(name, text) {
    const c = DE.compile(text);
    if (!c.ok) return `<span>${esc(name + '(x) = ' + text)}</span>`;
    return `<math><mrow><mi>${name}</mi><mo stretchy="false">(</mo><mi>x</mi><mo stretchy="false">)</mo></mrow><mo>=</mo>${DE.toMathML(c.node)}</math>`;
  }

  // Keypad: [label, text to insert, how far to step the cursor back (into the brackets)].
  const call = f => [f, f + '()', 1];
  const KEYS = [
    [['x', 'x'], ['π', 'pi'], ['e', 'e'], ['x²', '^2'], ['xⁿ', '^'], ['√( )', 'sqrt()', 1], ['(', '('], [')', ')']],
    [...['sin', 'cos', 'tan', 'ln'].map(call), ['eˣ', 'e^()', 1]],
    [...'7894561230.'.split('').map(c => [c, c]), ['+', ' + '], ['−', ' - '], ['×', '*'], ['÷', '/']]
  ];

  const PRESETS = {
    volume: [
      { label: 'y = √x, from 0 to 4', f: 'sqrt(x)', g: '', a: '0', b: '4', ax: 'x' },
      { label: 'y = 2x and y = x²', f: '2*x', g: 'x^2', a: '0', b: '2', ax: 'x' },
      { label: 'y = 1/x, from 1 to 5', f: '1/x', g: '', a: '1', b: '5', ax: 'x' },
      { label: 'y = x², shells', f: 'x^2', g: '', a: '0', b: '2', ax: 'y' }
    ],
    area: [
      { label: 'x² and x', f: 'x^2', g: 'x', a: '0', b: '1' },
      { label: 'sin(x)', f: 'sin(x)', g: '', a: '0', b: 'pi' },
      { label: 'cos(x) and sin(x)', f: 'cos(x)', g: 'sin(x)', a: '0', b: 'pi/2' },
      { label: 'eˣ and x', f: 'e^x', g: 'x', a: '0', b: '1' }
    ]
  };

  function makeLab(kind) {
    const vol = kind === 'volume', p = vol ? 'vl' : 'al', sec = vol ? 'volume-lab' : 'area-lab';
    const $p = s => $(p + '-' + s);
    const S = {
      draft: { f: '', g: '', a: '', b: '' }, ax: 'x', spec: null, x: 0, err: null,
      keysOpen: window.innerWidth >= 640, playing: false, dim: '2d', preset: 0
    };
    let viewer = null, frame = 0, last = 0;

    // ---- Text (set again on a language change) ----

    function text() {
      const set = (s, t) => { const el = $p(s); if (el) el.textContent = t; };
      set('title', T(vol ? 'vtitle' : 'atitle'));
      set('intro', T(vol ? 'vintro' : 'aintro'));
      set('lf', T('f')); set('lg', T('g')); set('la', T('a')); set('lb', T('b'));
      $p('g').placeholder = T('gHint');
      set('go', T('show'));
      set('keys-btn', T('keys'));
      set('back', T('back')); set('clear', T('clear'));
      set('examples-h', T('examples'));
      set('axis-lbl', T('axis')); set('ax-x', T('axisX')); set('ax-y', T('axisY'));
      set('c1-h', T('cSetup')); set('c2-h', T(vol ? 'cVolume' : 'cArea')); set('c3-h', T(vol ? 'cSlice' : 'cStrip'));
      set('2d', T('g2d')); set('3d', T(vol ? 'g3d' : 'g3dA')); set('reset', T('reset'));
      set('nogl', T('nogl'));
      set('play', T(S.playing ? 'pause' : 'animate'));
      $p('c2d').setAttribute('aria-label', T('g2d'));
      $p('c3d').setAttribute('aria-label', T(vol ? 'g3d' : 'g3dA'));
    }

    // ---- Building the page once ----

    function activeField() {
      const act = document.activeElement;
      return FIELDS.map($p).includes(act) ? act : $p('f');
    }

    function edit(text, back) {
      const el = activeField(), f = el.id.slice(p.length + 1);
      let from = el.selectionStart, to = el.selectionEnd;
      if (text === null && from === to) from = Math.max(0, from - 1);
      el.value = el.value.slice(0, from) + (text || '') + el.value.slice(to);
      S.draft[f] = el.value;
      const at = from + (text || '').length - (back || 0);
      el.focus();
      el.setSelectionRange(at, at);
    }

    function clearField() {
      const el = activeField();
      el.value = '';
      S.draft[el.id.slice(p.length + 1)] = '';
      el.focus();
    }

    function toggleKeys() {
      S.keysOpen = !S.keysOpen;
      $p('keys').hidden = !S.keysOpen;
      const btn = $p('keys-btn');
      btn.classList.toggle('on', S.keysOpen);
      btn.setAttribute('aria-expanded', String(S.keysOpen));
    }

    function keypad() {
      const key = (label, fn, cls) => h('button', { type: 'button', class: 'key' + (cls || ''), onclick: fn }, label);
      const rows = KEYS.map(r => h('div', { class: 'keys' }, r.map(([label, text, back]) => key(label, () => edit(text, back)))));
      rows[2].append(
        h('button', { type: 'button', class: 'key dl-word', id: p + '-back', onclick: () => edit(null) }),
        h('button', { type: 'button', class: 'key dl-word', id: p + '-clear', onclick: clearField }));
      return h('div', { id: p + '-keys', role: 'group', hidden: !S.keysOpen, onmousedown: e => e.preventDefault() }, rows);
    }

    function inputCard() {
      const field = f => h('input', {
        type: 'text', id: p + '-' + f, value: S.draft[f], autocomplete: 'off', autocapitalize: 'off',
        spellcheck: 'false', oninput: e => { S.draft[f] = e.target.value; }
      });
      const axisBtn = a => h('button', {
        type: 'button', class: 'btn alt sm', id: p + '-ax-' + a,
        onclick: () => { S.ax = a; submit(); }
      });
      // One form for the whole card, so Enter in any box submits.
      return h('form', { class: 'card', onsubmit: e => { e.preventDefault(); submit(); } },
        h('div', { class: 'dl-form' },
          h('label', { class: 'dl-lhs', id: p + '-lf', for: p + '-f' }),
          field('f'),
          h('button', { type: 'submit', class: 'btn', id: p + '-go' })),
        h('div', { class: 'dl-form' },
          h('label', { class: 'dl-lhs', id: p + '-lg', for: p + '-g' }),
          field('g')),
        h('div', { class: 'dl-form' },
          h('label', { class: 'dl-word', id: p + '-la', for: p + '-a' }),
          field('a'),
          h('label', { class: 'dl-word', id: p + '-lb', for: p + '-b' }),
          field('b')),
        h('div', { class: 'toolbar', id: p + '-axrow', hidden: !vol },
          h('span', { class: 'mut small', id: p + '-axis-lbl' }),
          axisBtn('x'), axisBtn('y')),
        h('div', { class: 'btn-row' },
          h('button', {
            type: 'button', class: 'btn alt sm' + (S.keysOpen ? ' on' : ''), id: p + '-keys-btn',
            'aria-expanded': String(S.keysOpen), 'aria-controls': p + '-keys', onclick: toggleKeys
          })),
        keypad(),
        h('div', { id: p + '-msg', class: 'feedback warn', role: 'alert', hidden: true }));
    }

    function presetCard() {
      return h('section', { class: 'card' },
        h('h2', { id: p + '-examples-h', class: 'mini' }),
        h('div', { id: p + '-presets', class: 'toolbar' }, PRESETS[kind].map((q, i) =>
          h('button', { type: 'button', class: 'btn alt sm', onclick: () => usePreset(i) }, q.label))));
    }

    function resultCards() {
      return h('div', { class: 'grid-3' },
        h('article', { class: 'card' },
          h('p', { class: 'eyebrow', id: p + '-c1-h' }),
          h('div', { class: 'eq', id: p + '-feq' }),
          h('div', { class: 'eq', id: p + '-geq' }),
          h('p', { class: 'mut small', id: p + '-defn' }),
          h('p', { class: 'mut small', id: p + '-method' }),
          h('p', { class: 'mut small', id: p + '-cross' })),
        h('article', { class: 'card' },
          h('p', { class: 'eyebrow', id: p + '-c2-h' }),
          h('p', { class: 'mut small', id: p + '-vlabel' }),
          h('p', { class: 'big', id: p + '-value' }),
          h('p', { class: 'mut small', id: p + '-unit' }),
          h('p', { class: 'mut small', id: p + '-vnote' })),
        h('article', { class: 'card' },
          h('p', { class: 'eyebrow', id: p + '-c3-h' }),
          h('p', { class: 'mut small', id: p + '-s1' }),
          h('p', { class: 'big', id: p + '-s2' }),
          h('p', { class: 'mut small', id: p + '-s3' })));
    }

    function graphCard() {
      const btn = (id, fn) => h('button', { type: 'button', class: 'btn alt sm', id, onclick: fn });
      return h('section', { class: 'card' },
        h('div', { class: 'toolbar' },
          btn(p + '-2d', () => setDim('2d')),
          btn(p + '-3d', () => setDim('3d'))),
        h('canvas', { id: p + '-c2d', class: 'dl-canvas', role: 'img' }),
        h('canvas', { id: p + '-c3d', class: 'dl-canvas dl-3dview', role: 'img', hidden: true }),
        h('p', { class: 'mut small', id: p + '-hint' }),
        h('p', { class: 'feedback warn', id: p + '-nogl', hidden: true }),
        h('div', { class: 'sliders' },
          h('label', {},
            h('span', { id: p + '-xv' }),
            h('input', {
              type: 'range', id: p + '-x', min: 0, max: 1, step: 0.01, value: 0,
              oninput: e => { setPlaying(false); setX(Number(e.target.value)); }
            }))),
        h('div', { class: 'toolbar' },
          btn(p + '-play', () => setPlaying(!S.playing)),
          btn(p + '-reset', resetView)));
    }

    function build() {
      $(p + '-body').replaceChildren(
        h('p', { class: 'lead', id: p + '-intro' }),
        inputCard(),
        presetCard(),
        resultCards(),
        graphCard());
    }

    // ---- Choosing and checking a curve ----

    function syncAxis() {
      press($p('ax-x'), S.ax === 'x');
      press($p('ax-y'), S.ax === 'y');
    }

    function syncInputs() {
      FIELDS.forEach(f => { $p(f).value = S.draft[f]; });
      syncAxis();
    }

    // Bad input keeps the last good picture and says what to do.
    function submit() {
      const d = S.draft, shell = vol && S.ax === 'y';
      const r = SIM.makeSpec({
        ax: shell ? 'y' : 'x', shell, v: 'x', f: d.f, g: d.g, a: SIM.limit(d.a), b: SIM.limit(d.b)
      });
      syncAxis();
      if (r.err) { S.err = r.err; showMessage(); return false; }
      S.err = null;
      S.spec = r.spec;
      if (!(S.x >= S.spec.a && S.x <= S.spec.b)) S.x = (S.spec.a + S.spec.b) / 2;
      showMessage();
      showAll();
      return true;
    }

    function usePreset(i) {
      const q = PRESETS[kind][i];
      S.preset = i;
      S.ax = vol ? (q.ax || 'x') : 'x';
      S.draft = { f: q.f, g: q.g, a: q.a, b: q.b };
      syncInputs();
      submit();
    }

    function showMessage() {
      const el = $p('msg');
      el.hidden = !S.err;
      el.textContent = S.err ? T(errKey(S.err)) : '';
    }

    // ---- Showing the results ----

    function fracOf(x) {
      return S.spec ? Math.max(0, Math.min(1, (x - S.spec.a) / (S.spec.b - S.spec.a))) : 0;
    }

    function showFormulas(sp) {
      $p('feq').innerHTML = eqHTML('f', sp.f);
      $p('geq').innerHTML = sp.hasG ? eqHTML('g', sp.g) : esc(T('gAxis'));
      $p('defn').textContent = vol ? T(sp.shell ? 'defShell' : sp.hasG ? 'defWasher' : 'defDisk') : T('defArea');
      $p('method').textContent = vol ? T(sp.shell ? 'mShell' : sp.hasG ? 'mWasher' : 'mDisk') : T(sp.hasG ? 'mArea' : 'mAxis');
    }

    function showValue(sp) {
      const v = vol ? SIM.volume(sp) : SIM.area(sp);
      $p('vlabel').textContent = T(vol ? 'valV' : 'valA');
      $p('value').textContent = num(v);
      $p('unit').textContent = T(vol ? 'unitV' : 'unitA');
      $p('vnote').textContent = T('numeric');
    }

    function showCross(sp) {
      const g = sp.hasG ? sp.gn : () => 0;
      const xs = E.crossings({ a: sp.a, b: sp.b, fn: sp.fn, gn: g }).filter(t => t > sp.a && t < sp.b);
      $p('cross').textContent = xs.length ? T('crossList') + xs.map(t => 'x = ' + two(t)).join(', ') : T('noCross');
    }

    function showSlice() {
      const sp = S.spec;
      if (!sp) return;
      const x = S.x;
      if (vol && sp.shell) {
        const b = SIM.bounds(sp, x), hgt = b.hi - b.lo;
        $p('s1').textContent = T('sShell', { x: two(x), h: two(hgt) });
        $p('s2').textContent = num(2 * PI * x * hgt);
        $p('s3').textContent = T('sNoteShell');
      } else if (vol) {
        const r = SIM.radii(sp, x);
        $p('s1').textContent = T('sDisk', { R: two(r.R), r: two(r.r) });
        $p('s2').textContent = num(PI * (r.R * r.R - r.r * r.r));
        $p('s3').textContent = T('sNoteDisk');
      } else {
        const b = SIM.bounds(sp, x);
        $p('s1').textContent = T('sStrip', { f: two(sp.fn(x)), g: two(sp.hasG ? sp.gn(x) : 0) });
        $p('s2').textContent = 'h = ' + num(b.hi - b.lo);
        $p('s3').textContent = T('sNoteA');
      }
    }

    function showView() {
      const flat = S.dim === '2d', v = viewer, noGL = !!v && !v.available;
      $p('c2d').hidden = !flat;
      $p('c3d').hidden = flat;
      press($p('2d'), flat);
      press($p('3d'), !flat);
      $p('3d').hidden = noGL;
      $p('reset').hidden = flat;
      $p('nogl').hidden = !noGL;
      $p('hint').textContent = flat ? T(vol ? 'hint2dV' : 'hint2dA') : T(vol ? 'hint3dV' : 'hint3dA');
      if (!flat && v) v.resize();
    }

    // The 2D picture, or the 3D picture of the same curves.
    function draw() {
      const sp = S.spec;
      if (!sp) return;
      const frac = fracOf(S.x);
      if (S.dim === '2d') {
        SIM.plot($p('c2d'), sp, { rev: vol ? S.ax : null, slice: frac, names: ['f', sp.hasG ? 'g' : ''], tags: [] });
      } else if (viewer && viewer.available) {
        if (vol) viewer.set(sp, { slice: frac, showSlice: true, rot: 360 });
        else ribbon(sp, frac);
      }
    }

    // The area's 3D picture: f at the front, g at the back, the wall between them, and the strip at x.
    // The viewer draws it; the solid of revolution is not used here.
    function ribbon(sp, frac) {
      const v = viewer, N = 120;
      v.pivot.children.slice().forEach(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
        v.pivot.remove(o);
      });
      const ts = Array.from({ length: N + 1 }, (_, i) => sp.a + (sp.b - sp.a) * i / N);
      const top = ts.map(t => sp.fn(t)), bot = ts.map(t => (sp.hasG ? sp.gn(t) : 0));
      const all = top.concat(bot), cx = (sp.a + sp.b) / 2, cy = (Math.min(...all) + Math.max(...all)) / 2;
      const P = (t, y, z) => new THREE.Vector3(t - cx, y - cy, z - 0.5);

      const pos = new Float32Array(2 * (N + 1) * 3), idx = [];
      ts.forEach((t, i) => {
        const p0 = P(t, top[i], 0), p1 = P(t, bot[i], 1);
        pos.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], 6 * i);
      });
      for (let i = 0; i < N; i++) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const wall = new THREE.BufferGeometry();
      wall.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      wall.setIndex(idx);
      v.pivot.add(new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ color: 0x729d93, transparent: true, opacity: 0.4, side: THREE.DoubleSide })));
      v.pivot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ts.map((t, i) => P(t, top[i], 0))), new THREE.LineBasicMaterial({ color: 0x6a8ba5 })));
      v.pivot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ts.map((t, i) => P(t, bot[i], 1))), new THREE.LineBasicMaterial({ color: sp.hasG ? 0xcf9c83 : 0x7b8480 })));
      const xs = sp.a + (sp.b - sp.a) * frac;
      v.pivot.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([P(xs, sp.fn(xs), 0), P(xs, sp.hasG ? sp.gn(xs) : 0, 1)]),
        new THREE.LineBasicMaterial({ color: 0xc99a5b })));

      const size = Math.max(sp.b - sp.a, Math.max(...all) - Math.min(...all), 1);
      v.spec = sp;   // the viewer draws only when it has a spec
      v.pivot.rotation.z = 0;
      v.cam.position.set(0, 0, size * 1.6 + 1.5);
      v.cam.lookAt(0, 0, 0);
      v.resize();
    }

    // Every result, for the current curve.
    function showAll() {
      const sp = S.spec;
      syncAxis();
      if (!sp) return;
      const xin = $p('x');
      xin.min = sp.a; xin.max = sp.b; xin.step = (sp.b - sp.a) / 400; xin.value = S.x;
      $p('xv').textContent = T('xLabel', { x: two(S.x) });
      showFormulas(sp);
      showValue(sp);
      showCross(sp);
      showView();
      showSlice();
      draw();
    }

    function setX(x) {
      const sp = S.spec;
      if (!sp) return;
      S.x = Math.max(sp.a, Math.min(sp.b, x));
      $p('x').value = S.x;
      $p('xv').textContent = T('xLabel', { x: two(S.x) });
      showSlice();
      draw();
    }

    function setDim(d) {
      if (d === '3d' && viewer && !viewer.available) return;
      S.dim = d;
      showView();
      draw();
    }

    function resetView() {
      if (!viewer) return;
      viewer.world.rotation.set(...(vol ? [0.5, -0.6, 0] : [-0.35, 0.5, 0]));
      viewer.render();
    }

    // ---- Animation: x crosses the limits in about 6 seconds and starts again ----

    function setPlaying(on) {
      S.playing = on && !!S.spec;
      $p('play').textContent = T(S.playing ? 'pause' : 'animate');
      cancelAnimationFrame(frame);
      if (!S.playing) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      if ($(sec).hidden) { setPlaying(false); return; }   // the student left the page
      const sp = S.spec, dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      const x = S.x + dt * 0.16 * (sp.b - sp.a);
      setX(x > sp.b ? sp.a : x);
      frame = requestAnimationFrame(tick);
    }

    // ---- Life cycle ----

    function init() {
      build();
      viewer = new RV.Viewer($p('c3d'));
      if (!vol) viewer.world.rotation.set(-0.35, 0.5, 0);   // the ribbon is seen face-on from this tilt
      text();
      usePreset(0);
    }

    // On a language change the text is set again and the results are drawn in the new language.
    function render() {
      text();
      showAll();
    }

    const state = () => ({ a: S.spec && S.spec.a, b: S.spec && S.spec.b, x: S.x, err: S.err, dim: S.dim, ax: S.ax, value: $p('value').textContent });
    return { init, show: showAll, refresh: showAll, render, state };
  }

  RV.volumeLab = makeLab('volume');
  RV.areaLab = makeLab('area');
})(window.RV = window.RV || {});
