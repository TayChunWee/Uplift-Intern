import time, json
from cdp import CDP

URL = 'http://localhost:8123/?debug=1&seed=%s'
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
