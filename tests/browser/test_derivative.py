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
    b.close()

print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
sys.exit(0 if all(results) else 1)
