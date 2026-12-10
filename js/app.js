/* Revolve-3D · app shell: hash routing, language and theme switches, library checks and module start-up. */
(function (RV) {
  'use strict';

  const I = RV.i18n, $ = id => document.getElementById(id);
  // Module names are the ids of the leaf sections (a page, or a sub-page of Volume or Area).
  const MODULES = {
    formulas: RV.formulas, practice: RV.practice, simulator: RV.simulator, quiz: RV.quiz,
    'area-simulator': RV.areaSimulator, 'area-practice': RV.areaPractice, 'area-quiz': RV.areaQuiz,
    derivative: RV.derivative, 'volume-lab': RV.volumeLab, 'area-lab': RV.areaLab
  };
  const TITLE = { en: 'Revolve-3D · Solids of Revolution', bm: 'Revolve-3D · Pepejal Kisaran' };
  const THEME_KEY = 'revolve3d.theme';
  const started = {};          // module name -> true (ok), false (failed to start)
  let current = null;          // the leaf section being shown
  let bannerKey = null;        // which notice is showing (re-translated on language change)

  // '#volume/quiz' and '#area/practice' pick a sub-page. Old links such as '#quiz' open the Volume page.
  function routeFromHash() {
    const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
    if (['formulas', 'derivative', 'volume-lab', 'area-lab'].includes(a)) return { page: a, leaf: a };
    if (a === 'area') return { page: a, leaf: b === 'simulator' ? 'area-simulator' : 'area-' + (b === 'quiz' ? 'quiz' : 'practice') };
    if (a === 'volume') return { page: a, leaf: ['simulator', 'quiz'].includes(b) ? b : 'practice' };
    if (['practice', 'simulator', 'quiz'].includes(a)) return { page: 'volume', leaf: a };
    return { page: 'home', leaf: 'home' };
  }

  function showBanner(key) {
    bannerKey = key;
    const el = $('lib-error');
    el.hidden = !key;
    el.textContent = key ? I.t(key) : '';
  }

  function webglAvailable() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  // One failing module must not stop the others.
  function start(name, fn) {
    try {
      fn();
      started[name] = true;
    } catch (err) {
      started[name] = false;
      console.error(`[Revolve-3D] ${name} did not start:`, err);
    }
  }

  function callIfReady(name, method) {
    if (started[name] && MODULES[name] && MODULES[name][method]) {
      try { MODULES[name][method](); } catch (err) { console.error(`[Revolve-3D] ${name}.${method} failed:`, err); }
    }
  }

  function go(route, opts) {
    current = route.leaf;
    document.querySelectorAll('[data-page]').forEach(sec => { sec.hidden = sec.id !== route.page; });
    document.querySelectorAll('[data-sub]').forEach(sec => { sec.hidden = sec.id !== route.leaf; });
    document.querySelectorAll('[data-route]').forEach(a => {
      if (a.dataset.route === route.page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-sub-link]').forEach(a => {
      if (a.dataset.subLink === route.leaf) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    callIfReady(route.leaf, 'show');
    document.title = TITLE[I.lang];
    if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
    if (!opts || opts.focus !== false) {
      const h1 = document.querySelector(`#${route.leaf} h1`);
      if (h1) h1.focus({ preventScroll: true });
    }
  }

  // ---- Theme: light by default; the Theme button switches and remembers the choice ----

  function systemDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function effectiveTheme() {
    const set = document.documentElement.dataset.theme;
    if (set === 'light' || set === 'dark') return set;
    return systemDark() ? 'dark' : 'light';
  }

  function loadTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
    } catch (e) { /* storage blocked: keep the system setting */ }
  }

  // The 2D views read their colours when they draw, so they are repainted after a switch.
  function repaint() {
    callIfReady('formulas', 'redraw');
    callIfReady('simulator', 'refresh');
    callIfReady('practice', 'refresh');
    callIfReady('area-simulator', 'refresh');
    callIfReady('area-practice', 'refresh');
    callIfReady('derivative', 'refresh');
    callIfReady('volume-lab', 'refresh');
    callIfReady('area-lab', 'refresh');
  }

  function toggleTheme() {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* not remembered */ }
    repaint();
  }

  function boot() {
    loadTheme();
    I.apply();

    const libsOK = typeof window.math !== 'undefined' && typeof window.THREE !== 'undefined';
    start('formulas', () => RV.formulas.init());
    start('practice', () => RV.practice.init());
    start('simulator', () => RV.simulator.init());
    start('quiz', () => RV.quiz.init());
    start('area-simulator', () => RV.areaSimulator.init());
    start('area-practice', () => RV.areaPractice.init());
    start('area-quiz', () => RV.areaQuiz.init());
    start('derivative', () => RV.derivative.init());
    start('volume-lab', () => RV.volumeLab.init());
    start('area-lab', () => RV.areaLab.init());

    if (!libsOK || Object.values(started).includes(false)) showBanner('lib.error');
    else if (!webglAvailable()) showBanner('webgl.error');
    else showBanner(null);

    document.querySelectorAll('[data-lang]').forEach(b => {
      b.addEventListener('click', () => I.setLang(b.dataset.lang));
    });

    const themeBtn = $('theme-btn');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    I.onChange(() => {
      ['formulas', 'simulator', 'practice', 'quiz', 'area-simulator', 'area-practice', 'area-quiz', 'derivative', 'volume-lab', 'area-lab'].forEach(name => callIfReady(name, 'render'));
      if (bannerKey) showBanner(bannerKey);
      document.title = TITLE[I.lang];
    });

    window.addEventListener('hashchange', () => go(routeFromHash()));

    // Anchored jumps land below the sticky header, whose height changes with the nav wrap.
    const hdr = document.querySelector('.site-header');
    if (hdr && window.ResizeObserver) new ResizeObserver(() => { document.documentElement.style.scrollPaddingTop = hdr.offsetHeight + 16 + 'px'; }).observe(hdr);

    let timer = null;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (current === 'formulas') callIfReady('formulas', 'redraw');
        if (current === 'simulator' || current === 'area-simulator') callIfReady(current, 'refresh');
        if (current === 'practice' || current === 'area-practice') callIfReady(current, 'refresh');
        if (['derivative', 'volume-lab', 'area-lab'].includes(current)) callIfReady(current, 'refresh');
      }, 150);
    });

    go(routeFromHash(), { focus: false, scroll: false });
  }

  RV.app = { go, routeFromHash };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.RV = window.RV || {});
