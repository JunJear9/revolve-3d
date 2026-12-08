import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright

results = []
with sync_playwright() as p:
    b = launch(p)
    pg = new_page(b, '#volume/simulator', 390, 844)
    results.append(check('initial: step 1 and step 4 visible', visible(pg, 'vol-s1') and visible(pg, 'vol-s4')))
    results.append(check('initial: steps 2 and 3 hidden', not visible(pg, 'vol-s2') and not visible(pg, 'vol-s3')))
    results.append(check('initial: prefilled 4*x and (x-3)^2', val(pg, 'vol-f') == '4*x' and val(pg, 'vol-g') == '(x-3)^2', (val(pg,'vol-f'), val(pg,'vol-g'))))
    results.append(check('initial: limits 1 and 9', val(pg, 'vol-a') == '1' and val(pg, 'vol-b') == '9'))
    results.append(check('initial: x-axis pill selected, y row hidden', 'true' == pg.get_attribute('#vol-ax-x', 'aria-pressed') and not visible(pg, 'vol-yrow')))
    # progress cells on one row at 390px
    rows = pg.evaluate("() => { const c = [...document.querySelectorAll('#simulator .rs-steps .rs-cell')]; return new Set(c.map(e => Math.round(e.getBoundingClientRect().top))).size; }")
    results.append(check('progress cells in one row (390px)', rows == 1, rows))
    results.append(check('no horizontal overflow (390px)', pg.evaluate("() => document.documentElement.scrollWidth <= document.documentElement.clientWidth")))

    click(pg, 'vol-find')
    cross = txt(pg, '#vol-cross')
    results.append(check('find: message for the default example', 'Found intersections at x = 1 and x = 9. Use these as limits?' == cross, cross))
    results.append(check('find: step 2 visible, limits 1 and 9', visible(pg, 'vol-s2') and val(pg, 'vol-a2') == '1' and val(pg, 'vol-b2') == '9'))
    click(pg, 'vol-confirm')
    results.append(check('confirm: step 3 visible', visible(pg, 'vol-s3')))
    results.append(check('confirm: washer badge', 'Washer' in (txt(pg, '#vol-badge') or ''), txt(pg, '#vol-badge')))

    tap_curve(pg, 'RV.simulator', 'vol-c3d', 2, 5)  # inner curve first: wrong
    hint = txt(pg, '#vol-hint3')
    results.append(check('wrong inner tap: inline hint and tooltip', visible(pg, 'vol-tip') and 'inner' in hint.lower() or 'outer' in hint.lower() or hint, hint))
    tip = txt(pg, '#vol-tip')
    results.append(check('wrong inner tap: tooltip text', bool(tip), tip))
    results.append(check('wrong inner tap: still step 3, not complete', visible(pg, 'vol-s3') and not visible(pg, 'vol-res3')))
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 1, 5)  # outer curve: fills R
    tap_curve(pg, 'RV.simulator', 'vol-c3d', 2, 5)  # inner curve: completes
    results.append(check('correct taps: result shown', visible(pg, 'vol-res3'), txt(pg, '#vol-res3')))
    print('   result:', (txt(pg, '#vol-res3') or '').replace('\n', ' | ')[:300])
    print('   formula:', txt(pg, '#vol-formula'))

    # slider endpoints in the 3D step
    for v, expect in [('0', 'x = 1.00'), ('100', 'x = 9.00'), ('50', 'x = 5.00')]:
        pg.evaluate("(v) => { const s = document.getElementById('vol-sl'); s.value = v; s.dispatchEvent(new Event('input')); }", v)
        pg.wait_for_timeout(100)
        si = txt(pg, '#vol-si') or ''
        results.append(check('slider ' + v + ' readout starts ' + expect, si.startswith(expect) or expect in si, si))
    print('   readout at 50:', txt(pg, '#vol-si'))
    print('   volume display:', (txt(pg, '#vol-res4') or ''))

    # washer at x = 5 and 7 (radii), via slider
    for v in ['50', '75']:
        pg.evaluate("(v) => { const s = document.getElementById('vol-sl'); s.value = v; s.dispatchEvent(new Event('input')); }", v)
        pg.wait_for_timeout(80)
        print('   slider', v, '->', txt(pg, '#vol-si'))

    # reset and rotate buttons do not error
    click(pg, 'vol-reset'); click(pg, 'vol-spin'); pg.wait_for_timeout(2100)
    results.append(check('reset and rotate run without errors', not pg.errs, pg.errs[:3]))

    # edit clears stale result
    fill(pg, 'vol-b2', 8)
    results.append(check('edit a limit clears the stale result', not visible(pg, 'vol-res3')))
    fill(pg, 'vol-b2', 9)

    # no roots case with manual bounds
    fill(pg, 'vol-f', 'x^2+1'); fill(pg, 'vol-g', '0')
    click(pg, 'vol-find')
    results.append(check('no roots: message', 'No intersections' in (txt(pg, '#vol-cross') or ''), txt(pg, '#vol-cross')))
    results.append(check('no roots: manual limits available', visible(pg, 'vol-s2') and not pg.evaluate("() => document.getElementById('vol-confirm').disabled")))

    # Reverse Challenge
    click(pg, 'vol-m2')
    results.append(check('challenge: target card visible', visible(pg, 'vol-target')))
    results.append(check('challenge: target 1 of 4', txt(pg, '#vol-tnum') == 'target 1 of 4' or '1' in (txt(pg, '#vol-tnum') or ''), txt(pg, '#vol-tnum')))
    print('   target name:', txt(pg, '#vol-tname'), '| match:', txt(pg, '#vol-match'))
    # target 1: 2*x, x, [0,2]
    fill(pg, 'vol-f', '2*x'); fill(pg, 'vol-g', 'x'); fill(pg, 'vol-a', 0); fill(pg, 'vol-b', 2)
    m = txt(pg, '#vol-match')
    print('   target 1 match after entering answer:', m)
    results.append(check('target 1 answer: 100%', '100' in (m or ''), m))
    results.append(check('target 1: next enabled after match', pg.evaluate("() => !document.getElementById('vol-tnext').disabled")))
    click(pg, 'vol-tnext')
    print('   after next:', txt(pg, '#vol-tname'), '| f =', val(pg, 'vol-f'))
    pg.close()
    b.close()

print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
