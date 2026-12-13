import time, json, math, base64, sys
from shotlib import *

ITEM = sys.argv[1] if len(sys.argv) > 1 else 'duck'
CLIP = (335, 56, 640, 400)
c = start('PZSG-3RB4', 1320, 760, 1)
autostep(c, 4)
s = st(c); print('era', s['era'], 'sec', s['sec'], 'energy', round(s['energy'], 2))
time.sleep(2.5)
key(c, 'Space', ' ', 32)
# drop on the village that has been given the least, so the favouritism warning does not show
c.call('Runtime.evaluate', expression="(async () => { window.__S = await import('/src/state.js'); return 1; })()", awaitPromise=True)
counts = json.loads(c.ev("JSON.stringify((s => { const n = window.__S.giftCounts(s); return s.villages.map((v, i) => window.__S.isVillageFounded(s, i) ? n[i] : null); })(window.ui.state()))"))
VI = min((i for i, n in enumerate(counts) if n is not None), key=lambda i: counts[i])
print('gifts', counts, 'village', VI)
print('aim', aim(c, VI, 655, 290, 2.3))
key(c, 'Digit1', '1', 49)
for ITEM in sys.argv[1:] or ['duck']:
    t = tile(c, ITEM)
    if 'off' not in t[2] and 'locked' not in t[2] and t[3]: break
print(ITEM, t)
assert 'off' not in t[2] and 'locked' not in t[2] and t[3], t
p = proj(c, VI)

# probe for a free spot, then cancel the drag by letting go over the cargo panel
c.mouse('mouseMoved', t[0], t[1]); c.mouse('mousePressed', t[0], t[1], 'left', 1, 1)
spots = []
for rad in (70, 100, 45, 130):
    for k in range(10):
        a = k * math.pi / 5 + 0.3
        x, y = p[0] + rad * math.cos(a), p[1] + 30 + rad * math.sin(a) * 0.7
        if not (CLIP[0] + 60 < x < CLIP[0] + CLIP[2] - 60 and CLIP[1] + 170 < y < CLIP[1] + CLIP[3] - 40):
            continue
        c.mouse('mouseMoved', x, y, 'left', 1)
        time.sleep(0.2)
        if not blocked(c):
            spots.append((x, y))
    if len(spots) >= 4: break
c.mouse('mouseMoved', p[0], p[1], 'left', 1)
time.sleep(0.3)
assert blocked(c), 'village centre should be a no-drop spot'
c.mouse('mouseReleased', p[0], p[1], 'left', 0, 1)
c.mouse('mouseMoved', 660, 740)
time.sleep(0.3)
print('after cancel', tile(c, ITEM), 'tech', c.ev('window.ui.state().tech'), 'pending', c.ev('window.ui.state().pending.length'))
print('spots', [(round(x), round(y)) for x, y in spots])
time.sleep(5.5)
before = st(c)['energy']
DT = 80
frames = []
c.vt_pause()
def step(n=1):
    for _ in range(n):
        c.vt_step(DT)
        frames.append(c.grab(CLIP))
t1 = time.time()
step(8)
print('per frame', round((time.time() - t1) / 8, 2), 's')
tx, ty = spots[0]
c.mouse('mouseMoved', t[0], t[1]); c.mouse('mousePressed', t[0], t[1], 'left', 1, 1)
N = 11
for i in range(1, N + 1):
    u = i / N; u = u * u * (3 - 2 * u)
    c.mouse('mouseMoved', t[0] + (tx - t[0]) * u, t[1] + (ty - t[1]) * u, 'left', 1)
    step()
step(7)
for sx, sy in spots:
    c.mouse('mouseMoved', sx, sy, 'left', 1)
    step()
    if not blocked(c):
        tx, ty = sx, sy; break
c.mouse('mouseReleased', tx, ty, 'left', 0, 1)
drop = len(frames)
c.mouse('mouseMoved', 660, 740)
step(72)
print('frames', len(frames), 'drop at frame', drop, 'energy', before, '->', st(c)['energy'], 'zoom', c.ev('window.planet.debug().zoom'))
for i, b64 in enumerate(frames):
    open('gif/f%03d.png' % i, 'wb').write(base64.b64decode(b64))
json.dump({'dt': DT, 'n': len(frames), 'drop': drop}, open('gif/times.json', 'w'))
