/* Revolve-3D · Area simulator: one scrolling page. Input, intersections, a guided formula (tap the curve on top)
   and a 2D slice. The region between two curves, or a curve and the x-axis, is cut into strips of width dx. */
(function (RV) {
  'use strict';
  const E = RV.engine, S = RV.simTools, I = RV.i18n, h = RV.dom.h;
  const $ = id => document.getElementById(id);

  const TX = {
    title: { en: 'Area Simulator', bm: 'Simulator Luas' },
    c1: { en: '1. Input', bm: '1. Input' },
    c2: { en: '2. Intersections', bm: '2. Persilangan' },
    c3: { en: '3. Formula', bm: '3. Formula' },
    c4: { en: '4. 2D Area & Slice', bm: '4. Luas 2D & Hirisan' },
    h1: { en: '1 · Problem Input', bm: '1 · Input Masalah' },
    help1: { en: 'Enter the two curves. Leave Curve 2 blank or 0 to measure the area between Curve 1 and the x-axis.', bm: 'Masukkan dua lengkung. Biarkan Lengkung 2 kosong atau 0 untuk mengukur luas antara Lengkung 1 dan paksi-x.' },
    f: { en: 'Curve 1 f(x) =', bm: 'Lengkung 1 f(x) =' },
    g: { en: 'Curve 2 g(x) =', bm: 'Lengkung 2 g(x) =' },
    qtext: { en: 'Powers: x^2, (x-3)^2. Roots: sqrt(x). Constants: pi, e. Exponential: e^x. Log: ln(x). Keys go into the box you used last.', bm: 'Kuasa: x^2, (x-3)^2. Punca: sqrt(x). Pemalar: pi, e. Eksponen: e^x. Log: ln(x). Kekunci masuk ke kotak terakhir anda.' },
    and: { en: 'and', bm: 'dan' },
    find: { en: '🔍 Find Intersections', bm: '🔍 Cari Persilangan' },
    manual: { en: 'Enter limits manually', bm: 'Masukkan had secara manual' },
    h2: { en: '2 · Intersections & Limits', bm: '2 · Persilangan & Had' },
    cross_manual: { en: 'Enter the limits below.', bm: 'Masukkan had di bawah.' },
    cross_none: { en: 'No intersections between x = −5 and 15. Enter the limits below.', bm: 'Tiada persilangan antara x = −5 dan 15. Masukkan had di bawah.' },
    cross_one: { en: 'Found one intersection at {x}. Enter the other limit below.', bm: 'Satu persilangan pada {x}. Masukkan had satu lagi di bawah.' },
    cross_some: { en: 'Found intersections at {x}. Use these as limits?', bm: 'Persilangan pada {x}. Guna ini sebagai had?' },
    pairs: { en: 'Or pick another pair:', bm: 'Atau pilih pasangan lain:' },
    from_a: { en: 'from a =', bm: 'dari a =' },
    to_b: { en: 'to b =', bm: 'hingga b =' },
    confirm: { en: '✓ Confirm Limits', bm: '✓ Sahkan Had' },
    h3: { en: '3 · Guided Formula', bm: '3 · Formula Berpandu' },
    badge: { en: 'Area Between Curves (dx)', bm: 'Luas Antara Lengkung (dx)' },
    exp: { en: 'Each strip has height = top − bottom and width dx. Tap the curve on top.', bm: 'Setiap jalur mempunyai tinggi = atas − bawah dan lebar dx. Ketik lengkung di atas.' },
    hint_top: { en: 'Tap the curve on top: the larger y at this x.', bm: 'Ketik lengkung di atas: y yang lebih besar pada x ini.' },
    hint_one: { en: 'Tap the curve. The region runs from it down to the x-axis.', bm: 'Ketik lengkung. Rantau turun dari situ ke paksi-x.' },
    wrong_lower: { en: 'That is the lower curve. Find the one on top.', bm: 'Itu lengkung bawah. Cari yang di atas.' },
    wrong_miss: { en: 'Tap one of the curves, not the empty space.', bm: 'Ketik salah satu lengkung, bukan ruang kosong.' },
    complete: { en: 'Formula complete. The strip in Step 4 shows how the area adds up.', bm: 'Formula lengkap. Jalur dalam Langkah 4 menunjukkan cara luas terkumpul.' },
    h4: { en: '4 · 2D Area & Riemann Slice', bm: '4 · Luas 2D & Hirisan Riemann' },
    sl: { en: 'Slice position', bm: 'Kedudukan hirisan' },
    strip: { en: 'At x = {x}: height h = {h}. The strip contributes h × dx.', bm: 'Pada x = {x}: tinggi h = {h}. Jalur menyumbang h × dx.' },
    explain: { en: 'Each slice contributes height × dx. The integral adds all these slices from a to b.', bm: 'Setiap hirisan menyumbang tinggi × dx. Kamiran menjumlahkan semua hirisan ini dari a hingga b.' },
    res_title: { en: 'Area', bm: 'Luas' },
    unit: { en: 'square units', bm: 'unit persegi' },
    note_cross: { en: 'The curves cross inside these limits, so the area is worked out numerically.', bm: 'Lengkung bersilang dalam had ini, jadi luas dikira secara berangka.' },
    working: { en: 'Show working', bm: 'Tunjuk kerja' },
    err_empty: { en: 'Enter a curve.', bm: 'Masukkan lengkung.' },
    err_parse: { en: 'Check the formula. Use x, pi, e, sqrt(x), ln(x), x^2.', bm: 'Semak formula. Guna x, pi, e, sqrt(x), ln(x), x^2.' },
    err_limits: { en: 'Enter both limits as numbers.', bm: 'Masukkan kedua-dua had sebagai nombor.' },
    err_range: { en: 'The upper limit must be larger than the lower one.', bm: 'Had atas mesti lebih besar daripada had bawah.' },
    err_domain: { en: 'The curves must have finite values on these limits.', bm: 'Lengkung mesti bernilai terhingga pada had ini.' },
    err_jump: { en: 'The curve jumps (is discontinuous) on these limits.', bm: 'Lengkung melompat (tidak selanjar) pada had ini.' }
  };
  const KEYS = ['x^2', '(x-3)^2', 'sqrt(x)', 'pi', 'e', 'e^x', 'ln(x)', '+', '-', '*', '/', '(', ')'];

  const T = (k, v) => {
    const o = TX[k];
    let s = o ? I.pick(o) : k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, key) => (key in v ? String(v[key]) : m));
    return s;
  };
  const fx = v => String(+v.toFixed(4));
  const paren = n => (n < 0 ? '(' + E.fmt(n) + ')' : E.fmt(n));
  function listText(xs) {
    const p = xs.map(v => 'x = ' + fx(v));
    return p.length < 2 ? p.join('') : p.slice(0, -1).join(', ') + ' ' + T('and') + ' ' + p[p.length - 1];
  }

  const st = {
    f: '4*x', g: '(x-3)^2', a: 1, b: 9,
    reached: 1, roots: null, done: false, msg: '', slice: 0.5, help: false
  };
  let sp = null, err = null, view3 = null, lastField = null, tipTimer = 0;

  const hasG = () => { const g = String(st.g).trim(); return g !== '' && g !== '0'; };
  const shown = s => E.disp(s);
  const other = i => (i === 1 ? 2 : 1);
  const curve = i => (i === 1 ? sp.f : sp.g);
  const mid = () => (sp.a + sp.b) / 2;
  const topIdx = () => (sp.fn(mid()) >= sp.gn(mid()) ? 1 : 2);

  function derive() {
    if (st.a !== st.a || st.b !== st.b) { sp = null; err = 'limits'; return; }
    const r = S.makeSpec({ ax: 'x', v: 'x', f: st.f, g: st.g, a: st.a, b: st.b });
    sp = r.spec || null;
    err = r.err || null;
  }

  // Step-by-step working for polynomial curves; null otherwise.
  function areaWorking(s) {
    const { up, lo } = E.sides(s);
    if (!up.q || !lo.q || up.q.t !== 'p' || lo.q.t !== 'p') return null;
    const x = 'x', a = s.a, b = s.b;
    const P = E.psub(up.q.p, lo.q.p), F = E.pint(P);
    const Fb = E.pev(F, b), Fa = E.pev(F, a), C = Fb - Fa;
    const Ua = E.polyStr(up.q.p, x), La = E.polyStr(lo.q.p, x);
    const body = La === '0' ? Ua : `${Ua} − (${La})`;
    const LIM = `<span class="il"><i>${E.fmt(b)}</i><i>${E.fmt(a)}</i></span>`;
    return {
      C,
      steps: [
        { label: I.t('asim.upper'), eq: `A = ∫${LIM} ( ${body} ) dx` },
        { label: I.t('asim.combine'), eq: `A = ∫${LIM} ( ${E.polyStr(P, x)} ) dx` },
        { label: I.t('w.integrate'), eq: `A = [ ${E.polyStr(F, x)} ]${LIM}` },
        { label: I.t('w.limits'), eq: `A = ${paren(Fb)} − ${paren(Fa)}` },
        { label: I.t('w.simplify'), eq: `A = ${E.fmt(C)} ≈ ${C.toFixed(3)} ${T('unit')}`, box: true }
      ]
    };
  }

  const work = () => (sp && !S.crossInside(sp) ? areaWorking(sp) : null);

  const txt = (id, s) => { const el = $(id); if (el && el.textContent !== s) el.textContent = s; };
  const show = (id, on) => { const el = $(id); if (el) el.hidden = !on; };

  function syncFields(force) {
    [['asim-f', st.f], ['asim-g', st.g], ['asim-a2', st.a], ['asim-b2', st.b]].forEach(([id, v]) => {
      const el = $(id);
      if (!el || (!force && document.activeElement === el)) return;
      const s = typeof v === 'number' ? (isNaN(v) ? '' : String(v)) : v;
      if (el.value !== s) el.value = s;
    });
  }

  function render() {
    derive();
    syncFields(false);
    const ok = !!sp;
    const cur = st.done ? 4 : st.reached;
    txt('asim-title', T('title'));
    [[1, 'c1', true], [2, 'c2', st.reached >= 2], [3, 'c3', st.reached >= 3], [4, 'c4', true]].forEach(([n, key, en]) => {
      const el = $('asim-c' + n);
      txt('asim-c' + n, T(key));
      el.disabled = !en;
      el.classList.toggle('on', n === cur);
      el.classList.toggle('done', n < cur);
    });

    // Step 1
    txt('asim-h1', T('h1'));
    txt('asim-help1', T('help1'));
    txt('asim-fl', T('f'));
    txt('asim-gl', T('g'));
    show('asim-qbox', st.help);
    $('asim-q').setAttribute('aria-expanded', String(st.help));
    txt('asim-qtext', T('qtext'));
    txt('asim-pre1', `y = ${E.disp(st.f)}` + (hasG() ? `   ${T('and')}   y = ${E.disp(st.g)}` : ''));
    txt('asim-msg1', err ? T('err_' + err) : '');
    txt('asim-find', T('find'));
    txt('asim-manual', T('manual'));

    // Step 2
    show('asim-s2', st.reached >= 2);
    txt('asim-h2', T('h2'));
    const r = st.roots;
    txt('asim-cross', r === null ? T('cross_manual') : r.length === 0 ? T('cross_none')
      : r.length === 1 ? T('cross_one', { x: fx(r[0]) }) : T('cross_some', { x: listText(r) }));
    renderPairs();
    txt('asim-a2l', T('from_a'));
    txt('asim-b2l', T('to_b'));
    txt('asim-confirm', T('confirm'));
    $('asim-confirm').disabled = !ok;
    if (st.reached >= 2 && ok) S.plot($('asim-c2d'), sp, { rings: r || [] });

    // Step 3
    show('asim-s3', st.reached >= 3);
    txt('asim-h3', T('h3'));
    txt('asim-badge', T('badge'));
    txt('asim-badgeexp', T('exp'));
    if (st.reached >= 3 && ok) renderStep3();

    renderStep4();
  }

  function renderPairs() {
    const box = $('asim-pairs');
    const r = st.roots || [];
    const pairs = [];
    for (let i = 0; i + 1 < r.length; i++) pairs.push([r[i], r[i + 1]]);
    box.hidden = !(st.reached >= 2 && r.length >= 3);
    txt('asim-pairslbl', T('pairs'));
    box.replaceChildren(...pairs.map(([p, q]) => h('button', {
      type: 'button', class: 'rs-chip', onclick: () => { st.a = p; st.b = q; edit(); }
    }, `[${fx(p)}, ${fx(q)}]`)));
  }

  function renderStep3() {
    const hintEl = $('asim-hint3');
    hintEl.textContent = st.msg || (st.done ? T('complete') : defaultHint());
    hintEl.classList.toggle('warn', !!st.msg);
    const names = ['y = ' + E.disp(sp.f), hasG() ? 'y = ' + E.disp(sp.g) : null];
    view3 = S.plot($('asim-c3d'), sp, { names, tags: tags() });
    const lim = h('span', { class: 'il' }, h('i', {}, E.fmt(sp.b)), h('i', {}, E.fmt(sp.a)));
    const slot = (on, text, ph) => h('span', { class: 'rs-slot' + (on ? ' on' : '') }, on ? text : ph);
    const formula = hasG()
      ? h('div', { class: 'rs-formula' }, 'A = ∫', lim, ' ( ',
        slot(st.done, shown(curve(topIdx())), 'top?'), ' − ',
        slot(st.done, shown(curve(other(topIdx()))), 'bottom?'), ' ) dx')
      : h('div', { class: 'rs-formula' }, 'A = ∫', lim, ' ( ', slot(st.done, shown(sp.f), 'top?'), ' − 0 ) dx');
    $('asim-formula').replaceChildren(formula);
    const res = $('asim-res3');
    res.hidden = !st.done;
    if (st.done) res.replaceChildren(...resultNodes());
  }

  function tags() {
    if (!st.done) return ['', ''];
    if (!hasG()) return ['top', ''];
    const u = topIdx(), t = ['', ''];
    t[u - 1] = 'top';
    t[other(u) - 1] = 'bottom';
    return t;
  }

  function defaultHint() {
    return hasG() ? T('hint_top') : T('hint_one');
  }

  function resultNodes() {
    const w = work(), A = S.area(sp);
    const head = w ? `A = ${E.fmt(w.C)} ≈ ${A.toFixed(3)} ${T('unit')}` : `A ≈ ${A.toFixed(3)} ${T('unit')}`;
    const nodes = [h('h3', {}, T('res_title')), h('p', { class: 'rs-big' }, head)];
    if (!w && S.crossInside(sp)) nodes.push(h('p', { class: 'rs-muted' }, T('note_cross')));
    if (w) {
      nodes.push(h('details', { class: 'rs-details' },
        h('summary', {}, T('working')),
        h('div', { class: 'rs-working', html: E.workingHTML(w) })));
    }
    return nodes;
  }

  function renderStep4() {
    txt('asim-h4', T('h4'));
    txt('asim-sllbl', T('sl'));
    txt('asim-so', `${Math.round(st.slice * 100)}%`);
    txt('asim-explain', T('explain'));
    $('asim-s4').classList.toggle('hot', st.done);
    if (!sp) { txt('asim-si', T('err_' + err)); show('asim-res4', false); return; }
    S.plot($('asim-c4d'), sp, { slice: st.slice });
    const t0 = sp.a + (sp.b - sp.a) * st.slice, b = S.bounds(sp, t0);
    txt('asim-si', T('strip', { x: fx(t0), h: fx(b.hi - b.lo) }));
    const res = $('asim-res4');
    res.hidden = !st.done;
    if (st.done) res.replaceChildren(h('p', { class: 'rs-big' }, `${T('res_title')}: ${S.area(sp).toFixed(3)} ${T('unit')}`));
  }

  // ---- state changes ----

  // A change to a curve or a limit clears the selection and any result; the cards stay as they are.
  function edit() {
    st.msg = ''; st.done = false;
    render();
  }

  function goTo(n) {
    if (n > st.reached && n < 4) return;
    const el = $('asim-s' + n);
    if (el && !el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Intersections of the two curves on [−5, 15].
  function searchRoots() {
    try {
      const fn = E.mk(st.f), gn = hasG() ? E.mk(st.g) : () => 0;
      return E.crossings({ a: -5, b: 15, fn, gn });
    } catch (e) {
      return [];
    }
  }

  function findIntersections() {
    if (err && err !== 'limits') { txt('asim-msg1', T('err_' + err)); return; }
    const xs = searchRoots();
    st.roots = xs;
    if (xs.length >= 2) { st.a = xs[0]; st.b = xs[xs.length - 1]; }
    st.reached = Math.max(st.reached, 2);
    st.done = false; st.msg = '';
    syncFields(true);
    render();
    goTo(2);
  }

  function manualLimits() {
    st.roots = null;
    st.reached = Math.max(st.reached, 2);
    st.done = false; st.msg = '';
    syncFields(true);
    render();
    goTo(2);
  }

  function confirmLimits() {
    if (!sp) return;
    st.reached = 3; st.done = false; st.msg = '';
    render();
    goTo(3);
  }

  function fail(key, x, y) {
    st.msg = T(key);
    render();
    showTip(T(key), x, y);
  }

  function showTip(text, x, y) {
    const t = $('asim-tip');
    t.textContent = text;
    t.style.left = x + 'px';
    t.style.top = (y - 10) + 'px';
    t.hidden = false;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // One correct tap, on the curve on top, fills both boundaries. The lower curve gets a hint and another try.
  function tap(idx, x, y) {
    if (!sp || st.done) return;
    if (!idx) return fail('wrong_miss', x, y);
    if (!hasG() || idx === topIdx()) {
      st.done = true; st.msg = '';
      render();
      return;
    }
    fail('wrong_lower', x, y);
  }

  function insertKey(text) {
    const el = lastField || $('asim-f');
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    el.value = el.value.slice(0, s) + text + el.value.slice(e);
    el.focus();
    el.setSelectionRange(s + text.length, s + text.length);
    el.dispatchEvent(new Event('input'));
  }

  function bind() {
    [1, 2, 3, 4].forEach(n => $('asim-c' + n).addEventListener('click', () => goTo(n)));
    $('asim-q').addEventListener('click', () => { st.help = !st.help; render(); });
    ['asim-f', 'asim-g', 'asim-a2', 'asim-b2'].forEach(id => {
      const el = $(id);
      el.addEventListener('focus', () => { lastField = el; });
      el.addEventListener('input', () => {
        const v = el.value;
        if (id === 'asim-f') { st.f = v; st.roots = null; edit(); }
        else if (id === 'asim-g') { st.g = v; st.roots = null; edit(); }
        else if (id === 'asim-a2') { st.a = parseFloat(v); edit(); }
        else { st.b = parseFloat(v); edit(); }
      });
    });
    $('asim-find').addEventListener('click', findIntersections);
    $('asim-manual').addEventListener('click', manualLimits);
    $('asim-confirm').addEventListener('click', confirmLimits);
    $('asim-c3d').addEventListener('click', e => {
      if (!view3 || st.reached < 3) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      tap(S.hit(view3, x, y), x, y);
    });
    $('asim-sl').addEventListener('input', e => {
      st.slice = Number(e.target.value) / 100;
      renderStep4();
    });
  }

  function init() {
    $('asim-keys').replaceChildren(...KEYS.map(k => h('button', { type: 'button', class: 'rs-key', onclick: () => insertKey(k) }, k)));
    bind();
    render();
  }

  RV.areaSimulator = {
    init, show: render, render, refresh: render,
    // For tests: the pixel point on curve 1 or 2 at x = t, on the step 3 canvas.
    pointOn(idx, t) {
      if (!view3 || !sp) return null;
      const pts = idx === 1 ? view3.c1 : view3.c2;
      if (!pts) return null;
      const i = Math.round((t - sp.a) / (sp.b - sp.a) * 240);
      return pts[Math.max(0, Math.min(240, i))];
    }
  };
})(window.RV = window.RV || {});
