/* Revolve-3D · Derivative Lab maths: reads a typed function with math.js, differentiates it twice, evaluates all
   three, and prints them as MathML. No page access, so it can be tested in Node. */
(function (RV) {
  'use strict';

  const math = window.math;
  const SYMBOLS = ['x', 'e', 'pi', 'alpha', 'beta'];
  const TRIG = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];
  const FUNCS = [...TRIG, 'sqrt', 'log', 'log10', 'exp', 'abs'];
  const OPS = ['add', 'subtract', 'multiply', 'divide', 'pow', 'unaryMinus', 'unaryPlus'];

  // ---- Reading ----

  // What students type → what math.js expects. The order matters.
  // Names are matched as whole runs of letters rather than with a lookbehind, which Safari before 16.4 cannot read.
  function normalise(text) {
    return String(text).trim().toLowerCase()
      .replace(/^(y|f\s*\(\s*x\s*\))\s*=\s*/, '')
      .replace(/α/g, ' alpha ').replace(/β/g, ' beta ').replace(/π/g, ' pi ')
      .replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
      .replace(/√\(/g, 'sqrt(').replace(/cosec/g, 'csc')
      .replace(/[a-z]+(?=\()/g, w => w.replace(/^x(?=(?:sin|cos|tan|cot|sec|csc|sqrt|ln|log|exp|abs)$)/, 'x*'))
      // Students' log is base 10, and math.js calls ln "log".
      .replace(/[a-z]+(?=\()/g, w => (w === 'log' ? 'log10' : w === 'ln' ? 'log' : w))
      .replace(/[a-z]+(?=\s*\()/g, w => (SYMBOLS.includes(w) ? w + '*' : w));
  }

  function allowed(n) {
    if (n.isParenthesisNode) return allowed(n.content);
    if (n.isConstantNode) return typeof n.value === 'number';
    if (n.isSymbolNode) return SYMBOLS.includes(n.name);
    if (n.isOperatorNode) return OPS.includes(n.fn) && n.args.every(allowed);
    if (n.isFunctionNode) return !!n.fn.isSymbolNode && FUNCS.includes(n.fn.name) && n.args.length === 1 && allowed(n.args[0]);
    return false;
  }

  function differentiate(node) {
    const d = math.derivative(node, 'x');
    try { return math.simplify(d); } catch (e) { return d; }
  }

  const bare = n => (n.isParenthesisNode ? bare(n.content) : n);
  const uses = (n, name) => n.filter(k => k.isSymbolNode && k.name === name).length > 0;
  const hasX = n => uses(n, 'x');
  const isX = n => { const b = bare(n); return !!b.isSymbolNode && b.name === 'x'; };

  // The first two different rules a student needs, from the outside in.
  function rulesOf(root) {
    const out = [];
    const add = r => { if (!out.includes(r)) out.push(r); };
    const visit = node => {
      const n = bare(node);
      if (!hasX(n)) return;
      if (n.isOperatorNode) {
        const [a, b] = n.args;
        if (n.fn === 'multiply' && hasX(a) && hasX(b)) add('product');
        if (n.fn === 'divide' && hasX(b)) add('quotient');
        if (n.fn === 'pow') {
          const inner = hasX(b) ? b : a;
          add(hasX(b) ? 'exp' : 'power');
          if (!isX(inner)) add('chain');
        }
      } else if (n.isFunctionNode) {
        const f = n.fn.name;
        if (TRIG.includes(f)) add('trig');
        else if (f === 'exp') add('exp');
        else if (f === 'log' || f === 'log10') add('log');
        else if (f === 'sqrt') add('power');
        if (!isX(n.args[0])) add('chain');
      }
      (n.args || []).forEach(visit);
    };
    visit(root);
    return out.slice(0, 2);
  }

  function compile(text) {
    if (!String(text).trim()) return { ok: false, err: 'empty' };
    try {
      const node = math.parse(normalise(text));
      if (!allowed(node)) return { ok: false, err: 'parse' };
      const d1 = differentiate(node);
      const d2 = differentiate(d1);
      return { ok: true, node, d1, d2, params: ['alpha', 'beta'].filter(p => uses(node, p)), rules: rulesOf(node) };
    } catch (e) {
      return { ok: false, err: 'parse' };
    }
  }

  // ---- Evaluating ----

  // math.js gives Complex values for √ and ln of negatives; only finite real numbers count here.
  // A derivative is undefined wherever the function it came from is: 1/x has a value at −1, but ln(−1) has no slope.
  function evaluators(compiled, params) {
    const fn = node => {
      const code = node.compile();
      return x => {
        let v;
        try { v = code.evaluate({ x, alpha: params.alpha, beta: params.beta }); } catch (e) { return NaN; }
        return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
      };
    };
    const f = fn(compiled.node), g1 = fn(compiled.d1), g2 = fn(compiled.d2);
    const d1 = x => (Number.isNaN(f(x)) ? NaN : g1(x));
    const d2 = x => (Number.isNaN(d1(x)) ? NaN : g2(x));
    return { f, d1, d2 };
  }

  function fmt(v) {
    if (!Number.isFinite(v) || Math.abs(v) > 1e6) return null;
    const s = v.toFixed(3);
    return s === '-0.000' ? '0.000' : s;
  }

  // ---- MathML ----

  const ADD = 1, NEG = 2, MUL = 3, POW = 4, ATOM = 5;   // how tightly each kind of term binds
  const GREEK = { pi: 'π', alpha: 'α', beta: 'β' };
  const NAMES = { log: 'ln', log10: 'log' };
  const TIMES = '<mo>&#x2062;</mo>', DOT = '<mo>·</mo>', APPLY = '<mo>&#x2061;</mo>', MINUS = '<mo>−</mo>';
  const row = s => `<mrow>${s}</mrow>`;
  const bracket = s => row(`<mo>(</mo>${s}<mo>)</mo>`);
  const op = (sym, fn, ...args) => new math.OperatorNode(sym, fn, args);

  function number(v) {
    const r = Number(v.toFixed(4));
    const s = String(r === 0 && v !== 0 ? Number(v.toPrecision(4)) : r);
    const [m, e] = s.split('e');
    if (e === undefined) return { s: `<mn>${s}</mn>`, p: ATOM, digit: true };
    const ten = `<msup><mn>10</mn><mn>${e.replace('+', '').replace('-', '−')}</mn></msup>`;
    return { s: `<mn>${m}</mn><mo>×</mo>${ten}`, p: MUL, digit: true };
  }

  // The positive part of a negative term, or null. −3x, x·(−3) and −3/x all count as negative.
  function negated(node) {
    const n = bare(node);
    if (n.isConstantNode) return n.value < 0 ? new math.ConstantNode(-n.value) : null;
    if (!n.isOperatorNode) return null;
    if (n.fn === 'unaryMinus') return n.args[0];
    if (n.fn === 'multiply' || n.fn === 'divide') {
      const [a, b] = n.args, first = negated(a);
      if (first) return op(n.op, n.fn, first, b);
      const second = n.fn === 'multiply' && negated(b);
      return second ? op(n.op, n.fn, a, second) : null;
    }
    return null;
  }

  const isOne = n => { const b = bare(n); return !!b.isConstantNode && b.value === 1; };
  const isCall = n => !!n.isFunctionNode && !['sqrt', 'abs', 'exp'].includes(n.fn.name);
  const name = n => `<mi>${NAMES[n.fn.name] || n.fn.name}</mi>`;

  function factors(node) {
    const n = bare(node);
    return n.isOperatorNode && n.fn === 'multiply' ? n.args.flatMap(factors) : [n];
  }

  // a/b/c → one fraction a/(bc).
  function fraction(node) {
    let top = bare(node);
    const below = [];
    while (top.isOperatorNode && top.fn === 'divide') {
      below.unshift(top.args[1]);
      top = bare(top.args[0]);
    }
    return { top, bottom: below.reduce((a, b) => op('*', 'multiply', a, b)) };
  }

  // Order in a product: numbers, then constants (π, e, α, β), then everything with x, in the order given.
  function rank(n) {
    if (hasX(n)) return 9;
    const i = ['pi', 'e', 'alpha', 'beta'].findIndex(s => uses(n, s));
    return i + 1;
  }

  function product(node) {
    const all = factors(node);
    const list = all.filter(n => !isOne(n)).sort((a, b) => rank(a) - rank(b));
    if (!list.length) return print(all[0]);
    if (list.length === 1) return print(list[0]);
    let s = '', digit = false;
    list.forEach((n, i) => {
      const t = print(n);
      const wrap = t.p < MUL;
      const startsDigit = t.digit && !wrap;
      if (i === 0) digit = startsDigit;
      else {
        // A dot before anything that starts with a digit: 2·3ˣ must not read as 23ˣ.
        s += startsDigit ? DOT : TIMES;
        if (t.call && !startsDigit) s += '<mspace width="0.17em"></mspace>';
      }
      s += wrap ? bracket(t.s) : t.s;
    });
    return { s, p: MUL, digit };
  }

  function power(base, exponent) {
    const b = bare(base), e = bare(exponent), up = row(print(e).s);
    // sin(x)^2 → sin²(x). Other powers keep the bracket: sin⁻¹(x) would mean arcsin.
    if (isCall(b) && e.isConstantNode && Number.isInteger(e.value) && e.value > 1) {
      return { s: `<msup>${name(b)}${print(e).s}</msup>${APPLY}${bracket(print(b.args[0]).s)}`, p: POW, call: true };
    }
    const t = print(b);
    return { s: `<msup>${row(t.p < ATOM ? bracket(t.s) : t.s)}${up}</msup>`, p: POW, digit: t.digit && t.p === ATOM };
  }

  // Returns the markup, how tightly it binds, and what it starts with.
  function print(node) {
    const n = bare(node);
    if (n.isSymbolNode) return { s: `<mi>${GREEK[n.name] || n.name}</mi>`, p: ATOM };
    const pos = negated(n);
    if (pos) {
      const t = print(pos);
      return { s: MINUS + (t.p < MUL ? bracket(t.s) : t.s), p: NEG };
    }
    if (n.isConstantNode) return number(n.value);
    if (n.isFunctionNode) {
      const arg = print(n.args[0]).s;
      if (n.fn.name === 'sqrt') return { s: `<msqrt>${arg}</msqrt>`, p: ATOM };
      if (n.fn.name === 'abs') return { s: row(`<mo>|</mo>${arg}<mo>|</mo>`), p: ATOM };
      if (n.fn.name === 'exp') return { s: `<msup><mi>e</mi>${row(arg)}</msup>`, p: POW };
      return { s: name(n) + APPLY + bracket(arg), p: POW, call: true };
    }
    const [a, b] = n.args;
    if (n.fn === 'unaryPlus') return print(a);
    if (n.fn === 'pow') return power(a, b);
    if (n.fn === 'multiply') return product(n);
    if (n.fn === 'divide') {
      const { top, bottom } = fraction(n);
      const numeric = !!top.isConstantNode && !!bare(bottom).isConstantNode;
      return { s: `<mfrac>${row(print(top).s)}${row(print(bottom).s)}</mfrac>`, p: MUL, digit: numeric };
    }
    // Sums: a + (−b) prints as a − b, and a − (−b) as a + b.
    const left = print(a), neg = negated(b), right = print(neg || b);
    const minus = (n.fn === 'subtract') !== !!neg;
    return { s: left.s + (minus ? MINUS : '<mo>+</mo>') + (minus && right.p === ADD ? bracket(right.s) : right.s), p: ADD };
  }

  const toMathML = node => row(print(node).s);

  RV.derivEngine = { compile, evaluators, toMathML, fmt };
})(window.RV = window.RV || {});
