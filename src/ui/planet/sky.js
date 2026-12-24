// 背景：星云、星星，星球背后的光晕和大气。画在星球画布下面的 2D 画布上。
import { makeRng, next } from '../../rng.js';
import { TAU } from './glkit.js';
import { PLANET_R } from './scale.js';

const W = 960, H = 540; // 星云画布的大小：开局画一次，之后每帧拉伸贴满背景
const HUES = ['120,86,230', '70,120,235', '214,104,190', '60,170,210', '150,80,210'];

/** 这一局的天空：{ stars, nebula }。用独立的随机流 */
export function createSky(seed) {
  const rs = makeRng(`${seed}/sky`);
  const stars = Array.from({ length: 170 }, () => ({
    x: next(rs), y: next(rs), r: 0.5 + next(rs) * 1.3, ph: next(rs) * TAU, sp: 0.5 + next(rs) * 1.5, warm: next(rs) < 0.25,
  }));
  return { stars, nebula: paintNebula(makeRng(`${seed}/nebula`)) };
}

/** 一条斜着的星河：十来团颜色叠出来的云气，加上几百粒很细的星尘 */
function paintNebula(rs) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const lean = next(rs) * Math.PI;
  const c = Math.cos(lean), s = Math.sin(lean);
  for (let i = 0; i < 11; i++) {
    const t = i / 10 - 0.5;
    const x = W / 2 + c * t * 1150 + (next(rs) - 0.5) * 260;
    const y = H / 2 + s * t * 700 + (next(rs) - 0.5) * 200;
    const hue = HUES[Math.floor(next(rs) * HUES.length)];
    const grad = g.createRadialGradient(x, y, 0, x, y, 130 + next(rs) * 190);
    grad.addColorStop(0, `rgba(${hue},${(0.2 + next(rs) * 0.1).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(${hue},0.09)`);
    grad.addColorStop(1, `rgba(${hue},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }
  for (let i = 0; i < 520; i++) {
    let x = next(rs) * W, y = next(rs) * H;
    if (i < 300) {
      // 大半落在星河上，越靠中线越密
      const off = ((next(rs) + next(rs) + next(rs)) / 3 - 0.5) * 420;
      const along = (next(rs) - 0.5) * 1150;
      x = W / 2 + c * along - s * off;
      y = H / 2 + s * along * 0.6 + c * off;
    }
    const r = 0.5 + next(rs);
    g.fillStyle = `rgba(235,235,255,${(0.12 + next(rs) * 0.34).toFixed(3)})`;
    g.fillRect(x, y, r, r);
  }
  return cv;
}

/**
 * view、cam：星球场景的画面参数（index.js），光晕按星球在画面上的实际位置和大小画。
 * pulse：神迹演出时天空的颜色 { color, k }，没有就是 null。
 */
export function drawSky(ctx, sky, { w, h, dpr, time, view, cam, pulse }) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (sky) {
    ctx.drawImage(sky.nebula, 0, 0, w, h);
    for (const s of sky.stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.sp + s.ph));
      ctx.fillStyle = s.warm ? `rgba(255,220,170,${a})` : `rgba(230,235,255,${a})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
      ctx.fill();
    }
  }
  const fpx = view.fpx;
  const depth = -cam.shift[2];
  const gx = view.cx;
  const gy = view.cy - (cam.shift[1] / depth) * fpx;
  const rpx = fpx * Math.tan(Math.asin(Math.min(0.999, PLANET_R / cam.len))) * (cam.len / depth);
  // 从星球轮廓往外的一圈渐变。厚度不超过半个屏幕左右：贴近地面时地平线附近是亮的，往上慢慢沉进夜空里
  const glow = (from, thick, stops) => {
    const g = ctx.createRadialGradient(gx, gy, rpx * from, gx, gy, rpx + thick);
    for (const [at, color] of stops) g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  glow(0.98, Math.min(rpx * 1.1, h * 1.3), [[0, 'rgba(120,130,255,0.30)'], [1, 'rgba(120,120,255,0)']]);
  glow(0.985, Math.min(rpx * 0.2, h * 0.5), [[0, 'rgba(176,226,255,0.78)'], [0.35, 'rgba(140,196,255,0.34)'], [1, 'rgba(120,170,255,0)']]);
  if (pulse && pulse.k > 0.01) glow(0.9, Math.min(rpx * 1.6, h * 1.6), [[0, `rgba(${pulse.color},${(0.55 * pulse.k).toFixed(3)})`], [1, `rgba(${pulse.color},0)`]]);
}
