/* Revolve-3D · shared by the Volume and Area simulators: safe curves, plots with tap picking and the
   shape match used by Reverse Challenge. The maths is pure; plot() draws to one canvas. */
(function (RV) {
  'use strict';
  const E = RV.engine;
  const C = {
    bg: '#1f2322', grid: '#2d3331', axis: '#7b8480', txt: '#b0b6b3', fg: '#f0f2f1',
    blue: '#6a8ba5', peach: '#cf9c83', green: '#729d93', red: '#d9675a', rev: '#c46d60',
    fill: 'rgba(114, 157, 147, .42)'
  };

  // One curve on [a, b]. Refuses bad syntax, values that are not finite, and jumps.
  function compile(expr, a, b) {
    const src = String(expr || '').trim();
    if (!src) return { err: 'empty' };
    let fn;
    try { fn = E.mk(src); } catch (e) { return { err: 'parse' }; }
    const vals = [];
    for (let i = 0; i <= 400; i++) {
      let v;
      try { v = fn(a + (b - a) * i / 400); } catch (e) { return { err: 'parse' }; }
      if (!isFinite(v) || Math.abs(v) > 1e6) return { err: 'domain' };
      vals.push(v);
    }
    const span = Math.max(...vals) - Math.min(...vals);
    for (let i = 1; span > 0 && i < vals.length; i++) {
      if (Math.abs(vals[i] - vals[i - 1]) > 0.5 * span) return { err: 'jump' };
    }
    return { fn };
  }

  // A validated spec: { ax (revolve axis), v (variable), shell, swap, a, b, f, g, fn, gn, hasG }.
  // A blank Curve 2 or '0' means no second curve: the region runs to the axis.
  function makeSpec(o) {
    const a = Number(o.a), b = Number(o.b);
    if (!isFinite(a) || !isFinite(b)) return { err: 'limits' };
    if (!(b > a)) return { err: 'range' };
    if (o.shell && a < 0) return { err: 'shellNeg' };
    const F = compile(o.f, a, b);
    if (F.err) return F;
    const gs = String(o.g || '').trim(), hasG = gs !== '' && gs !== '0';
    let G = { fn: () => 0 };
    if (hasG) { G = compile(gs, a, b); if (G.err) return G; }
    return {
      spec: {
        ax: o.ax, v: o.v || 'x', shell: !!o.shell, swap: o.ax === 'y' && !o.shell,
        a, b, f: String(o.f).trim(), g: hasG ? gs : '', hasG, fn: F.fn, gn: G.fn
      }
    };
  }

  const pair = (s, t) => [s.fn(t), s.hasG ? s.gn(t) : 0];

  // Lower and upper boundary values at t.
  function bounds(s, t) {
    const [p, q] = pair(s, t);
    return { lo: Math.min(p, q), hi: Math.max(p, q) };
  }

  // Radii about the axis at t: R outside, r inside (r = 0 when the curves lie on opposite sides).
  function radii(s, t) {
    const [p, q] = pair(s, t), A = Math.abs(p), B = Math.abs(q);
    return { R: Math.max(A, B), r: !s.hasG || p * q > 0 ? Math.min(A, B) : 0 };
  }

  // Midpoint sum with 1,500 strips: the precision the simulator reports.
  function midSum(fn, a, b) {
    const n = 1500, d = (b - a) / n;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += fn(a + (i + 0.5) * d);
    return sum * d;
  }

  // Volume: π∫(R² − r²) dx for disks and washers; 2π∫x(upper − lower) dx for shells.
  function volume(s) {
    if (s.shell) return 2 * Math.PI * midSum(t => { const b = bounds(s, t); return t * (b.hi - b.lo); }, s.a, s.b);
    return Math.PI * midSum(t => { const r = radii(s, t); return r.R * r.R - r.r * r.r; }, s.a, s.b);
  }

  // Area between the curves: ∫|upper − lower| dx.
  function area(s) {
    return midSum(t => { const b = bounds(s, t); return b.hi - b.lo; }, s.a, s.b);
  }

  // True when the curves cross strictly inside the limits.
  function crossInside(s) {
    return E.crossings(s).some(t => t > s.a + 1e-9 && t < s.b - 1e-9);
  }

  // Cuts [a, b] where the picture changes, merging runs that do not change. Area: where f − g changes sign. Volumes
  // with a second curve also cut where a curve meets the axis, or the outer curve changes (|f| = |g|). Each piece has
  // axis (it spans the axis, so r = 0), outer (1 or 2: the curve with the larger |value|) and sign (of f − g).
  function pieces(s, area) {
    const cuts = [s.a, s.b], z = () => 0;
    const cut = (fn, gn) => E.crossings({ a: s.a, b: s.b, fn, gn }).forEach(t => { if (t > s.a && t < s.b) cuts.push(t); });
    if (area) cut(s.fn, s.gn);
    else if (s.hasG) { cut(s.fn, z); cut(s.gn, z); cut(s.fn, s.gn); cut(s.fn, t => -s.gn(t)); }
    cuts.sort((p, q) => p - q);
    const out = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1];
      if (b - a < 1e-12) continue;
      const m = (a + b) / 2, p = s.fn(m), q = s.gn(m);
      const pc = { a, b, axis: p * q <= 0, outer: Math.abs(p) >= Math.abs(q) ? 1 : 2, sign: p - q >= 0 ? 1 : -1 };
      const last = out[out.length - 1];
      if (last && (area ? last.sign === pc.sign : last.axis === pc.axis && last.outer === pc.outer)) last.b = b;
      else out.push(pc);
    }
    return out;
  }

  const LBL = {
    setup: { en: 'Set up the integral', bm: 'Sediakan kamiran' },
    split: { en: 'Split where the picture changes', bm: 'Pecah di tempat gambar berubah' },
    piece: { en: 'Piece', bm: 'Bahagian' },
    total: { en: 'Add the pieces', bm: 'Tambah bahagian' },
    expand: { en: 'Expand', bm: 'Kembangkan' }
  };
  const paren = n => (n < 0 ? '(' + E.fmt(n) + ')' : E.fmt(n));

  // Exact working, one integral per piece. kind: 'washer' (V = π∫(R² − r²) dx), 'shell' (V = 2π∫x·h dx) or
  // 'area' (A = ∫|f − g| dx). Returns { C, value, steps }: C is the coefficient of π (volumes) or the area itself,
  // and value is the number to show. Null when a curve is not a polynomial; the plot's numbers stand then.
  function work(s, kind, unit) {
    const F = E.classify(s.fn), G = s.hasG ? E.classify(s.gn) : { t: 'p', p: [0] };
    if (!F || !G || F.t !== 'p' || G.t !== 'p') return null;
    const f = F.p, g = G.p, area = kind === 'area', shell = kind === 'shell', x = 'x';
    const fS = E.disp(s.f), gS = s.hasG ? E.disp(s.g) : '0';
    const parts = pieces(s, kind !== 'washer').map(pc => {
      let P, txt;
      if (kind === 'washer') {
        const o = pc.outer === 1 ? f : g, i = pc.outer === 1 ? g : f;
        P = E.psub(E.pmul(o, o), pc.axis ? [0] : E.pmul(i, i));
        txt = `(${pc.outer === 1 ? fS : gS})²` + (pc.axis ? '' : ` − (${pc.outer === 1 ? gS : fS})²`);
      } else {
        const top = pc.sign > 0 ? fS : gS, bot = pc.sign > 0 ? gS : fS;
        P = pc.sign > 0 ? E.psub(f, g) : E.psub(g, f);
        txt = `(${top} − ${bot})`;
        if (shell) { P = E.pmul([0, 1], P); txt = 'x ' + txt; }
      }
      const Fi = E.pint(P), c = E.pev(Fi, pc.b) - E.pev(Fi, pc.a);
      return { ...pc, P, Fi, c, txt };
    });
    const coef = parts.reduce((t, p) => t + p.c, 0) * (shell ? 2 : 1);
    const pre = area ? 'A = ' : shell ? 'V = 2π' : 'V = π';
    const LIM = (a, b) => `<span class="il"><i>${E.fmt(b)}</i><i>${E.fmt(a)}</i></span>`;
    const I = RV.i18n, steps = [];
    if (parts.length > 1) steps.push({ label: RV.i18n.pick(LBL.split), eq: 'x = ' + parts.slice(1).map(p => E.fmt(p.a)).join(', ') });
    parts.forEach((p, i) => {
      const lab = parts.length > 1 ? `${RV.i18n.pick(LBL.piece)} ${i + 1}` : RV.i18n.pick(LBL.setup);
      steps.push({ label: lab, eq: `${pre}∫${LIM(p.a, p.b)} ${p.txt} dx` });
      steps.push({ label: RV.i18n.pick(LBL.expand), eq: `${pre}∫${LIM(p.a, p.b)} ( ${E.polyStr(p.P, x)} ) dx` });
      steps.push({ label: I.t('w.integrate'), eq: `[ ${E.polyStr(p.Fi, x)} ]${LIM(p.a, p.b)} = ${paren(E.pev(p.Fi, p.b))} − ${paren(E.pev(p.Fi, p.a))} = ${E.fmt(p.c)}` });
    });
    if (parts.length > 1) steps.push({ label: RV.i18n.pick(LBL.total), eq: `${pre}( ${parts.map(p => E.fmt(p.c)).join(' + ')} )` });
    const value = area ? coef : coef * Math.PI;
    steps.push({
      label: I.t('w.simplify'),
      eq: area ? `A = ${E.fmt(coef)} ≈ ${value.toFixed(3)} ${unit}` : `V = ${E.piStr(coef)} ≈ ${value.toFixed(3)} ${unit}`,
      box: true
    });
    return { C: coef, value, steps };
  }

  // Centre of the solid along its axis (the 3D view centres each solid on this point).
  function midOf(s) {
    if (!s.shell) return (s.a + s.b) / 2;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 48; i++) {
      const b = bounds(s, s.a + (s.b - s.a) * i / 48);
      lo = Math.min(lo, b.lo); hi = Math.max(hi, b.hi);
    }
    return (lo + hi) / 2;
  }

  // Shape match, 0–100: overlap of the two solids' generating regions, in (axis coordinate, distance from
  // the axis). Solids about different axes never match.
  function extent(s) {
    if (s.shell) {
      let A0 = Infinity, A1 = -Infinity;
      for (let i = 0; i <= 120; i++) {
        const b = bounds(s, s.a + (s.b - s.a) * i / 120);
        A0 = Math.min(A0, b.lo); A1 = Math.max(A1, b.hi);
      }
      return { A0, A1, R1: s.b };
    }
    let R1 = 0;
    for (let i = 0; i <= 120; i++) R1 = Math.max(R1, radii(s, s.a + (s.b - s.a) * i / 120).R);
    return { A0: s.a, A1: s.b, R1 };
  }

  function cells(s, A0, A1, R1, nA, nR) {
    const out = new Uint8Array(nA * nR), dA = (A1 - A0) / nA, dR = R1 / nR;
    if (s.shell) {
      for (let j = 0; j < nR; j++) {
        const r = (j + 0.5) * dR;
        if (r < s.a || r > s.b) continue;
        const b = bounds(s, r);
        for (let i = 0; i < nA; i++) {
          const u = A0 + (i + 0.5) * dA;
          if (u >= b.lo && u <= b.hi) out[i * nR + j] = 1;
        }
      }
    } else {
      for (let i = 0; i < nA; i++) {
        const u = A0 + (i + 0.5) * dA;
        if (u < s.a || u > s.b) continue;
        const R = radii(s, u);
        for (let j = 0; j < nR; j++) {
          const r = (j + 0.5) * dR;
          if (r >= R.r && r <= R.R) out[i * nR + j] = 1;
        }
      }
    }
    return out;
  }

  function matchOf(u, t) {
    if (!u || !t || u.ax !== t.ax) return 0;
    const e1 = extent(u), e2 = extent(t);
    const A0 = Math.min(e1.A0, e2.A0), A1 = Math.max(e1.A1, e2.A1), R1 = Math.max(e1.R1, e2.R1, 1e-6);
    const M = cells(u, A0, A1, R1, 120, 60), G = cells(t, A0, A1, R1, 120, 60);
    let inter = 0, uni = 0;
    for (let k = 0; k < M.length; k++) {
      if (M[k] && G[k]) inter++;
      if (M[k] || G[k]) uni++;
    }
    return uni ? Math.max(0, Math.min(100, Math.round(100 * inter / uni))) : 0;
  }

  function niceStep(span, n) {
    const raw = Math.max(span, 1e-6) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  const tick = v => String(+v.toFixed(2));

  // Draws the region on a canvas and returns the pixel curves for tap picking.
  // o: rev ('x' | 'y' | null: revolve axis drawn dashed red), slice (0–1), rings (x values to ring in red),
  // names and tags ([text for curve 1, text for curve 2]).
  function plot(canvas, s, o) {
    const opt = o || {};
    const W = canvas ? canvas.clientWidth : 0, H = canvas ? canvas.clientHeight : 0;
    if (!s || !W || !H) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const P = (t, v) => (s.swap ? [v, t] : [t, v]);
    const ts = Array.from({ length: 241 }, (_, i) => s.a + (s.b - s.a) * i / 240);
    const c1 = ts.map(t => P(t, s.fn(t)));
    const c2 = s.hasG ? ts.map(t => P(t, s.gn(t))) : null;
    const base = ts.map(t => P(t, 0));
    const all = c1.concat(c2 || [], [[0, 0]]);
    let x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0]));
    let y0 = Math.min(...all.map(p => p[1])), y1 = Math.max(...all.map(p => p[1]));
    const pad = 0.12 * Math.max(x1 - x0, y1 - y0, 1);
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    // Independent x and y scales: each axis fills its box, so a wide card still shows the curves at full size.
    const kx = W / (x1 - x0), ky = H / (y1 - y0);
    const X = p => kx * (p[0] - x0), Y = p => H - ky * (p[1] - y0);
    const trace = pts => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p)))); };
    const seg = (p, q, col, w, dash) => {
      g.beginPath(); g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w;
      g.moveTo(X(p), Y(p)); g.lineTo(X(q), Y(q)); g.stroke(); g.setLineDash([]);
    };

    g.fillStyle = C.bg;
    g.fillRect(0, 0, W, H);
    const sx = niceStep(x1 - x0, 7), sy = niceStep(y1 - y0, 5);
    for (let i = Math.ceil(x0 / sx); i * sx <= x1; i++) seg([i * sx, y0], [i * sx, y1], C.grid, 1);
    for (let j = Math.ceil(y0 / sy); j * sy <= y1; j++) seg([x0, j * sy], [x1, j * sy], C.grid, 1);
    const revX = opt.rev === 'x', revY = opt.rev === 'y';
    seg([x0, 0], [x1, 0], revX ? C.rev : C.axis, revX ? 2 : 1.5, revX ? [7, 5] : null);
    seg([0, y0], [0, y1], revY ? C.rev : C.axis, revY ? 2 : 1.5, revY ? [7, 5] : null);

    g.font = '12px system-ui, sans-serif';
    g.fillStyle = C.txt;
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (let i = Math.ceil(x0 / sx); i * sx <= x1; i++) if (Math.abs(i) > 1e-9) g.fillText(tick(i * sx), X([i * sx, 0]), Y([0, 0]) + 5);
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let j = Math.ceil(y0 / sy); j * sy <= y1; j++) if (Math.abs(j) > 1e-9) g.fillText(tick(j * sy), X([0, 0]) - 6, Y([0, j * sy]));
    g.textAlign = 'right'; g.textBaseline = 'top';
    g.fillText('x', W - 6, Y([0, 0]) + 5);
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('y', X([0, 0]) + 6, 4);

    // Shaded region, then the two boundaries.
    trace(c1);
    (c2 || base).slice().reverse().forEach(p => g.lineTo(X(p), Y(p)));
    g.closePath(); g.fillStyle = C.fill; g.fill();
    trace(c1); g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke();
    if (c2) { trace(c2); g.strokeStyle = C.peach; g.lineWidth = 2.5; g.stroke(); }

    const names = opt.names || [], tags = opt.tags || [];
    const tm = s.a + (s.b - s.a) * 0.86;
    g.font = '600 13px system-ui, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'bottom';
    if (names[0]) { const p = P(tm, s.fn(tm)); g.fillStyle = C.blue; g.fillText(names[0], X(p) + 6, Y(p) - 6); }
    if (names[1] && c2) { const p = P(tm, s.gn(tm)); g.fillStyle = C.peach; g.fillText(names[1], X(p) + 6, Y(p) + 16); }
    const mid = (s.a + s.b) / 2;
    g.font = '700 14px system-ui, sans-serif';
    g.fillStyle = C.fg; g.textAlign = 'center';
    if (tags[0]) { const p = P(mid, s.fn(mid)); g.textBaseline = 'bottom'; g.fillText(tags[0], X(p), Y(p) - 8); }
    if (tags[1] && c2) { const p = P(mid, s.gn(mid)); g.textBaseline = 'top'; g.fillText(tags[1], X(p), Y(p) + 8); }

    if (opt.slice !== undefined && opt.slice !== null) {
      // The thin strip of width dx, from the lower boundary to the upper one.
      const t0 = s.a + (s.b - s.a) * opt.slice, dt = (s.b - s.a) / 60, b = bounds(s, t0);
      trace([P(t0, b.lo), P(t0 + dt, b.lo), P(t0 + dt, b.hi), P(t0, b.hi)]);
      g.closePath(); g.fillStyle = C.green; g.fill();
      g.strokeStyle = C.fg; g.lineWidth = 1; g.stroke();
      const cm = P(t0 + dt / 2, (b.lo + b.hi) / 2), top = P(t0 + dt / 2, b.hi);
      g.font = '600 13px system-ui, sans-serif'; g.fillStyle = C.fg;
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('h', X(cm) + 9, Y(cm));
      g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.fillText('dx', X(top), Y(top) - 4);
    }

    (opt.rings || []).forEach(r => {
      const v = s.fn(r);
      if (!isFinite(v)) return;
      const p = P(r, v);
      g.beginPath(); g.arc(X(p), Y(p), 8, 0, 2 * Math.PI);
      g.strokeStyle = C.red; g.lineWidth = 2.5; g.stroke();
    });

    return { c1: c1.map(p => [X(p), Y(p)]), c2: c2 ? c2.map(p => [X(p), Y(p)]) : null };
  }

  // Which curve (1 or 2) lies under a tap at (x, y) in CSS pixels, within 18 px; 0 when none.
  function hit(view, x, y) {
    if (!view) return 0;
    let best = 0, bd = 18;
    [view.c1, view.c2].forEach((pts, i) => {
      if (!pts) return;
      pts.forEach(p => {
        const d = Math.hypot(p[0] - x, p[1] - y);
        if (d < bd) { bd = d; best = i + 1; }
      });
    });
    return best;
  }

  // A limit is a constant expression such as 4, pi/2 or sqrt(2); anything else is NaN.
  function limit(s) {
    try {
      const f = E.mk(String(s || '').trim());
      const v = f(0);
      return isFinite(v) && f(1) === v ? v : NaN;
    } catch (e) { return NaN; }
  }

  RV.simTools = { compile, makeSpec, bounds, radii, volume, area, crossInside, midOf, matchOf, plot, hit, niceStep, pieces, work, limit };
})(window.RV = window.RV || {});
