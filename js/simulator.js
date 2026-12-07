/* Revolve-3D · Volume simulator, in four steps: Input, Intersections, Formula, 3D & Slice.
   x-axis: disks and washers (dx). y-axis: shells, y = f(x), or disks, x = f(y). */
(function (RV) {
  'use strict';

  const E = RV.engine, I = RV.i18n, T = (k, v) => I.t(k, v), h = RV.dom.h;
  const $ = id => document.getElementById(id);
  const paren = n => (n < 0 ? '(' + E.fmt(n) + ')' : E.fmt(n));
  const LIM = (a, b) => `<span class="il"><i>${E.fmt(b)}</i><i>${E.fmt(a)}</i></span>`;
  const num = x => String(+x.toFixed(4));
  const swap = s => ({ ...s, fn: s.gn, gn: s.fn, f: s.g, g: s.f, hasG: true });

  // Presets are checked against the region they describe. m: 'shell' or 'disk' (y-axis only).
  const PRESETS = [
    { n: { en: 'Disk: y = x², 0 to 2', bm: 'Cakera: y = x², 0 hingga 2' }, ax: 'x', f: 'x^2', g: '', a: 0, b: 2 },
    { n: { en: 'Cone: y = x, 0 to 3', bm: 'Kon: y = x, 0 hingga 3' }, ax: 'x', f: 'x', g: '', a: 0, b: 3 },
    { n: { en: 'Sphere: y = √(4 − x²)', bm: 'Sfera: y = √(4 − x²)' }, ax: 'x', f: 'sqrt(4-x^2)', g: '', a: -2, b: 2 },
    { n: { en: 'Washer: y = x and y = x², 0 to 1', bm: 'Gelang: y = x dan y = x², 0 hingga 1' }, ax: 'x', f: 'x', g: 'x^2', a: 0, b: 1 },
    { n: { en: 'Washer: y = 4 and y = x², −2 to 2', bm: 'Gelang: y = 4 dan y = x², −2 hingga 2' }, ax: 'x', f: '4', g: 'x^2', a: -2, b: 2 },
    { n: { en: 'Washer: y = e^x and y = 1, 0 to 1', bm: 'Gelang: y = eˣ dan y = 1, 0 hingga 1' }, ax: 'x', f: 'e^x', g: '1', a: 0, b: 1 },
    { n: { en: 'Exponential: y = eˣ, 0 to 1', bm: 'Eksponen: y = eˣ, 0 hingga 1' }, ax: 'x', f: 'e^x', g: '', a: 0, b: 1 },
    { n: { en: 'Logarithm: y = ln x, 1 to 3', bm: 'Logaritma: y = ln x, 1 hingga 3' }, ax: 'x', f: 'ln(x)', g: '', a: 1, b: 3 },
    { n: { en: 'Shells about the y-axis: y = x², 0 to 2', bm: 'Kulit pada paksi-y: y = x², 0 hingga 2' }, ax: 'y', m: 'shell', f: 'x^2', g: '', a: 0, b: 2 },
    { n: { en: 'Disks about the y-axis: x = y², 0 to 2', bm: 'Cakera pada paksi-y: x = y², 0 hingga 2' }, ax: 'y', m: 'disk', f: 'y^2', g: '', a: 0, b: 2 },
    { n: { en: 'Washer about the y-axis: x = 1 and x = y²', bm: 'Gelang pada paksi-y: x = 1 dan x = y²' }, ax: 'y', m: 'disk', f: '1', g: 'y^2', a: -1, b: 1 }
  ];

  const KEYS = ['x', 'x²', 'x³', '√(', 'eˣ', 'ln(', 'π', '(', ')', '+', '−', '×', '÷'];
  const POWERS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '⁻', 'ˣ'];

  let viewer = null, state = null, lastInput = null, step = 1, reached = 1, solved = false;

  const axis = () => $('sim-axis').value;
  const method = () => (axis() === 'x' ? 'disk' : $('sim-method').value);
  // Curves read lhs = f(v): y = f(x) for x-axis disks and shells, x = f(y) for y-axis disks.
  const indep = () => (method() === 'disk' && axis() === 'y' ? 'y' : 'x');
  const lhs = () => (indep() === 'x' ? 'y' : 'x');
  const frac = () => Number($('sim-sl').value) / 100;
  const mid = s => (s.a + s.b) / 2;

  // Reader's form for the input boxes: 2*x shows as 2x, powers as superscripts, * as ×.
  const display = s => E.pretty(String(s || '').replace(/(\d)\*(?=[a-z(])/g, '$1').replace(/\*/g, '×'));

  function readRaw() {
    const shell = method() === 'shell';
    const r = E.buildSpec({
      ax: shell ? 'x' : axis(),
      f: $('sim-f').value.trim(),
      g: $('sim-g').value.trim(),
      a: parseFloat($('sim-a').value),
      b: parseFloat($('sim-b').value)
    });
    if (r.spec) {
      r.spec.shell = shell;
      if (shell && r.spec.a < 0) return { err: 'shellNeg' };
    }
    return r;
  }

  function labels() {
    $('sim-fl').textContent = T('sim.curve', { w: lhs() });
    $('sim-gl').textContent = T('sim.inner', { w: lhs() });
    $('sim-g').placeholder = T('sim.inner.ph');
    $('sim-method-wrap').hidden = axis() === 'x';
    const g = $('sim-g').value.trim();
    $('sim-preview').textContent = `${lhs()} = ${E.pretty($('sim-f').value)}` +
      (g ? `   ${T('sim.and')}   ${lhs()} = ${E.pretty(g)}` : '');
  }

  function update() {
    const r = readRaw();
    $('sim-msg').textContent = r.err ? T('sim.err.' + r.err) : '';
    state = r.err ? null : r.spec;
    $('sim-next1').disabled = !state;
  }

  // Fill the inputs from a spec { ax, m, f, g, a, b }. Presets and the quiz both use it.
  function setInputs(o) {
    $('sim-axis').value = o.ax;
    $('sim-method').value = o.m === 'shell' ? 'shell' : 'disk';
    $('sim-f').value = display(o.f);
    $('sim-g').value = o.g ? display(o.g) : '';
    $('sim-a').value = o.a;
    $('sim-b').value = o.b;
  }

  // Any change to the inputs sends the work back to step 1.
  function changed() {
    solved = false;
    reached = 1;
    labels();
    update();
    goStep(1);
  }

  function goStep(n) {
    step = state ? Math.min(n, reached) : 1;
    for (let i = 1; i <= 4; i++) {
      $('sim-s' + i).hidden = i !== step;
      const tab = $('sim-tab' + i);
      tab.disabled = i > reached;
      tab.setAttribute('aria-current', i === step ? 'step' : 'false');
    }
    paint();
  }

  function paint() {
    if (!state) return;
    if (step === 2) { renderCross(); draw2d('sim-2d', null); }
    if (step === 3) renderFormula();
    if (step === 4) { light(); result(); }
  }

  // ---- Step 2: where the curves meet ----

  function renderCross() {
    const xs = E.crossings(state), v = indep();
    $('sim-cross').textContent = xs.length
      ? T('flow.cross.some', { v, xs: xs.map(num).join(', ') })
      : T('flow.cross.none', { a: num(state.a), b: num(state.b) });
    $('sim-use').hidden = xs.length < 2;
  }

  function useCrossings() {
    const xs = E.crossings(state);
    $('sim-a').value = num(xs[0]);
    $('sim-b').value = num(xs[xs.length - 1]);
    solved = false;
    reached = 2;
    labels();
    update();
    goStep(2);
  }

  // ---- Step 3: which curve is outer (disks) or on top (shells), then the working ----

  // The shell's upper curve is the one with the larger value; for disks, the one farther from the axis.
  const firstIsOuter = s => (s.shell ? s.fn(mid(s)) >= s.gn(mid(s)) : E.outerIsFirst(s));

  // Volume V = π·C for the spec as typed.
  function volume(s) {
    if (s.shell) {
      const { up, lo } = E.sides(s);
      return Math.PI * E.simpson(t => 2 * t * (up.fn(t) - lo.fn(t)), s.a, s.b);
    }
    return Math.PI * E.coefficient(firstIsOuter(s) ? s : swap(s));
  }

  function workFor(s) {
    if (s.shell) return shellWorking(s);
    return E.working(firstIsOuter(s) ? s : swap(s), T);
  }

  // Step-by-step shells for polynomial curves: V = 2π ∫ x (upper − lower) dx.
  function shellWorking(s) {
    const { up, lo } = E.sides(s);
    if (!up.q || !lo.q || up.q.t !== 'p' || lo.q.t !== 'p') return null;
    const x = 'x', a = s.a, b = s.b;
    const xd = E.pmul([0, 1], E.psub(up.q.p, lo.q.p));   // x · (upper − lower)
    const G = E.pint(xd), Fb = E.pev(G, b), Fa = E.pev(G, a), C = 2 * (Fb - Fa);
    const Ua = E.polyStr(up.q.p, x), La = E.polyStr(lo.q.p, x);
    const body = La === '0' ? Ua : `${Ua} − (${La})`;
    const I2 = `2π ∫${LIM(a, b)}`;
    const steps = [
      { label: T('w.shell'), eq: `V = ${I2} x ( ${body} ) dx` },
      { label: T('w.multiply'), eq: `V = ${I2} ( ${E.polyStr(xd, x)} ) dx` },
      { label: T('w.integrate'), eq: `V = 2π [ ${E.polyStr(G, x)} ]${LIM(a, b)}` },
      { label: T('w.limits'), eq: `V = 2π ( ${paren(Fb)} − ${paren(Fa)} )` },
      { label: T('w.simplify'), eq: `V = ${E.piStr(C)} ≈ ${(C * Math.PI).toFixed(3)} ${T('unit')}`, box: true }
    ];
    return { steps, C };
  }

  function pick(isFirst) {
    if (isFirst === firstIsOuter(state)) {
      solved = true;
      paint();
    } else {
      $('sim-pick-msg').textContent = T('sim.pick.bad');
    }
  }

  function renderFormula() {
    const s = state, nodes = [];
    if (s.hasG && !solved) {
      nodes.push(
        h('h2', {}, T(s.shell ? 'sim.pick.shell' : 'sim.pick.disk')),
        h('p', { class: 'mut' }, T('sim.pick.hint')),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn alt', type: 'button', onclick: () => pick(true) }, `${lhs()} = ${E.pretty(s.f)}`),
          h('button', { class: 'btn alt', type: 'button', onclick: () => pick(false) }, `${lhs()} = ${E.pretty(s.g)}`)),
        h('p', { id: 'sim-pick-msg', class: 'warn', role: 'alert' }));
    } else {
      const w = workFor(s);
      nodes.push(h('h2', {}, T('sim.formula')));
      if (s.hasG) nodes.push(h('p', { class: 'ok' }, T('sim.pick.ok')));
      if (w) {
        nodes.push(h('div', { class: 'working', html: E.workingHTML(w) }));
      } else {
        nodes.push(h('p', { class: 'mut' }, T('sim.noWorking')),
          h('p', { class: 'eq' }, `V ≈ ${volume(s).toFixed(3)} ${T('unit')}`));
      }
    }
    $('sim-formula').replaceChildren(...nodes);
    $('sim-next3').disabled = s.hasG && !solved;
  }

  // ---- Step 4: the solid, the slice and the volume ----

  function draw2d(id, slice) {
    RV.viewer.drawRegion($(id), state, { revolve: axis(), slice });
  }

  // Fast path for the sliders: the solid, the region and the slice readout.
  function light() {
    if (!state) return;
    const s = state, rot = Number($('sim-rot').value), sl = frac();
    $('sim-ro').textContent = rot + '°';
    $('sim-so').textContent = $('sim-sl').value + '%';
    $('sim-st').textContent = s.shell ? T('sim.shell') : (s.hasG ? T('sim.washer') : T('sim.disk'));
    viewer.set(s, { rot, slice: sl, showSlice: $('sim-ss').checked });
    draw2d('sim-2d4', $('sim-ss').checked ? sl : null);
    sliceInfo(sl);
  }

  function sliceInfo(sl) {
    const s = state, t0 = s.a + (s.b - s.a) * sl;
    if (s.shell) {
      const { up, lo } = E.sides(s), hgt = up.fn(t0) - lo.fn(t0);
      $('sim-si').textContent = T('sim.shellInfo', {
        t: t0.toFixed(2), h: hgt.toFixed(2), A: (2 * Math.PI * t0 * hgt).toFixed(2)
      });
      return;
    }
    const R = Math.abs(s.fn(t0)), r = Math.abs(s.gn(t0));
    $('sim-si').textContent = T('sim.sliceInfo', {
      v: s.v,
      t: t0.toFixed(2),
      R: R.toFixed(2),
      r: r.toFixed(2),
      A: (Math.PI * (R * R - r * r)).toFixed(2)
    });
  }

  function result() {
    const s = state, val = volume(s), w = workFor(s);
    const parts = [
      h('h2', {}, T('sim.volume')),
      h('p', { class: 'big' }, `≈ ${isFinite(val) ? val.toFixed(3) : '?'} ${T('unit')}`)
    ];
    if (!s.shell && E.innerExceedsOuter(s)) parts.push(h('p', { class: 'warn' }, T('sim.warn.inner')));
    if (w) {
      const ok = Math.abs(val - w.C * Math.PI) < 1e-3 * (1 + Math.abs(val));
      parts.push(h('p', { class: 'mut' },
        `${T('sim.numeric')}: ${val.toFixed(3)} `,
        h('span', { class: ok ? 'ok' : 'warn' }, ok ? T('sim.match') : T('sim.differs'))));
    } else {
      parts.push(h('p', { class: 'mut' }, T('sim.noWorking')));
    }
    $('sim-result').replaceChildren(...parts);
  }

  // ---- Keys, examples and set-up ----

  function fillPresets() {
    const sel = $('sim-pre'), keep = sel.value;
    sel.replaceChildren(
      h('option', { value: '' }, T('sim.choose')),
      ...PRESETS.map((p, i) => h('option', { value: String(i) }, I.pick(p.n)))
    );
    sel.value = keep;
  }

  function renderKeys() {
    $('sim-keys').replaceChildren(
      ...KEYS.map(k => h('button', { type: 'button', class: 'key', onclick: () => insertKey(k) }, k)),
      h('span', { class: 'mut wide' }, T('sim.powers')),
      ...POWERS.map(k => h('button', { type: 'button', class: 'key', onclick: () => insertKey(k) }, k))
    );
  }

  function insertKey(text) {
    const el = lastInput || $('sim-f');
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? s;
    el.value = el.value.slice(0, s) + text + el.value.slice(e);
    el.focus();
    el.setSelectionRange(s + text.length, s + text.length);
    $('sim-pre').value = '';
    changed();
  }

  function init() {
    viewer = new RV.Viewer($('sim-3d'));
    fillPresets();
    renderKeys();
    setInputs(PRESETS[0]);
    labels();
    update();

    $('sim-pre').addEventListener('change', e => {
      if (e.target.value === '') return;
      setInputs(PRESETS[Number(e.target.value)]);
      changed();
    });
    ['sim-f', 'sim-g', 'sim-a', 'sim-b'].forEach(id => {
      const el = $(id);
      el.addEventListener('focus', () => { lastInput = el; });
      el.addEventListener('input', () => { $('sim-pre').value = ''; changed(); });
      if (id === 'sim-f' || id === 'sim-g') {
        el.addEventListener('blur', () => { el.value = E.pretty(el.value); labels(); });
      }
    });
    ['sim-axis', 'sim-method'].forEach(id => {
      $(id).addEventListener('change', () => { $('sim-pre').value = ''; changed(); });
    });

    [1, 2, 3, 4].forEach(n => $('sim-tab' + n).addEventListener('click', () => goStep(n)));
    $('sim-next1').addEventListener('click', () => { reached = 2; goStep(2); });
    $('sim-use').addEventListener('click', useCrossings);
    $('sim-confirm').addEventListener('click', () => { reached = Math.max(reached, 3); goStep(3); });
    $('sim-back2').addEventListener('click', () => goStep(1));
    $('sim-back3').addEventListener('click', () => goStep(2));
    $('sim-next3').addEventListener('click', () => { reached = 4; goStep(4); });
    $('sim-back4').addEventListener('click', () => goStep(3));
    ['sim-rot', 'sim-sl', 'sim-ss'].forEach(id => $(id).addEventListener('input', () => {
      if (step === 4) light();
    }));
  }

  function show() {
    update();
    goStep(step);
  }

  function render() {
    fillPresets();
    renderKeys();
    labels();
    update();
    paint();
  }

  // Redraw after a resize or a theme change; the solid is resized, the 2D views are redrawn.
  function refresh() {
    if (!state) return;
    viewer.resize();
    if (step === 2) draw2d('sim-2d', null);
    if (step === 4) draw2d('sim-2d4', $('sim-ss').checked ? frac() : null);
  }

  // Load a spec from elsewhere (the quiz "Open in simulator" button).
  function load(o) {
    setInputs(o);
    $('sim-pre').value = '';
    changed();
    location.hash = '#volume/simulator';
  }

  RV.simulator = { init, show, render, load, refresh };
})(window.RV = window.RV || {});
