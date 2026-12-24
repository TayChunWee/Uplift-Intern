// 地形：八块地貌、海和池塘、山、树石，以及地面的颜色。
// 纯画面，不影响结算：居民会绕开水和山，采集只看附近有什么树、石头、动物。
//
// 六个村落大致在正八面体的六个顶点上，它们之间正好空出八块地方（八个面的中心）。
// 每块分给一种地貌：三片海，其余是雪原、沙漠、秋林、花林、高地。这样星球转到哪一面都不一样，也好认方向。
import { makeRng, next } from '../../rng.js';
import { TAU, C, clamp, dot, cross, norm, anyPerp, tangentToward, moveAlong, angleBetween, icoSphere } from './glkit.js';
import { PLANET_R, U, VILLAGE_RADIUS, DROP_ZONE, rnd, randomDir, polar } from './scale.js';

const R = PLANET_R;
const REGION_KINDS = ['sea', 'sea', 'sea', 'snow', 'desert', 'autumn', 'blossom', 'highland'];

// 各地貌长多密（rate = 随机一点真的长东西的机会）、长什么：mix 依次是 树、针叶树、灌木 的累计比例，其余是石头
const GROWTH = {
  snow: { rate: 0.3, mix: [0, 0.68, 0.72] },
  desert: { rate: 0.2, mix: [0, 0, 0.68] },
  autumn: { rate: 0.75, mix: [0.74, 0.74, 0.86] },
  blossom: { rate: 0.38, mix: [0.72, 0.72, 0.9] },
  highland: { rate: 0.5, mix: [0.04, 0.62, 0.66] },
};
const DECO_MAX = 1150;

function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(next(rng) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** axes：生成村落时用的三根互相垂直的轴；villages：六个村落（只用到中心位置 c） */
export function createTerrain(rng, axes, villages) {
  // 地形噪声：几组正弦波叠加，用来分出草地深浅和森林
  const waves = Array.from({ length: 5 }, (_, i) => ({ d: randomDir(rng), f: 3 + i * 2.4, ph: next(rng) * TAU, a: 1 / (1 + i * 0.5) }));
  const noise = (p) => {
    let n = 0;
    for (const w of waves) n += Math.sin(dot(p, w.d) * w.f * Math.PI + w.ph) * w.a;
    return n; // 大约在 -2.2 … 2.2
  };

  // ── 八块地貌 ──
  const [ax, ay, az] = axes;
  const kinds = shuffle(rng, [...REGION_KINDS]);
  const regions = [];
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      for (const sz of [1, -1]) {
        const c = norm([0, 1, 2].map((k) => ax[k] * sx + ay[k] * sy + az[k] * sz));
        const kind = kinds[regions.length];
        // 再大也不能伸进村子的投放范围：那里只能是草地，绿色的可投范围才看得清
        const room = Math.min(...villages.map((v) => angleBetween(c, v.c))) - (DROP_ZONE + 5) * U;
        regions.push({ kind, c, r: clamp(room, 0.2, kind === 'sea' ? 0.42 : 0.56) });
      }
    }
  }
  /** p 在哪种地貌里、有多深入（0–1）；不在任何一块里返回 null。海不算（见 pondAt） */
  const regionAt = (p) => {
    const wob = noise(p) * 0.035; // 边界跟着地形弯一弯，不是正圆
    let best = null;
    for (const g of regions) {
      if (g.kind === 'sea') continue;
      const d = angleBetween(p, g.c) + wob;
      if (d > g.r) continue;
      const k = clamp((g.r - d) / (g.r * 0.3), 0, 1);
      if (!best || k > best.k) best = { kind: g.kind, k };
    }
    return best;
  };

  // ── 海和池塘 ──
  const ponds = [];
  const addPond = (c, r, sea) => {
    const e1 = anyPerp(c);
    ponds.push({ c, r, sea, e1, e2: cross(c, e1), wob: [next(rng) * TAU, next(rng) * TAU, next(rng) * TAU], isle: null });
  };
  for (const g of regions) if (g.kind === 'sea') addPond(g.c, g.r, true);
  for (let tries = 0; tries < 400 && ponds.length < 11; tries++) {
    const c = randomDir(rng);
    const r = rnd(rng, 10, 20) * U;
    if (villages.some((v) => angleBetween(c, v.c) < (DROP_ZONE + 3) * U + r)) continue; // 可投范围里没有水
    if (ponds.some((p) => angleBetween(c, p.c) < p.r + r + 0.08)) continue;
    if (regions.some((g) => g.kind === 'desert' && angleBetween(c, g.c) < g.r)) continue;
    addPond(c, r, false);
  }
  // 每片海中间一座小岛
  for (const sea of ponds) if (sea.sea) sea.isle = { p: polar(sea.c, sea.e1, sea.e2, next(rng) * TAU, sea.r * 0.12), r: rnd(rng, 5, 7) * U };
  /**
   * 水面在 p 那个方位上伸到离中心多远。最宽处等于 r：居民和动物按 r 绕着走，不会踩进水里。
   */
  const coastAt = (pond, p) => {
    const b = Math.atan2(dot(p, pond.e2), dot(p, pond.e1));
    const w = pond.wob;
    const k = pond.sea
      ? 0.86 + 0.08 * Math.sin(b * 2 + w[0]) + 0.045 * Math.sin(b * 5 + w[1]) + 0.025 * Math.sin(b * 9 + w[2])
      : 0.89 + 0.08 * Math.sin(b * 2 + w[0]) + 0.03 * Math.sin(b * 3 + w[1]);
    return pond.r * Math.min(1, k);
  };
  /** p 靠近哪片水（岸边留一圈）：{ pond, d }，d 是离水中心多远；都不靠近返回 null */
  const pondAt = (p) => {
    for (const pond of ponds) {
      const d = angleBetween(p, pond.c);
      if (d < pond.r + 5 * U) return { pond, d };
    }
    return null;
  };

  // ── 山：高地上连成一片，雪原上几座，沙漠里是平顶的岩台。离村落、水、村落之间的路都远远的 ──
  const roads = [];
  for (let i = 0; i < villages.length; i++) {
    for (let j = i + 1; j < villages.length; j++) {
      const a = villages[i].c, b = villages[j].c;
      roads.push([a, b, norm(cross(a, b))]);
    }
  }
  const nearRoad = (p, gap) => roads.some(([a, b, n]) => Math.abs(dot(p, n)) < Math.sin(gap) && dot(cross(a, p), n) > 0 && dot(cross(p, b), n) > 0);
  const peaks = []; // { p, r, h, mesa, cos }：r 是底部半径（长度单位）；cos 用来快速判断一个点是不是在山脚下
  const raise = (g, spread, [r0, r1], tall, mesa = false) => {
    for (let tries = 0; tries < 40; tries++) {
      const p = moveAlong(g.c, tangentToward(g.c, randomDir(rng)), next(rng) * g.r * spread);
      const r = rnd(rng, r0, r1);
      if (villages.some((v) => angleBetween(p, v.c) < (VILLAGE_RADIUS + 24 + r) * U)) continue;
      if (ponds.some((pond) => angleBetween(p, pond.c) < pond.r + (r + 5) * U)) continue;
      if (nearRoad(p, (r + 6) * U)) continue;
      if (peaks.some((m) => angleBetween(p, m.p) < (m.r + r) * 0.62 * U)) continue;
      peaks.push({ p, r, h: r * tall * rnd(rng, 0.85, 1.15), mesa, cos: Math.cos((r + 3) * U) });
      return;
    }
  };
  for (const g of regions) {
    if (g.kind === 'highland') for (let i = 0; i < 9; i++) raise(g, 0.7, i < 3 ? [11, 14] : [5.5, 9], 1.5);
    else if (g.kind === 'snow') for (let i = 0; i < 4; i++) raise(g, 0.6, [7.5, 11], 1.5);
    else if (g.kind === 'desert') for (let i = 0; i < 4; i++) raise(g, 0.65, [5.5, 9], 0.95, true);
  }
  const onPeak = (p) => peaks.some((m) => dot(p, m.p) > m.cos);

  return { regions, ponds, peaks, noise, regionAt, pondAt, coastAt, onPeak };
}

/** 树、灌木、石头。它们可以被采走，所以是一样样单独的东西：{ p, kind, look, s, v, yaw, gone, backAt } */
export function plantDeco(rng, land, plots) {
  const deco = [];
  const plotGap = Math.cos(9.5 * U);
  const gapCos = Math.cos(3.1 * U);
  // 按格子存已经种下的，找邻居不用把一千多样东西挨个比一遍
  const cell = 3.2 * U;
  const grid = new Map();
  const keyOf = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  const cellOf = (p) => p.map((v) => Math.floor(v / cell));
  const crowded = (p) => {
    const [x, y, z] = cellOf(p);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) if (grid.get(keyOf(x + i, y + j, z + k))?.some((d) => dot(p, d.p) > gapCos)) return true;
      }
    }
    return false;
  };
  const plant = (p, kind, look) => {
    const d = { p, kind, look, s: rnd(rng, 0.8, 1.3) * (kind === 'rock' ? 1.5 : 1), v: next(rng), yaw: next(rng) * TAU, gone: false, backAt: 0 };
    deco.push(d);
    const key = keyOf(...cellOf(p));
    if (grid.has(key)) grid.get(key).push(d);
    else grid.set(key, [d]);
  };

  for (let tries = 0; tries < 24000 && deco.length < DECO_MAX; tries++) {
    const p = randomDir(rng);
    const reg = land.regionAt(p);
    const grow = reg && reg.k > 0.45 ? GROWTH[reg.kind] : null;
    const forest = !grow && land.noise(p) < -0.55; // 普通草地上，森林长在噪声值低的地方
    if (grow ? next(rng) > grow.rate : !forest && next(rng) > 0.07) continue;
    if (land.pondAt(p) || land.onPeak(p)) continue;
    if (plots.some((pl) => dot(p, pl.p) > plotGap)) continue;
    if (crowded(p)) continue;
    const roll = next(rng);
    const [tree, pine, shrub] = grow ? grow.mix : forest ? [0.5, 0.84, 0.84] : [0.4, 0.4, 0.66];
    plant(p, roll < tree ? 'tree' : roll < pine ? 'pine' : roll < shrub ? 'shrub' : 'rock', grow ? reg.kind : null);
  }
  // 小岛上的椰子树
  for (const { isle } of land.ponds) {
    if (!isle) continue;
    const e1 = anyPerp(isle.p);
    const e2 = cross(isle.p, e1);
    for (let i = 0; i < 4; i++) plant(polar(isle.p, e1, e2, i * 1.9 + next(rng), rnd(rng, 1.2, 4) * U), i === 3 ? 'rock' : 'tree', i === 3 ? null : 'palm');
  }
  return deco;
}

// ───── 地面 ─────
let sphere = null; // 细分球只算一次：pts = 单独的点（单位向量），tri = 每个三角形三个点的编号
function sphereGrid() {
  if (sphere) return sphere;
  const src = icoSphere(6);
  const tri = new Uint32Array(src.length / 3);
  const pts = [];
  const seen = new Map();
  for (let i = 0; i < tri.length; i++) {
    const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2];
    const id = Math.round(x * 40000) * 6.7e9 + Math.round(y * 40000) * 81000 + Math.round(z * 40000);
    let n = seen.get(id);
    if (n === undefined) {
      n = pts.length;
      seen.set(id, n);
      pts.push([x, y, z]);
    }
    tri[i] = n;
  }
  sphere = { pts, tri };
  return sphere;
}

const LAND = { forest: C('#5fb96b'), grass: C('#7ccf7a'), meadow: C('#93da86'), sunny: C('#b5e08a') };
// 各地貌的地面：[底色, 起伏处的颜色]
const GROUND = {
  snow: [C('#f1f6ff'), C('#d9e6fb')],
  desert: [C('#f4d391'), C('#e8ba76')],
  autumn: [C('#d9c46a'), C('#c9a352')],
  blossom: [C('#b2e69c'), C('#e9d6cf')],
  highland: [C('#7fc08d'), C('#a9c79a')],
};
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 1];
const sm = (lo, hi, v) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * 星球表面。颜色按顶点算、在面内渐变；水的颜色、沙滩、浪花由着色器画（见 glkit.js 的 FRAG）：
 * 透明度写成 3 + s，s > 0 是水、数值是离岸多深，s < 0 是陆地、绝对值是离岸多远（夹在 -1…1）。
 */
export function buildSurface(mesh, land) {
  const { pts, tri } = sphereGrid();
  const landAt = (p) => {
    const n = land.noise(p);
    let c = mix(LAND.forest, LAND.grass, sm(-0.8, -0.35, n));
    c = mix(c, LAND.meadow, sm(0.1, 0.6, n));
    c = mix(c, LAND.sunny, sm(0.85, 1.35, n));
    const m = land.noise([p[1], p[2], p[0]]);
    const reg = land.regionAt(p);
    if (reg) c = mix(c, mix(GROUND[reg.kind][0], GROUND[reg.kind][1], sm(0.1, 0.9, m)), sm(0, 1, reg.k));
    const k = 1 + m * 0.03; // 大片的明暗起伏
    return [c[0] * k, c[1] * k, c[2] * k, 1];
  };
  const cols = [];
  const low = new Float32Array(pts.length); // 水面比地面低一点，岸边才有高低
  pts.forEach((p, i) => {
    const c = landAt(p);
    let shore = -1;
    for (const pond of land.ponds) {
      const d = angleBetween(p, pond.c);
      if (d > pond.r + 10 * U) continue; // 沙滩最宽 7 个单位，再远就是普通地面
      let s = clamp((land.coastAt(pond, p) - d) / (pond.sea ? 0.13 : 0.075), -1, 1);
      if (pond.isle) s = Math.min(s, clamp((angleBetween(p, pond.isle.p) - pond.isle.r) / 0.06, -1, 1));
      shore = Math.max(shore, s);
    }
    c[3] = 3 + shore;
    low[i] = sm(-0.05, 0.4, shore);
    cols.push(c);
  });
  mesh._ensure(tri.length);
  for (let i = 0; i < tri.length; i += 3) {
    // 每个面的亮度略有不同，留一点手工拼的质感
    const k = 0.985 + ((((i / 3) * 2654435761) >>> 0) % 1000) / 1000 * 0.03;
    for (let v = 0; v < 3; v++) {
      const n = tri[i + v];
      const p = pts[n], c = cols[n], h = R - low[n];
      mesh._vert(p[0] * h, p[1] * h, p[2] * h, p[0], p[1], p[2], [c[0] * k, c[1] * k, c[2] * k, c[3]]);
    }
  }
}

// ───── 山和花草 ─────
const ROCK_LOW = C('#8d9a86'), ROCK = C('#9c97ab'), ROCK_HI = C('#b3aec2'), SNOW = C('#f7f9ff');
const SAND = [C('#cf7f52'), C('#eab07a'), C('#b96a48')], SAND_TOP = C('#e09a68');

const place = (mesh, p, height, scale) => {
  const f = anyPerp(p);
  mesh.setFrame(cross(p, f), p, f, [p[0] * height, p[1] * height, p[2] * height], scale);
};

/** 一座山：四圈顶点，中间两圈的半径和高低随便抖一下，棱面分明才像山。mesa = 平顶的岩台 */
function buildPeak(mesh, peak, rng) {
  const { r, h, mesa } = peak;
  place(mesh, peak.p, R - 0.5, 1);
  mesh.rotY(next(rng) * TAU);
  const sides = mesa ? 9 : 8;
  const levels = mesa ? [[1, 0], [0.86, 0.38], [0.84, 0.58], [0.74, 1]] : [[1, 0], [0.62, 0.34], [0.36, 0.62], [0, 1]];
  const at = (x, y, z) => [mesh._wx(x, y, z), mesh._wy(x, y, z), mesh._wz(x, y, z)];
  const rings = levels.map(([k, y], li) =>
    Array.from({ length: sides }, (_, i) => {
      const a = ((i + (li % 2) * 0.5) / sides) * TAU;
      const inner = li > 0 && k > 0;
      const rr = r * k * (inner ? 0.86 + next(rng) * 0.28 : 1);
      const yy = h * (y + (li === 1 || li === 2 ? (next(rng) - 0.5) * 0.12 : 0));
      return at(Math.cos(a) * rr, yy, Math.sin(a) * rr);
    })
  );
  const c = at(0, h * 0.25, 0);
  const tri = (a, b, d, col) => mesh._tri(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], c[0], c[1], c[2], col, false);
  mesh._ensure(sides * 24);
  for (let li = 0; li < 3; li++) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const lo = rings[li], hi = rings[li + 1];
      const roll = next(rng);
      let a = SAND[li], b = SAND[li];
      if (!mesa) {
        // 山脚是石头和草皮，山腰的雪参差不齐，山尖全白
        a = [roll < 0.5 ? ROCK_LOW : ROCK, roll < 0.55 ? SNOW : ROCK_HI, SNOW][li];
        b = [ROCK, ROCK_HI, SNOW][li];
      }
      if (li % 2) {
        tri(lo[i], hi[i], hi[j], a);
        tri(lo[i], lo[j], hi[j], b);
      } else {
        tri(lo[i], lo[j], hi[i], b);
        tri(lo[j], hi[i], hi[j], a);
      }
    }
  }
  if (mesa) for (let i = 0; i < sides; i++) tri(rings[3][i], rings[3][(i + 1) % sides], at(0, h, 0), SAND_TOP);
}

const PETALS = ['#ffffff', '#ffd166', '#ff9ab5', '#c9a6ff', '#ff8a5c', '#9fe6ff'].map((h) => C(h));
const BLADE = [C('#5fb96b'), C('#8fd67a'), C('#4fa862')];
const STEM = C('#5aa860'), CAP_RED = C('#e8554d'), CAP_TAN = C('#e8c98f'), STALK = C('#f6efe0'), HEART = C('#ffd166');

/** 所有的山，接在地面网格后面 */
export function buildPeaks(mesh, land, rng) {
  for (const peak of land.peaks) buildPeak(mesh, peak, rng);
}

/** 草地上哪儿长什么：花、草丛、蘑菇。返回的顺序是随机的，所以拉远时只画前三分之一也还是匀的 */
export function plantFlora(land, plots, rng) {
  const out = [];
  const plotCos = Math.cos(9 * U);
  for (let i = 0; i < 6200; i++) {
    const p = randomDir(rng);
    const roll = next(rng);
    const turn = next(rng) * TAU;
    const size = rnd(rng, 0.75, 1.3);
    const pick = next(rng);
    if (land.pondAt(p) || land.onPeak(p)) continue;
    if (plots.some((pl) => dot(p, pl.p) > plotCos)) continue;
    const reg = land.regionAt(p);
    const bare = reg && reg.k > 0.4 && (reg.kind === 'desert' || reg.kind === 'snow');
    if (bare && pick < 0.93) continue; // 沙漠和雪原上几乎不长花草
    const n = land.noise(p);
    let kind;
    if (n < -0.55) kind = roll < 0.35 ? 'cap' : roll < 0.6 ? 'fern' : null; // 森林里：蘑菇，偶尔一丛草
    else if (n > 0.1 && roll < 0.6) kind = 'bloom'; // 草甸上：一朵小花
    else if (roll < 0.75) kind = 'tuft';
    if (kind) out.push({ p, kind, turn, size, pick });
  }
  return out;
}

export function buildFlora(mesh, { p, kind, turn, size, pick }) {
  place(mesh, p, R - 0.05, size);
  mesh.rotY(turn);
  if (kind === 'cap') {
    mesh.tube(0, 0, 0, 0, 0.5, 0, 0.14, 0.1, 5, STALK);
    mesh.at(0, 0.45, 0, () => mesh.lathe([[0.42, 0], [0.36, 0.16], [0.16, 0.3], [0, 0.34]], 6, pick < 0.6 ? CAP_RED : CAP_TAN, false, true));
  } else if (kind === 'bloom') {
    // 一根茎，一圈花瓣，一点花心
    mesh.tube(0, 0, 0, 0, 0.55, 0, 0.05, 0.04, 4, STEM);
    mesh.at(0, 0.5, 0, () => mesh.lathe([[0.1, 0], [0.42, 0.14], [0.34, 0.2], [0.12, 0.16]], 6, PETALS[Math.floor(pick * PETALS.length) % PETALS.length], false));
    mesh.at(0, 0.66, 0, () => mesh.ball(0.12, HEART, 0));
  } else {
    const tall = kind === 'fern' ? 0.8 : 0.7;
    for (let k = 0; k < 3; k++) mesh.at(Math.cos(k * 2.1) * 0.22, 0, Math.sin(k * 2.1) * 0.22, () => mesh.cyl(0.13, 0, tall + k * 0.28, 3, BLADE[k]));
  }
}
