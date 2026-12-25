// 天上飘的云（纯布景）。云不受光照 —— 以前受光时背光面发灰，看着像飘着的石头。
// 改用顶点色自己做层次：下面蓝紫、上面发亮，轮廓处渐渐透明，所以边是软的。
import { makeRng, next } from '../../rng.js';
import { TAU, C, clamp, cross, anyPerp, icoIndexed, len3, packPair } from './glkit.js';
import { PLANET_R } from './sim.js';
import { softPatch } from './ground.js';

const BALL = icoIndexed(1); // 80 个面，够圆了
const PT = new Float64Array(BALL.pts.length * 2); // 每个不重复的点占 6 个数：位置 3、朝着镜头几分、压好的颜色 2
const LOW = [0.64, 0.64, 0.93]; // 云底：浅蓝紫
const HIGH = [0.89, 0.88, 1.0]; // 云顶：很浅的淡紫
const RAIN_LOW = [0.4, 0.45, 0.66]; // 雨云：灰蓝
const RAIN_HIGH = [0.72, 0.77, 0.92];
const SHADE = C('#1a1440');

/** 七朵云，各自绕着一根轴慢慢飘。用独立的随机流，和别的都无关 */
export function createClouds(seed) {
  const rng = makeRng(`${seed}/clouds`);
  return Array.from({ length: 7 }, () => {
    const z = next(rng) * 2 - 1;
    const a = next(rng) * TAU;
    const k = Math.sqrt(1 - z * z);
    const axis = [Math.cos(a) * k, Math.sin(a) * k, z];
    const size = 0.85 + next(rng) * 0.45;
    // 中间一团大的，两边各一团小一些的，上面再鼓一两个包
    const puffs = [
      [0, 0.6, 0, 5.6],
      [-5.6, -0.2, (next(rng) - 0.5) * 2, 3.9],
      [5.4, -0.1, (next(rng) - 0.5) * 2, 4.2],
      [(next(rng) - 0.5) * 4, 2.3, (next(rng) - 0.5) * 2, 3.6],
      [next(rng) < 0.5 ? -9 : 9, -0.8, (next(rng) - 0.5) * 2, 2.6],
    ].map(([x, y, pz, r]) => ({ x: x * size, y: y * size, z: pz * size, r: r * size * (0.9 + next(rng) * 0.2) }));
    return {
      axis,
      start: anyPerp(axis),
      w: (0.012 + next(rng) * 0.02) * (next(rng) < 0.5 ? -1 : 1),
      h: 30 + next(rng) * 9,
      size,
      puffs,
    };
  });
}

/** 一团软边的椭球：越靠轮廓越透明。eye = 镜头在星球坐标系里的位置；背向镜头的面不画 */
function softPuff(mesh, x, y, z, rx, ry, rz, alpha, eye, low = LOW, high = HIGH) {
  const { pts, idx } = BALL;
  mesh.push();
  mesh.translate(x, y, z);
  mesh._ensure(idx.length);
  const m = mesh.m;
  for (let i = 0, o = 0; i < pts.length; i += 3, o += 6) {
    const ux = pts[i], uy = pts[i + 1], uz = pts[i + 2];
    const px = mesh._wx(ux * rx, uy * ry, uz * rz);
    const py = mesh._wy(ux * rx, uy * ry, uz * rz);
    const pz = mesh._wz(ux * rx, uy * ry, uz * rz);
    // 椭球的法线：单位球坐标除以各轴半径，再转到星球坐标系
    const a = ux / rx, b = uy / ry, c = uz / rz;
    const nx = m[0] * a + m[3] * b + m[6] * c;
    const ny = m[1] * a + m[4] * b + m[7] * c;
    const nz = m[2] * a + m[5] * b + m[8] * c;
    const dx = eye[0] - px, dy = eye[1] - py, dz = eye[2] - pz;
    const see = (nx * dx + ny * dy + nz * dz) / (len3(nx, ny, nz) * len3(dx, dy, dz) || 1);
    const edge = clamp(see / 0.7, 0, 1);
    const h = clamp(uy * 0.62 + 0.5, 0, 1);
    PT[o] = px; PT[o + 1] = py; PT[o + 2] = pz; PT[o + 3] = see;
    PT[o + 4] = packPair(low[0] + (high[0] - low[0]) * h, low[1] + (high[1] - low[1]) * h);
    PT[o + 5] = packPair(low[2] + (high[2] - low[2]) * h, alpha * edge * edge * (3 - 2 * edge));
  }
  for (let t = 0; t < idx.length; t += 3) {
    if (!(PT[idx[t] + 3] > 0 || PT[idx[t + 1] + 3] > 0 || PT[idx[t + 2] + 3] > 0)) continue;
    for (let k = 0; k < 3; k++) {
      const o = idx[t + k];
      mesh._put(PT[o], PT[o + 1], PT[o + 2], 0, PT[o + 4], PT[o + 5]);
    }
  }
  mesh.pop();
}

/** fade：整体浓淡（镜头拉近时变淡）；eye：镜头在星球坐标系里的位置 */
export function drawClouds(mesh, clouds, time, fade, facing, eye) {
  for (const cl of clouds) {
    const ang = time * cl.w;
    const side = cross(cl.axis, cl.start);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const p = [cl.start[0] * ca + side[0] * sa, cl.start[1] * ca + side[1] * sa, cl.start[2] * ca + side[2] * sa];
    if (!facing(p, 0.35)) continue;
    const fwd = [side[0] * ca - cl.start[0] * sa, side[1] * ca - cl.start[1] * sa, side[2] * ca - cl.start[2] * sa];
    softPatch(mesh, p, [[5 * cl.size, 0.11 * fade], [11 * cl.size, 0]], SHADE, 0.14, 12);
    const height = PLANET_R + cl.h;
    mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], 1);
    // 局部坐标：x 右、y 上（离地）、z 前（飘的方向）。云沿飘的方向拉长
    for (const pf of cl.puffs) softPuff(mesh, pf.z, pf.y, pf.x, pf.r * 1.15, pf.r * 0.66, pf.r * 1.2, 0.9 * fade, eye);
  }
}

const RAIN_PUFFS = [[0, 0.6, 0, 6.6], [-6, -0.3, 1.4, 4.7], [5.8, -0.2, -1.2, 5], [0.8, 1, 5, 4.4]];
/** 神迹里聚到村子上空的云，和平时的云同一种画法。grey：1 = 雨云的灰蓝，0 = 平时的白；dim：整体亮度（雷雨云很暗，闪电时从里面亮起来） */
export function drawRainCloud(mesh, p, height, size, grey, fade, eye, dim = 1) {
  const blend = (a, b) => a.map((v, i) => (v + (b[i] - v) * grey) * dim);
  const low = blend(LOW, RAIN_LOW), high = blend(HIGH, RAIN_HIGH);
  const fwd = anyPerp(p);
  mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], size);
  for (const [x, y, z, r] of RAIN_PUFFS) softPuff(mesh, x, y, z, r * 1.15, r * 0.7, r * 1.1, 0.95 * fade, eye, low, high);
}
