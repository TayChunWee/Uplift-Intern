import os, time, json, math, base64, sys
from shotlib import *

# usage: python record.py [item ...]   (writes gif/f000.png ... ; the first item that will be misread is dropped)
CLIP = (335, 122, 640, 500)  # the village above, the whole reading card below
CAM = (700, 400)              # do not drop right of and below this: the card opens there
c = start(os.environ.get('SEED') or 'PZSG-3RB4', 1320, 760, 1)
VI, ITEM = pick_reading(c, sys.argv[1:] or ['compass', 'telescope', 'clock', 'flute', 'duck'])
s = st(c); print('era', s['era'], 'sec', s['sec'], 'energy', round(s['energy'], 2))
time.sleep(2.5)
key(c, 'Space', ' ', 32)
print('aim', aim(c, VI, 655, 290, 2.3))
key(c, 'Digit1', '1', 49)
t = tile(c, ITEM)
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
        if x > CAM[0] and y > CAM[1]:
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
# Recorded in real time and then sampled every DT ms, so the motion keeps its true speed.
DT = 80
c.call('Page.enable')
c.call('Page.startScreencast', format='jpeg', quality=95, maxWidth=1320, maxHeight=760, everyNthFrame=1)
c.pump(0.7)
tx, ty = spots[0]
c.mouse('mouseMoved', t[0], t[1]); c.mouse('mousePressed', t[0], t[1], 'left', 1, 1)
N = 22
for i in range(1, N + 1):
    u = i / N; u = u * u * (3 - 2 * u)
    c.mouse('mouseMoved', t[0] + (tx - t[0]) * u, t[1] + (ty - t[1]) * u, 'left', 1)
    c.pump(0.04)
c.pump(0.6)
for sx, sy in spots:
    c.mouse('mouseMoved', sx, sy, 'left', 1)
    c.pump(0.08)
    if not blocked(c):
        tx, ty = sx, sy; break
c.mouse('mouseReleased', tx, ty, 'left', 0, 1)
c.mouse('mouseMoved', 660, 740)
c.pump(float(os.environ.get('AFTER') or 7))
c.call('Page.stopScreencast')
cast = c.cast
t0, t1 = cast[0][0], cast[-1][0]
n, k = int((t1 - t0) * 1000 / DT), 0
print('recorded', len(cast), 'frames in', round(t1 - t0, 1), 's;', n, 'kept; energy', before, '->', st(c)['energy'])
for i in range(n):
    while k + 1 < len(cast) and cast[k + 1][0] <= t0 + i * DT / 1000: k += 1
    open('gif/full%03d.jpg' % i, 'wb').write(base64.b64decode(cast[k][1]))
import subprocess
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-start_number', '0', '-i', 'gif/full%03d.jpg', '-vf', 'crop=%d:%d:%d:%d' % (CLIP[2], CLIP[3], CLIP[0], CLIP[1]), '-start_number', '0', 'gif/f%03d.png'], check=True)
json.dump({'dt': DT, 'n': n}, open('gif/times.json', 'w'))
