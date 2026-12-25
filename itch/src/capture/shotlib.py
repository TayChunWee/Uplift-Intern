import os, time, json
from cdp import CDP, WEB

URL = WEB + '/?debug=1&seed=%s'
HIDE = ".tb-debug, .debug, .debug-panel, [class^=debug] { display: none !important; }"

def start(seed='PZSG-3RB4', w=1440, h=810, scale=4/3):
    c = CDP()
    c.size(w, h, scale)
    c.nav(URL % seed, 2)
    c.ev("localStorage.setItem('upliftIntern.lang','en'); localStorage.setItem('upliftIntern.coachDone','1'); 1")
    c.nav(URL % seed, 4)
    c.ev("window.ui.start(); 1")  # the game now opens on the title screen
    c.ev("document.querySelector('[data-action=debug-toggle]').click(); 1")
    css(c, 'hidedebug', HIDE)
    return c

def attach(w=1440, h=810, scale=4/3):
    c = CDP()
    c.size(w, h, scale)
    return c

def css(c, id, text):
    c.ev("(() => { let s = document.getElementById(%s); if (!s) { s = document.createElement('style'); s.id = %s; document.head.appendChild(s); } s.textContent = %s; })()" % (json.dumps(id), json.dumps(id), json.dumps(text)))

def autostep(c, n=1):
    for _ in range(n):
        c.ev("document.querySelector('[data-action=debug-auto-step]').click(); 1")

def st(c):
    return json.loads(c.ev("JSON.stringify((s => ({era: s.era, phase: s.phase, sec: Math.round(s.tick/10), failed: s.failed, stats: s.stats, ending: s.ending, energy: s.energy, beam: s.beam, unlocked: s.unlocked, samples: s.samples}))(window.ui.state()))"))

def key(c, code, key, vk):
    for t in ('keyDown', 'keyUp'):
        c.call('Input.dispatchKeyEvent', type=t, code=code, key=key, windowsVirtualKeyCode=vk)

def proj(c, i):
    return json.loads(c.ev("JSON.stringify((d => d.project(d.world.villages[%d].c, 160))(window.planet.debug()))" % i))

def set_zoom(c, z):
    c.ev("(() => { const d = window.planet.debug(); window.planet.zoomBy(%f / d.zoom); })()" % z)

def drag(c, x0, y0, x1, y1, steps=10, hold=0.35, release=True):
    c.mouse('mouseMoved', x0, y0)
    c.mouse('mousePressed', x0, y0, 'left', 1, 1)
    for i in range(1, steps + 1):
        c.mouse('mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, 'left', 1)
        time.sleep(0.03)
    time.sleep(hold)
    if release:
        c.mouse('mouseReleased', x1, y1, 'left', 0, 1)

def aim(c, i, tx, ty, zoom):
    c.ev("(() => { const d = window.planet.debug(); window.planet.focusOn(d.world.villages[%d].c); })()" % i)
    set_zoom(c, zoom)
    time.sleep(3.0)
    for _ in range(4):
        p = proj(c, i)
        if abs(p[0] - tx) < 20 and abs(p[1] - ty) < 20:
            break
        # clamp start point into the free middle of the screen
        sx = min(max(p[0], 480), 1120); sy = min(max(p[1], 120), 760)
        drag(c, sx, sy, sx + (tx - p[0]), sy + (ty - p[1]))
        time.sleep(0.8)
    return proj(c, i)

def tile(c, id):
    return json.loads(c.ev("JSON.stringify((e => { e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2); return [r.x + r.width/2, r.y + r.height/2, e.className, !!(top && e.contains(top))]; })(document.querySelector('[data-action=tile-item][data-id=%s]')))" % id))

def blocked(c):
    return c.ev("document.body.innerText.includes(\"Can't drop here\")")

def readings(c):
    """What each village would make of each item that can be dropped now: [[village, item, reading, gifts so far]].
    Drops them on a copy of the state, so the running game is not touched."""
    c.call('Runtime.evaluate', expression="(async () => { window.__S = await import('/src/state.js'); window.__E = await import('/src/resolve.js'); window.__I = (await import('/data/items.js')).ITEMS; return 1; })()", awaitPromise=True)
    return json.loads(c.ev("""JSON.stringify((g => { const out = [], n = window.__S.giftCounts(g);
        for (const v of window.__S.foundedVillages(g)) for (const it of window.__I) {
          if (!window.__S.canDropItem(g, it.id)) continue;
          const k = structuredClone(g); window.__S.dropItem(k, it.id, v.id);
          for (let i = 0; i < 25; i++) window.__E.stepGame(k);
          const m = k.log.slice(g.log.length).map(e => JSON.stringify(e).match(/"(tool|toy|weapon|relic)"/)).find(Boolean);
          out.push([v.id, it.id, m && m[1], n[v.id]]);
        } return out; })(window.ui.state()))"""))

# WANT=relic keeps only that reading, so the picture matches its caption
WANT = tuple((os.environ.get('WANT') or 'relic,toy,weapon').split(','))

def pick_reading(c, items, want=WANT, max_steps=8):
    """Steps the autoplayer until one of `items` would be read as one of `want` by a village that has not had many gifts."""
    for _ in range(max_steps):
        autostep(c, 1)
        if st(c)['era'] < 2: continue
        rows = readings(c)
        least = min(r[3] for r in rows) if rows else 0
        ok = [r for r in rows if r[1] in items and r[2] in want and r[3] <= least + 1]
        if ok:
            r = min(ok, key=lambda r: (want.index(r[2]), items.index(r[1])))
            print('  reading', r, 'era', st(c)['era'], 'energy', round(st(c)['energy'], 1))
            return r[0], r[1]
    raise SystemExit('no such reading for this seed')

def only_planet(c, box):
    """Hides the interface and centres the planet in `box` (left, top, width, height)."""
    css(c, 'hideui', '#app > *:not(canvas), #app > *:not(canvas) * { visibility: hidden !important; opacity: 0 !important; }'
        ' .stage { position: fixed !important; left: %dpx !important; top: %dpx !important; width: %dpx !important; height: %dpx !important; }' % tuple(box))

def freeze(c):
    """Stops the page's own animation loop: from here on only planet.debug().advance(seconds) moves and draws the planet."""
    c.ev("window.requestAnimationFrame = () => 0; 1")
    time.sleep(0.3)

def to_era(c, era):
    for _ in range(24):
        s = st(c)
        if s['era'] >= era or s['phase'] != 'play': break
        autostep(c, 1)
    time.sleep(2.5)
    print('era', st(c)['era'], st(c)['phase'])
    c.ev("window.planet.setSpeed(1); 1")

# Takes the clock away from the page: performance.now, requestAnimationFrame, setTimeout and every CSS animation and
# transition only move when step() says so. A frame can then take as long as it likes to capture and the motion is still
# even; a real-time screencast on a busy computer gives uneven steps, which look like shaking in a GIF.
CLOCK = """(() => { const w = window; if (w.__clock) return;
  const k = w.__clock = { t: performance.now(), raf: new Map(), timers: new Map(), id: 1e9, seen: new WeakMap() };
  performance.now = () => k.t;
  w.requestAnimationFrame = (f) => (k.raf.set(++k.id, f), k.id);
  const cancelRaf = w.cancelAnimationFrame.bind(w), clear = w.clearTimeout.bind(w);
  w.cancelAnimationFrame = (i) => k.raf.delete(i) || cancelRaf(i);
  w.setTimeout = (f, ms = 0, ...a) => (k.timers.set(++k.id, { at: k.t + ms, f: () => f(...a) }), k.id);
  w.clearTimeout = (i) => k.timers.delete(i) || clear(i);
  k.anims = (ms) => { for (const a of document.getAnimations()) {
    if (!k.seen.has(a)) { a.pause(); k.seen.set(a, a.currentTime || 0); a.currentTime = k.seen.get(a); if (ms) continue; }
    const at = k.seen.get(a) + ms, end = a.effect.getComputedTiming().endTime; k.seen.set(a, at);
    if (at >= end) a.finish(); else a.currentTime = at; } };
  k.step = (ms) => { k.t += ms;
    for (const [i, e] of [...k.timers].sort((a, b) => a[1].at - b[1].at)) if (e.at <= k.t && k.timers.delete(i)) e.f();
    const run = [...k.raf.values()]; k.raf.clear(); for (const f of run) f(k.t);
    k.anims(ms); return run.length; };
  k.anims(0);
})()"""

def hold_clock(c):
    c.ev(CLOCK)
    time.sleep(0.3)  # the callbacks already handed to the browser run once more and queue up with us
    assert step(c, 0.02) >= 2, 'the game and the planet should both be waiting for us'

def step(c, sec):
    return c.ev('window.__clock.step(%f)' % (sec * 1000))
