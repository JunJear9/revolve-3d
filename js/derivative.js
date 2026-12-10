/* Revolve-3D · Derivative Lab page: type a function, see f, f′ and f″ as formulas, values and graphs. */
(function (RV) {
  'use strict';

  const I = RV.i18n, T = (k, v) => I.t(k, v), h = RV.dom.h;
  const E = RV.derivEngine;
  const $ = id => document.getElementById(id);
  const PI = Math.PI;

  // Starting points. These objects are copied when used and never changed.
  // asy: the asymptotes are at x = offset + k·period.
  const PRESETS = [
    { label: 'sin(x)', text: 'sin(x)', domain: [-2 * PI, 2 * PI], yRange: [-2.4, 2.4] },
    { label: 'cos(x)', text: 'cos(x)', domain: [-2 * PI, 2 * PI], yRange: [-2.4, 2.4] },
    { label: 'tan(x)', text: 'tan(x)', domain: [-1.4 * PI, 1.4 * PI], yRange: [-5.5, 5.5], asy: { period: PI, offset: PI / 2 } },
    { label: 'cot(x)', text: 'cot(x)', domain: [-1.4 * PI, 1.4 * PI], yRange: [-5.5, 5.5], asy: { period: PI, offset: 0 } },
    { label: 'csc(x)', text: 'csc(x)', domain: [-1.4 * PI, 1.4 * PI], yRange: [-5.5, 5.5], asy: { period: PI, offset: 0 } },
    { label: 'α·sin(βx)', text: 'alpha * sin(beta * x)', domain: [-2 * PI, 2 * PI], yRange: [-5, 5],
      params: [{ name: 'alpha', value: 2, min: 0.5, max: 4, step: 0.1 }, { name: 'beta', value: 1.5, min: 0.5, max: 3, step: 0.1 }] },
    { label: 'x³ − 3x', text: 'x^3 - 3*x', domain: [-2.8, 2.8], yRange: [-5, 5] }
  ];
  const TYPED_PARAMS = {
    alpha: { name: 'alpha', value: 2, min: -5, max: 5, step: 0.1 },
    beta: { name: 'beta', value: 1.5, min: 0.2, max: 4, step: 0.1 }
  };
  const GREEK = { alpha: 'α', beta: 'β' };

  // Keypad: [label, text to insert, how far to step the cursor back (into the brackets)].
  const call = f => [f, f + '()', 1];
  const KEYS = [
    [['x', 'x'], ['π', 'π'], ['e', 'e'], ['α', 'α'], ['β', 'β'], ['x²', '^2'], ['xⁿ', '^'], ['√( )', 'sqrt()', 1], ['(', '('], [')', ')']],
    [...['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'log'].map(call), ['eˣ', 'e^()', 1]],
    [...'7894561230.'.split('').map(c => [c, c]), ['+', ' + '], ['−', ' - '], ['×', '*'], ['÷', '/']]
  ];

  // Everything the page shows. render() can rebuild the page from this at any time.
  const S = {
    draft: '', err: null, keysOpen: true, preset: 0,
    text: '', compiled: null, ev: null, domain: [0, 1], yRange: [0, 1], asy: null, params: [],
    x: PI / 4, playing: false, dim: '2d', layout: 'split', mode3d: 'ribbon', second: true,
    yaw: -0.62, pitch: 0.36, zoom: 1
  };

  const paramValues = () => Object.fromEntries(S.params.map(p => [p.name, p.value]));
  const clampX = x => Math.max(S.domain[0], Math.min(S.domain[1], x));

  // ---- Choosing a function ----

  function rebuildEvaluators() {
    S.ev = E.evaluators(S.compiled, paramValues());
  }

  function use(compiled, o) {
    S.compiled = compiled;
    S.err = null;
    S.preset = o.preset;
    S.text = S.draft = o.text;
    S.domain = o.domain.slice();
    S.yRange = o.yRange.slice();
    S.asy = o.asy ? { ...o.asy } : null;
    S.params = o.params.map(p => ({ ...p }));
    S.x = clampX(S.x);
    rebuildEvaluators();
  }

  function usePreset(i) {
    const p = PRESETS[i];
    use(E.compile(p.text), { ...p, preset: i, params: p.params || [] });
  }

  // Bad input keeps the last good graph and says what to do.
  function submit() {
    const c = E.compile(S.draft);
    if (!c.ok) {
      S.err = c.err;
      showMessage();
      return;
    }
    const poles = /tan|cot|sec|csc/i.test(S.draft);
    use(c, {
      preset: -1, text: S.draft,
      domain: poles ? [-1.4 * PI, 1.4 * PI] : [-2 * PI, 2 * PI],
      yRange: poles ? [-5.5, 5.5] : [-4.5, 4.5],
      params: c.params.map(n => TYPED_PARAMS[n])
    });
    showFunction();
  }

  // ---- Showing it ----

  function showMessage() {
    const el = $('dl-msg');
    el.hidden = !S.err;
    el.className = 'feedback ' + (S.err === 'empty' ? 'hint' : 'warn');
    el.textContent = S.err ? T('dl.err.' + S.err) : '';
    if (S.err) $('dl-input').setAttribute('aria-invalid', 'true');
    else $('dl-input').removeAttribute('aria-invalid');
  }

  function showFormulas() {
    const put = (id, lhs, node) => {
      $(id).innerHTML = `<math><mrow>${lhs}<mo>(</mo><mi>x</mi><mo>)</mo></mrow><mo>=</mo>${E.toMathML(node)}</math>`;
    };
    put('dl-f', '<mi>f</mi>', S.compiled.node);
    put('dl-d1', '<msup><mi>f</mi><mo>′</mo></msup>', S.compiled.d1);
    put('dl-d2', '<msup><mi>f</mi><mo>″</mo></msup>', S.compiled.d2);
    $('dl-rule').textContent = S.compiled.rules.map(r => T('dl.rule.' + r)).join(' · ');
  }

  function showValues() {
    const out = v => { const s = E.fmt(v); return s === null ? T('dl.undef') : s; };
    $('dl-xl').textContent = T('dl.val.f', { x: S.x.toFixed(2) });
    $('dl-fv').textContent = out(S.ev.f(S.x));
    $('dl-d1v').textContent = out(S.ev.d1(S.x));
    $('dl-d2v').textContent = out(S.ev.d2(S.x));
  }

  function showParams() {
    const box = $('dl-params');
    box.hidden = !S.params.length;
    box.replaceChildren(...S.params.map(p => {
      const out = h('output', {}, p.value.toFixed(1));
      return h('label', {},
        h('span', {}, GREEK[p.name] + ' = ', out),
        h('input', {
          type: 'range', id: 'dl-' + p.name, min: p.min, max: p.max, step: p.step, value: p.value,
          oninput: e => {
            p.value = Number(e.target.value);
            out.textContent = p.value.toFixed(1);
            rebuildEvaluators();
            showValues();
            refresh();
          }
        }));
    }));
  }

  // After a new function: everything that depends on it.
  function showFunction() {
    if ($('dl-input').value !== S.draft) $('dl-input').value = S.draft;
    $('dl-presets').querySelectorAll('button').forEach((b, i) => press(b, i === S.preset));
    showMessage();
    showParams();
    showFormulas();
    showValues();
    refresh();
  }

  function press(btn, on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  }

  function refresh() { /* the graph is drawn here */ }

  // ---- Keypad ----

  // Replaces the selection, or removes one character when text is null.
  function edit(text, back) {
    const el = $('dl-input');
    let from = el.selectionStart;
    const to = el.selectionEnd;
    if (text === null && from === to) from = Math.max(0, from - 1);
    el.value = el.value.slice(0, from) + (text || '') + el.value.slice(to);
    S.draft = el.value;
    const at = from + (text || '').length - (back || 0);
    el.focus();
    el.setSelectionRange(at, at);
  }

  function keypad() {
    const key = (label, fn, cls) => h('button', { type: 'button', class: 'key' + (cls || ''), onclick: fn }, label);
    const rows = KEYS.map(r => h('div', { class: 'keys' }, r.map(([label, text, back]) => key(label, () => edit(text, back)))));
    rows[2].append(
      key(T('dl.back'), () => edit(null), ' dl-word'),
      key(T('dl.clear'), () => { $('dl-input').select(); edit(''); }, ' dl-word'));
    return h('div', {
      id: 'dl-keys', role: 'group', 'aria-label': T('dl.keys'), hidden: !S.keysOpen,
      onmousedown: e => e.preventDefault()   // the text box keeps the focus and the cursor
    }, rows);
  }

  // ---- Building the page ----

  function inputCard() {
    return h('section', { class: 'card', 'aria-labelledby': 'dl-input-h' },
      h('h2', { id: 'dl-input-h' }, T('dl.input.h')),
      h('form', { class: 'dl-form', onsubmit: e => { e.preventDefault(); submit(); } },
        h('span', { class: 'dl-lhs', 'aria-hidden': 'true' }, 'f(x) ='),
        h('input', {
          type: 'text', id: 'dl-input', value: S.draft, 'aria-labelledby': 'dl-input-h', 'aria-describedby': 'dl-msg',
          autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: e => { S.draft = e.target.value; }
        }),
        h('button', { type: 'submit', class: 'btn', id: 'dl-go' }, T('dl.go'))),
      h('div', { id: 'dl-msg', role: 'alert', hidden: true }),
      h('div', { class: 'btn-row' },
        h('button', {
          type: 'button', class: 'btn alt sm' + (S.keysOpen ? ' on' : ''), id: 'dl-keys-btn',
          'aria-expanded': String(S.keysOpen), 'aria-controls': 'dl-keys',
          onclick: e => {
            S.keysOpen = !S.keysOpen;
            $('dl-keys').hidden = !S.keysOpen;
            e.currentTarget.classList.toggle('on', S.keysOpen);
            e.currentTarget.setAttribute('aria-expanded', String(S.keysOpen));
          }
        }, T('dl.keys'))),
      keypad());
  }

  function presetCard() {
    return h('section', { class: 'card', 'aria-labelledby': 'dl-presets-h' },
      h('h2', { id: 'dl-presets-h', class: 'mini' }, T('dl.presets')),
      h('div', { id: 'dl-presets', class: 'toolbar' }, PRESETS.map((p, i) =>
        h('button', { type: 'button', class: 'btn alt sm', onclick: () => { usePreset(i); showFunction(); } }, p.label))),
      h('div', { id: 'dl-params', class: 'sliders', hidden: true }));
  }

  function formulaCard(k, label, valueId, extra) {
    return h('article', { class: 'card' },
      h('p', { class: 'eyebrow' }, h('i', { class: `sw dl-sw-${k}`, 'aria-hidden': 'true' }), ' ' + T('dl.card.' + k)),
      h('div', { class: 'eq', id: 'dl-' + k }),
      h('p', { class: 'mut small' }, label),
      h('p', { class: 'big', id: valueId }),
      extra);
  }

  function render() {
    $('dl-body').replaceChildren(
      h('p', { class: 'lead' }, T('dl.intro')),
      inputCard(),
      presetCard(),
      h('div', { class: 'grid-3' },
        formulaCard('f', h('span', { id: 'dl-xl' }), 'dl-fv'),
        formulaCard('d1', T('dl.val.d1'), 'dl-d1v', h('p', { class: 'mut small', id: 'dl-rule' })),
        formulaCard('d2', T('dl.val.d2'), 'dl-d2v')));
    showFunction();
  }

  function init() {
    S.keysOpen = window.innerWidth >= 640;
    usePreset(0);
    render();
  }

  // A snapshot for tests.
  function state() {
    const { text, x, playing, dim, layout, mode3d, second, yaw, pitch, zoom } = S;
    return { text, x, playing, dim, layout, mode3d, second, yaw, pitch, zoom, params: paramValues() };
  }

  RV.derivative = { init, show: refresh, render, refresh, state };
})(window.RV = window.RV || {});
