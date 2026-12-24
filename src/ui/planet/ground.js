// 贴在地面上的半透明色块：村子里的路、中心踩出来的空地、建筑和树脚下的影子、云落下的影子。
// 颜色写在顶点上，从中间往外渐渐透明；每个点都按到球心的距离投到球面上，大一点的色块也不会翘起来。
import { C, TAU, anyPerp, cross, norm, tangentToward, moveAlong, angleBetween } from './glkit.js';
import { PLANET_R, U, polar } from './scale.js';
import { FOOTPRINT, activeVillages } from './sim.js';

/**
 * 以方向 p 为中心的一块软边色块。rings：从里到外的 [半径（长度单位）, 不透明度]，第一圈之内是实心的。
 * wobble(方位角) 返回半径的倍率，用来把边缘弄得不规则。
 */
export function softPatch(mesh, p, rings, col, height, sides = 14, wobble = null) {
  const e1 = anyPerp(p);
  const e2 = cross(p, e1);
  const h = PLANET_R + height;
  const colors = rings.map(([, a]) => [col[0], col[1], col[2], a]);
  mesh._ensure(sides * rings.length * 6);
  const ring = (b) => {
    const k = wobble ? wobble(b) : 1;
    return rings.map(([r]) => polar(p, e1, e2, b, r * k * U));
  };
  const put = (d, c) => mesh._vert(d[0] * h, d[1] * h, d[2] * h, d[0], d[1], d[2], c);
  let prev = ring(0);
  for (let i = 1; i <= sides; i++) {
    const next = ring((i / sides) * TAU);
    // 中心的扇形
    put(p, colors[0]); put(prev[0], colors[0]); put(next[0], colors[0]);
    for (let k = 1; k < rings.length; k++) {
      put(prev[k - 1], colors[k - 1]); put(prev[k], colors[k]); put(next[k], colors[k]);
      put(prev[k - 1], colors[k - 1]); put(next[k], colors[k]); put(next[k - 1], colors[k - 1]);
    }
    prev = next;
  }
}

/** 从 a 到 b 的一条软边小路。half：半宽（长度单位）；bend：中间往旁边弯出去多少 */
function softStrip(mesh, a, b, half, col, alpha, height, bend) {
  const len = angleBetween(a, b);
  const n = Math.max(3, Math.ceil(len / (2.4 * U)));
  const h = PLANET_R + height;
  const colors = [0, alpha, alpha, 0].map((k) => [col[0], col[1], col[2], k]); // 横着看：两边透明，中间实
  const start = tangentToward(a, b);
  const rows = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p0 = moveAlong(a, start, len * t);
    const side = cross(p0, tangentToward(p0, t < 0.5 ? b : a)).map((v) => (t < 0.5 ? v : -v)); // 过了一半改看起点，免得走到终点时方向算不出来
    const p = moveAlong(p0, side, Math.sin(t * Math.PI) * bend * U);
    const w = half * (1 + 0.12 * Math.sin(t * 9 + bend));
    rows.push([1.55, 0.85, -0.85, -1.55].map((k) => moveAlong(p, side, k * w * U)));
  }
  mesh._ensure(n * 18);
  const put = (d, c) => mesh._vert(d[0] * h, d[1] * h, d[2] * h, d[0], d[1], d[2], c);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      put(rows[i][k], colors[k]); put(rows[i][k + 1], colors[k + 1]); put(rows[i + 1][k + 1], colors[k + 1]);
      put(rows[i][k], colors[k]); put(rows[i + 1][k + 1], colors[k + 1]); put(rows[i + 1][k], colors[k]);
    }
  }
}

const SHADE = C('#10281f');
const DIRT = C('#d9bd84');
// 路面：[从第几个时代起, 颜色, 半宽, 浓淡]。土路 → 石板路 → 柏油路
const ROADS = [
  [0, DIRT, 0.75, 0.3],
  [1, DIRT, 0.75, 0.55],
  [2, DIRT, 1.0, 0.55],
  [4, C('#cfc3a8'), 1.35, 0.75],
  [7, C('#8d8ea6'), 1.6, 0.85],
];

/** 内圈的房子直通村子中心，外圈的接到最近的里圈建筑：看起来是一张路网，不是一把扇子 */
function buildRoads(mesh, v, era) {
  const [, col, half, alpha] = [...ROADS].reverse().find((r) => era >= r[0]);
  const ringOf = (plot) => angleBetween(plot.p, v.c) / U;
  v.plots.forEach((plot, i) => {
    if (!plot.type || plot.role === 'landmark') return;
    let to = v.c;
    if (ringOf(plot) > 18) {
      const inner = v.plots.filter((o) => o.type && ringOf(o) < ringOf(plot) - 5);
      if (inner.length) to = inner.reduce((a, b) => (angleBetween(b.p, plot.p) < angleBetween(a.p, plot.p) ? b : a)).p;
    }
    softStrip(mesh, plot.p, to, half, col, alpha, 0.07 + (i % 3) * 0.004, (plot.v - 0.5) * 5);
  });
}

/** 村子中心的空地、路，和每座建筑脚下的影子。只在换时代、建筑盖好时重建 */
export function buildGround(mesh, world) {
  const era = Math.max(0, world.era);
  const villages = activeVillages(world);
  // 先画空地，影子叠在它上面
  for (const v of villages) {
    const r = 9 + era * 0.4;
    const wobble = (b) => 1 + 0.17 * Math.sin(b * 3 + v.rot) + 0.09 * Math.sin(b * 7 + v.rot * 2.3);
    softPatch(mesh, v.c, [[r * 0.55, 0.62], [r * 0.82, 0.45], [r * 1.12, 0]], DIRT, 0.06, 28, wobble);
  }
  for (const v of villages) buildRoads(mesh, v, era);
  for (const v of villages) {
    for (const plot of v.plots) {
      // 田地本身就是贴地的一块，不用影子
      if (!plot.type || plot.type === 'field') continue;
      const f = FOOTPRINT[plot.type] ?? 4;
      softPatch(mesh, plot.p, [[f * 0.75, 0.46], [f * 0.98, 0.27], [f * 1.32, 0]], SHADE, 0.11, 16);
    }
  }
}

// ───── 每帧现画的地面图案（神迹、失败的演出用） ─────
/** 从 p 出发，沿两个互相垂直的切线方向 a、b 各走 x、y 个长度单位 */
export function walk(p, a, b, x, y) {
  const d = Math.hypot(x, y);
  if (d < 1e-6) return p;
  return moveAlong(p, norm([a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]), d * U);
}

/** 贴着球面的一块圆或一圈：平的圆片大了会浮在地面上。r0 = 0 就是实心圆；soft = 越往外越淡，边缘看不出来 */
export function patch(mesh, p, a, b, r0, r1, height, col, { seg = 36, soft = false } = {}) {
  const rings = Math.max(soft ? 5 : 1, Math.ceil((r1 - r0) / 9));
  mesh._ensure(seg * rings * 6);
  const colAt = (r) => {
    if (!soft) return col;
    const k = 1 - (r / r1) ** 2;
    return [col[0], col[1], col[2], (col[3] ?? 1) * k * k];
  };
  const at = (j, r) => {
    const g = (j / seg) * TAU;
    const q = r > 0 ? walk(p, a, b, Math.cos(g) * r, Math.sin(g) * r) : p;
    return [q[0] * height, q[1] * height, q[2] * height];
  };
  const put = (q, c) => mesh._vert(q[0], q[1], q[2], 0, 0, 0, c);
  for (let k = 0; k < rings; k++) {
    const lo = r0 + ((r1 - r0) * k) / rings, hi = r0 + ((r1 - r0) * (k + 1)) / rings;
    const cl = colAt(lo), ch = colAt(hi);
    let i0 = at(0, lo), o0 = at(0, hi);
    for (let j = 1; j <= seg; j++) {
      const i1 = at(j, lo), o1 = at(j, hi);
      put(i0, cl); put(o0, ch); put(o1, ch);
      if (lo > 0) { put(i0, cl); put(o1, ch); put(i1, cl); }
      i0 = i1;
      o0 = o1;
    }
  }
}
