// 贴在地面上的半透明色块：建筑脚下接地的深色、村子中心踩出来的空地、云落下的影子。
// 颜色写在顶点上，从中间往外渐渐透明；每个点都按到球心的距离投到球面上，大一点的色块也不会翘起来。
import { C, TAU, anyPerp, cross } from './glkit.js';
import { PLANET_R, FOOTPRINT, polar, activeVillages } from './sim.js';

const U = 1 / PLANET_R;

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

const SHADE = C('#10281f');
const DIRT = C('#d9bd84');

/** 村子中心的空地和每座建筑脚下的影子。只在换时代、建筑盖好时重建 */
export function buildGround(mesh, world) {
  const era = Math.max(0, world.era);
  const villages = activeVillages(world);
  // 先画空地，影子叠在它上面
  for (const v of villages) {
    const r = 9 + era * 0.4;
    const wobble = (b) => 1 + 0.17 * Math.sin(b * 3 + v.rot) + 0.09 * Math.sin(b * 7 + v.rot * 2.3);
    softPatch(mesh, v.c, [[r * 0.55, 0.62], [r * 0.82, 0.45], [r * 1.12, 0]], DIRT, 0.06, 28, wobble);
  }
  for (const v of villages) {
    for (const plot of v.plots) {
      // 田地本身就是贴地的一块，不用影子
      if (!plot.type || plot.type === 'field') continue;
      const f = FOOTPRINT[plot.type] ?? 4;
      softPatch(mesh, plot.p, [[f * 0.75, 0.46], [f * 0.98, 0.27], [f * 1.32, 0]], SHADE, 0.11, 16);
    }
  }
}
