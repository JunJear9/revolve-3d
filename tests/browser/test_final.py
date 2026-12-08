import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright
results = []
with sync_playwright() as p:
    b = launch(p)
    pg = new_page(b, '#volume/simulator', 390, 844)
    click(pg, 'vol-manual')
    results.append(check('volume manual: step 2 opens with editable limits', visible(pg, 'vol-s2') and 'Enter the limits' in (txt(pg, '#vol-cross') or '')))
    pg.close()
    pg = new_page(b, '#area/simulator', 390, 844)
    click(pg, 'asim-manual')
    results.append(check('area manual: step 2 opens with editable limits', visible(pg, 'asim-s2') and 'Enter the limits' in (txt(pg, '#asim-cross') or '')))
    pg.close()

    # touch: a real tap on the parabola in Area step 3 with touch emulation
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=1)
    tp = ctx.new_page()
    tp.errs = []
    tp.on('pageerror', lambda e: tp.errs.append(str(e)))
    tp.goto(BASE + '#area/simulator'); tp.wait_for_timeout(1200)
    tp.evaluate("() => document.getElementById('asim-find').click()")
    tp.evaluate("() => document.getElementById('asim-confirm').click()")
    tp.wait_for_timeout(300)
    tp.evaluate("() => document.getElementById('asim-c3d').scrollIntoView({block: 'center'})")
    tp.wait_for_timeout(150)
    pt = tp.evaluate("() => { const p = RV.areaSimulator.pointOn(2, 5); const r = document.getElementById('asim-c3d').getBoundingClientRect(); return [r.left + p[0], r.top + p[1]]; }")
    tp.touchscreen.tap(pt[0], pt[1])
    tp.wait_for_timeout(200)
    results.append(check('touch tap on the lower curve gives the hint', 'lower curve' in (txt(tp, '#asim-tip') or ''), txt(tp, '#asim-tip')))
    pt = tp.evaluate("() => { const p = RV.areaSimulator.pointOn(1, 5); const r = document.getElementById('asim-c3d').getBoundingClientRect(); return [r.left + p[0], r.top + p[1]]; }")
    tp.touchscreen.tap(pt[0], pt[1])
    tp.wait_for_timeout(200)
    results.append(check('touch tap on the top curve completes the formula', visible(tp, 'asim-res3') and '85.333' in (txt(tp, '#asim-res3') or '')))
    results.append(check('touch flow: no page errors', not tp.errs, tp.errs[:3]))
    ctx.close()

    # desktop 1280: two-column step 4 and full page
    pg = new_page(b, '#volume/simulator', 1280, 900)
    click(pg, 'vol-find'); click(pg, 'vol-confirm')
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 1, 5); tap_curve(pg, 'RV.simulator', 'vol-c3d', 2, 5)
    pg.locator('#simulator').screenshot(path='/tmp/vol-desktop-1280.png')
    cols = pg.evaluate("() => { const pr = document.querySelector('#vol-s4 .rs-pair'); return getComputedStyle(pr).gridTemplateColumns; }")
    results.append(check('desktop: step 4 two columns (2D | 3D)', len(cols.split(' ')) == 2, cols))
    sizes = pg.evaluate("() => ['vol-c4d','vol-solid'].map(id => document.getElementById(id).getBoundingClientRect().height)")
    results.append(check('desktop: 2D 260px and 3D 300px tall', abs(sizes[0] - 260) < 2 and abs(sizes[1] - 300) < 2, sizes))
    results.append(check('desktop: no horizontal overflow', pg.evaluate("() => document.documentElement.scrollWidth <= document.documentElement.clientWidth")))
    results.append(check('desktop: no page errors', not pg.errs, pg.errs[:3]))
    pg.close()
    b.close()
print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
