import time, json, sys
from cdp import CDP
from shotlib import key, set_zoom
tag = sys.argv[1] if len(sys.argv) > 1 else 'a'
c = CDP(match='')
c.size(1600, 900, 1.2)
c.ev("localStorage.setItem('upliftIntern.lang','en'); localStorage.setItem('upliftIntern.coachDone','1'); 1")
c.nav('http://127.0.0.1:8123/?debug=1&seed=PZSG-3RB4', 4)
c.ev("window.ui.start(); 1")
time.sleep(0.5)
key(c, 'Space', ' ', 32)
c.ev("document.head.insertAdjacentHTML('beforeend', '<style>#app > .console, .vlabel { opacity: 0 !important; }</style>'); 1")
c.ev("""import('/data/items.js').then(m => { const ids = m.ITEMS.map(i => i.id); const d = window.planet.debug(); const w = d.world; const v = w.villages[0];
  const n = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0]/l, a[1]/l, a[2]/l]; };
  const kinds = ['tool', 'toy', 'weapon', 'relic'];
  window.__grid = [];
  ids.forEach((id, i) => { const col = i % 6, row = Math.floor(i / 6); const x = (col - 2.5) * 11 / 160, z = (row - 1.5) * 11 / 160 + 62 / 160;
    const p = n([v.c[0] + v.e1[0] * x + v.e2[0] * z, v.c[1] + v.e1[1] * x + v.e2[1] * z, v.c[2] + v.e1[2] * x + v.e2[2] * z]);
    w.artifacts.push({ index: 1000 + i, itemId: id, interp: kinds[(i + row) % 4], p, village: v, hidden: false, born: w.time, pending: true });
    window.__grid.push(p); });
  window.__mid = n([v.c[0] + v.e2[0] * 62 / 160, v.c[1] + v.e2[1] * 62 / 160, v.c[2] + v.e2[2] * 62 / 160]);
  window.planet.clearPending(); return ids.length; })""")
def look(p_expr, zoom, tx, ty):
    c.ev("window.planet.focusOn(%s); 1" % p_expr)
    set_zoom(c, zoom)
    time.sleep(3.2)
    for _ in range(3):
        p = json.loads(c.ev("JSON.stringify(window.planet.debug().project(%s, 160))" % p_expr))
        if abs(p[0] - tx) < 20 and abs(p[1] - ty) < 20: break
        sx = min(max(p[0], 300), 1300); sy = min(max(p[1], 150), 750)
        c.mouse('mouseMoved', sx, sy); c.mouse('mousePressed', sx, sy, 'left', 1, 1)
        for i in range(1, 9):
            c.mouse('mouseMoved', sx + (tx - p[0]) * i / 8, sy + (ty - p[1]) * i / 8, 'left', 1); time.sleep(0.03)
        time.sleep(0.35); c.mouse('mouseReleased', sx + tx - p[0], sy + ty - p[1], 'left', 0, 1); time.sleep(0.8)
look('window.__mid', 6.5, 800, 450)
c.shot('shots/items_%s_top.png' % tag)
# close, tilted: two rows at a time
for k, row in enumerate((0.5, 2.5)):
    c.ev("(() => { const g = window.__grid; const a = g[%d], b = g[%d]; const m = [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; const l = Math.hypot(...m); window.__look = m.map(x => x / l); })()" % (int(row - 0.5) * 6 + 2 + 3, int(row + 0.5) * 6 + 3 - 1 if False else int(row - 0.5) * 6 + 2 + 4))
    look('window.__look', 13, 800, 520)
    c.shot('shots/items_%s_side%d.png' % (tag, k))
