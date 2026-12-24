// 星球的尺寸和球面上取点的小工具。单独一个文件，地形和村落模拟都要用，免得互相引用。
import { next } from '../../rng.js';
import { TAU, clamp, norm } from './glkit.js';

export const PLANET_R = 160;
export const U = 1 / PLANET_R; // 1 个长度单位对应的弧度
export const VILLAGE_RADIUS = 44;
export const DROP_RANGE = VILLAGE_RADIUS + 28; // 离村中心这么远以内都算"这个村附近"（观察、采集用）
export const DROP_ZONE = VILLAGE_RADIUS + 12; // 离村中心这么远以内可以投放物品（画面上的绿色范围）

/**
 * 滚轮滚了 deltaY 像素，星球放大几倍。
 * pinch：触摸板上两指捏合，浏览器报成按着 Ctrl 的滚轮，约定 e^(-deltaY/100) 就是手指张开的倍数，照着放大才跟手
 * （以前也按滚轮的系数算，手指张开一倍，星球只大一成）。真按着 Ctrl 滚鼠标时一格是 100，封顶成比平时一格略大一点。
 */
export const wheelZoom = (deltaY, pinch = false) => Math.exp(pinch ? -clamp(deltaY, -20, 20) / 100 : -deltaY * 0.0014);

/** 这个滚轮事件是捏合，还是真按着 Ctrl 滚鼠标：捏合一次只有几个像素，鼠标一格至少一百（Firefox 按行数算，单位都不一样） */
export const isPinch = (ev) => ev.ctrlKey && ev.deltaMode === 0 && Math.abs(ev.deltaY) < 50;

/**
 * 拖动星球：抓住的那一点从方向 a 挪到方向 b（从球心出发的单位向量，z 朝着镜头），星球绕横轴、竖轴各转多少弧度。
 * 先绕竖轴把左右对上，再绕横轴把上下对上；只用这两根轴，拖来拖去星球不会自己打歪。
 */
export function dragTurn(a, b) {
  const r = Math.max(1e-6, Math.hypot(a[0], a[2]));
  const s = clamp(b[0] / r, -1, 1);
  return [Math.atan2(b[2], b[1]) - Math.atan2(r * Math.sqrt(1 - s * s), a[1]), Math.asin(s) - Math.atan2(a[0], a[2])];
}

export const rnd = (rng, lo, hi) => lo + next(rng) * (hi - lo);

/** 球面上均匀的随机方向 */
export function randomDir(rng) {
  const z = rnd(rng, -1, 1);
  const a = next(rng) * TAU;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), z, r * Math.sin(a)];
}

/** 以 c 为中心、方位角 b、角距离 rho 的点 */
export function polar(c, e1, e2, b, rho) {
  const cb = Math.cos(b), sb = Math.sin(b), cr = Math.cos(rho), sr = Math.sin(rho);
  return norm([
    c[0] * cr + (e1[0] * cb + e2[0] * sb) * sr,
    c[1] * cr + (e1[1] * cb + e2[1] * sb) * sr,
    c[2] * cr + (e1[2] * cb + e2[2] * sb) * sr,
  ]);
}
