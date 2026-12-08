import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from helpers import *
from playwright.sync_api import sync_playwright

ANSWERS = [('2*x', 'x', '0', '2'), ('2*x', 'x^2', '0', '2'), ('2', '1', '0', '3'), ('x^2', '0', '0', '2')]
results = []
with sync_playwright() as p:
    b = launch(p)
    pg = new_page(b, '#volume/simulator', 390, 844)
    click(pg, 'vol-m2')
    results.append(check('challenge: starts on target 1 of 4', '1 of 4' in (txt(pg, '#vol-tnum') or ''), txt(pg, '#vol-tnum')))
    for k, (f, g, a, bb) in enumerate(ANSWERS):
        if k > 0:
            click(pg, 'vol-tnext')
        name = txt(pg, '#vol-tname')
        # wrong guess first: default f = x, g blank, [0, 2] should not be 100%
        m0 = txt(pg, '#vol-match') or ''
        fill(pg, 'vol-f', f); fill(pg, 'vol-g', g); fill(pg, 'vol-a', a); fill(pg, 'vol-b', bb)
        m = txt(pg, '#vol-match') or ''
        ok = '100%' in m
        results.append(check('target %d (%s): %s matches 100%%' % (k + 1, name, f + ' / ' + g + ' on [' + a + ',' + bb + ']'), ok, m))
        results.append(check('target %d: Shape Matched shown and next enabled' % (k + 1), visible(pg, 'vol-tok') and not pg.evaluate("() => document.getElementById('vol-tnext').disabled")))
    # cycle back to target 1
    click(pg, 'vol-tnext')
    results.append(check('cycle: target 1 again after target 4', '1 of 4' in (txt(pg, '#vol-tnum') or ''), txt(pg, '#vol-tnum')))
    # a partial shape scores between 0 and 100 (target 1, f = 2*x, g = x^2 on [0,2] is partially close)
    fill(pg, 'vol-f', '2*x'); fill(pg, 'vol-g', 'x^2'); fill(pg, 'vol-a', 0); fill(pg, 'vol-b', 2)
    m = txt(pg, '#vol-match') or ''
    import re
    pct = int(re.search(r'(\d+)%', m).group(1))
    results.append(check('partial match clamped to 0-100 and below 100', 0 <= pct < 100, m))
    print('   partial match:', m)
    # axis mismatch: y-axis answer scores 0 against an x-axis target
    fill(pg, 'vol-f', '2*x'); fill(pg, 'vol-g', 'x'); fill(pg, 'vol-a', 0); fill(pg, 'vol-b', 2)
    click(pg, 'vol-tnext')
    click(pg, 'vol-ax-y')
    fill(pg, 'vol-f', '2*x'); fill(pg, 'vol-g', 'x')
    m = txt(pg, '#vol-match') or ''
    results.append(check('axis mismatch scores 0%', '0%' in m, m))
    results.append(check('axis mismatch shows axis message', visible(pg, 'vol-tmsg'), txt(pg, '#vol-tmsg')))
    # the normal problem still works after challenge mode is left
    click(pg, 'vol-m1')
    results.append(check('back to Problem Solver: step 1 visible', visible(pg, 'vol-s1') and not visible(pg, 'vol-target')))
    results.append(check('no page errors during challenge', not pg.errs, pg.errs[:3]))
    pg.close()
    b.close()
print('\n%d / %d checks passed' % (sum(1 for r in results if r), len(results)))
