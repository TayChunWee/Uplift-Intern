import json, base64, sys, time
from cdp import CDP, PORT, WEB
OUT = sys.argv[1]
skip = int(sys.argv[2]) if len(sys.argv) > 2 else 1
meta = json.load(open('gif/times.json'))
import urllib.request
urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:%d/json/new?%s/itch/src/gif-encoder.html' % (PORT, WEB), method='PUT')).read()
time.sleep(1.5)
c = CDP(match='gif-encoder')
c.size(980, 620, 1)
# optional third argument: stop after this many frames (e.g. just before the ground camera closes)
idx = list(range(0, min(meta['n'], int(sys.argv[3]) if len(sys.argv) > 3 else meta['n']), skip))
t0 = time.time()
for k, i in enumerate(idx):
    b64 = base64.b64encode(open('gif/f%03d.png' % i, 'rb').read()).decode()
    delay = meta['dt'] * skip if k < len(idx) - 1 else 2600
    c.ev("addFrame('data:image/png;base64,%s', %d)" % (b64, delay))
print('loaded', len(idx), round(time.time() - t0, 1), 's')
r = json.loads(c.ev("encodeGif()"))
open(OUT, 'wb').write(base64.b64decode(r.pop('b64')))
print(r)
n = len(idx)
pick = sorted(set([0, int(n * 0.2), int(n * 0.3), int(n * 0.45), int(n * 0.7), n - 1]))
print(c.ev("contactSheet(%s, 0.5)" % json.dumps(pick)), pick)
c.shot('shots/gif_sheet.png', clip=(0, 0, 960, 400))
