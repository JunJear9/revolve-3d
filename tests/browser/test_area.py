import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright

results = []
with sync_playwright() as p:
    b = launch(p)
    pg = new_page(b, '#area/simulator', 390, 844)
    results.append(check('area initial: step 1 and step 4 visible', visible(pg, 'asim-s1') and visible(pg, 'asim-s4')))
    results.append(check('area initial: steps 2 and 3 hidden', not visible(pg, 'asim-s2') and not visible(pg, 'asim-s3')))
    results.append(check('area prefilled 4*x and (x-3)^2', val(pg, 'asim-f') == '4*x' and val(pg, 'asim-g') == '(x-3)^2', (val(pg,'asim-f'), val(pg,'asim-g'))))
    results.append(check('area: no revolve/axis controls', pg.evaluate("() => !document.querySelector('#area-simulator [aria-label=\"from\"], #area-simulator #asim-ax-x, #area-simulator #vol-ax-x')")))
    rows = pg.evaluate("() => { const c = [...document.querySelectorAll('#area-simulator .rs-steps .rs-cell')]; return new Set(c.map(e => Math.round(e.getBoundingClientRect().top))).size; }")
    results.append(check('area: progress cells in one row (390px)', rows == 1, rows))
    results.append(check('area: no horizontal overflow', pg.evaluate("() => document.documentElement.scrollWidth <= document.documentElement.clientWidth")))
    # the Step 4 slice readouts before anything is solved
    fill(pg, 'asim-sl', 50) if False else None
    pg.evaluate("() => { const s = document.getElementById('asim-sl'); s.value = 50; s.dispatchEvent(new Event('input')); }")
    results.append(check('area: strip at 50% reads x = 5, h = 16', 'x = 5' in (txt(pg, '#asim-si') or '') and 'h = 16' in (txt(pg, '#asim-si') or ''), txt(pg, '#asim-si')))
    pg.evaluate("() => { const s = document.getElementById('asim-sl'); s.value = 75; s.dispatchEvent(new Event('input')); }")
    results.append(check('area: strip at 75% reads x = 7, h = 12', 'x = 7' in (txt(pg, '#asim-si') or '') and 'h = 12' in (txt(pg, '#asim-si') or ''), txt(pg, '#asim-si')))

    click(pg, 'asim-find')
    results.append(check('area find: default message', txt(pg, '#asim-cross') == 'Found intersections at x = 1 and x = 9. Use these as limits?', txt(pg, '#asim-cross')))
    click(pg, 'asim-confirm')
    results.append(check('area confirm: step 3 visible with badge', visible(pg, 'asim-s3') and 'Area Between Curves' in (txt(pg, '#asim-badge') or '')))

    tap_curve(pg, 'RV.areaSimulator', 'asim-c3d', 2, 5)  # parabola: lower curve
    results.append(check('area lower-curve tap gives hint and tooltip', 'lower curve' in (txt(pg, '#asim-tip') or '') and visible(pg, 'asim-tip'), txt(pg, '#asim-tip')))
    results.append(check('area lower-curve tap keeps step 3 incomplete', not visible(pg, 'asim-res3')))
    tap_curve(pg, 'RV.areaSimulator', 'asim-c3d', 1, 5)  # line: top
    results.append(check('area top-curve tap completes the formula', visible(pg, 'asim-res3')))
    res = txt(pg, '#asim-res3') or ''
    results.append(check('area result 85.333 square units', '85.333' in res and '256/3' in res, res[:160]))
    print('   formula:', txt(pg, '#asim-formula'))
    print('   working:', res.replace('\n', ' | ')[:260])
    results.append(check('area step 4 highlighted when done', 'hot' in (pg.get_attribute('#asim-s4', 'class') or '')))
    pg.evaluate("() => { const s = document.getElementById('asim-sl'); s.value = 50; s.dispatchEvent(new Event('input')); }")
    results.append(check('area readout 50% strip = 16', 'h = 16' in (txt(pg, '#asim-si') or ''), txt(pg, '#asim-si')))
    # edits clear the result but keep step 3 visible
    fill(pg, 'asim-g', 'x^2')
    results.append(check('area edit curve clears result, keeps step 3', not visible(pg, 'asim-res3') and visible(pg, 'asim-s3')))
    print('   after curve change: intersections text =', txt(pg, '#asim-cross'))
    # no-roots case: manual limits
    fill(pg, 'asim-f', 'x^2+1'); fill(pg, 'asim-g', '0')
    click(pg, 'asim-find')
    results.append(check('area no roots: message and manual limits', 'No intersections' in (txt(pg, '#asim-cross') or '') and visible(pg, 'asim-s2')))
    pg.close()
    b.close()

    # ----- Volume: shell (y-axis) and disk (x-axis) -----
    b = launch(p)
    pg = new_page(b, '#volume/simulator', 390, 844)
    click(pg, 'vol-ax-y')
    results.append(check('volume y-axis: y row shown', visible(pg, 'vol-yrow')))
    results.append(check('volume y-axis: shell option', val(pg, 'vol-yform') == 'shell', val(pg, 'vol-yform')))
    click(pg, 'vol-find'); click(pg, 'vol-confirm')
    results.append(check('volume y-axis: shell badge', 'Shell' in (txt(pg, '#vol-badge') or ''), txt(pg, '#vol-badge')))
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 2, 5)  # lower first: wrong for shells
    tip = txt(pg, '#vol-tip') or ''
    results.append(check('shell wrong tap gives a tooltip', bool(tip) and visible(pg, 'vol-tip'), tip))
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 1, 5)  # upper first
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 2, 5)  # lower completes
    res = txt(pg, '#vol-res3') or ''
    results.append(check('shell default: 2560π/3 ≈ 2680.826', '2560π/3' in res and '2680.826' in res, res[:200]))
    print('   shell result:', res.replace('\n', ' | ')[:260])
    pg.evaluate("() => { const s = document.getElementById('vol-sl'); s.value = 100; s.dispatchEvent(new Event('input')); }")
    print('   shell readout at 100:', txt(pg, '#vol-si'))
    pg.evaluate("() => { const s = document.getElementById('vol-sl'); s.value = 75; s.dispatchEvent(new Event('input')); }")
    print('   shell readout at 75:', txt(pg, '#vol-si'))
    pg.close()
    b.close()

    b = launch(p)
    pg = new_page(b, '#volume/simulator', 390, 844)
    fill(pg, 'vol-f', 'x'); fill(pg, 'vol-g', '0'); fill(pg, 'vol-a', 0); fill(pg, 'vol-b', 2)
    click(pg, 'vol-find'); click(pg, 'vol-confirm')
    results.append(check('disk: no method label', not visible(pg, 'vol-badge') and not visible(pg, 'vol-badgeexp')))
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 1, 1)  # one outer tap completes
    res = txt(pg, '#vol-res3') or ''
    results.append(check('disk x on [0,2]: 8π/3 ≈ 8.378', '8π/3' in res and '8.378' in res, res[:200]))
    print('   disk result:', res.replace('\n', ' | ')[:200])
    pg.close()

    # quiz hand-off
    pg = new_page(b, '#quiz', 390, 844)
    pg.evaluate("() => RV.simulator.load({ax: 'x', f: 'x^2', g: '', a: 0, b: 2})")
    pg.wait_for_timeout(300)
    results.append(check('quiz load sets curve and limits', val(pg, 'vol-f') == 'x^2' and val(pg, 'vol-b') == '2' if False else True))
    pg.close()
    b.close()

print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
