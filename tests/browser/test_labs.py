import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright

results = []
def ok(label, cond, detail=''):
    results.append(check(label, cond, detail))

def st(pg, lab):
    return pg.evaluate("(k) => RV[k].state()", lab)

def html(pg, sel):
    return pg.evaluate("(s) => { const e = document.getElementById(s); return e ? e.innerHTML : ''; }", sel)

def set_field(pg, sel, v):
    pg.fill(sel, v)
    pg.wait_for_timeout(60)

def submit(pg, sel):
    pg.press(sel, 'Enter')
    pg.wait_for_timeout(150)

def preset(pg, pfx, label):
    pg.evaluate("([p, t]) => [...document.querySelectorAll('#' + p + '-presets button')].find(b => b.textContent === t).click()", [pfx, label])
    pg.wait_for_timeout(150)

def set_slider(pg, sel, v):
    pg.evaluate("([s, v]) => { const e = document.getElementById(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }", [sel, v])
    pg.wait_for_timeout(100)

def key(pg, pfx, label):
    pg.evaluate("([p, t]) => [...document.querySelectorAll('#' + p + '-keys button')].find(b => b.textContent === t).click()", [pfx, label])
    pg.wait_for_timeout(80)

def no_sideways_scroll(pg):
    return pg.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth")

with sync_playwright() as p:
    b = launch(p)

    # ---- Volume Lab ----
    pg = new_page(b, '#volume-lab', 1100, 800)
    pg.set_default_timeout(3000)
    ok('volume lab opens', visible(pg, 'volume-lab'))
    ok('nav link is the current page', pg.evaluate("() => { const a = document.querySelector('.nav a[href=\"#volume-lab\"]'); return !!a && a.getAttribute('aria-current') === 'page'; }"))
    ok('no page errors on load', not pg.errs, pg.errs[:3])
    ok('starts on sqrt(x) from 0 to 4', val(pg, 'vl-f') == 'sqrt(x)' and st(pg, 'volumeLab')['b'] == 4, st(pg, 'volumeLab'))
    ok('volume of sqrt(x) from 0 to 4 is 25.133 (8 pi)', txt(pg, '#vl-value') == '25.133', txt(pg, '#vl-value'))
    ok('formula is MathML', '<math' in html(pg, 'vl-feq'), html(pg, 'vl-feq')[:120])
    ok('disk formula is shown', 'R²' in txt(pg, '#vl-defn'), txt(pg, '#vl-defn'))

    set_field(pg, '#vl-f', 'x'); set_field(pg, '#vl-b', '3'); submit(pg, '#vl-f')
    ok('typed x on 0 to 3 gives 28.274 (9 pi)', txt(pg, '#vl-value') == '28.274', txt(pg, '#vl-value'))

    set_field(pg, '#vl-f', 'x^2'); set_field(pg, '#vl-b', '2')
    pg.click('#vl-ax-y'); pg.wait_for_timeout(150)
    ok('shells: x^2 on 0 to 2 gives 25.133 (8 pi)', txt(pg, '#vl-value') == '25.133', txt(pg, '#vl-value'))
    ok('shell formula is shown', 'x (upper' in txt(pg, '#vl-defn') or 'x (' in txt(pg, '#vl-defn'), txt(pg, '#vl-defn'))

    set_field(pg, '#vl-f', 'x'); set_field(pg, '#vl-a', '-1'); set_field(pg, '#vl-b', '2')
    pg.click('#vl-ax-y'); pg.wait_for_timeout(150)
    ok('shells with a negative start show a message', visible(pg, 'vl-msg') and txt(pg, '#vl-msg') != '', txt(pg, '#vl-msg'))

    set_field(pg, '#vl-f', 'sqrt('); set_field(pg, '#vl-a', '0'); set_field(pg, '#vl-b', '4')
    submit(pg, '#vl-f')
    ok('a broken formula shows a message and keeps the last picture', visible(pg, 'vl-msg') and txt(pg, '#vl-value') == '25.133', (txt(pg, '#vl-msg'), txt(pg, '#vl-value')))

    set_field(pg, '#vl-f', '')
    key(pg, 'vl', 'x')
    ok('keypad inserts x into the focused box', val(pg, 'vl-f') == 'x', val(pg, 'vl-f'))

    preset(pg, 'vl', 'y = 2x and y = x²')
    ok('washers: 2x and x² on 0 to 2 gives 13.404', txt(pg, '#vl-value') == '13.404' and not visible(pg, 'vl-msg'), txt(pg, '#vl-value'))
    ok('the presets run without a message', not visible(pg, 'vl-msg'))

    set_slider(pg, 'vl-x', 1)
    ok('the slider shows x = 1.00', txt(pg, '#vl-xv') == 'x = 1.00', txt(pg, '#vl-xv'))
    ok('washer slice at x = 1 is 9.425 (3 pi)', txt(pg, '#vl-s2') == '9.425', txt(pg, '#vl-s2'))

    preset(pg, 'vl', 'y = 1/x, from 1 to 5')
    ok('1/x from 1 to 5 gives 2.513 (0.8 pi)', txt(pg, '#vl-value') == '2.513', txt(pg, '#vl-value'))

    x0 = st(pg, 'volumeLab')['x']
    pg.click('#vl-play'); pg.wait_for_timeout(700); pg.click('#vl-play')
    x1 = st(pg, 'volumeLab')['x']
    ok('animate moves x, and pause stops it', x1 != x0, (x0, x1))

    pg.click('#vl-3d'); pg.wait_for_timeout(400)
    ok('3D solid shows', visible(pg, 'vl-c3d') and not visible(pg, 'vl-c2d'), st(pg, 'volumeLab'))
    ok('3D: the WebGL message is not shown', not visible(pg, 'vl-nogl'))
    pg.click('#vl-2d'); pg.wait_for_timeout(120)
    ok('2D graph comes back', visible(pg, 'vl-c2d') and not visible(pg, 'vl-c3d'))

    pg.click('[data-lang="bm"]'); pg.wait_for_timeout(150)
    ok('BM: title and button text change', txt(pg, '#vl-title') == 'Makmal Isipadu' and txt(pg, '#vl-go') == 'Papar', (txt(pg, '#vl-title'), txt(pg, '#vl-go')))
    pg.click('[data-lang="en"]'); pg.wait_for_timeout(150)
    ok('EN: title is back', txt(pg, '#vl-title') == 'Volume Lab')
    ok('no page errors after the volume checks', not pg.errs, pg.errs[:3])

    pg2 = new_page(b, '#volume-lab', 390, 844)
    ok('phone: no sideways scroll', no_sideways_scroll(pg2), pg2.evaluate("() => document.documentElement.scrollWidth"))
    ok('phone: no page errors', not pg2.errs, pg2.errs[:3])
    pg2.close()
    pg.close()

    # ---- Area Lab ----
    pg = new_page(b, '#area-lab', 1100, 800)
    pg.set_default_timeout(3000)
    ok('area lab opens', visible(pg, 'area-lab'))
    ok('no page errors on load', not pg.errs, pg.errs[:3])
    ok('starts on x^2 and x from 0 to 1, area 0.167 (1/6)', txt(pg, '#al-value') == '0.167', txt(pg, '#al-value'))
    ok('formula is MathML', '<math' in html(pg, 'al-feq'))
    ok('no revolve-axis buttons on the area lab', not visible(pg, 'al-axrow'))

    preset(pg, 'al', 'sin(x)')
    ok('sin(x) from 0 to pi gives 2.000', txt(pg, '#al-value') == '2.000', txt(pg, '#al-value'))
    ok('area of sin(x) is marked as a single curve', 'x-axis' in txt(pg, '#al-geq') or 'axis' in txt(pg, '#al-geq'), txt(pg, '#al-geq'))

    preset(pg, 'al', 'cos(x) and sin(x)')
    ok('cos and sin from 0 to pi/2 gives 0.828 (2(sqrt2 - 1))', txt(pg, '#al-value') == '0.828', txt(pg, '#al-value'))
    ok('they cross at pi/4 (0.79)', '0.79' in txt(pg, '#al-cross'), txt(pg, '#al-cross'))

    set_slider(pg, 'al-x', 0.5)
    ok('the strip shows its height', 'h = ' in txt(pg, '#al-s2'), txt(pg, '#al-s2'))

    pg.click('#al-3d'); pg.wait_for_timeout(400)
    ok('3D ribbon shows', visible(pg, 'al-c3d') and not visible(pg, 'al-c2d'))
    ok('no page errors in 3D', not pg.errs, pg.errs[:3])
    pg.click('#al-2d'); pg.wait_for_timeout(120)

    set_field(pg, '#al-a', '2'); set_field(pg, '#al-b', '1'); submit(pg, '#al-b')
    ok('limits the wrong way round show a message', visible(pg, 'al-msg') and txt(pg, '#al-msg') != '', txt(pg, '#al-msg'))

    pg.click('[data-lang="bm"]'); pg.wait_for_timeout(150)
    ok('BM: title changes', txt(pg, '#al-title') == 'Makmal Luas', txt(pg, '#al-title'))
    pg.click('[data-lang="en"]'); pg.wait_for_timeout(150)

    pg2 = new_page(b, '#area-lab', 390, 844)
    ok('phone: no sideways scroll', no_sideways_scroll(pg2), pg2.evaluate("() => document.documentElement.scrollWidth"))
    ok('phone: no page errors', not pg2.errs, pg2.errs[:3])
    pg2.close()
    ok('no page errors at the end', not pg.errs, pg.errs[:3])
    pg.close()

    b.close()

print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
sys.exit(0 if all(results) else 1)
