// 影子用的替身：每棵树、每座房子、每件礼物各配一个很粗的外形（几十个三角形），
// 画影子时由着色器把它顺着光压扁在地面上（glkit.js 的 renderer.shadows）。
// 直接拿原来的模型去压也行，但那要把六十万个顶点再画一遍，一帧多花十几毫秒；
// 影子只看得出轮廓，换成替身几乎看不出差别（2026-12-24 实测过两种）。
import { TAU, WORDS, cross, anyPerp } from './glkit.js';
import { PLANET_R } from './scale.js';

const R = PLANET_R;
const INK = [0, 0, 0, 1]; // 颜色不重要，着色器里统一换成影子的颜色
const SIDES = 8;
const BANDS = 4;
const COS = Array.from({ length: SIDES }, (_, k) => Math.cos((k / SIDES) * TAU));
const SIN = Array.from({ length: SIDES }, (_, k) => Math.sin((k / SIDES) * TAU));

/** 逐个看 mesh 里从 from 起的 count 个顶点：fn(离中轴的 x、z，离地高度)。不受光的面（火焰、灯光）不算 */
function eachVertex(mesh, from, count, p, fwd, fn) {
  const side = cross(p, fwd);
  const d = mesh.data;
  for (let o = from * WORDS, end = (from + count) * WORDS; o < end; o += WORDS) {
    if (!mesh.bits[o + 3]) continue; // 法线是 0
    const x = d[o], y = d[o + 1], z = d[o + 2];
    fn(x * side[0] + y * side[1] + z * side[2], x * fwd[0] + y * fwd[1] + z * fwd[2], x * p[0] + y * p[1] + z * p[2] - R);
  }
}

/** 树、灌木、石头：一个椭球加一根树干。返回它在 out 里占了多少个顶点 */
export function castBlob(out, mesh, from, count, p) {
  const start = out.n;
  const fwd = anyPerp(p);
  let wide = 0, top = 0, low = Infinity;
  eachVertex(mesh, from, count, p, fwd, (x, z, h) => {
    wide = Math.max(wide, x * x + z * z);
    top = Math.max(top, h);
  });
  // 树冠从多高开始：离中轴够远的那些点里最低的
  eachVertex(mesh, from, count, p, fwd, (x, z, h) => {
    if (x * x + z * z > wide * 0.3) low = Math.min(low, h);
  });
  wide = Math.sqrt(wide);
  low = Math.max(0, Math.min(low, top * 0.8));
  if (wide > 0.05 && top > 0.1) {
    const mid = R + (top + low) / 2;
    out.setFrame(cross(p, fwd), p, fwd, [p[0] * mid, p[1] * mid, p[2] * mid], 1);
    out.egg(wide * 0.93, (top - low) / 2 + 0.05, wide * 0.93, INK, 1); // 细分一级：不细分的话，近看影子是个六边形
    if (low > 0.8) {
      out.setFrame(cross(p, fwd), p, fwd, [p[0] * R, p[1] * R, p[2] * R], 1);
      out.cyl(wide * 0.16, wide * 0.12, low + 0.4, 3, INK);
    }
  }
  return out.n - start;
}

/** 房子、礼物、村里的摆设：分四层，每层在八个方向上量出最远的点，连成一个多边形的壳 */
export function castHull(out, mesh, from, count, p, fwd) {
  let top = 0;
  eachVertex(mesh, from, count, p, fwd, (x, z, h) => {
    if (h > top) top = h;
  });
  if (top < 0.3) return;
  const reach = new Float32Array(BANDS * SIDES);
  eachVertex(mesh, from, count, p, fwd, (x, z, h) => {
    const at = Math.max(0, h / top) * (BANDS - 1);
    const b = Math.min(BANDS - 1, Math.round(at));
    for (let k = 0; k < SIDES; k++) {
      const r = x * COS[k] + z * SIN[k];
      if (r > reach[b * SIDES + k]) reach[b * SIDES + k] = r;
    }
  });
  const side = cross(p, fwd);
  out._ensure(SIDES * (BANDS - 1) * 6 + SIDES * 3);
  const at = (b, k) => {
    const r = reach[b * SIDES + (k % SIDES)], x = COS[k % SIDES] * r, z = SIN[k % SIDES] * r, h = R + (top * b) / (BANDS - 1);
    out._vert(p[0] * h + side[0] * x + fwd[0] * z, p[1] * h + side[1] * x + fwd[1] * z, p[2] * h + side[2] * x + fwd[2] * z, p[0], p[1], p[2], INK);
  };
  for (let k = 0; k < SIDES; k++) {
    for (let b = 0; b < BANDS - 1; b++) {
      at(b, k); at(b, k + 1); at(b + 1, k + 1);
      at(b, k); at(b + 1, k + 1); at(b + 1, k);
    }
    const h = R + top;
    out._vert(p[0] * h, p[1] * h, p[2] * h, p[0], p[1], p[2], INK);
    at(BANDS - 1, k); at(BANDS - 1, k + 1);
  }
}
