# Browser checks for the simulators. Start the site first, from the repo root:
#   python3 -m http.server 8765 --bind 127.0.0.1
# then: python3 tests/browser/test_volume.py (and the other test_*.py files). Needs Playwright and Chrome.
# If Chrome is not at /usr/bin/google-chrome, set CHROME_PATH to the full path of its program file.
import os
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8765/'
ARGS = ['--no-sandbox', '--use-gl=swiftshader', '--ignore-gpu-blocklist']

def launch(p):
    return p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or '/usr/bin/google-chrome', args=ARGS)

def new_page(b, route, width=390, height=844, dpr=1):
    pg = b.new_page(viewport={'width': width, 'height': height}, device_scale_factor=dpr)
    pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: pg.errs.append('console.error: ' + m.text) if m.type == 'error' else None)
    pg.goto(BASE + route)
    pg.wait_for_timeout(1200)
    return pg

def txt(pg, sel):
    return pg.evaluate("(s) => { const e = document.querySelector(s); return e ? e.textContent : null; }", sel)

def visible(pg, sel):
    return pg.evaluate("(s) => { const e = document.getElementById(s); return !!e && !e.hidden && e.offsetParent !== null; }", sel)

def val(pg, sel):
    return pg.evaluate("(s) => document.getElementById(s).value", sel)

def tap_curve(pg, sim, canvas_id, idx, t):
    """Tap curve idx (1 or 2) at x = t on the canvas; sim is 'RV.simulator' or 'RV.areaSimulator'."""
    pg.evaluate("(c) => document.getElementById(c).scrollIntoView({block: 'center'})", canvas_id)
    pg.wait_for_timeout(120)
    pt = pg.evaluate("([s, i, t]) => { const p = eval(s).pointOn(i, t); if (!p) return null; const r = document.getElementById(%r).getBoundingClientRect(); return [r.left + p[0], r.top + p[1]]; }" % canvas_id, [sim, idx, t])
    assert pt, ('no point', sim, idx, t)
    pg.mouse.click(pt[0], pt[1])
    pg.wait_for_timeout(150)
    return pt

def tap_empty(pg, canvas_id):
    pg.evaluate("(c) => document.getElementById(c).scrollIntoView({block: 'center'})", canvas_id)
    pg.wait_for_timeout(120)
    r = pg.evaluate("(c) => { const r = document.getElementById(c).getBoundingClientRect(); return [r.left + 4, r.top + 4]; }", canvas_id)
    pg.mouse.click(r[0], r[1])
    pg.wait_for_timeout(150)

def fill(pg, sel, v):
    pg.fill('#' + sel, str(v))
    pg.wait_for_timeout(120)

def click(pg, sel):
    pg.evaluate("(s) => document.getElementById(s).scrollIntoView({block: 'center'})", sel)
    pg.click('#' + sel)
    pg.wait_for_timeout(200)

def check(label, cond, detail=''):
    print(('PASS ' if cond else 'FAIL ') + label + ('' if cond else '   -> ' + str(detail)))
    return cond
