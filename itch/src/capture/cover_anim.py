# Records the animated cover: the real planet turning once (attract spin), composed into itch/src/cover.html.
# Needs the local server on 8123 and a headless Chrome on 9333 (see cdp.py). Writes c000.png ... into <out dir>.
# usage: python cover_anim.py <out dir> rec 7 1.54      then (in <out dir>):
#   ffmpeg -framerate 12.5 -i c%03d.png -vf "scale=472:375:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 cover-anim.gif
# The game opens paused under window.ui.start(), so new buildings never finish popping up: the script sets the planet's own
# speed to 1 and advances it before recording (first try had no buildings at all).
import sys, time, json, base64
from shotlib import *
OUT = sys.argv[1]; MODE = sys.argv[2]
ERA = int(sys.argv[3]) if len(sys.argv) > 3 else 5
c = start('PZSG-3RB4', 800, 800, 1)
for i in range(24):
    s = st(c)
    if s['era'] >= ERA or s['phase'] != 'play': break
    autostep(c, 1)
print('state', st(c)['era'], st(c)['phase'])
time.sleep(2.5)
key(c, 'Space', ' ', 32)
css(c, 'hideui', '#app > *:not(canvas), #app > *:not(canvas) * { visibility: hidden !important; opacity: 0 !important; }')
ZOOM = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
set_zoom(c, ZOOM)
time.sleep(1.5)
d = json.loads(c.ev("JSON.stringify((d => ({zoom: d.zoom, cam: d.cam, view: d.view, cv: [...document.querySelectorAll('canvas')].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), ctr: d.project([0,0,0], 0)}))(window.planet.debug()))"))
print(d)
c.ev("window.planet.setSpeed(1); 1")
time.sleep(2.0)
print('verts', c.ev('JSON.stringify(window.planet.debug().verts)'))
c.ev("window.planet.setAttract(true); 1")
c.vt_pause()
c.ev("window.planet.setSpeed(1); window.planet.debug().advance(4); 1")
print('verts', c.ev('JSON.stringify(window.planet.debug().verts)'))
if MODE == 'test':
    for k in range(3):
        c.ev("window.planet.debug().advance(3.68); 1")
        open(OUT + '/t%d.png' % k, 'wb').write(base64.b64decode(c.grab((0, 0, 800, 800))))
        print('q', c.ev("JSON.stringify(Array.from(window.planet.debug().Q))"))
else:
    N = 72
    qs = []
    v = json.loads(c.ev("JSON.stringify((d => [d.view.cx, d.view.cy, d.view.pxPerUnit, d.zoom])(window.planet.debug()))")); print('view', v)
    q0 = c.ev("JSON.stringify(Array.from(window.planet.debug().Q))")
    frames = []
    for k in range(N):
        frames.append(c.grab((0, 0, 800, 800)))
        qs.append(json.loads(c.ev("JSON.stringify(Array.from(window.planet.debug().Q))")))
        c.ev("window.planet.debug().advance(1.83); 1")
    print('q0', q0); print('qN', c.ev("JSON.stringify(Array.from(window.planet.debug().Q))"))
    c.vt_off()
    dots = [abs(sum(a * b for a, b in zip(qs[0], q))) for q in qs]
    best = max(range(55, N), key=lambda j: dots[j])
    print('loop at', best, [round(d, 4) for d in dots[best - 2:best + 3]], 'step1', round(dots[1], 5))
    frames = frames[:best]; N = best
    open(OUT + '/raw000.png', 'wb').write(base64.b64decode(frames[0]))
    c.size(630, 500, 1)
    c.nav('http://localhost:8123/itch/src/cover.html', 2)
    css(c, 'anim', '.planet { background-size: 800px 800px !important; background-position: %dpx %dpx !important; background-repeat: no-repeat !important; }' % (round(400 - v[0]), round(400 - v[1])))
    for k, b64 in enumerate(frames):
        c.ev("(async () => { const u = 'data:image/png;base64,%s'; const im = new Image(); im.src = u; await im.decode(); document.querySelector('.planet').style.backgroundImage = 'url(' + u + ')'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return 1; })()" % b64)
        open(OUT + '/c%03d.png' % k, 'wb').write(base64.b64decode(c.grab((0, 0, 630, 500))))
    print('done', N)
