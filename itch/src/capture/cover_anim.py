# The two pictures with a title on them: the animated cover (the real planet turning once) and the base picture of the banner.
# Needs the local server and a headless Chrome (see cdp.py). Writes into <out dir>.
# usage: python cover_anim.py <out dir> [test | cover | banner] [era]
#   test    a few single frames, to check the framing
#   cover   c000.png ... : one exact turn, composed into itch/src/cover.html; the last frames fade into the first ones
#   banner  base-banner.png : a town at eye level; itch/src/banner.html puts the title over it
# then, for the cover (in <out dir>; itch takes at most 3 MB):
#   ffmpeg -framerate 12.5 -i c%03d.png -vf "scale=472:375:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 cover-anim.gif
import os, sys, time, json, base64
from shotlib import *
OUT = sys.argv[1]; MODE = sys.argv[2] if len(sys.argv) > 2 else 'cover'
ERA = int(sys.argv[3]) if len(sys.argv) > 3 else 7
SEED = os.environ.get('SEED') or 'PZSG-3RB4'
os.makedirs(OUT, exist_ok=True)

def save(name, b64):
    open(os.path.join(OUT, name), 'wb').write(base64.b64decode(b64))

if MODE == 'banner':
    c = start(SEED, 1920, 600, 1)
    to_era(c, ERA)
    only_planet(c, (900, 0, 1000, 600))
    for vi, zoom in ((0, 7), (0, 9), (1, 8), (2, 8)):
        c.ev("(() => { const d = window.planet.debug(); window.planet.focusOn(d.world.villages[%d].c); })()" % vi)
        set_zoom(c, zoom)
        time.sleep(3.0)
        save('banner-%d-%d.png' % (vi, zoom), c.grab((0, 0, 1920, 600)))
    sys.exit()

W, H = 630, 500
N, FADE = 66, 6
c = start(SEED, W, H, 1)
to_era(c, ERA)
only_planet(c, (75, 108, 480, 480))  # centre (315, 348): the title sits on the sky above the planet
c.ev("(() => { const d = window.planet.debug(); window.planet.focusOn(d.world.villages[0].c); })()")
set_zoom(c, float(os.environ.get('ZOOM') or 0.92))
time.sleep(3.0)
freeze(c)
# focusOn never lets go by itself: left on, it pulls the planet back towards the village after every step, so the turn
# speeds up, slows down and wobbles. A touch of the steering keys releases it.
c.ev("window.planet.steer([1e-6, 0, 0]); window.planet.steer([0, 0, 0]); 1")
c.ev("window.__q0 = Array.from(window.planet.debug().Q); 1")
TURN = """(() => { const d = window.planet.debug(), a = %f, s = Math.sin(a / 2), w = Math.cos(a / 2), [x, y, z, q] = window.__q0;
  window.planet.zoomBy(1);  // counts as a touch, so the planet's own slow idle turn never starts half way through
  const r = [w * x + s * z, w * y + s * q, w * z - s * x, w * q - s * y]; for (let i = 0; i < 4; i++) d.Q[i] = r[i]; d.advance(0.08);
  const n = window.planet.debug().Q; return 2 * Math.acos(Math.min(1, Math.abs(r.reduce((t, v, i) => t + v * n[i], 0)))); })()"""
def frame(k):
    off = c.ev(TURN % (k * 2 * 3.141592653589793 / N))
    assert off < 0.006, 'something else is turning the planet: frame %d is off by %.4f rad' % (k, off)  # one step is 0.095 rad
    return c.grab((0, 0, W, H))

if MODE == 'test':
    for i in range(4): save('t%d.png' % i, frame(i * N // 4))
    sys.exit()

frames = [frame(k) for k in range(N + FADE)]
c.nav(WEB + '/itch/src/cover.html', 2)
for k in range(N):
    over = [frames[k], frames[N + k] if k < FADE else None]
    c.ev("""(async () => { const url = (b) => 'data:image/png;base64,' + b, el = document.querySelectorAll('.game');
      for (const [i, b] of %s.entries()) { if (b) { const im = new Image(); im.src = url(b); await im.decode(); el[i].style.backgroundImage = 'url(' + im.src + ')'; } el[i].style.opacity = i ? %f : 1; if (i && !b) el[i].style.opacity = 0; }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return 1; })()""" % (json.dumps(over), 1 - (k + 1) / (FADE + 1)))
    save('c%03d.png' % k, c.grab((0, 0, W, H)))
save('base-cover.png', frames[0])
print('done', N)
