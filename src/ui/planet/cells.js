// 把球面分成 80 块：每帧只画朝着镜头、又在画面里的那些块。背面那一半和画面外的，画了也看不见。
//
// 用法：网格按块的顺序烤（cellMarks 记下每块从第几个顶点开始），再用 cellTable 量出每块伸出多远、多高，
// 挂在缓冲区的 cells 上；画之前用 cullFor 算这一帧的镜头看得见哪些块（glkit.js 的 draw 会用）。
// 判断全部往宽里放：宁可多画一块，不能少画一棵树。
import { WORDS, clamp, dot, icoSphere, len3, norm } from './glkit.js';
import { PLANET_R } from './scale.js';

const R = PLANET_R;
const SEA = R - 1.2; // 水面比地面低一点：隔着海能看到更远的陆地
const LIFT = 3; // 换时代的光波会把东西托起来这么高（着色器里的 2.6）
const LONG = 1 / 0.34; // 影子最长是物体高度的几倍（着色器里的 max(s, 0.34)）

// 细分一次的正二十面体。地面用的细分球（细分六次）正好按这 80 个面的顺序排，每个面里是连续的一段
const CENTERS = (() => {
  const t = icoSphere(1);
  const out = [];
  for (let i = 0; i < t.length; i += 9) out.push(norm([t[i] + t[i + 3] + t[i + 6], t[i + 1] + t[i + 4] + t[i + 7], t[i + 2] + t[i + 5] + t[i + 8]]));
  return out;
})();
export const CELLS = CENTERS.length;

/** 这个方向属于哪一块 */
export function cellOf(p) {
  let best = 0, most = -2;
  for (let i = 0; i < CELLS; i++) {
    const c = dot(CENTERS[i], p);
    if (c > most) { most = c; best = i; }
  }
  return best;
}

/** 排成按块的顺序（同一块里保持原来的先后），返回 [块, 东西] 的列表。at：取出这样东西的位置 */
export function byCell(list, at = (x) => x.p) {
  return list.map((x) => [cellOf(at(x)), x]).sort((a, b) => a[0] - b[0]);
}

/** 几个网格一起按块烤：每换到一块之前调 enter(块)，全部烤完调 done()，得到每个网格各块的起点 */
export function cellMarks(...meshes) {
  const tables = meshes.map((m) => new Int32Array(CELLS + 1).fill(m.n));
  let cur = 0;
  const enter = (cell) => {
    while (cur < cell) {
      cur++;
      meshes.forEach((m, k) => (tables[k][cur] = m.n));
    }
  };
  return { enter, done: () => (enter(CELLS), tables) };
}

/** 量出每一块里的东西离块中心最远多少（弧度）、最高多少。shadow：这是影子的替身，会被压扁、往外拉长 */
export function cellTable(mesh, starts, shadow = false) {
  const spread = new Float32Array(CELLS), rise = new Float32Array(CELLS);
  const d = mesh.data;
  for (let i = 0; i < CELLS; i++) {
    const [cx, cy, cz] = CENTERS[i];
    let near = 1, top = 0;
    for (let o = starts[i] * WORDS; o < starts[i + 1] * WORDS; o += WORDS) {
      const x = d[o], y = d[o + 1], z = d[o + 2];
      const len = len3(x, y, z); // 不用 Math.hypot：这里开局要算几十万次，它会让启动慢三分之一秒
      const cos = (x * cx + y * cy + z * cz) / len;
      if (cos < near) near = cos;
      if (len - R > top) top = len - R;
    }
    spread[i] = Math.acos(clamp(near, -1, 1)) + (shadow ? ((top + LIFT) * LONG) / R : 0);
    rise[i] = (shadow ? 0.2 : top) + LIFT;
  }
  return { starts, spread, rise };
}

/**
 * 这一帧的镜头看得见哪些块。返回一个函数：给它一张 cellTable 的表，得到每块画不画。
 * 参数和 renderer.begin 的一样：投影、旋转（列优先的 3×3）、平移、画面中心的偏移
 */
export function cullFor({ proj, rot, shift, off }) {
  // 镜头在星球坐标系里的位置
  const eye = [0, 3, 6].map((k) => -(rot[k] * shift[0] + rot[k + 1] * shift[1] + rot[k + 2] * shift[2]));
  const far = Math.hypot(...eye);
  const horizon = Math.acos(Math.min(1, SEA / far));
  const e = eye.map((v) => v / far);
  // 画面四条边各是一个过镜头的平面：[x, y, z, 归一化的长度]
  const px = proj[0], py = proj[5];
  const sides = [[px, 0, -(off[0] + 1)], [-px, 0, off[0] - 1], [0, py, -(off[1] + 1)], [0, -py, off[1] - 1]].map(([x, y, z]) => {
    const l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l];
  });
  const seen = new Uint8Array(CELLS);
  return ({ spread, rise }) => {
    for (let i = 0; i < CELLS; i++) {
      const c = CENTERS[i];
      const away = Math.acos(clamp(dot(c, e), -1, 1));
      seen[i] = away < horizon + Math.acos(SEA / (R + rise[i])) + spread[i] ? 1 : 0;
      if (!seen[i]) continue;
      const reach = 2 * R * Math.sin(Math.min(spread[i], Math.PI) / 2) + rise[i];
      const x = (rot[0] * c[0] + rot[3] * c[1] + rot[6] * c[2]) * R + shift[0];
      const y = (rot[1] * c[0] + rot[4] * c[1] + rot[7] * c[2]) * R + shift[1];
      const z = (rot[2] * c[0] + rot[5] * c[1] + rot[8] * c[2]) * R + shift[2];
      for (const s of sides) if (s[0] * x + s[1] * y + s[2] * z < -reach) { seen[i] = 0; break; }
    }
    return seen;
  };
}
