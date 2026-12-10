/* Revolve-3D · Derivative Lab graphs on a 2D canvas: the flat graph (split or same axes) and the turning 3D view. */
(function (RV) {
  'use strict';

  const T = (k, v) => RV.i18n.t(k, v);
  const PI = Math.PI;
  const PAD = { l: 56, r: 24 };       // left and right margins of the flat graph; the page uses them to read the pointer
  const FONT = 'system-ui, sans-serif';
  const FLAT = 650, DEEP = 160;       // number of steps along x

  // Colours come from the stylesheet on every draw, so a theme switch needs only a redraw.
  function palette() {
    const cs = getComputedStyle(document.documentElement), c = k => cs.getPropertyValue(k).trim();
    return { f: c('--ac-2'), d1: c('--vi'), d2: c('--p2'), tan: c('--amber'), red: c('--rd'), mut: c('--mut'), line: c('--line'), bg: c('--in'), fg: c('--fg') };
  }

  // Sizes the canvas for the screen. Returns null while the page is hidden.
  function prepare(canvas, height) {
    canvas.style.height = height + 'px';
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(W * dpr), hh = Math.round(H * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== hh) canvas.height = hh;
    const ctx = canvas.getContext('2d'), col = palette();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = col.bg;
    ctx.fillRect(0, 0, W, H);
    return { ctx, W, H, col };
  }

  // Each new function or slider value brings a new evaluators object, so the samples are kept against it:
  // moving x, turning the view or animating never samples the curves again.
  const samples = new WeakMap();
  function sample(view, steps) {
    let byStep = samples.get(view.ev);
    if (!byStep) samples.set(view.ev, byStep = {});
    if (!byStep[steps]) {
      const [lo, hi] = view.domain;
      byStep[steps] = Array.from({ length: steps + 1 }, (_, i) => {
        const x = lo + (i / steps) * (hi - lo);
        return { x, f: view.ev.f(x), d1: view.ev.d1(x), d2: view.ev.d2(x) };
      });
    }
    return byStep[steps];
  }

  const tickText = v => String(v).replace('-', '−');

  function piTick(v) {
    const halves = Math.round((v / PI) * 2);
    if (halves === 0) return '0';
    const n = Math.abs(halves), sign = halves < 0 ? '−' : '';
    const top = n % 2 ? n : n / 2;
    return sign + (top === 1 ? '' : top) + 'π' + (n % 2 ? '/2' : '');
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function dot(ctx, x, y, color, ring) {
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, 2 * PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ---- Flat graph ----

  function draw2D(canvas, view) {
    const split = view.layout === 'split';
    const s = prepare(canvas, split ? 560 : 440);
    if (!s) return;
    const w = s.W - PAD.l - PAD.r;
    const name = k => T('dl.card.' + k);
    const derived = view.second ? ['d1', 'd2'] : ['d1'];
    if (!split) {
      panel(s, view, { y0: 24, w, h: s.H - 64, show: ['f', ...derived], title: ['f', ...derived].map(name).join(' · ') });
      return;
    }
    const h = (s.H - 76) / 2;
    panel(s, view, { y0: 20, w, h, show: ['f'], title: name('f') });
    panel(s, view, { y0: 20 + h + 34, w, h, show: derived, title: derived.map(name).join(' · ') });
  }

  function panel({ ctx, col }, view, { y0, w, h, show, title }) {
    const x0 = PAD.l, [lo, hi] = view.domain, [yMin, yMax] = view.yRange;
    const px = x => x0 + ((x - lo) / (hi - lo)) * w;
    const py = y => y0 + h - ((y - yMin) / (yMax - yMin)) * h;

    const yStep = yMax - yMin > 8 ? 2 : 1;
    const yTicks = [], xTicks = [];
    for (let k = Math.ceil(yMin / yStep); k * yStep <= yMax; k++) yTicks.push(k * yStep);   // always includes 0
    const usePi = hi - lo > 6;        // wide domains are in multiples of π, narrow ones in whole numbers
    const xStep = usePi ? PI / 2 : 1;
    for (let k = Math.ceil(lo / xStep - 1e-9); k * xStep <= hi + 1e-6; k++) xTicks.push(k);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const grid = zero => { ctx.strokeStyle = zero ? col.mut : col.line; ctx.lineWidth = zero ? 1.4 : 1; };
    yTicks.forEach(y => { grid(y === 0); line(ctx, x0, py(y), x0 + w, py(y)); });
    xTicks.forEach(k => { grid(k === 0); line(ctx, px(k * xStep), y0, px(k * xStep), y0 + h); });

    if (view.asy) {
      const { period, offset } = view.asy;
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = col.red;
      ctx.lineWidth = 1.2;
      for (let k = Math.floor((lo - offset) / period); k <= Math.ceil((hi - offset) / period); k++) {
        const a = offset + k * period;
        if (a > lo && a < hi) line(ctx, px(a), y0, px(a), y0 + h);
      }
      ctx.setLineDash([]);
    }

    const pts = sample(view, FLAT);
    const curve = (key, width, dash) => {
      ctx.strokeStyle = col[key];
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      let down = false, prev = 0;
      pts.forEach(p => {
        const y = p[key];
        // Lift the pen where there is no value, far outside the graph, and across a jump.
        if (!Number.isFinite(y) || y < yMin - 3 || y > yMax + 3 || (down && Math.abs(y - prev) > (yMax - yMin) * 0.65)) {
          down = false;
          return;
        }
        if (down) ctx.lineTo(px(p.x), py(y));
        else ctx.moveTo(px(p.x), py(y));
        down = true;
        prev = y;
      });
      ctx.stroke();
      ctx.setLineDash([]);
    };
    if (show.includes('d2')) curve('d2', 2.2, [4, 4]);
    if (show.includes('d1')) curve('d1', 2.6, show.includes('f') ? [7, 4] : []);
    if (show.includes('f')) curve('f', 3, []);

    // The title sits on a plate, so the curves do not make it unreadable; the trace point is drawn above it.
    ctx.font = `600 ${w < 300 ? 11 : 12}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tw = Math.min(ctx.measureText(title).width, w - 16);
    ctx.fillStyle = col.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(x0 + 3, y0 + 5, tw + 10, 22);
    ctx.globalAlpha = 1;
    ctx.fillStyle = col.fg;
    ctx.fillText(title, x0 + 8, y0 + 10, tw);

    const x = view.x, X = px(x);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = col.mut;
    ctx.lineWidth = 1.2;
    line(ctx, X, y0, X, y0 + h);
    ctx.setLineDash([]);

    const v = { f: view.ev.f(x), d1: view.ev.d1(x), d2: view.ev.d2(x) };
    if (show.includes('f') && Number.isFinite(v.f) && Number.isFinite(v.d1)) {
      const span = (hi - lo) * 0.14;
      ctx.strokeStyle = col.tan;
      ctx.lineWidth = 2.2;
      line(ctx, px(x - span), py(v.f - v.d1 * span), px(x + span), py(v.f + v.d1 * span));
    }
    show.forEach(k => {
      if (Number.isFinite(v[k]) && v[k] >= yMin - 1 && v[k] <= yMax + 1) dot(ctx, X, py(v[k]), col[k], col.bg);
    });
    ctx.restore();

    ctx.strokeStyle = col.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);

    ctx.fillStyle = col.mut;
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    yTicks.forEach(y => ctx.fillText(tickText(y), x0 - 8, py(y)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const every = (xStep / (hi - lo)) * w < 34 ? 2 : 1;   // on a narrow screen, label every second line
    xTicks.forEach(k => { if (k % every === 0) ctx.fillText(usePi ? piTick(k * xStep) : tickText(k), px(k * xStep), y0 + h + 6); });
  }

  // ---- 3D view: projected by hand, no WebGL ----

  function draw3D(canvas, view) {
    const s = prepare(canvas, 440);
    if (!s) return;
    const { ctx, W, H, col } = s;
    const [lo, hi] = view.domain;
    const big = Math.max(Math.abs(view.yRange[0]), Math.abs(view.yRange[1]), 1.5);
    const ribbon = view.mode3d === 'ribbon';

    const cosY = Math.cos(view.yaw), sinY = Math.sin(view.yaw), cosP = Math.cos(view.pitch), sinP = Math.sin(view.pitch);
    const scale = Math.min(W * 0.23, H * 0.27) * view.zoom, cx = W * 0.5, cy = H * 0.52;
    const at = (x, y, z) => {
      const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP, z2 = y * sinP + z1 * cosP;
      const near = 4.2 / (4.2 + z2);
      return [cx + x1 * scale * near, cy - y2 * scale * near];
    };
    const nx = x => ((x - lo) / (hi - lo)) * 2.8 - 1.4;
    const ny = y => Math.max(-1.6, Math.min(1.6, (y / big) * 1.35));

    // Floor grid and axes
    ctx.strokeStyle = col.line;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) line(ctx, ...at(-1.4 + i * 0.35, 0, -1.2), ...at(-1.4 + i * 0.35, 0, 1.2));
    for (let i = 0; i <= 6; i++) line(ctx, ...at(-1.4, 0, -1.2 + i * 0.4), ...at(1.4, 0, -1.2 + i * 0.4));

    const labels = [];
    const axis = (from, to, text) => {
      const end = at(...to);
      ctx.strokeStyle = col.mut;
      ctx.lineWidth = 1.6;
      line(ctx, ...at(...from), ...end);
      labels.push([text, end]);
    };
    axis([-1.5, 0, 0], [1.55, 0, 0], 'x');
    axis([0, -1.4, 0], [0, 1.5, 0], ribbon ? 'y' : 'f(x)');
    axis([0, 0, -1.3], [0, 0, 1.4], ribbon ? (view.second ? 'f → f′ → f″' : 'f → f′') : 'f′(x)');

    const inside = v => Number.isFinite(v) && Math.abs(v) <= big * 1.15;
    const pts = sample(view, DEEP).map(p => {
      const ok = inside(p.f) && inside(p.d1);
      return { ...p, n: nx(p.x), ok, ok2: ok && inside(p.d2) };
    });
    const curve = (place, valid, color, width, alpha) => {
      ctx.globalAlpha = alpha || 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      let down = false;
      pts.forEach(p => {
        if (!p[valid]) { down = false; return; }
        const q = place(p);
        if (down) ctx.lineTo(...q);
        else ctx.moveTo(...q);
        down = true;
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    if (ribbon) {
      const zf = -1.1, z1 = view.second ? 0 : 1.1, z2 = 1.1;
      const strip = (a, b, ka, kb, za, zb, color, alpha) => {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(...at(a.n, ny(a[ka]), za));
        ctx.lineTo(...at(b.n, ny(b[ka]), za));
        ctx.lineTo(...at(b.n, ny(b[kb]), zb));
        ctx.lineTo(...at(a.n, ny(a[kb]), zb));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (!a.ok || !b.ok || Math.abs(b.f - a.f) > big * 0.8) continue;
        strip(a, b, 'f', 'd1', zf, z1, a.d1 >= 0 ? col.d1 : col.red, a.d1 >= 0 ? 0.22 : 0.2);
        if (view.second && a.ok2 && b.ok2) strip(a, b, 'd1', 'd2', z1, z2, col.d2, 0.16);
      }
      curve(p => at(p.n, ny(p.f), zf), 'ok', col.f, 3.2);
      curve(p => at(p.n, ny(p.d1), z1), 'ok', col.d1, 3);
      if (view.second) curve(p => at(p.n, ny(p.d2), z2), 'ok2', col.d2, 2.8);

      const x = view.x, f = view.ev.f(x), d1 = view.ev.d1(x), d2 = view.ev.d2(x);
      if (Number.isFinite(f) && Number.isFinite(d1)) {
        dot(ctx, ...at(nx(x), ny(f), zf), col.f, col.bg);
        dot(ctx, ...at(nx(x), ny(d1), z1), col.d1, col.bg);
        if (view.second && Number.isFinite(d2)) dot(ctx, ...at(nx(x), ny(d2), z2), col.d2, col.bg);
      }
    } else {
      // The path (x, f, f′), with its shadows on the back wall and on the floor.
      curve(p => at(p.n, ny(p.f), -1.2), 'ok', col.f, 2, 0.45);
      curve(p => at(p.n, -1.35, ny(p.d1)), 'ok', col.d1, 2, 0.55);
      curve(p => at(p.n, ny(p.f), ny(p.d1)), 'ok', col.f, 3.4);
    }

    ctx.fillStyle = col.fg;
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    labels.forEach(([text, [x, y]]) => ctx.fillText(text, Math.max(4, Math.min(x + 6, W - ctx.measureText(text).width - 6)), y));
  }

  RV.derivPlot = { draw2D, draw3D, PAD };
})(window.RV = window.RV || {});
