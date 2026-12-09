// Regression checks for the Volume and Area simulators' maths (the spec table, plus exact-vs-numeric agreement).
// Run: node tests/sim_regression.js   (no install; loads vendor/math.min.js, js/engine.js and js/sim-shared.js)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console, RV: { i18n: { t: k => k, pick: o => o.en } } };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['vendor/math.min.js', 'js/engine.js', 'js/sim-shared.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}
const S = ctx.RV.simTools;

let fails = 0;
const check = (name, ok, extra) => {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : ''));
  if (!ok) fails++;
};
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const spec = o => {
  const r = S.makeSpec({ ax: 'x', v: 'x', shell: false, ...o });
  if (r.err) throw new Error('makeSpec: ' + r.err);
  return r.spec;
};
const shell = o => spec({ ...o, shell: true });

// 1. The spec table: exact coefficients (volumes: value = C·π; areas: value = C).
const table = [
  ['Area x and 0 on [-1, 1] → 1', () => S.work(spec({ f: 'x', g: '0', a: -1, b: 1 }), 'area', 'u'), 1, 'area'],
  ['Volume 2 and -1 on [0, 1] x-axis disk → 4π', () => S.work(spec({ f: '2', g: '-1', a: 0, b: 1 }), 'washer', 'u'), 4, 'vol'],
  ['Volume -2 and -1 on [0, 1] washer → 3π', () => S.work(spec({ f: '-2', g: '-1', a: 0, b: 1 }), 'washer', 'u'), 3, 'vol'],
  ['Volume x and blank on [0, 2] disk → 8π/3', () => S.work(spec({ f: 'x', g: '', a: 0, b: 2 }), 'washer', 'u'), 8 / 3, 'vol'],
  ['Area 4*x and (x-3)^2 on [1, 9] → 256/3', () => S.work(spec({ f: '4*x', g: '(x-3)^2', a: 1, b: 9 }), 'area', 'u'), 256 / 3, 'area'],
  ['Volume same curves, x-axis washer → 34816π/15', () => S.work(spec({ f: '4*x', g: '(x-3)^2', a: 1, b: 9 }), 'washer', 'u'), 34816 / 15, 'vol'],
  ['Volume same curves, y-axis shells → 2560π/3', () => S.work(shell({ f: '4*x', g: '(x-3)^2', a: 1, b: 9 }), 'shell', 'u'), 2560 / 3, 'vol']
];
for (const [name, run, want, kind] of table) {
  const w = run();
  const got = w ? w.C : NaN;
  const value = w ? w.value : NaN;
  const shownOK = kind === 'area' ? value.toFixed(3) === want.toFixed(3) : value.toFixed(3) === (want * Math.PI).toFixed(3);
  check(name, w && near(got, want, 1e-9) && shownOK, w ? `C = ${got.toFixed(6)}, shown ${value.toFixed(3)}` : 'no working');
}

// 2. Geometry: the axis-spanning disk is one piece with r = 0; the crossing area splits at x = 0.
check('disk: one piece spanning the axis', S.pieces(spec({ f: '2', g: '-1', a: 0, b: 1 }), false).every(p => p.axis) &&
  S.pieces(spec({ f: '2', g: '-1', a: 0, b: 1 }), false).length === 1);
const areaCut = S.pieces(spec({ f: 'x', g: '0', a: -1, b: 1 }), true);
check('area x and 0 splits at x = 0', areaCut.length === 2 && near(areaCut[0].b, 0), `pieces ${areaCut.length}`);
check('washer 4*x and (x-3)^2 keeps one piece (touch at x = 3 is not a split)',
  S.pieces(spec({ f: '4*x', g: '(x-3)^2', a: 1, b: 9 }), false).length === 1);

// 3. Exact working agrees with the numerical value the plot uses, for curves that cross the axis or swap outer curves.
const agree = [
  ['washer: curve 2 crosses the axis mid-range', 'washer', spec({ f: '2*x-2', g: '-1', a: 0, b: 3 })],
  ['washer: the outer curve swaps at x = 1', 'washer', spec({ f: 'x^2', g: 'x', a: 0, b: 2 })],
  ['shell: no second curve, f crosses zero', 'shell', shell({ f: 'x^2-1', g: '0', a: 0, b: 2 })],
  ['area: two crossings', 'area', spec({ f: 'x^2-1', g: '0', a: -2, b: 2 })]
];
for (const [name, kind, s] of agree) {
  const w = S.work(s, kind, 'u');
  const numeric = kind === 'area' ? S.area(s) : S.volume(s);
  const exact = w ? w.value : NaN;
  check(name + ' (exact matches numeric)', w && Math.abs(exact - numeric) < 0.01, `exact ${exact.toFixed(4)}, numeric ${numeric.toFixed(4)}`);
}
check('area x^2-1 on [-2, 2] → 4 exactly', near(S.work(spec({ f: 'x^2-1', g: '0', a: -2, b: 2 }), 'area', 'u').C, 4));
check('shell x^2-1 on [0, 2] → 5π', near(S.work(shell({ f: 'x^2-1', g: '0', a: 0, b: 2 }), 'shell', 'u').C, 5));

// 4. Non-polynomial curves have no exact working: the plot's numbers stand.
check('sqrt(x) has no exact working (numeric area 16/3)',
  S.work(spec({ f: 'sqrt(x)', g: '0', a: 0, b: 4 }), 'area', 'u') === null && Math.abs(S.area(spec({ f: 'sqrt(x)', g: '0', a: 0, b: 4 })) - 16 / 3) < 1e-3);

// 5. Limits accept constant expressions, and reject anything that depends on x.
check('limit "4" → 4 and "pi/2" → π/2', S.limit('4') === 4 && near(S.limit('pi/2'), Math.PI / 2));
check('limit "sqrt(2)" → √2', near(S.limit('sqrt(2)'), Math.SQRT2));
check('limit "" / "x" / "abc" → NaN', Number.isNaN(S.limit('')) && Number.isNaN(S.limit('x')) && Number.isNaN(S.limit('abc')));

console.log(fails ? `${fails} check(s) failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
