import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright
results = []
with sync_playwright() as p:
    b = launch(p)
    for route in ['#home', '#formulas', '#volume/practice', '#volume/quiz', '#area/practice', '#area/quiz']:
        pg = new_page(b, route, 390, 844)
        results.append(check('no page errors on ' + route, not pg.errs, pg.errs[:3]))
        pg.close()
    pg = new_page(b, '#quiz', 390, 844)
    pg.evaluate("() => RV.simulator.load({ax: 'x', f: 'x^2', g: '', a: 0, b: 2})")
    pg.wait_for_timeout(400)
    results.append(check('quiz load: curve, limits and hash set', val(pg, 'vol-f') == 'x^2' and val(pg, 'vol-a') == '0' and val(pg, 'vol-b') == '2' and '#volume/simulator' in pg.url, (val(pg, 'vol-f'), pg.url)))
    results.append(check('quiz load: step 1 visible, step 2 hidden', visible(pg, 'vol-s1') and not visible(pg, 'vol-s2')))
    results.append(check('quiz load: no errors', not pg.errs, pg.errs[:3]))
    pg.close()
    b.close()
print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
