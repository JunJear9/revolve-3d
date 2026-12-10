// Regression checks for the Derivative Lab's maths: parsing, derivatives, undefined points, rules and MathML.
// Run: node tests/derivative_regression.js   (no install; loads vendor/math.min.js and js/derivative-engine.js)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['vendor/math.min.js', 'js/derivative-engine.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}
const E = ctx.RV.derivEngine;

let fails = 0;
const check = (name, ok, extra) => {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : ''));
  if (!ok) fails++;
};
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const at = (text, x, p) => {
  const c = E.compile(text);
  if (!c.ok) return [c.err, c.err, c.err];
  const v = E.evaluators(c, p || { alpha: 2, beta: 1.5 });
  return [v.f(x), v.d1(x), v.d2(x)];
};

// 1. Values of f, f' and f'' at a point.
const table = [
  ['sin(x)', 0, 0, 1, 0],
  ['x^3 - 3*x', 2, 2, 9, 12],
  ['-x^2', 3, -9, -6, -2],
  ['x(x+1)^2', 1, 4, 8, 10],
  ['xsin(x)', 0, 0, 0, 2],
  ['tan(2x)', 0, 0, 2, 0],
  ['ln(x)', 2, Math.log(2), 0.5, -0.25],
  ['log(x)', 10, 1, 1 / (10 * Math.LN10), -1 / (100 * Math.LN10)],
  ['e^(2x)', 0, 1, 2, 4],
  ['2πx', 1, 2 * Math.PI, 2 * Math.PI, 0],
  ['5', 1, 5, 0, 0],
  ['cosec(x)', Math.PI / 2, 1, 0, 1],
  ['x^5', 4, 1024, 1280, 1280]
];
for (const [text, x, ...want] of table) {
  const got = at(text, x);
  check(`${text} at x = ${Number(x.toFixed(3))}`, got.every((g, i) => near(g, want[i])), got.join(', '));
}
check('f(x) = and y = prefixes are dropped', near(at('y = x^2', 3)[0], 9) && near(at('f(x) = x^2', 3)[0], 9));

// 2. Parameters.
const ab = E.compile('alpha*sin(beta*x)');
check('alpha and beta are found', ab.ok && same(ab.params, ['alpha', 'beta']));
check('alpha*sin(beta*x) at x = 0 gives 0, 3, 0', at('alpha*sin(beta*x)', 0, { alpha: 2, beta: 1.5 }).every((g, i) => near(g, [0, 3, 0][i])));
check('αx uses alpha only', same(E.compile('αx').params, ['alpha']) && near(at('αx', 3)[0], 6));

// 3. Where f is undefined, so are f' and f''.
for (const [text, x] of [['ln(x)', -1], ['sqrt(x)', -4]]) {
  const got = at(text, x);
  check(`${text} at x = ${x} is undefined in all three`, got.every(Number.isNaN), got.join(', '));
}
check('abs(x) has no gradient at 0', near(at('abs(x)', 0)[0], 0) && Number.isNaN(at('abs(x)', 0)[1]) && near(at('abs(x)', -2)[1], -1));

// 4. Bad input.
for (const text of ['', '   ']) check(`"${text}" → empty`, E.compile(text).err === 'empty');
for (const text of ['y', 'sin x', 'sinx', 'foo(x)', '(x', 'x!', 'x=3', '[1,2]', '"a"', 'x>2', '1..2x', 'x;2', 'sin()', 'log(x, 2)', 'y =']) {
  const c = E.compile(text);
  check(`${text} → parse`, c.ok === false && c.err === 'parse', c.ok ? String(c.node) : c.err);
}

// 5. Rules.
for (const [text, want] of [['sin(3x)', ['trig', 'chain']], ['x*sin(x)', ['product', 'trig']], ['x^3', ['power']], ['5', []],
  ['1/x', ['quotient']], ['(2x+1)^4', ['power', 'chain']], ['e^x', ['exp']], ['e^(2x)', ['exp', 'chain']], ['ln(x)', ['log']], ['sqrt(x)', ['power']]]) {
  const got = E.compile(text).rules;
  check(`rules of ${text}`, same(got, want), got.join(', '));
}

// 6. Number format.
check('fmt(1024)', E.fmt(1024) === '1024.000', E.fmt(1024));
check('fmt of tan(π/2) and NaN is null', E.fmt(Math.tan(Math.PI / 2)) === null && E.fmt(NaN) === null);
check('fmt has no negative zero', E.fmt(-1e-9) === '0.000', E.fmt(-1e-9));

// 7. MathML. plain() drops the tags, so the visible characters can be compared.
const ml = text => E.toMathML(E.compile(text).node);
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&#x206[12];/g, '');
const d = (text, k) => plain(E.toMathML(E.compile(text)[k]));
check('x/2 is a fraction', ml('x/2').includes('<mfrac>'), ml('x/2'));
check('ln(x) prints ln, not log', ml('ln(x)').includes('ln') && !ml('ln(x)').includes('log'));
check('log(x) prints log', plain(ml('log(x)')) === 'log(x)');
check('Greek letters', plain(ml('alpha*sin(beta*x) + pi')) === 'αsin(βx)+π', plain(ml('alpha*sin(beta*x) + pi')));
check('brackets: needed ones kept, others dropped', plain(ml('(x+1)(2x)')) === '2(x+1)x', plain(ml('(x+1)(2x)')));
check('numbers, then constants, come first in a product', d('alpha*sin(beta*x)', 'd2') === '−αβ2sin(βx)' && plain(ml('x*3*pi')) === '3πx', d('alpha*sin(beta*x)', 'd2'));
check('a minus sign inside a product comes to the front', plain(ml('x^2*-3')) === '−3x2' && !d('cot(x/2)', 'd1').includes('(−1)'), plain(ml('x^2*-3')) + ', ' + d('cot(x/2)', 'd1'));
check('other factors keep the order typed', plain(ml('x*sin(x)*e^x')) === 'xsin(x)ex');
check('x - (x - 1) keeps its brackets', plain(ml('x-(x-1)')) === 'x−(x−1)', plain(ml('x-(x-1)')));
check('(-x)^2 differs from -x^2', plain(ml('(-x)^2')) === '(−x)2' && plain(ml('-x^2')) === '−x2');
check('sin(x)^2 prints as sin²(x)', ml('sin(x)^2').includes('<msup><mi>sin</mi><mn>2</mn></msup>'), ml('sin(x)^2'));
check('a/b/c is one fraction', (ml('1/x/2').match(/<mfrac>/g) || []).length === 1, ml('1/x/2'));
check('2*3 has a dot', plain(ml('2*3')) === '2·3');
check('2*3^x has a dot, so it is not read as 23^x', plain(ml('2*3^x')) === '2·3x', plain(ml('2*3^x')));
check('decimals are rounded to 4 places', plain(ml('0.123456x')) === '0.1235x', plain(ml('0.123456x')));
check("derivative of tan(2x) is readable", d('tan(2x)', 'd1') === '2sec2(2x)', d('tan(2x)', 'd1'));
check("abs(x) derivative has no function names", !/abs|sign/.test(d('abs(x)', 'd1')), d('abs(x)', 'd1'));
for (const text of ['x(x+1)^2', 'tan(2x)', 'e^(2x)', 'x^x', 'log(x)', 'cosec(x)', 'alpha*sin(beta*x)', 'sin(x)/x', 'abs(x)', 'sqrt(x)', '0.1x^2', 'x*sin(x)', 'cot(x)', 'sec(x)', '(2x+1)^4', 'cos(x)', '3^x']) {
  const c = E.compile(text), s = [c.node, c.d1, c.d2].map(E.toMathML);
  const balanced = s.every(m => (m.match(/<[a-z]/g) || []).length === (m.match(/<\//g) || []).length);
  check(`MathML of ${text} is balanced, with no NaN or undefined`, balanced && !/NaN|undefined|null/.test(s.join('')), s.map(plain).join('  |  '));
}

// 8. Nested and joined names are read one by one.
check('ln(ln(x)), log(log(x)) and 2xln(x)', near(at('ln(ln(x))', 5)[0], Math.log(Math.log(5))) && near(at('log(log(x))', 50)[0], Math.log10(Math.log10(50))) && near(at('2xln(x)', 5)[0], 10 * Math.log(5)));
// Safari before 16.4 cannot read a file with a lookbehind in it, and one unreadable file puts the library notice on every page.
check('no lookbehind in the engine', !/\(\?<[!=]/.test(fs.readFileSync(path.join(root, 'js/derivative-engine.js'), 'utf8')));

console.log(fails ? `${fails} check(s) failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
