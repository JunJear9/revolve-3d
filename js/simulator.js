/* Revolve-3D · Volume simulator. One scrolling page: input, intersections, a guided formula and a 3D slice,
   plus Reverse Challenge. x-axis: disks and washers (dx). y-axis: shells (dx), or discs and washers (dy). */
(function (RV) {
  'use strict';
  const E = RV.engine, S = RV.simTools, I = RV.i18n, h = RV.dom.h;
  const $ = id => document.getElementById(id);

  const TX = {
    title: { en: 'Volume Simulator', bm: 'Simulator Isipadu' },
    m1: { en: '🧙 Problem Solver', bm: '🧙 Penyelesai Masalah' },
    m2: { en: '🎯 Reverse Challenge', bm: '🎯 Cabaran Terbalik' },
    c1: { en: '1. Input', bm: '1. Input' },
    c2: { en: '2. Intersections', bm: '2. Persilangan' },
    c3: { en: '3. Formula', bm: '3. Formula' },
    c4: { en: '4. 3D & Slice', bm: '4. 3D & Hirisan' },
    h1: { en: '1 · Problem Input', bm: '1 · Input Masalah' },
    help1: { en: 'Enter the two curves and the axis to revolve about. Leave Curve 2 blank to revolve against the axis.', bm: 'Masukkan dua lengkung dan paksi putaran. Biarkan Lengkung 2 kosong untuk memutar terhadap paksi.' },
    f: { en: 'Curve 1 {w} =', bm: 'Lengkung 1 {w} =' },
    g: { en: 'Curve 2 {w} =', bm: 'Lengkung 2 {w} =' },
    qtext: { en: 'Powers: x^2, (x-3)^2. Roots: sqrt(x). Constants: pi, e. Exponential: e^x. Log: ln(x). Keys go into the box you used last.', bm: 'Kuasa: x^2, (x-3)^2. Punca: sqrt(x). Pemalar: pi, e. Eksponen: e^x. Log: ln(x). Kekunci masuk ke kotak terakhir anda.' },
    revolve: { en: 'Revolve about the', bm: 'Putar pada' },
    axx: { en: 'x-axis', bm: 'paksi-x' },
    axy: { en: 'y-axis', bm: 'paksi-y' },
    from: { en: 'from', bm: 'dari' },
    to: { en: 'to', bm: 'hingga' },
    curvesAre: { en: 'Curves are', bm: 'Lengkung ialah' },
    shellForm: { en: 'y = f(x), shells', bm: 'y = f(x), kulit' },
    discForm: { en: 'x = f(y), discs', bm: 'x = f(y), cakera' },
    and: { en: 'and', bm: 'dan' },
    find: { en: '🔍 Find Intersections', bm: '🔍 Cari Persilangan' },
    manual: { en: 'Enter limits manually', bm: 'Masukkan had secara manual' },
    h2: { en: '2 · Intersections & Limits', bm: '2 · Persilangan & Had' },
    cross_manual: { en: 'Enter the limits below. Shells need x ≥ 0.', bm: 'Masukkan had di bawah. Kulit memerlukan x ≥ 0.' },
    cross_none: { en: 'No intersections between x = −5 and 15. Enter the limits below.', bm: 'Tiada persilangan antara x = −5 dan 15. Masukkan had di bawah.' },
    cross_one: { en: 'Found one intersection at {x}. Enter the other limit below.', bm: 'Satu persilangan pada {x}. Masukkan had satu lagi di bawah.' },
    cross_some: { en: 'Found intersections at {x}. Use these as limits?', bm: 'Persilangan pada {x}. Guna ini sebagai had?' },
    pairs: { en: 'Or pick another pair:', bm: 'Atau pilih pasangan lain:' },
    from_a: { en: 'from a =', bm: 'dari a =' },
    to_b: { en: 'to b =', bm: 'hingga b =' },
    confirm: { en: '✓ Confirm Limits', bm: '✓ Sahkan Had' },
    h3: { en: '3 · Guided Formula', bm: '3 · Formula Berpandu' },
    badge_disk: { en: 'Disk Method (d{v})', bm: 'Kaedah Cakera (d{v})' },
    badge_washer: { en: 'Washer Method (d{v})', bm: 'Kaedah Gelang (d{v})' },
    badge_shell: { en: 'Shell Method (d{v})', bm: 'Kaedah Kulit (d{v})' },
    exp_disk: { en: 'Each slice is a solid disk. Its radius R is the curve; r = 0.', bm: 'Setiap hirisan ialah cakera pejal. Jejari R ialah lengkung; r = 0.' },
    exp_washer: { en: 'Each slice is a washer with outer radius R and inner radius r.', bm: 'Setiap hirisan ialah gelang dengan jejari luar R dan dalam r.' },
    exp_shell: { en: 'Each slice is a cylindrical shell: radius x, height = upper − lower.', bm: 'Setiap hirisan ialah kulit silinder: jejari x, tinggi = atas − bawah.' },
    hint_disk: { en: 'Tap the curve. Its distance from the axis is the radius R.', bm: 'Ketik lengkung. Jaraknya dari paksi ialah jejari R.' },
    hint_outer: { en: 'Tap the curve farther from the axis: the outer radius R.', bm: 'Ketik lengkung yang lebih jauh dari paksi: jejari luar R.' },
    hint_inner: { en: 'Now tap the curve nearer the axis: the inner radius r.', bm: 'Sekarang ketik lengkung yang lebih dekat paksi: jejari dalam r.' },
    hint_top: { en: 'Tap the upper curve first.', bm: 'Ketik lengkung atas dahulu.' },
    hint_bottom: { en: 'Now tap the lower curve.', bm: 'Sekarang ketik lengkung bawah.' },
    hint_shell1: { en: 'Tap the curve. The region runs from it down to the axis.', bm: 'Ketik lengkung. Rantau turun dari situ ke paksi.' },
    wrong_inner: { en: 'That is the inner curve. Tap the outer one first.', bm: 'Itu lengkung dalam. Ketik yang luar dahulu.' },
    wrong_outer: { en: 'That is the outer curve again. Now tap the inner one.', bm: 'Itu lengkung luar semula. Sekarang ketik yang dalam.' },
    wrong_lower: { en: 'That is the lower curve. Tap the upper one first.', bm: 'Itu lengkung bawah. Ketik yang atas dahulu.' },
    wrong_bottom: { en: 'That is the upper curve again. Now tap the lower one.', bm: 'Itu lengkung atas semula. Sekarang ketik yang bawah.' },
    wrong_miss: { en: 'Tap one of the curves, not the empty space.', bm: 'Ketik salah satu lengkung, bukan ruang kosong.' },
    complete: { en: 'Formula complete. The solid in Step 4 now shows the volume.', bm: 'Formula lengkap. Pepejal dalam Langkah 4 kini menunjukkan isipadu.' },
    res_title: { en: 'Volume', bm: 'Isipadu' },
    unit: { en: 'cubic units', bm: 'unit padu' },
    note_cross: { en: 'The curves cross inside these limits, so the volume is worked out numerically.', bm: 'Lengkung bersilang dalam had ini, jadi isipadu dikira secara berangka.' },
    working: { en: 'Show working', bm: 'Tunjuk kerja' },
    h4: { en: '4 · 3D Solid & Slice Slider', bm: '4 · Pepejal 3D & Peluncur Hirisan' },
    cap2d: { en: 'Region and slice', bm: 'Rantau dan hirisan' },
    cap3d: { en: 'Solid of revolution (drag to rotate)', bm: 'Pepejal putaran (seret untuk memutar)' },
    sl: { en: 'Slice position', bm: 'Kedudukan hirisan' },
    reset: { en: 'Reset view', bm: 'Tetap semula pandangan' },
    spin: { en: 'Rotate 360°', bm: 'Putar 360°' },
    ro_washer: { en: 'x = {x} · R = {R} · r = {r} · slice area π(R² − r²) ≈ {A}', bm: 'x = {x} · R = {R} · r = {r} · luas hirisan π(R² − r²) ≈ {A}' },
    ro_disk: { en: 'x = {x} · R = {R} · slice area πR² ≈ {A}', bm: 'x = {x} · R = {R} · luas hirisan πR² ≈ {A}' },
    ro_shell: { en: 'x = {x} (radius) · height h = {h} · shell area 2πxh ≈ {A}', bm: 'x = {x} (jejari) · tinggi h = {h} · luas kulit 2πxh ≈ {A}' },
    need3: { en: 'Finish Step 3 to reveal the exact volume.', bm: 'Lengkapkan Langkah 3 untuk melihat isipadu tepat.' },
    tnum: { en: 'Target {n} of 4', bm: 'Sasaran {n} daripada 4' },
    hint_btn: { en: '💡 Hint', bm: '💡 Petunjuk' },
    next: { en: 'Next Target →', bm: 'Sasaran Seterusnya →' },
    match: { en: 'Match: {p}%', bm: 'Padanan: {p}%' },
    matched: { en: 'Shape Matched!', bm: 'Bentuk Dipadankan!' },
    axis_msg: { en: 'Revolve about the x-axis, as the target does.', bm: 'Putar pada paksi-x, seperti sasaran.' },
    legend: { en: 'Ghost wireframe = target · Solid = yours', bm: 'Wayar bayang = sasaran · Pepejal = milik anda' },
    err_empty: { en: 'Enter a curve.', bm: 'Masukkan lengkung.' },
    err_parse: { en: 'Check the formula. Use x, pi, e, sqrt(x), ln(x), x^2.', bm: 'Semak formula. Guna x, pi, e, sqrt(x), ln(x), x^2.' },
    err_limits: { en: 'Enter both limits as numbers.', bm: 'Masukkan kedua-dua had sebagai nombor.' },
    err_range: { en: 'The upper limit must be larger than the lower one.', bm: 'Had atas mesti lebih besar daripada had bawah.' },
    err_domain: { en: 'The curves must have finite values on these limits.', bm: 'Lengkung mesti bernilai terhingga pada had ini.' },
    err_jump: { en: 'The curve jumps (is discontinuous) on these limits.', bm: 'Lengkung melompat (tidak selanjar) pada had ini.' },
    err_shellNeg: { en: 'Shells need x ≥ 0 across the limits. Start at 0 or above.', bm: 'Kulit memerlukan x ≥ 0 merentasi had. Mula pada 0 atau lebih.' },
    nogl: { en: 'The 3D view needs WebGL, which this browser does not offer. The region and slice above still work.', bm: 'Paparan 3D memerlukan WebGL, yang tidak disokong pelayar ini. Rantau dan hirisan di atas masih berfungsi.' }
  };

  const TGT = [
    { name: { en: 'Cone with a Hole', bm: 'Kon Berlubang' }, prompt: { en: 'A cone with a hole through its middle.', bm: 'Kon dengan lubang di tengahnya.' }, hint: { en: 'Two lines from the origin: the outer is y = 2x and the inner is y = x.', bm: 'Dua garis dari asalan: luar y = 2x dan dalam y = x.' }, f: '2*x', g: 'x', a: 0, b: 2 },
    { name: { en: 'Parabolic Bowl / Donut', bm: 'Mangkuk Parabola / Donat' }, prompt: { en: 'A bowl that is hollow in the middle.', bm: 'Mangkuk yang berongga di tengah.' }, hint: { en: 'On [0, 2] the line 2x stays above x², so it is the outer curve.', bm: 'Pada [0, 2] garis 2x kekal di atas x², jadi ia lengkung luar.' }, f: '2*x', g: 'x^2', a: 0, b: 2 },
    { name: { en: 'Hollow Ring / Cylinder', bm: 'Gelang Berongga / Silinder' }, prompt: { en: 'A tube with the same radius all along.', bm: 'Tiub dengan jejari yang sama sepanjang.' }, hint: { en: 'Both curves are flat lines, y = 2 and y = 1, from x = 0 to 3.', bm: 'Kedua-dua lengkung ialah garis mendatar, y = 2 dan y = 1, dari x = 0 hingga 3.' }, f: '2', g: '1', a: 0, b: 3 },
    { name: { en: 'Flared Trumpet', bm: 'Trompet Melebar' }, prompt: { en: 'A solid that widens quickly as x grows.', bm: 'Pepejal yang melebar pantas apabila x bertambah.' }, hint: { en: 'Use y = x² against the x-axis: leave Curve 2 blank.', bm: 'Guna y = x² terhadap paksi-x: biarkan Lengkung 2 kosong.' }, f: 'x^2', g: '', a: 0, b: 2 }
  ];
  const START = { f: 'x', g: '', a: 0, b: 2 };
  const KEYS = ['x^2', '(x-3)^2', 'sqrt(x)', 'pi', 'e', 'e^x', 'ln(x)', '+', '-', '*', '/', '(', ')'];

  const T = (k, v) => {
    const o = TX[k];
    let s = o ? I.pick(o) : k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, key) => (key in v ? String(v[key]) : m));
    return s;
  };
  const WT = k => (TX[k] ? T(k) : I.t(k));
  const fx = v => String(+v.toFixed(4));
  const paren = n => (n < 0 ? '(' + E.fmt(n) + ')' : E.fmt(n));
  // "x = 1 and x = 9", "x = 1, x = 4 and x = 9".
  function listText(xs) {
    const p = xs.map(v => 'x = ' + fx(v));
    return p.length < 2 ? p.join('') : p.slice(0, -1).join(', ') + ' ' + T('and') + ' ' + p[p.length - 1];
  }

  const st = {
    mode: 'solve', ax: 'x', yForm: 'shell',
    f: '4*x', g: '(x-3)^2', a: 1, b: 9,
    reached: 1, roots: null, first: null, done: false, msg: '', warn: false,
    slice: 0.5, tgt: 0, hint: false, help: false
  };
  let sp = null, geo = null, err = null, viewer = null, ghost = null, view3 = null, lastField = null, tipTimer = 0;

  // ---- derived state ----

  const shell = () => st.ax === 'y' && st.yForm === 'shell';
  const indep = () => (st.ax === 'y' && st.yForm === 'disc' ? 'y' : 'x');
  const hasG = () => { const g = String(st.g).trim(); return g !== '' && g !== '0'; };
  // A washer whose pieces all span the axis is a disk: r = 0 there, so one tap on the outer curve is enough.
  const allAxis = () => !!geo && geo.every(p => p.axis);
  const method = () => (shell() ? 'shell' : hasG() && !allAxis() ? 'washer' : 'disk');
  const oneTap = () => method() === 'disk' || (method() === 'shell' && !hasG());
  const flip = s => ({ ...s, fn: s.gn, gn: s.fn, f: s.g, g: s.f });
  const shown = s => E.disp(s);
  const other = i => (i === 1 ? 2 : 1);
  const curve = i => (i === 1 ? sp.f : sp.g);
  const mid = () => (sp.a + sp.b) / 2;
  const upperIdx = () => (sp.fn(mid()) >= sp.gn(mid()) ? 1 : 2);
  const outerIdx = () => (Math.abs(sp.fn(mid())) >= Math.abs(sp.gn(mid())) ? 1 : 2);
  const firstWanted = () => (method() === 'shell' ? upperIdx() : outerIdx());

  function derive() {
    if (st.a !== st.a || st.b !== st.b) { sp = null; geo = null; err = 'limits'; return; }
    const r = S.makeSpec({ ax: st.ax, v: indep(), shell: shell(), f: st.f, g: st.g, a: st.a, b: st.b });
    sp = r.spec || null;
    geo = sp ? S.pieces(sp, false) : null;
    err = r.err || null;
  }

  // Exact working, one integral per piece. A single washer or disk keeps its radii-and-substitute steps.
  function work() {
    if (!sp) return null;
    const unit = T('unit');
    if (method() === 'shell' || geo.length > 1) return S.work(sp, method() === 'shell' ? 'shell' : 'washer', unit);
    const pc = geo[0], o = pc.outer === 2, m = (pc.a + pc.b) / 2;
    const R = o ? sp.gn : sp.fn, r = o ? sp.fn : sp.gn;
    // Radii are |values|: flip a curve that lies below the axis (its sign is fixed over the piece).
    const kR = R(m) < 0 ? -1 : 1, kr = r(m) < 0 ? -1 : 1;
    const w = E.working({ v: indep(), a: sp.a, b: sp.b, hasG: !pc.axis, fn: t => kR * R(t), gn: t => kr * r(t) }, WT);
    return w && { C: w.C, value: w.C * Math.PI, steps: w.steps };
  }

  // ---- Reverse Challenge geometry ----

  // The ghost: the target's solid as a wireframe, aligned with the solid in the same absolute coordinates.
  function buildGhost(t) {
    const s = t.spec, N = 48;
    const ts = Array.from({ length: N + 1 }, (_, i) => s.a + (s.b - s.a) * i / N);
    const prof = s.shell
      ? [...ts.map(x => [x, s.fn(x)]), ...ts.map(x => [x, s.gn(x)]).reverse()]
      : [...ts.map(x => [Math.abs(s.fn(x)), x]), ...ts.map(x => [Math.abs(s.gn(x)), x]).reverse()];
    const ys = prof.map(p => p[1]);
    const m = s.shell ? (Math.min(...ys) + Math.max(...ys)) / 2 : (s.a + s.b) / 2;
    const pts = prof.map(p => new THREE.Vector2(p[0], p[1] - m));
    pts.push(pts[0].clone());
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(
      new THREE.LatheGeometry(pts, 64, 0, Math.PI * 2),
      new THREE.MeshBasicMaterial({ color: 0xb0b6b3, wireframe: true, transparent: true, opacity: 0.45 })
    ));
    const rotated = !s.shell && s.ax === 'x';
    grp.rotation.z = rotated ? -Math.PI / 2 : 0;
    const off = S.midOf(s) - S.midOf(sp);
    if (rotated) grp.position.x = off; else grp.position.y = off;
    return grp;
  }

  function paintGhost() {
    if (ghost && viewer) {
      viewer.world.remove(ghost);
      ghost.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      ghost = null;
    }
    if (viewer && st.mode === 'chal' && sp && viewer.renderer) {
      ghost = buildGhost(TGT[st.tgt]);
      viewer.world.add(ghost);
    }
    if (viewer) viewer.render();
  }

  // ---- rendering ----

  const txt = (id, s) => { const el = $(id); if (el && el.textContent !== s) el.textContent = s; };
  const show = (id, on) => { const el = $(id); if (el) el.hidden = !on; };
  const pill = (id, on) => { const el = $(id); if (!el) return; el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); };

  function syncFields(force) {
    [['vol-f', st.f], ['vol-g', st.g], ['vol-a', st.a], ['vol-b', st.b], ['vol-a2', st.a], ['vol-b2', st.b]].forEach(([id, v]) => {
      const el = $(id);
      if (!el || (!force && document.activeElement === el)) return;
      const s = typeof v === 'number' ? (isNaN(v) ? '' : String(v)) : v;
      if (el.value !== s) el.value = s;
    });
    const sel = $('vol-yform');
    if (sel && (force || document.activeElement !== sel)) sel.value = st.yForm;
  }

  function render() {
    derive();
    syncFields(false);
    const solve = st.mode === 'solve', chal = !solve;
    const lhs = indep() === 'x' ? 'y' : 'x';
    const ok = !!sp;

    txt('vol-title', T('title'));
    txt('vol-m1', T('m1')); txt('vol-m2', T('m2'));
    pill('vol-m1', solve); pill('vol-m2', chal);

    // progress cells: one row of four, always in this order
    const cur = st.done ? 4 : st.reached;
    [[1, 'c1', true], [2, 'c2', st.reached >= 2], [3, 'c3', st.reached >= 3], [4, 'c4', true]].forEach(([n, key, en]) => {
      const el = $('vol-c' + n);
      txt('vol-c' + n, T(key));
      el.disabled = !en;
      el.classList.toggle('on', n === cur);
      el.classList.toggle('done', n < cur);
    });

    show('vol-target', chal);
    if (chal) renderTarget();

    // Step 1
    txt('vol-h1', T('h1'));
    txt('vol-help1', T('help1'));
    txt('vol-fl', T('f', { w: 'f(' + indep() + ')' }));
    txt('vol-gl', T('g', { w: 'g(' + indep() + ')' }));
    show('vol-qbox', st.help);
    $('vol-q').setAttribute('aria-expanded', String(st.help));
    txt('vol-qtext', T('qtext'));
    txt('vol-revlabel', T('revolve'));
    txt('vol-ax-x', T('axx')); txt('vol-ax-y', T('axy'));
    pill('vol-ax-x', st.ax === 'x'); pill('vol-ax-y', st.ax === 'y');
    txt('vol-fromlbl', T('from')); txt('vol-tolbl', T('to'));
    show('vol-yrow', st.ax === 'y');
    txt('vol-yformlbl', T('curvesAre'));
    txt('vol-yopt-shell', T('shellForm')); txt('vol-yopt-disc', T('discForm'));
    txt('vol-pre1', `${lhs} = ${E.disp(st.f)}` + (hasG() ? `   ${T('and')}   ${lhs} = ${E.disp(st.g)}` : ''));
    txt('vol-msg1', err && err !== 'limits' ? T('err_' + err) : err === 'limits' ? T('err_limits') : '');
    txt('vol-find', T('find')); txt('vol-manual', T('manual'));

    // Step 2
    show('vol-s2', st.reached >= 2);
    txt('vol-h2', T('h2'));
    const r = st.roots;
    txt('vol-cross', r === null ? T('cross_manual') : r.length === 0 ? T('cross_none')
      : r.length === 1 ? T('cross_one', { x: fx(r[0]) }) : T('cross_some', { x: listText(r) }));
    renderPairs();
    txt('vol-a2l', T('from_a')); txt('vol-b2l', T('to_b'));
    txt('vol-confirm', T('confirm'));
    $('vol-confirm').disabled = !ok;
    if (st.reached >= 2 && ok) RV.simTools.plot($('vol-c2d'), sp, { rev: st.ax, rings: r || [] });

    // Step 3
    show('vol-s3', st.reached >= 3);
    txt('vol-h3', T('h3'));
    if (st.reached >= 3 && ok) renderStep3(lhs);

    // Step 4
    renderStep4();
    paintGhost();
  }

  function renderPairs() {
    const box = $('vol-pairs');
    const r = st.roots || [];
    const pairs = [];
    for (let i = 0; i + 1 < r.length; i++) pairs.push([r[i], r[i + 1]]);
    box.hidden = !(st.reached >= 2 && r.length >= 3);
    txt('vol-pairslbl', T('pairs'));
    box.replaceChildren(...pairs.map(([p, q]) => h('button', {
      type: 'button', class: 'rs-chip', onclick: () => choosePair(p, q)
    }, `[${fx(p)}, ${fx(q)}]`)));
  }

  function choosePair(p, q) {
    st.a = p; st.b = q;
    edit(2);
  }

  function renderStep3(lhs) {
    const m = method();
    txt('vol-badge', T('badge_' + m, { v: indep() }));
    txt('vol-badgeexp', T('exp_' + (m === 'shell' ? 'shell' : m === 'washer' ? 'washer' : 'disk')));
    const hint = st.msg || (st.done ? T('complete') : defaultHint());
    const hintEl = $('vol-hint3');
    hintEl.textContent = hint;
    hintEl.classList.toggle('warn', !!st.msg);
    const names = [`${lhs} = ${E.disp(sp.f)}`, hasG() ? `${lhs} = ${E.disp(sp.g)}` : null];
    view3 = RV.simTools.plot($('vol-c3d'), sp, { rev: st.ax, names, tags: tags() });
    $('vol-formula').replaceChildren(...formulaNodes());
    const out = st.done ? outcome() : null;
    const res = $('vol-res3');
    res.hidden = !st.done;
    if (st.done) res.replaceChildren(...resultNodes(out));
  }

  function defaultHint() {
    const m = method();
    if (m === 'disk') return hasG() ? T('hint_outer') : T('hint_disk');
    if (m === 'shell') return hasG() ? (st.first ? T('hint_bottom') : T('hint_top')) : T('hint_shell1');
    return st.first ? T('hint_inner') : T('hint_outer');
  }

  function tags() {
    const m = method(), o = outerIdx(), t = ['', ''];
    if (m === 'shell') return st.done || st.first ? ['top', 'bottom'] : t;
    if (m === 'disk') { if (st.done) t[(hasG() ? o : 1) - 1] = 'R'; return t; }
    if (st.done) { t[o - 1] = 'R'; t[other(o) - 1] = 'r'; }
    else if (st.first) t[st.first - 1] = 'R';
    return t;
  }

  // The integral with its slots: dashed until a curve fills them.
  function formulaNodes() {
    const m = method(), v = indep();
    const lim = h('span', { class: 'il' }, h('i', {}, E.fmt(sp.b)), h('i', {}, E.fmt(sp.a)));
    const sl = (on, text, ph) => h('span', { class: 'rs-slot' + (on ? ' on' : '') }, on ? text : ph);
    if (m === 'washer') {
      const o = outerIdx(), i2 = other(o);
      return [h('div', { class: 'rs-eq-big' },
        'V = π ∫', lim, ' ( (',
        sl(st.first !== null || st.done, shown(curve(o)), 'R?'), ')² − (',
        sl(st.done, shown(curve(i2)), 'r?'), ')² ) d' + v)];
    }
    if (m === 'disk') {
      return [h('div', { class: 'rs-eq-big' }, 'V = π ∫', lim, ' (', sl(st.done, shown(curve(hasG() ? outerIdx() : 1)), 'R?'), ')² d' + v)];
    }
    if (!hasG()) {
      return [h('div', { class: 'rs-eq-big' }, 'V = 2π ∫', lim, ' x (', sl(st.done, shown(curve(1)), 'top?'), ') d' + v)];
    }
    const u = upperIdx(), l = other(u);
    return [h('div', { class: 'rs-eq-big' },
      'V = 2π ∫', lim, ' x |',
      sl(st.first !== null || st.done, shown(curve(u)), 'top?'), ' − ',
      sl(st.done, shown(curve(l)), 'bottom?'), '| d' + v)];
  }

  function outcome() {
    const w = work();
    return { V: w ? w.value : S.volume(sp), C: w ? w.C : null, steps: w ? w.steps : null, crossing: !w && S.crossInside(sp) };
  }

  function resultNodes(out) {
    const head = out.C !== null
      ? `V = ${E.piStr(out.C)} ≈ ${out.C.toFixed(3)}π ≈ ${out.V.toFixed(3)} ${T('unit')}`
      : `V ≈ ${out.V.toFixed(3)} ${T('unit')}`;
    const nodes = [h('h3', {}, T('res_title')), h('p', { class: 'rs-big' }, head)];
    if (out.crossing) nodes.push(h('p', { class: 'rs-muted' }, T('note_cross')));
    if (out.steps) {
      nodes.push(h('details', { class: 'rs-details' },
        h('summary', {}, T('working')),
        h('div', { class: 'rs-working', html: E.workingHTML({ steps: out.steps }) })));
    }
    return nodes;
  }

  function sliceText() {
    const t0 = sp.a + (sp.b - sp.a) * st.slice, b = S.bounds(sp, t0), r = S.radii(sp, t0);
    const x = t0.toFixed(2);
    if (sp.shell) {
      const hgt = b.hi - b.lo;
      return T('ro_shell', { x, h: hgt.toFixed(2), A: (2 * Math.PI * t0 * hgt).toFixed(2) });
    }
    if (hasG()) return T('ro_washer', { x, R: r.R.toFixed(2), r: r.r.toFixed(2), A: (Math.PI * (r.R * r.R - r.r * r.r)).toFixed(2) });
    return T('ro_disk', { x, R: r.R.toFixed(2), A: (Math.PI * r.R * r.R).toFixed(2) });
  }

  function renderStep4() {
    txt('vol-h4', T('h4'));
    txt('vol-cap2d', T('cap2d')); txt('vol-cap3d', T('cap3d'));
    txt('vol-sllbl', T('sl'));
    txt('vol-so', `${Math.round(st.slice * 100)}%`);
    txt('vol-reset', T('reset')); txt('vol-spin', T('spin'));
    $('vol-s4').classList.toggle('hot', st.done);
    const noGL = !!viewer && !viewer.renderer;
    show('vol-solid', !noGL);
    show('vol-nogl', noGL);
    txt('vol-nogl', T('nogl'));
    if (!sp) {
      txt('vol-si', T('err_' + err));
      show('vol-res4', false);
      if (viewer) viewer.set(null);
      return;
    }
    RV.simTools.plot($('vol-c4d'), sp, { rev: st.ax, slice: st.slice });
    viewer.set(sp, { slice: st.slice, showSlice: true, rot: 360 });
    txt('vol-si', sliceText());
    const res = $('vol-res4');
    res.hidden = !st.done;
    if (st.done) res.replaceChildren(h('p', { class: 'rs-big' }, `${T('res_title')}: ${outcome().V.toFixed(3)} ${T('unit')}`));
    else res.replaceChildren();
    if (!st.done) txt('vol-si', sliceText() + '  ·  ' + T('need3'));
  }

  function renderTarget() {
    const t = TGT[st.tgt];
    txt('vol-tnum', T('tnum', { n: st.tgt + 1 }));
    txt('vol-tname', I.pick(t.name));
    txt('vol-tprompt', I.pick(t.prompt));
    txt('vol-tlegend', T('legend'));
    txt('vol-thint-btn', T('hint_btn'));
    show('vol-thint', st.hint);
    txt('vol-thint', I.pick(t.hint));
    txt('vol-tnext', T('next'));
    const pct = sp ? S.matchOf(sp, t.spec) : 0;
    const matched = pct >= 99;
    txt('vol-match', T('match', { p: pct }));
    $('vol-tnext').disabled = !matched;
    show('vol-tok', matched);
    txt('vol-tok', T('matched'));
    show('vol-tmsg', !!sp && st.ax !== 'x');
    txt('vol-tmsg', T('axis_msg'));
  }

  // ---- state changes ----

  // A change to the curves, axis or limits clears what depended on them.
  // A change to a curve, the axis or a limit clears the selection and any result; the cards stay as they are.
  function edit(level) {
    st.msg = ''; st.warn = false; st.first = null; st.done = false;
    if (level === 1) st.roots = null;
    render();
  }

  function goTo(n) {
    if (n > 1 && n > st.reached && n < 4) return;
    const el = $('vol-s' + n);
    if (el && !el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Curves searched on [−5, 15]; a curve may be undefined somewhere, so this uses the plain evaluator.
  function searchRoots() {
    try {
      const fn = E.mk(st.f), gn = hasG() ? E.mk(st.g) : () => 0;
      return E.crossings({ a: -5, b: 15, fn, gn });
    } catch (e) {
      return [];
    }
  }

  function findIntersections() {
    if (err && err !== 'limits') { txt('vol-msg1', T('err_' + err)); return; }
    const xs = searchRoots();
    st.roots = xs;
    if (xs.length >= 2) { st.a = xs[0]; st.b = xs[xs.length - 1]; }
    else if (xs.length === 1 && isNaN(st.b)) st.b = xs[0];
    st.reached = Math.max(st.reached, 2);
    st.first = null; st.done = false; st.msg = '';
    syncFields(true);
    render();
    goTo(2);
  }

  function manualLimits() {
    st.roots = null;
    st.reached = Math.max(st.reached, 2);
    st.first = null; st.done = false; st.msg = '';
    syncFields(true);
    render();
    goTo(2);
  }

  function confirmLimits() {
    if (!sp) return;
    st.reached = 3; st.first = null; st.done = false; st.msg = ''; st.warn = false;
    render();
    goTo(3);
  }

  function finish() {
    st.done = true; st.msg = ''; st.warn = false;
    render();
  }

  function fail(key, x, y) {
    st.msg = T(key); st.warn = true;
    render();
    showTip(T(key), x, y);
  }

  function showTip(text, x, y) {
    const t = $('vol-tip');
    t.textContent = text;
    t.style.left = x + 'px';
    t.style.top = (y - 10) + 'px';
    t.hidden = false;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // A tap on a curve, given the curve index (1 or 2) under it, or 0 for empty space.
  function tap(idx, x, y) {
    if (!sp || st.done) return;
    if (!idx) return fail('wrong_miss', x, y);
    if (method() === 'disk' && hasG() && idx !== outerIdx()) return fail('wrong_inner', x, y);
    if (oneTap()) return finish();
    if (st.first === null) {
      if (idx === firstWanted()) { st.first = idx; st.msg = ''; render(); }
      else fail(method() === 'shell' ? 'wrong_lower' : 'wrong_inner', x, y);
    } else if (idx !== st.first) {
      finish();
    } else {
      fail(method() === 'shell' ? 'wrong_bottom' : 'wrong_outer', x, y);
    }
  }

  function insertKey(text) {
    const el = lastField || $('vol-f');
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    el.value = el.value.slice(0, s) + text + el.value.slice(e);
    el.focus();
    el.setSelectionRange(s + text.length, s + text.length);
    el.dispatchEvent(new Event('input'));
  }

  function loadStart() {
    st.f = START.f; st.g = START.g; st.a = START.a; st.b = START.b; st.ax = 'x'; st.yForm = 'shell';
    st.reached = 1; st.roots = null; st.first = null; st.done = false; st.msg = ''; st.warn = false;
    syncFields(true);
  }

  function setMode(mode) {
    st.mode = mode;
    if (mode === 'chal') { st.tgt = 0; st.hint = false; loadStart(); }
    render();
  }

  function nextTarget() {
    st.tgt = (st.tgt + 1) % TGT.length;
    st.hint = false;
    loadStart();
    render();
  }

  function renderKeys() {
    $('vol-keys').replaceChildren(...KEYS.map(k => h('button', { type: 'button', class: 'rs-key', onclick: () => insertKey(k) }, k)));
  }

  function spin() {
    if (!viewer || !viewer.renderer) return;
    const y0 = viewer.world.rotation.y, t0 = performance.now(), dur = 1800;
    const frame = now => {
      const k = Math.min(1, (now - t0) / dur);
      viewer.world.rotation.y = y0 + 2 * Math.PI * k;
      viewer.render();
      if (k < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function bind() {
    $('vol-m1').addEventListener('click', () => setMode('solve'));
    $('vol-m2').addEventListener('click', () => setMode('chal'));
    [1, 2, 3, 4].forEach(n => $('vol-c' + n).addEventListener('click', () => goTo(n)));
    $('vol-q').addEventListener('click', () => { st.help = !st.help; render(); });
    ['vol-f', 'vol-g', 'vol-a', 'vol-b', 'vol-a2', 'vol-b2'].forEach(id => {
      const el = $(id);
      el.addEventListener('focus', () => { lastField = el; });
      el.addEventListener('input', () => {
        const v = el.value;
        if (id === 'vol-f') { st.f = v; edit(1); }
        else if (id === 'vol-g') { st.g = v; edit(1); }
        else if (id === 'vol-a' || id === 'vol-a2') { st.a = parseFloat(v); edit(id === 'vol-a' ? 1 : 2); }
        else { st.b = parseFloat(v); edit(id === 'vol-b' ? 1 : 2); }
      });
    });
    $('vol-ax-x').addEventListener('click', () => { st.ax = 'x'; edit(1); });
    $('vol-ax-y').addEventListener('click', () => { st.ax = 'y'; edit(1); });
    $('vol-yform').addEventListener('change', e => { st.yForm = e.target.value; edit(1); });
    $('vol-find').addEventListener('click', findIntersections);
    $('vol-manual').addEventListener('click', manualLimits);
    $('vol-confirm').addEventListener('click', confirmLimits);
    $('vol-c3d').addEventListener('click', e => {
      if (!view3 || st.reached < 3) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      tap(S.hit(view3, x, y), x, y);
    });
    $('vol-sl').addEventListener('input', e => {
      st.slice = Number(e.target.value) / 100;
      renderStep4();
    });
    $('vol-reset').addEventListener('click', () => {
      if (!viewer) return;
      viewer.world.rotation.set(0.5, -0.6, 0);
      viewer.render();
    });
    $('vol-spin').addEventListener('click', spin);
    $('vol-thint-btn').addEventListener('click', () => { st.hint = !st.hint; render(); });
    $('vol-tnext').addEventListener('click', nextTarget);
  }

  // ---- public API ----

  function init() {
    viewer = new RV.Viewer($('vol-solid'));
    TGT.forEach(t => { t.spec = S.makeSpec({ ax: 'x', v: 'x', f: t.f, g: t.g, a: t.a, b: t.b }).spec; });
    renderKeys();
    bind();
    render();
  }

  function show_() { render(); }

  // Load a problem from elsewhere (the quiz "Open in simulator" button). y-axis problems use x = f(y).
  function load(o) {
    st.ax = o.ax === 'y' ? 'y' : 'x';
    st.yForm = o.ax === 'y' ? (o.m === 'shell' ? 'shell' : 'disc') : st.yForm;
    st.f = String(o.f || '');
    st.g = o.g ? String(o.g) : '';
    st.a = Number(o.a); st.b = Number(o.b);
    st.mode = 'solve';
    st.reached = 1; st.roots = null; st.first = null; st.done = false; st.msg = ''; st.warn = false;
    syncFields(true);
    location.hash = '#volume/simulator';
    render();
  }

  RV.simulator = {
    init, show: show_, render, load, refresh: render,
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
