import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright

results = []
def ok(label, cond, detail=''):
    results.append(check(label, cond, detail))

def html(pg, sel):
    return pg.evaluate("(s) => { const e = document.getElementById(s); return e ? e.innerHTML : ''; }", sel)

def state(pg):
    return pg.evaluate("() => RV.derivative ? RV.derivative.state() : {}")

def enter(pg, text):
    pg.fill('#dl-input', text)
    pg.press('#dl-input', 'Enter')
    pg.wait_for_timeout(150)

def preset(pg, label):
    pg.evaluate("(t) => [...document.querySelectorAll('#dl-presets button')].find(b => b.textContent === t).click()", label)
    pg.wait_for_timeout(150)

def set_range(pg, sel, v):
    pg.evaluate("([s, v]) => { const e = document.getElementById(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }", [sel, v])
    pg.wait_for_timeout(120)

with sync_playwright() as p:
    b = launch(p)
    pg = new_page(b, '#derivative', 390, 844)
    pg.set_default_timeout(3000)

    # ---- page and formulas ----
    ok('lab opens', visible(pg, 'derivative'))
    ok('opened from a link: the title is not hidden behind the header', pg.evaluate("() => document.querySelector('#derivative h1').getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom"), pg.evaluate("() => scrollY"))
    ok('nav link is the current page', pg.evaluate("() => { const a = document.querySelector('.nav a[href=\"#derivative\"]'); return !!a && a.getAttribute('aria-current') === 'page'; }"))
    ok('no page errors on load', not pg.errs, pg.errs[:3])
    ok('starts on sin(x) at pi/4', val(pg, 'dl-input') == 'sin(x)' and abs(state(pg)['x'] - 0.7854) < 1e-3, state(pg))
    ok('first derivative is MathML', '<math' in html(pg, 'dl-d1'), html(pg, 'dl-d1'))
    ok('values at pi/4', txt(pg, '#dl-fv') == '0.707' and txt(pg, '#dl-d1v') == '0.707' and txt(pg, '#dl-d2v') == '-0.707', (txt(pg, '#dl-fv'), txt(pg, '#dl-d1v'), txt(pg, '#dl-d2v')))
    ok('keypad starts closed on a phone', not visible(pg, 'dl-keys'))
    ok('no sideways scroll at 390 px', pg.evaluate("() => document.documentElement.scrollWidth <= 390"), pg.evaluate("() => document.documentElement.scrollWidth"))

    enter(pg, 'ln(x)')
    ok('ln(x): no message, derivative is a fraction', not visible(pg, 'dl-msg') and 'mfrac' in html(pg, 'dl-d1'), html(pg, 'dl-d1'))
    ok('ln(x): logarithmic rule', txt(pg, '#dl-rule') == 'Logarithmic rule', txt(pg, '#dl-rule'))
    before = html(pg, 'dl-f')
    enter(pg, 'sin x')
    ok('sin x: message shown, last good formula kept', visible(pg, 'dl-msg') and html(pg, 'dl-f') == before and state(pg)['text'] == 'ln(x)', (txt(pg, '#dl-msg'), state(pg)))
    enter(pg, '')
    ok('empty: asks for a function', 'Enter a function first' in (txt(pg, '#dl-msg') or ''), txt(pg, '#dl-msg'))

    # ---- parameters and language ----
    preset(pg, 'α·sin(βx)')
    ok('preset shows both sliders and clears the message', visible(pg, 'dl-alpha') and visible(pg, 'dl-beta') and not visible(pg, 'dl-msg'))
    set_range(pg, 'dl-alpha', 3)
    ok('alpha slider changes the value', state(pg)['params'] == {'alpha': 3, 'beta': 1.5}, state(pg)['params'])
    pg.fill('#dl-input', 'alpha*x')     # typed, not submitted
    pg.click('[data-lang="bm"]')
    pg.wait_for_timeout(200)
    ok('BM: title', txt(pg, '#derivative h1') == 'Makmal Terbitan', txt(pg, '#derivative h1'))
    ok('BM: alpha, input and drawn function are kept', val(pg, 'dl-alpha') == '3' and val(pg, 'dl-input') == 'alpha*x' and state(pg)['params']['alpha'] == 3 and 'sin' in state(pg)['text'], (val(pg, 'dl-alpha'), val(pg, 'dl-input'), state(pg)))
    ok('BM: no untranslated keys', 'dl.' not in pg.evaluate("() => document.getElementById('derivative').innerText"))
    ok('BM: no sideways scroll', pg.evaluate("() => document.documentElement.scrollWidth <= 390"))
    pg.click('[data-lang="en"]')
    pg.wait_for_timeout(150)
    preset(pg, 'α·sin(βx)')
    ok('presets are not changed by the sliders', state(pg)['params'] == {'alpha': 2, 'beta': 1.5}, state(pg)['params'])
    enter(pg, 'alpha*x')
    ok('typed alpha: only the alpha slider, from -5 to 5', visible(pg, 'dl-alpha') and not visible(pg, 'dl-beta') and pg.evaluate("() => document.getElementById('dl-alpha').min") == '-5')

    # ---- keypad ----
    click(pg, 'dl-keys-btn')
    ok('keypad opens', visible(pg, 'dl-keys'))
    ok('keypad has no y key', pg.evaluate("() => ![...document.querySelectorAll('#dl-keys button')].some(b => b.textContent === 'y')"))
    pg.fill('#dl-input', '2*')
    pg.evaluate("() => [...document.querySelectorAll('#dl-keys button')].find(b => b.textContent === 'sin').click()")
    pg.evaluate("() => [...document.querySelectorAll('#dl-keys button')].find(b => b.textContent === 'x').click()")
    ok('keys insert at the cursor and keep focus', val(pg, 'dl-input') == '2*sin(x)' and pg.evaluate("() => document.activeElement.id") == 'dl-input', val(pg, 'dl-input'))
    pg.evaluate("() => [...document.querySelectorAll('#dl-keys button')].find(b => b.textContent === 'Backspace').click()")
    ok('Backspace removes the character before the cursor', val(pg, 'dl-input') == '2*sin()', val(pg, 'dl-input'))
    pg.evaluate("() => [...document.querySelectorAll('#dl-keys button')].find(b => b.textContent === 'Clear').click()")
    ok('Clear empties the box', val(pg, 'dl-input') == '')
    ok('no page errors', not pg.errs, pg.errs[:3])
    pg.close()

    pg = new_page(b, '#derivative', 1280, 900)
    ok('keypad starts open on a wide screen', visible(pg, 'dl-keys'))
    pg.close()
    # ---- graphs ----
    pg = new_page(b, '#derivative', 1280, 900)
    pg.set_default_timeout(3000)

    def inked(names):
        """Which of these CSS colours appear as pixels on the canvas, and how many different colours it has."""
        return pg.evaluate("""(names) => {
          const c = document.getElementById('dl-canvas');
          if (!c || !c.width) return { colours: 0, found: [] };
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set();
          for (let i = 0; i < d.length; i += 4) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
          const css = getComputedStyle(document.documentElement);
          const rgb = n => { const h = css.getPropertyValue(n).trim().slice(1); return [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16)).join(','); };
          return { colours: seen.size, found: names.filter(n => seen.has(rgb(n))) };
        }""", names)

    def pixels():
        return pg.evaluate("() => { const c = document.getElementById('dl-canvas'); return c ? c.toDataURL() : ''; }")

    def middle():
        pg.evaluate("() => document.getElementById('dl-canvas').scrollIntoView({ block: 'center', behavior: 'instant' })")
        pg.wait_for_timeout(400)
        return pg.evaluate("() => { const r = document.getElementById('dl-canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")

    CURVES = ['--ac-2', '--vi', '--p2']
    ok('graph card is on the page', visible(pg, 'dl-canvas'))
    if visible(pg, 'dl-canvas'):
        r = inked(CURVES + ['--amber'])
        ok('2D split: all three curves and the tangent', r['found'] == CURVES + ['--amber'], r)
        ok('split is 560 px high', pg.evaluate("() => document.getElementById('dl-canvas').getBoundingClientRect().height") == 560)
        click(pg, 'dl-overlay')
        r = inked(CURVES)
        ok('2D overlay: all three curves', r['found'] == CURVES and state(pg)['layout'] == 'overlay', r)
        ok('overlay is 440 px high', pg.evaluate("() => document.getElementById('dl-canvas').getBoundingClientRect().height") == 440)
        click(pg, 'dl-second')
        r = inked(['--p2'])
        ok("second derivative can be hidden", r['found'] == [] and state(pg)['second'] is False, r)
        click(pg, 'dl-second')

        preset(pg, 'tan(x)')
        # The only line that is dark across most of a row is the x-axis (the grid is pale).
        axis = pg.evaluate("""() => {
          const c = document.getElementById('dl-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let best = 0;
          for (let y = 0; y < c.height; y++) {
            let dark = 0;
            for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4] < 160) dark++;
            best = Math.max(best, dark / c.width);
          }
          return best;
        }""")
        ok('tan(x): the x-axis is drawn', axis > 0.8, axis)
        ok('tan(x): asymptotes drawn', inked(['--rd'])['found'] == ['--rd'])
        enter(pg, 'tan(2x)')
        ok('typed tan(2x): no asymptote lines', inked(['--rd'])['found'] == [])
        preset(pg, 'sin(x)')

        x, y = middle()
        pg.mouse.click(x, y)
        pg.wait_for_timeout(100)
        s = state(pg)
        ok('pressing the middle moves x to about 0', abs(s['x']) < 0.3, s['x'])
        ok('value follows x', abs(float(txt(pg, '#dl-fv')) - __import__('math').sin(s['x'])) < 2e-3, txt(pg, '#dl-fv'))
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 3000, y); pg.mouse.up()
        ok('dragging past the edge stops at the end of the domain', abs(state(pg)['x'] - 6.2832) < 1e-3, state(pg)['x'])
        pg.mouse.move(x, y)
        ok('moving after release changes nothing', abs(state(pg)['x'] - 6.2832) < 1e-3)
        ok('2D leaves vertical swipes to the page', pg.evaluate("() => getComputedStyle(document.getElementById('dl-canvas')).touchAction") == 'pan-y')
        pg.evaluate("() => window.scrollTo({ top: 300, behavior: 'instant' })")
        top = pg.evaluate("() => scrollY")
        pg.mouse.move(*middle()); top = pg.evaluate("() => scrollY")
        pg.mouse.wheel(0, -200); pg.wait_for_timeout(500)
        ok('2D: the wheel scrolls the page, not the zoom', pg.evaluate("() => scrollY") < top and state(pg)['zoom'] == 1, (top, pg.evaluate("() => scrollY")))

        set_range(pg, 'dl-x', 6)
        ok('x slider', abs(state(pg)['x'] - 6) < 0.01, state(pg)['x'])
        preset(pg, 'x³ − 3x')
        ok('a new function pulls x into its domain', state(pg)['x'] == 2.8, state(pg)['x'])
        ok('quick angles: only those in the domain', pg.evaluate("() => [...document.querySelectorAll('#dl-angles button')].map(b => b.textContent)") == ['x = 0', 'x = π/4', 'x = π/2'])
        pg.evaluate("() => document.querySelector('#dl-angles button').click()")
        ok('quick angle sets x', state(pg)['x'] == 0)

        # 3D
        preset(pg, 'sin(x)')
        click(pg, 'dl-3d')
        r = inked(CURVES)
        ok('3D ribbon: all three curves', r['found'] == CURVES and state(pg)['dim'] == '3d', r)
        ok('3D takes all touch gestures', pg.evaluate("() => getComputedStyle(document.getElementById('dl-canvas')).touchAction") == 'none')
        x, y = middle()
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 80, y + 30, steps=4); pg.mouse.up()
        s = state(pg)
        ok('3D: dragging turns the view', s['yaw'] > -0.3 and s['pitch'] > 0.4, s)
        top = pg.evaluate("() => scrollY")
        pg.mouse.wheel(0, -300); pg.wait_for_timeout(300)
        ok('3D: the wheel zooms and the page stays still', abs(state(pg)['zoom'] - 1.3) < 1e-6 and pg.evaluate("() => scrollY") == top, state(pg)['zoom'])
        click(pg, 'dl-reset')
        s = state(pg)
        ok('reset view', (s['yaw'], s['pitch'], s['zoom']) == (-0.62, 0.36, 1), s)
        click(pg, 'dl-phase')
        r = inked(['--ac-2'])
        ok('3D phase path is drawn', r['found'] == ['--ac-2'] and r['colours'] > 1 and state(pg)['mode3d'] == 'phase', r)
        a = pixels()
        pg.click('#theme-btn'); pg.wait_for_timeout(150)
        ok('Theme button repaints the canvas', pixels() != a)
        pg.click('[data-lang="bm"]'); pg.wait_for_timeout(150)
        ok('language switch keeps the view', state(pg)['dim'] == '3d' and state(pg)['mode3d'] == 'phase' and inked(['--ac-2'])['found'] == ['--ac-2'])
        pg.click('[data-lang="en"]'); pg.wait_for_timeout(150)

        # Animate
        click(pg, 'dl-2d')
        pg.evaluate("() => { window.evals = 0; const e = RV.derivEngine, old = e.evaluators; e.evaluators = (...a) => { const v = old(...a); return { f: x => { window.evals++; return v.f(x); }, d1: v.d1, d2: v.d2 }; }; }")
        preset(pg, 'cos(x)')
        x0 = state(pg)['x']
        click(pg, 'dl-play')
        pg.evaluate("() => { window.evals = 0; window.frames0 = 0; (function f() { window.frames0++; requestAnimationFrame(f); })(); }")
        pg.wait_for_timeout(600)
        n = pg.evaluate("() => [window.evals, window.frames0]")
        ok('Animate moves x and the button says Pause', state(pg)['playing'] and state(pg)['x'] != x0 and txt(pg, '#dl-play') == 'Pause', state(pg))
        ok('curves are not sampled again on every frame', n[1] > 3 and n[0] < 10 * n[1], n)
        pg.click('[data-lang="bm"]'); pg.wait_for_timeout(200)
        ok('language switch does not stop the animation', state(pg)['playing'] and txt(pg, '#dl-play') == 'Jeda', txt(pg, '#dl-play'))
        pg.click('[data-lang="en"]')
        pg.evaluate("() => { location.hash = '#home'; }")
        pg.wait_for_timeout(500)
        ok('leaving the page stops the animation', state(pg)['playing'] is False)
        pg.evaluate("() => { location.hash = '#derivative'; }")
        pg.wait_for_timeout(300)
        ok('back on the page: button says Animate and the graph is there', txt(pg, '#dl-play') == 'Animate' and inked(CURVES)['found'] == CURVES)
        click(pg, 'dl-play')
        set_range(pg, 'dl-x', 1)
        ok('the x slider pauses the animation', state(pg)['playing'] is False and abs(state(pg)['x'] - 1) < 0.01, state(pg))
    ok('graphs: no page errors', not pg.errs, pg.errs[:3])
    pg.close()

    # A finger swiping up the 2D graph on a phone scrolls the page; swiping across moves x.
    cx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    pg = cx.new_page()
    pg.goto(BASE + '#derivative')
    pg.wait_for_timeout(1000)
    if visible(pg, 'dl-canvas'):
        cdp = cx.new_cdp_session(pg)

        def swipe(dx, dy):
            x, y = middle()
            top = pg.evaluate("() => scrollY")
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for i in range(1, 11):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 10, 'y': y + dy * i / 10}]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            pg.wait_for_timeout(500)
            return pg.evaluate("() => scrollY") - top

        moved = swipe(0, 200)
        ok('touch: a vertical swipe on the graph scrolls the page', moved < -100, moved)
        x0 = state(pg)['x']
        moved = swipe(100, 0)
        ok('touch: a sideways swipe moves x and not the page', abs(moved) < 2 and state(pg)['x'] > x0 + 2, (moved, x0, state(pg)['x']))
        ok('phone: no sideways scroll with the graph', pg.evaluate("() => document.documentElement.scrollWidth <= 390"), pg.evaluate("() => document.documentElement.scrollWidth"))
        click(pg, 'dl-3d')
        ok('phone 3D: no sideways scroll', pg.evaluate("() => document.documentElement.scrollWidth <= 390"))
    cx.close()
    b.close()

print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
sys.exit(0 if all(results) else 1)
