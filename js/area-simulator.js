/* Revolve-3D · Area simulator, in four steps: Input, Intersections, Formula, 2D Area & Slice.
   The region between two curves, or a curve and the x-axis, is cut into strips of width dx. */
(function (RV) {
  'use strict';

  const E = RV.engine, I = RV.i18n, T = (k, v) => I.t(k, v), h = RV.dom.h;
  const $ = id => document.getElementById(id);
  const paren = n => (n < 0 ? '(' + E.fmt(n) + ')' : E.fmt(n));
  const LIM = (a, b) => `<span class="il"><i>${E.fmt(b)}</i><i>${E.fmt(a)}</i></span>`;
  const num = x => String(+x.toFixed(4));
  const mid = s => (s.a + s.b) / 2;
  const frac = () => Number($('asim-sl').value) / 100;

  const PRESETS = [
    { n: { en: 'Between y = 2x and y = x², 0 to 2', bm: 'Antara y = 2x dan y = x², 0 hingga 2' }, f: '2*x', g: 'x^2', a: 0, b: 2 },
    { n: { en: 'Between y = 4x and y = (x − 3)², 1 to 9', bm: 'Antara y = 4x dan y = (x − 3)², 1 hingga 9' }, f: '4*x', g: '(x-3)^2', a: 1, b: 9 },
    { n: { en: 'Under y = 9 − x², 0 to 3', bm: 'Di bawah y = 9 − x², 0 hingga 3' }, f: '9-x^2', g: '', a: 0, b: 3 },
    { n: { en: 'Under y = √x, 0 to 4', bm: 'Di bawah y = √x, 0 hingga 4' }, f: 'sqrt(x)', g: '', a: 0, b: 4 }
  ];

  const KEYS = ['x', 'x²', 'x³', '√(', 'eˣ', 'ln(', '(', ')', '+', '−', '×', '÷'];
  const POWERS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '⁻', 'ˣ'];

  let state = null, lastInput = null, step = 1, reached = 1, solved = false;

  // Reader's form for the input boxes: 2*x shows as 2x, powers as superscripts, * as ×.
  const display = s => E.pretty(String(s || '').replace(/(\d)\*(?=[a-z(])/g, '$1').replace(/\*/g, '×'));

  // The upper curve is the one with the larger value at the midpoint.
  const firstIsUpper = s => s.fn(mid(s)) >= s.gn(mid(s));

  // Area = ∫ (upper − lower) dx, as a number.
  function area(s) {
    const { up, lo } = E.sides(s);
    return E.simpson(t => up.fn(t) - lo.fn(t), s.a, s.b);
  }

  // Step-by-step working for polynomial boundaries; null otherwise.
  function areaWorking(s) {
    const { up, lo } = E.sides(s);
    if (!up.q || !lo.q || up.q.t !== 'p' || lo.q.t !== 'p') return null;
    const x = 'x', a = s.a, b = s.b;
    const P = E.psub(up.q.p, lo.q.p), F = E.pint(P);
    const Fb = E.pev(F, b), Fa = E.pev(F, a), C = Fb - Fa;
    const Ua = E.polyStr(up.q.p, x), La = E.polyStr(lo.q.p, x);
    const body = La === '0' ? Ua : `${Ua} − (${La})`;
    const I2 = `∫${LIM(a, b)}`;
    const steps = [
      { label: T('asim.upper'), eq: `A = ${I2} ( ${body} ) dx` },
      { label: T('asim.combine'), eq: `A = ${I2} ( ${E.polyStr(P, x)} ) dx` },
      { label: T('w.integrate'), eq: `A = [ ${E.polyStr(F, x)} ]${LIM(a, b)}` },
      { label: T('w.limits'), eq: `A = ${paren(Fb)} − ${paren(Fa)}` },
      { label: T('w.simplify'), eq: `A = ${E.fmt(C)} ≈ ${C.toFixed(3)} ${T('ar.unit')}`, box: true }
    ];
    return { steps, C };
  }

  function readRaw() {
    return E.buildSpec({
      ax: 'x',
      f: $('asim-f').value.trim(),
      g: $('asim-g').value.trim(),
      a: parseFloat($('asim-a').value),
      b: parseFloat($('asim-b').value)
    });
  }

  function labels() {
    $('asim-fl').textContent = T('asim.curve');
    $('asim-gl').textContent = T('asim.inner');
    const g = $('asim-g').value.trim();
    $('asim-preview').textContent = `y = ${E.pretty($('asim-f').value)}` +
      (g ? `   ${T('sim.and')}   y = ${E.pretty(g)}` : '');
  }

  function update() {
    const r = readRaw();
    $('asim-msg').textContent = r.err ? T('sim.err.' + r.err) : '';
    state = r.err ? null : r.spec;
    $('asim-next1').disabled = !state;
  }

  function setInputs(o) {
    $('asim-f').value = display(o.f);
    $('asim-g').value = o.g ? display(o.g) : '';
    $('asim-a').value = o.a;
    $('asim-b').value = o.b;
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
      $('asim-s' + i).hidden = i !== step;
      const tab = $('asim-tab' + i);
      tab.disabled = i > reached;
      tab.setAttribute('aria-current', i === step ? 'step' : 'false');
    }
    paint();
  }

  function paint() {
    if (!state) return;
    if (step === 2) { renderCross(); draw2d('asim-2d', null); }
    if (step === 3) renderFormula();
    if (step === 4) { light(); result(); }
  }

  // ---- Step 2 ----

  function renderCross() {
    const xs = E.crossings(state);
    $('asim-cross').textContent = xs.length
      ? T('flow.cross.some', { v: 'x', xs: xs.map(num).join(', ') })
      : T('flow.cross.none', { a: num(state.a), b: num(state.b) });
    $('asim-use').hidden = xs.length < 2;
  }

  function useCrossings() {
    const xs = E.crossings(state);
    $('asim-a').value = num(xs[0]);
    $('asim-b').value = num(xs[xs.length - 1]);
    solved = false;
    reached = 2;
    labels();
    update();
    goStep(2);
  }

  // ---- Step 3 ----

  function pick(isFirst) {
    if (isFirst === firstIsUpper(state)) {
      solved = true;
      paint();
    } else {
      $('asim-pick-msg').textContent = T('asim.pick.bad');
    }
  }

  function renderFormula() {
    const s = state, nodes = [];
    if (s.hasG && !solved) {
      nodes.push(
        h('h2', {}, T('asim.pick.q')),
        h('p', { class: 'mut' }, T('asim.pick.hint')),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn alt', type: 'button', onclick: () => pick(true) }, `y = ${E.pretty(s.f)}`),
          h('button', { class: 'btn alt', type: 'button', onclick: () => pick(false) }, `y = ${E.pretty(s.g)}`)),
        h('p', { id: 'asim-pick-msg', class: 'warn', role: 'alert' }));
    } else {
      const w = areaWorking(s);
      nodes.push(h('h2', {}, T('sim.formula')));
      if (s.hasG) nodes.push(h('p', { class: 'ok' }, T('asim.pick.ok')));
      if (w) {
        nodes.push(h('div', { class: 'working', html: E.workingHTML(w) }));
      } else {
        nodes.push(h('p', { class: 'mut' }, T('asim.noWorking')),
          h('p', { class: 'eq' }, `A ≈ ${area(s).toFixed(3)} ${T('ar.unit')}`));
      }
    }
    $('asim-formula').replaceChildren(...nodes);
    $('asim-next3').disabled = s.hasG && !solved;
  }

  // ---- Step 4 ----

  function draw2d(id, slice) {
    RV.viewer.drawRegion($(id), state, { revolve: null, slice });
  }

  function light() {
    if (!state) return;
    const t0 = state.a + (state.b - state.a) * frac(), { up, lo } = E.sides(state);
    $('asim-so').textContent = $('asim-sl').value + '%';
    draw2d('asim-2d4', frac());
    $('asim-si').textContent = T('asim.strip', { t: t0.toFixed(2), h: (up.fn(t0) - lo.fn(t0)).toFixed(2) });
  }

  function result() {
    const s = state, val = area(s), w = areaWorking(s);
    const parts = [
      h('h2', {}, T('asim.total')),
      h('p', { class: 'big' }, `≈ ${isFinite(val) ? val.toFixed(3) : '?'} ${T('ar.unit')}`)
    ];
    if (w) {
      const ok = Math.abs(val - w.C) < 1e-3 * (1 + Math.abs(val));
      parts.push(h('p', { class: 'mut' },
        `${T('sim.numeric')}: ${val.toFixed(3)} `,
        h('span', { class: ok ? 'ok' : 'warn' }, ok ? T('sim.match') : T('sim.differs'))));
    } else {
      parts.push(h('p', { class: 'mut' }, T('asim.noWorking')));
    }
    $('asim-result').replaceChildren(...parts);
  }

  // ---- Keys, examples, set-up ----

  function fillPresets() {
    const sel = $('asim-pre'), keep = sel.value;
    sel.replaceChildren(
      h('option', { value: '' }, T('sim.choose')),
      ...PRESETS.map((p, i) => h('option', { value: String(i) }, I.pick(p.n)))
    );
    sel.value = keep;
  }

  function renderKeys() {
    $('asim-keys').replaceChildren(
      ...KEYS.map(k => h('button', { type: 'button', class: 'key', onclick: () => insertKey(k) }, k)),
      h('span', { class: 'mut wide' }, T('sim.powers')),
      ...POWERS.map(k => h('button', { type: 'button', class: 'key', onclick: () => insertKey(k) }, k))
    );
  }

  function insertKey(text) {
    const el = lastInput || $('asim-f');
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? s;
    el.value = el.value.slice(0, s) + text + el.value.slice(e);
    el.focus();
    el.setSelectionRange(s + text.length, s + text.length);
    $('asim-pre').value = '';
    changed();
  }

  function init() {
    fillPresets();
    renderKeys();
    setInputs(PRESETS[0]);
    labels();
    update();

    $('asim-pre').addEventListener('change', e => {
      if (e.target.value === '') return;
      setInputs(PRESETS[Number(e.target.value)]);
      changed();
    });
    ['asim-f', 'asim-g', 'asim-a', 'asim-b'].forEach(id => {
      const el = $(id);
      el.addEventListener('focus', () => { lastInput = el; });
      el.addEventListener('input', () => { $('asim-pre').value = ''; changed(); });
      if (id === 'asim-f' || id === 'asim-g') {
        el.addEventListener('blur', () => { el.value = E.pretty(el.value); labels(); });
      }
    });

    [1, 2, 3, 4].forEach(n => $('asim-tab' + n).addEventListener('click', () => goStep(n)));
    $('asim-next1').addEventListener('click', () => { reached = 2; goStep(2); });
    $('asim-use').addEventListener('click', useCrossings);
    $('asim-confirm').addEventListener('click', () => { reached = Math.max(reached, 3); goStep(3); });
    $('asim-back2').addEventListener('click', () => goStep(1));
    $('asim-back3').addEventListener('click', () => goStep(2));
    $('asim-next3').addEventListener('click', () => { reached = 4; goStep(4); });
    $('asim-back4').addEventListener('click', () => goStep(3));
    $('asim-sl').addEventListener('input', () => { if (step === 4) light(); });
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

  function refresh() {
    if (!state) return;
    if (step === 2) draw2d('asim-2d', null);
    if (step === 4) draw2d('asim-2d4', frac());
  }

  RV.areaSimulator = { init, show, render, refresh };
})(window.RV = window.RV || {});
