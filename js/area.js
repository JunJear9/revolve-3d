/* Revolve-3D · Area pages: practice and quiz for the area between curves. No 3D and no π. */
(function (RV) {
  'use strict';

  const E = RV.engine, P = RV.problems, I = RV.i18n, T = (k, v) => I.t(k, v), h = RV.dom.h;
  const $ = id => document.getElementById(id);
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => P.shuffle(a);
  const disp = s => P.disp(s);
  const num = n => P.num(n);

  // Area needs no π, so the problem with the semicircle (which gives π) is left out.
  const AREA_PROBLEMS = P.PROBLEMS.filter(b => !/sqrt/.test(b.f + b.g));
  const STEPS = ['var', 'top', 'limits', 'integrand', 'area'];
  const TITLE = { var: 'pr.step.var.title', top: 'ar.step.top.title', limits: 'pr.step.limits.title', integrand: 'pr.step.integrand.title', area: 'ar.step.area.title' };
  const QUESTION = { var: 'pr.step.var.q', top: 'ar.step.top.q', limits: 'pr.step.limits.q', integrand: 'ar.step.integrand.q', area: 'ar.step.area.q' };
  const HINT = { var: 'ar.step.var.hint', top: 'ar.step.top.hint', limits: 'pr.step.limits.hint', integrand: 'ar.step.integrand.hint', area: 'ar.step.area.hint' };
  const ANSWER = { var: p => p.ax, top: p => (p.topF ? 'F' : 'G'), integrand: () => 'ok' };

  // Adds the upper and lower boundary, and the exact area (upper minus lower), to a problem.
  function make(base) {
    const p = P.make(base), s = p.spec, m = (s.a + s.b) / 2;
    const topF = !s.hasG || s.fn(m) >= s.gn(m);
    const top = topF ? s.fn : s.gn, bot = topF ? s.gn : s.fn;
    return {
      ...p, topF,
      tops: topF ? p.f : p.g,
      bots: topF ? (p.hasG ? p.g : '0') : p.f,
      A: E.simpson(t => top(t) - bot(t), s.a, s.b)
    };
  }

  const edges = p => ({ t: disp(p.tops), b: disp(p.bots) });
  const statement = p => T(p.hasG ? 'ar.stmtBetween' : 'ar.stmtAxis',
    { w: p.w, v: p.ax, a: num(p.a), b: num(p.b), F: disp(p.f), G: p.hasG ? disp(p.g) : '' });

  // Options for a choice step. Keys are stable; labels are computed at call time.
  function options(p, step) {
    const { t, b } = edges(p);
    switch (step) {
      case 'var':
        return [{ k: 'x', label: 'dx' }, { k: 'y', label: 'dy' }];
      case 'top':
        return [
          { k: 'F', label: `${p.w} = ${disp(p.f)}` },
          { k: 'G', label: p.hasG ? `${p.w} = ${disp(p.g)}` : T('pr.axisLabel', { v: p.ax, w: p.w }) }
        ];
      case 'integrand':
        return p.hasG
          ? [{ k: 'ok', label: `(${t}) − (${b})` }, { k: 'd1', label: `(${b}) − (${t})` },
            { k: 'd2', label: `(${t})² − (${b})²` }, { k: 'd3', label: `(${t}) + (${b})` }]
          : [{ k: 'ok', label: t }, { k: 'd1', label: `(${t})²` }, { k: 'd2', label: `−${t}` }, { k: 'd3', label: `2(${t})` }];
      default:
        return [];
    }
  }

  function answerText(p, step) {
    if (step === 'limits') return T('pr.range', { a: num(p.a), b: num(p.b) });
    if (step === 'area') return E.fmt(p.A);
    return options(p, step).find(o => o.k === ANSWER[step](p)).label;
  }

  function explain(p, step) {
    const { t, b } = edges(p);
    switch (step) {
      case 'var': return T('ar.step.var.exp', { v: p.ax });
      case 'top': return T('ar.step.top.exp', { top: answerText(p, 'top') });
      case 'limits': return T('pr.step.limits.exp', { a: num(p.a), b: num(p.b) });
      case 'integrand': return T('ar.step.integrand.exp', { v: p.ax, top: t, bottom: b, ans: answerText(p, 'integrand') });
      case 'area': return T('ar.step.area.exp', { A: E.fmt(p.A), approx: p.A.toFixed(3), unit: T('ar.unit') });
      default: return '';
    }
  }

  // ---- Practice: five checked steps, 2D only ----

  let cur = null;          // current problem state
  let count = 0;           // problems started this session
  let last = -1;           // index of the previous problem (avoid immediate repeats)
  let canvas2 = null;

  function newProblem() {
    const n = AREA_PROBLEMS.length;
    let i;
    do { i = rnd(n); } while (n > 1 && i === last);
    last = i;
    count++;
    const p = make(AREA_PROBLEMS[i]);
    const keys = {};
    ['var', 'top', 'integrand'].forEach(s => { keys[s] = shuffle(options(p, s).map(o => o.k)); });
    cur = { p, step: 0, wrong: 0, sel: null, vals: {}, done: [], solved: false, msg: null, keys };
    render();
  }

  function say(cls, keys) {
    cur.msg = { cls, keys };
    render();
    const fb = $('ar-fb');
    if (fb) fb.focus({ preventScroll: true });
  }

  function advance(step, msg, revealed) {
    cur.done.push({ step, revealed });
    cur.step++;
    cur.wrong = 0;
    cur.sel = null;
    cur.vals = {};
    cur.msg = msg;
    if (cur.step >= STEPS.length) cur.solved = true;
    render();
  }

  function check() {
    const p = cur.p, step = STEPS[cur.step];
    let ok = false;

    if (step === 'limits') {
      const a = E.parseAnswer(cur.vals.from), b = E.parseAnswer(cur.vals.to);
      if (a === null || b === null) return say('warn', ['pr.badNumber']);
      ok = Math.abs(Math.min(a, b) - p.a) < 1e-9 && Math.abs(Math.max(a, b) - p.b) < 1e-9;
    } else if (step === 'area') {
      const ans = E.parseAnswer(cur.vals.area);
      if (ans === null) return say('warn', ['pr.badNumber']);
      ok = Math.abs(ans - p.A) <= 1e-3 * Math.max(1, Math.abs(p.A));
    } else {
      if (!cur.sel) return say('warn', ['pr.pickOne']);
      ok = cur.sel === ANSWER[step](p);
    }

    if (ok) return advance(step, { cls: 'ok', keys: ['pr.correct'] }, false);
    cur.wrong++;
    return say('warn', ['pr.wrong', HINT[step]]);
  }

  function reveal() {
    const step = STEPS[cur.step];
    advance(step, { cls: 'hint', keys: ['pr.answerIs'], vars: { ans: answerText(cur.p, step) } }, true);
  }

  function feedbackNode() {
    const m = cur.msg;
    if (!m) return null;
    const lines = m.keys.map((k, i) => h('p', { class: i === 0 ? 'fb-main' : 'fb-hint' },
      k.endsWith('.hint') ? T('pr.hint', { hint: T(k) }) : T(k, m.vars)));
    return h('div', { class: `feedback ${m.cls}`, id: 'ar-fb', tabindex: '-1', role: 'status', 'aria-live': 'polite' }, lines);
  }

  function choiceInputs(p, step) {
    const all = options(p, step);
    return h('div', { class: 'choices' }, cur.keys[step].map(k => h('label', { class: 'choice' },
      h('input', { type: 'radio', name: `ar-${step}`, value: k, checked: cur.sel === k, onchange: () => { cur.sel = k; } }),
      h('span', {}, all.find(o => o.k === k).label))));
  }

  function limitInputs() {
    return h('div', { class: 'limits' },
      h('label', {}, h('span', {}, T('pr.limit.from')),
        h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: cur.vals.from || '',
          oninput: e => { cur.vals.from = e.target.value; } })),
      h('label', {}, h('span', {}, T('pr.limit.to')),
        h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: cur.vals.to || '',
          oninput: e => { cur.vals.to = e.target.value; } })));
  }

  function areaInput() {
    return h('label', { class: 'volume' }, h('span', {}, T('quiz.vol.answer')),
      h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: '8/3', value: cur.vals.area || '',
        oninput: e => { cur.vals.area = e.target.value; } }),
      h('span', { class: 'mut' }, T('ar.unit')));
  }

  function currentCard(step) {
    const p = cur.p;
    let body;
    if (step === 'limits') body = h('div', {}, h('p', { class: 'q' }, T(QUESTION.limits)), limitInputs());
    else if (step === 'area') body = h('div', {}, h('p', { class: 'q' }, T(QUESTION.area)), areaInput());
    else body = h('fieldset', { class: 'choice-set' },
      h('legend', { class: 'q' }, T(QUESTION[step], { v: p.ax })), choiceInputs(p, step));

    return h('div', { class: 'card-step' },
      h('h3', {}, T(TITLE[step])),
      body,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', type: 'button', onclick: check }, T('pr.check')),
        cur.wrong >= 2 ? h('button', { class: 'btn alt', type: 'button', onclick: reveal }, T('pr.showAnswer')) : null),
      feedbackNode());
  }

  function stepItem(i) {
    const step = STEPS[i];
    const dot = (txt, cls) => h('span', { class: `dot ${cls || ''}`, 'aria-hidden': 'true' }, txt);

    if (i < cur.step) {
      const d = cur.done[i];
      return h('li', { class: 'step done' }, dot('✓'),
        h('div', { class: 'grow' },
          h('strong', {}, T(TITLE[step])),
          h('span', { class: 'exp' }, (d.revealed ? T('pr.revealed') + ' ' : '') + explain(cur.p, step))));
    }
    if (i === cur.step && !cur.solved) {
      return h('li', { class: 'step current' }, dot(String(i + 1), 'on'), h('div', { class: 'grow' }, currentCard(step)));
    }
    return h('li', { class: 'step locked' }, dot(String(i + 1)), h('div', { class: 'grow' }, h('strong', {}, T(TITLE[step]))));
  }

  function solvedPanel() {
    const p = cur.p, { t, b } = edges(p);
    const eq = `A = ∫<span class="il"><i>${num(p.b)}</i><i>${num(p.a)}</i></span> (${t} − ${b}) d${p.ax} = ${E.fmt(p.A)} ≈ ${p.A.toFixed(3)} ${T('ar.unit')}`;
    return h('div', { class: 'solved-panel' },
      h('p', { class: 'ok solved' }, T('ar.solved')),
      h('div', { class: 'working', html: `<div class="lab">${T(TITLE.area)}</div><div class="eq box">${eq}</div>` }),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', onclick: newProblem }, T('pr.nextProblem'))));
  }

  function drawRegion() {
    if (cur) RV.viewer.drawRegion(canvas2, cur.p.spec, {});
  }

  function render() {
    const main = $('ar-main');
    if (!cur) {
      main.replaceChildren(h('p', { class: 'mut' }, T('pr.start')));
      return;
    }
    main.replaceChildren(
      h('p', { class: 'eyebrow' }, T('ar.problem', { n: count })),
      h('p', { class: 'statement' }, statement(cur.p)),
      h('ol', { class: 'steps' }, STEPS.map((s, i) => stepItem(i))),
      ...(cur.solved ? [solvedPanel()] : [])
    );
    drawRegion();
  }

  function init() {
    canvas2 = $('ar-2d');
    $('ar-new').addEventListener('click', newProblem);
    newProblem();
  }

  RV.areaPractice = { init, show: render, refresh: drawRegion, render };

  // ---- Quiz: part 1 is the setup (multiple choice), part 2 is the number ----

  // Random polynomial areas (f, g as coefficient lists; g = [0] means the x- or y-axis).
  const AREA_GENERATORS = [
    () => ({ f: [0, 0, 1], g: [0], a: 0, b: 1 + rnd(3), ax: 'x' }),
    () => ({ f: [1 + rnd(3), 1], g: [0], a: 0, b: 1 + rnd(2), ax: 'x' }),
    () => { const m = 2 + rnd(2); return { f: [0, m], g: [0, 0, 1], a: 0, b: m, ax: 'x' }; },
    () => ({ f: [4], g: [0, 0, 1], a: 0, b: 1 + rnd(2), ax: 'x' }),
    () => ({ f: [0, 0, 1], g: [0], a: 0, b: 1 + rnd(2), ax: 'y' }),
    () => ({ f: [0, 1], g: [0, 0, 1], a: 0, b: 1, ax: 'y' })
  ];

  let part = 0, qs = [], qi = 0, score = 0, finished = false;

  function setupQuestion(p, type) {
    const keys = { top: ['F', 'G'], integrand: ['ok', 'd1', 'd2', 'd3'], limits: ['ok', 'd0', 'd1', 'd2'] }[type];
    return { kind: 'mc', p, type, keys: shuffle(keys), lim: type === 'limits' ? P.limitDistractors(p) : null, missed: false, answered: false, dis: new Set() };
  }

  // Limits are asked only for two curves, as in the volume quiz: a line on the axis already gives them.
  function buildSetup() {
    const combos = [];
    AREA_PROBLEMS.forEach(base => {
      const p = make(base);
      ['top', 'integrand'].forEach(t => combos.push([p, t]));
      if (p.hasG) combos.push([p, 'limits']);
    });
    return shuffle(combos).slice(0, 5).map(([p, t]) => setupQuestion(p, t));
  }

  function polyQuestion() {
    const q = AREA_GENERATORS[rnd(AREA_GENERATORS.length)]();
    const isG = !(q.g.length === 1 && q.g[0] === 0);
    const F = E.pint(E.psub(q.f, q.g));
    const C = E.pev(F, q.b) - E.pev(F, q.a);
    return { kind: 'num', ...q, isG, C, typed: '', missed: false, solved: false, showSol: false };
  }

  function mcView(q) {
    const p = q.p;
    const withStem = (k, vars) => `${statement(p)} ${T(k, vars)}`;
    if (q.type === 'top') {
      const all = options(p, 'top');
      return {
        stem: withStem('arq.s.top'),
        opts: q.keys.map(k => ({ key: k, ok: k === ANSWER.top(p), label: all.find(o => o.k === k).label })),
        explain: T('arq.e.top')
      };
    }
    if (q.type === 'integrand') {
      const all = options(p, 'integrand');
      return {
        stem: withStem('arq.s.integrand', { v: p.ax }),
        opts: q.keys.map(k => ({ key: k, ok: k === 'ok', label: all.find(o => o.k === k).label })),
        explain: T('arq.e.integrand')
      };
    }
    const pairs = { ok: [p.a, p.b] };
    q.lim.forEach((pair, i) => { pairs[`d${i}`] = pair; });
    return {
      stem: withStem('quiz.s2.limits'),
      opts: q.keys.filter(k => pairs[k]).map(k => ({
        key: k, ok: k === 'ok',
        label: T('pr.range', { a: num(pairs[k][0]), b: num(pairs[k][1]) })
      })),
      explain: T('quiz.s2.e.limits')
    };
  }

  function answerMC(q, key) {
    if (q.answered) return;
    const opt = mcView(q).opts.find(o => o.key === key);
    if (!opt) return;
    if (opt.ok) {
      if (!q.missed) score++;
      q.answered = true;
      q.feedback = 'ok';
    } else {
      q.missed = true;
      q.dis.add(key);
      q.feedback = 'wrong';
    }
    renderQuiz();
  }

  function numStatement(q) {
    const v = q.ax, w = v === 'x' ? 'y' : 'x';
    return T(q.isG ? 'arq.stmtLimits' : 'ar.stmtAxis',
      { w, v, F: E.polyStr(q.f, v), G: q.isG ? E.polyStr(q.g, v) : '', a: q.a, b: q.b });
  }

  function checkNum(q) {
    const ans = E.parseAnswer(q.typed);
    if (ans === null) {
      q.feedback = { cls: 'warn', text: T('pr.badNumber') };
      return renderQuiz();
    }
    if (Math.abs(ans - q.C) <= 1e-3 * Math.max(1, Math.abs(q.C))) {
      if (!q.missed) score++;
      q.solved = true;
      q.feedback = { cls: 'ok', text: T('arq.gotIt', { A: E.fmt(q.C) }) };
      return renderQuiz();
    }
    q.missed = true;
    q.feedback = { cls: 'warn', text: T('arq.wrong') };
    renderQuiz();
  }

  function nextButton() {
    return h('button', { class: 'btn', type: 'button', onclick: () => { qi++; renderQuiz(); } }, T('quiz.next'));
  }

  function mcBody(q) {
    const v = mcView(q);
    const fbOk = q.feedback === 'ok';
    const fb = fbOk
      ? h('div', { class: 'feedback ok', role: 'status', 'aria-live': 'polite' }, h('p', {}, T('quiz.correct') + ' ' + v.explain))
      : q.feedback === 'wrong'
        ? h('div', { class: 'feedback warn', role: 'status', 'aria-live': 'polite' }, T('quiz.wrongMC'))
        : null;
    return h('div', {},
      h('p', { class: 'q' }, v.stem),
      h('div', { class: 'choices' }, v.opts.map(o => h('button', {
        class: 'opt', type: 'button', disabled: q.dis.has(o.key) || fbOk,
        onclick: () => answerMC(q, o.key)
      }, o.label))),
      fb,
      fbOk ? h('div', { class: 'btn-row' }, nextButton()) : null);
  }

  function numBody(q) {
    const fb = q.feedback
      ? h('p', { class: `feedback ${q.feedback.cls}`, role: 'status', 'aria-live': 'polite' }, q.feedback.text)
      : null;
    return h('div', {},
      h('p', { class: 'q' }, numStatement(q)),
      h('p', {}, T('arq.prompt')),
      h('label', { class: 'volume' }, h('span', {}, T('quiz.vol.answer')),
        h('input', {
          type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: '8/3', value: q.typed,
          oninput: e => { q.typed = e.target.value; },
          onkeydown: e => { if (e.key === 'Enter' && !q.solved) checkNum(q); }
        }), h('span', { class: 'mut' }, T('ar.unit'))),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', type: 'button', disabled: q.solved, onclick: () => checkNum(q) }, T('quiz.check')),
        q.missed && !q.solved ? h('button', { class: 'btn alt', type: 'button', onclick: () => { q.showSol = true; q.solved = true; renderQuiz(); } }, T('quiz.showSol')) : null,
        q.solved ? nextButton() : null),
      fb,
      q.showSol ? h('p', { class: 'mut' }, T('arq.answerIs', { A: E.fmt(q.C) })) : null);
  }

  function finishedView() {
    return h('div', {},
      h('h2', {}, T('quiz.finished')),
      h('p', { class: 'big' }, T('quiz.score', { s: score })),
      h('p', { class: 'mut' }, T('quiz.firstTry')),
      h('button', { class: 'btn', type: 'button', onclick: () => startPart(part) }, T('quiz.again')));
  }

  function renderQuiz() {
    const body = $('arq-body');
    document.querySelectorAll('[data-arpart]').forEach(b => {
      const on = Number(b.dataset.arpart) === part;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (part === 0) {
      body.replaceChildren(h('p', { class: 'mut' }, T('quiz.choose')));
      return;
    }
    if (finished || qi >= qs.length) {
      finished = true;
      body.replaceChildren(finishedView());
      return;
    }
    const q = qs[qi];
    body.replaceChildren(
      h('p', { class: 'eyebrow' }, T('quiz.counter', { n: qi + 1, s: score })),
      q.kind === 'mc' ? mcBody(q) : numBody(q)
    );
  }

  function startPart(n) {
    part = n;
    qs = n === 1 ? buildSetup() : Array.from({ length: 5 }, polyQuestion);
    qi = 0;
    score = 0;
    finished = false;
    renderQuiz();
  }

  function initQuiz() {
    document.querySelectorAll('[data-arpart]').forEach(b => {
      b.addEventListener('click', () => startPart(Number(b.dataset.arpart)));
    });
    renderQuiz();
  }

  RV.areaQuiz = { init: initQuiz, show: renderQuiz, render: renderQuiz };
})(window.RV = window.RV || {});
