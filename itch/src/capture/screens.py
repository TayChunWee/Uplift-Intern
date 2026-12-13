# Retakes the itch page screenshots from the running game (real captures, English UI, 1920x1080).
# Needs the local server on 8123 and a headless Chrome on 9333 (see cdp.py).
# usage: python screens.py <out dir> [which ...]     which: title story briefing play town review halted
import sys, os, json, time, math
from shotlib import *

OUT = sys.argv[1]
WHICH = sys.argv[2:] or ['title', 'story', 'briefing', 'play', 'town', 'review', 'halted']
SEED = 'PZSG-3RB4'
os.makedirs(OUT, exist_ok=True)
c = CDP()
c.size(1440, 810, 4 / 3)
c.call('Runtime.enable'); c.call('Page.enable')

def fresh(coach=True, seed=SEED):
    c.nav(URL % seed, 2)
    c.ev("localStorage.setItem('upliftIntern.lang','en'); localStorage.setItem('upliftIntern.storySeen','1'); localStorage.setItem('upliftIntern.creditsSeen','1'); %s; 1"
         % ("localStorage.setItem('upliftIntern.coachDone','1')" if coach else "localStorage.removeItem('upliftIntern.coachDone')"))
    c.nav(URL % seed, 4)
    css(c, 'hidedebug', HIDE)

def click(sel):
    b = json.loads(c.ev("JSON.stringify((e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })(document.querySelector('%s')))" % sel))
    c.mouse('mouseMoved', b[0], b[1]); c.mouse('mousePressed', b[0], b[1], 'left', 1, 1); c.mouse('mouseReleased', b[0], b[1], 'left', 0, 1)

def shot(name):
    print(name, c.shot(os.path.join(OUT, name + '.png')))

def into_game():
    c.ev("window.ui.start(); 1")
    c.ev("document.querySelector('[data-action=debug-toggle]').click(); 1")
    c.call('Runtime.evaluate', expression="(async () => { window.__A = await import('/src/autoplay.js'); window.__R = await import('/src/rng.js'); window.__S = await import('/src/state.js'); return 1; })()", awaitPromise=True)

def replay_to_end(strategy, want_failed):
    """Find a seed the autoplayer ends the wanted way, replay it to one step before the end, then let the game end itself."""
    seeds = [SEED] + ['ITCH-%04d' % i for i in range(1, 40)]
    r = c.ev("""(() => { for (const seed of %s) { const g = window.__S.createGame(seed); window.__A.autoPlayToEnd(g, window.__R.makeRng(seed + ':shot'), '%s');
        if (g.failed === %s && g.phase !== 'play') { window.__run = { seed, tick: g.tick, ending: g.ending }; return JSON.stringify(window.__run); } } return 'none'; })()"""
             % (json.dumps(seeds), strategy, 'true' if want_failed else 'false'))
    print('  run', r)
    c.ev("""(() => { document.querySelector('input[name="seed"]').value = window.__run.seed; document.querySelector('[data-action="debug-restart"]').click();
        window.__A.autoRun(window.game, window.__R.makeRng(window.__run.seed + ':shot'), (window.__run.tick - 1) / 10, '%s'); window.ui.run(1); return 1; })()""" % strategy)
    print('  ended', c.ev("JSON.stringify([window.game.phase, window.game.failed, window.game.ending])"))

if 'title' in WHICH or 'story' in WHICH:
    fresh()
    c.mouse('mouseMoved', 900, 700)
    time.sleep(3)
    if 'title' in WHICH: shot('title')
    if 'story' in WHICH:
        click('[data-action="menu-story"]')
        for name, t in (('story-a', 8.5), ('story-b', 14.5), ('story-c', 21.0)):
            while c.ev("window.ui.story().time") < t: time.sleep(0.3)
            shot(name)
        key(c, 'Escape', 'Escape', 27)

if 'briefing' in WHICH:
    fresh(coach=False)
    click('[data-action="menu-start"]')
    c.mouse('mouseMoved', 900, 60)
    time.sleep(16)
    shot('briefing')

if 'play' in WHICH:
    fresh(); into_game()
    autostep(c, 4)
    time.sleep(2.5)
    key(c, 'Space', ' ', 32)
    # the village that has been given the least, so the drop is an ordinary one
    counts = json.loads(c.ev("JSON.stringify((s => { const n = window.__S.giftCounts(s); return s.villages.map((v, i) => window.__S.isVillageFounded(s, i) ? (Array.isArray(n) ? n[i] : n[v.id] ?? n[i]) : null); })(window.game))"))
    vi = min((i for i, n in enumerate(counts) if n is not None), key=lambda i: counts[i])
    print('  gifts', counts, 'village', vi)
    print('  aim', aim(c, vi, 640, 400, 2.3))
    key(c, 'Digit1', '1', 49)
    for item in ('duck', 'compass', 'flute', 'wheel', 'pot', 'rope', 'ember'):
        t = tile(c, item)
        if t and 'off' not in t[2] and 'locked' not in t[2] and t[3]: break
    print('  item', item, t)
    p = proj(c, vi)
    c.mouse('mouseMoved', t[0], t[1]); c.mouse('mousePressed', t[0], t[1], 'left', 1, 1)
    spot = None
    for rad in (95, 120, 70, 150):
        for k in range(10):
            a = k * math.pi / 5 + 0.3
            x, y = p[0] + rad * math.cos(a), p[1] + 20 + rad * math.sin(a) * 0.7
            if not (420 < x < 1000 and 150 < y < 640): continue
            c.mouse('mouseMoved', x, y, 'left', 1); time.sleep(0.25)
            if not blocked(c): spot = (x, y); break
        if spot: break
    print('  spot', spot)
    time.sleep(0.6)
    shot('drop')
    c.mouse('mouseReleased', spot[0], spot[1], 'left', 0, 1)
    c.mouse('mouseMoved', 900, 60)
    time.sleep(2.6)
    shot('misread')
    time.sleep(2.2)
    shot('misread-b')

if 'town' in WHICH:
    fresh(); into_game()
    for i in range(24):
        s = st(c)
        if s['era'] >= 7 or s['phase'] != 'play': break
        autostep(c, 1)
    print('  town state', st(c)['era'], st(c)['phase'])
    time.sleep(2.5)
    key(c, 'Space', ' ', 32)
    for vi, zoom, name in ((0, 7.0, 'town-a'), (0, 10.0, 'town-b'), (1, 8.5, 'town-c')):
        print('  aim', vi, aim(c, vi, 720, 430, zoom), c.ev('window.planet.debug().zoom'))
        css(c, 'hideui', '#app > *:not(canvas), #app > *:not(canvas) * { visibility: hidden !important; opacity: 0 !important; }')
        time.sleep(0.5)
        shot(name)
        css(c, 'hideui', '')

if 'review' in WHICH:
    fresh(); into_game()
    replay_to_end('careful', False)
    time.sleep(7.0)
    click('[data-action="open-review"]')
    time.sleep(2.0)
    shot('review')

if 'halted' in WHICH:
    fresh(); into_game()
    replay_to_end('random', True)
    time.sleep(3.0)
    shot('halted')
