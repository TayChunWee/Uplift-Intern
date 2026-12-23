// 神迹的演出（GDD §7）：全部画在星球上，纯表现，不影响结算。
// 每个神迹：time 时长（秒）、color 天空泛出的颜色、omen 居民的反应、draw(c, k) 画在星球上的东西（k = 0–1 的进度）、
// tint(k) 整个画面的染色、glow(k) 天空泛光的强度、front(ctx, k, geo) 画在星球前面那层 2D 画布上的东西。
// c = { dyn, alpha, facing, time, world, center, e1, e2 }，center 是演出的中心（星球表面上的方向）。
import { TAU, C, clamp, cross, anyPerp } from './glkit.js';
import { PLANET_R, VILLAGE_RADIUS, polar, activeVillages } from './sim.js';

const R = PLANET_R;
const U = 1 / PLANET_R;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** 固定的伪随机数（0–1），同一个 i、salt 永远得到同一个值 */
const hash = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const frame = (mesh, p, fwd, height, scale) =>
  mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);

const K = {
  cloud: C('#ffffff'), cloudD: C('#dfe7ff'), storm: C('#5a5378'), stormD: C('#463f63'),
  gold: C('#ffd166'), green: C('#63c07c'), bolt: C('#fffbe0'),
};

function cloud(b, col, colD) {
  b.at(0, 0, 0, () => {
    b.scale(1.5, 0.8, 1.1);
    b.ball(4, col, 1);
  });
  b.at(3.8, -0.4, 0.6, () => b.ball(2.8, colD, 0));
  b.at(-4, -0.3, -0.5, () => b.ball(3, col, 0));
  b.at(0.8, 1.7, -0.4, () => b.ball(2.7, col, 0));
}

const STRIKES = [0.34, 0.5, 0.64]; // 天雷：三道闪电各在什么进度落下
// 系统开了"减少动态效果"时天雷不闪：画面不忽然变亮，落点没有光球，闪电出现后留到云散而不是一闪就没
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const striking = (k) => !calm?.matches && STRIKES.some((s) => k >= s && k < s + 0.055);

export const MIRACLE_FX = {
  // 降雨：一片云聚过来，下一阵雨，居民跳舞
  rain: {
    time: 3.6,
    color: '124,196,255',
    omen: { act: 'dance', share: 0.55 },
    glow: (k) => 0.5 * Math.sin(k * Math.PI),
    tint: (k) => {
      const d = 0.16 * smooth(0, 0.25, k) * (1 - smooth(0.8, 1, k));
      return [1 - d, 1 - d * 0.8, 1 - d * 0.3];
    },
    draw(c, k) {
      const grow = smooth(0, 0.18, k) * (1 - smooth(0.86, 1, k));
      const wet = smooth(0.14, 0.3, k) * (1 - smooth(0.78, 0.92, k));
      for (let i = 0; i < 14; i++) {
        const p = i === 0 ? c.center : polar(c.center, c.e1, c.e2, hash(i, 1) * TAU, (16 + hash(i, 2) * 84) * U);
        if (!c.facing(p, 0.3)) continue;
        const fwd = anyPerp(p);
        const drift = Math.sin(c.time * 0.6 + i) * 1.5;
        frame(c.dyn, p, fwd, R + 30 + hash(i, 3) * 7, grow * (0.9 + hash(i, 4) * 0.6));
        c.dyn.translate(drift, 0, 0);
        cloud(c.dyn, K.cloud, K.cloudD);
        if (wet < 0.02) continue;
        frame(c.alpha, p, fwd, R + 0.2, 1);
        c.alpha.disc(10, 10, C('#4aaee6', 0.2 * wet), true);
        for (let j = 0; j < 14; j++) {
          const x = (hash(i * 31 + j, 5) - 0.5) * 15 + drift;
          const z = (hash(i * 31 + j, 6) - 0.5) * 10;
          const y = 28 - ((c.time * 46 + hash(i * 31 + j, 7) * 28) % 28);
          c.alpha.beam(x, y, z, x - 0.4, y + 3, z, 0.3, C('#d8f0ff', 0.9 * wet), true);
        }
      }
    },
  },

  // 驱赶野兽：一圈圈声波贴着地面扩散，村外的猛兽掉头就跑（由 fauna.js 负责）
  beasts: {
    time: 3.2,
    color: '255,138,92',
    glow: (k) => 0.35 * Math.sin(k * Math.PI),
    draw(c, k) {
      for (let i = 0; i < 4; i++) {
        const kk = k * 1.5 - i * 0.17;
        if (kk <= 0 || kk >= 1) continue;
        const n = 36 + Math.floor(kk * 60);
        const col = C('#ff8a5c', (1 - kk) * 0.85);
        for (let j = 0; j < n; j++) {
          const q = polar(c.center, c.e1, c.e2, (j / n) * TAU, kk * 150 * U);
          if (!c.facing(q, 0.02)) continue;
          frame(c.alpha, q, anyPerp(q), R + 0.6, 1);
          c.alpha.disc(1.1 + kk * 1.8, 5, col, true);
        }
      }
      const beam = Math.sin(Math.min(1, k * 1.6) * Math.PI);
      if (beam > 0.02) {
        frame(c.alpha, c.center, c.e1, R, 1);
        c.alpha.cyl(2 + beam * 2, 9, 40, 10, C('#ff8a5c', 0.25 * beam), true);
      }
    },
  },

  // 丰收：每个村子周围的地里一下子冒出金色的庄稼，光点往上飘
  harvest: {
    time: 3.4,
    color: '255,209,102',
    omen: { act: 'dance', share: 0.7 },
    glow: (k) => 0.45 * Math.sin(k * Math.PI),
    draw(c, k) {
      const fade = 1 - smooth(0.82, 1, k);
      for (const v of activeVillages(c.world)) {
        if (!c.facing(v.c, 0.5)) continue;
        const shine = smooth(0, 0.3, k) * fade;
        frame(c.alpha, v.c, v.e1, R + 0.35, 1);
        c.alpha.disc(VILLAGE_RADIUS + 8, 24, C('#ffd166', 0.2 * shine), true);
        for (let i = 0; i < 54; i++) {
          const delay = hash(i, v.index + 1) * 0.3;
          const g = smooth(delay, delay + 0.25, k) * fade;
          if (g < 0.02) continue;
          const q = polar(v.c, v.e1, v.e2, hash(i, 11 + v.index) * TAU, (7 + hash(i, 23 + v.index) * (VILLAGE_RADIUS + 4)) * U);
          if (!c.facing(q, 0.05)) continue;
          frame(c.dyn, q, anyPerp(q), R - 0.1, 1);
          const h = (3 + hash(i, 5) * 3) * g * (1 + 0.1 * Math.sin(c.time * 6 + i));
          c.dyn.cyl(0.8, 0, h, 4, i % 3 ? K.gold : K.green);
          c.dyn.at(0, h, 0, () => c.dyn.ball(0.55 * g, K.gold, 0, true));
        }
        for (let i = 0; i < 16; i++) {
          const kk = (k * 2.4 + hash(i, 40 + v.index)) % 1;
          const q = polar(v.c, v.e1, v.e2, hash(i, 50 + v.index) * TAU, hash(i, 60 + v.index) * VILLAGE_RADIUS * U);
          if (!c.facing(q, 0.05)) continue;
          frame(c.alpha, q, anyPerp(q), R + 2 + kk * 18, 1);
          c.alpha.ball(0.55, C('#ffd166', (1 - kk) * 0.9 * fade * smooth(0, 0.2, k)), 0, true);
        }
      }
    },
  },

  // 天雷：一团乌云，三道闪电，留下焦痕；附近的居民跪下
  smite: {
    time: 3,
    color: '255,255,255',
    omen: { act: 'pray', share: 0.9, range: 64 },
    glow: (k) => (striking(k) ? 0.7 : 0),
    tint: (k) => {
      if (striking(k)) return [1.3, 1.3, 1.4];
      const d = 0.3 * smooth(0, 0.25, k) * (1 - smooth(0.78, 1, k));
      return [1 - d, 1 - d, 1 - d * 0.6];
    },
    draw(c, k) {
      const grow = smooth(0, 0.25, k) * (1 - smooth(0.86, 1, k));
      const fade = 1 - smooth(0.84, 1, k);
      frame(c.dyn, c.center, c.e1, R + 35, grow * 1.6);
      cloud(c.dyn, K.storm, K.stormD);
      c.dyn.at(5, -1, 3, () => {
        c.dyn.scale(0.7);
        cloud(c.dyn, K.stormD, K.storm);
      });
      STRIKES.forEach((s, i) => {
        const d = k - s;
        if (d < 0) return;
        const tx = (hash(i, 1) - 0.5) * 12;
        const tz = (hash(i, 2) - 0.5) * 12;
        if (calm?.matches ? k < 0.86 : d < 0.055) {
          frame(c.dyn, c.center, c.e1, R, 1);
          let px = tx, py = 0, pz = tz;
          for (let j = 1; j <= 6; j++) {
            const nx = j === 6 ? 0 : tx * (1 - j / 6) + (hash(i * 7 + j, 3) - 0.5) * 7;
            const nz = j === 6 ? 0 : tz * (1 - j / 6) + (hash(i * 7 + j, 4) - 0.5) * 7;
            c.dyn.beam(px, py, pz, nx, j * 5.6, nz, 1, K.bolt, true);
            px = nx;
            py = j * 5.6;
            pz = nz;
          }
          if (!calm?.matches) {
            frame(c.alpha, c.center, c.e1, R, 1);
            c.alpha.at(tx, 1.5, tz, () => c.alpha.ball(6, C('#fff7c2', 0.5), 0, true));
          }
        }
        frame(c.alpha, c.center, c.e1, R + 0.3, 1);
        c.alpha.at(tx, 0, tz, () => c.alpha.disc(2.8, 8, C('#1a1440', 0.55 * fade), true));
        const a = Math.max(0, 0.5 - d * 1.5) * fade;
        if (a > 0.02) c.alpha.at(tx, 1 + d * 34, tz, () => c.alpha.ball(1.2 + d * 7, C('#ece8f5', a), 0, true));
      });
    },
  },

  // 日食：飞船开到太阳前面停一会儿，整个星球暗下来，居民跪下
  eclipse: {
    time: 4.4,
    color: '8,4,24',
    omen: { act: 'pray', share: 0.8 },
    glow: (k) => 0.6 * smooth(0.12, 0.42, k) * (1 - smooth(0.62, 0.92, k)),
    tint: (k) => {
      const d = smooth(0.12, 0.42, k) * (1 - smooth(0.62, 0.92, k));
      return [1 - 0.72 * d, 1 - 0.68 * d, 1 - 0.42 * d];
    },
    front(ctx, k, geo) {
      // 太阳在舞台中上偏左（正中是镜头对着的村子和它的名牌，别盖住）；飞船（从正下方看是个圆盘）从左边滑过来把它挡住，再滑走。
      // 画在星球画布上面的那一层：星球比舞台大，画在星空层会整个躲到星球后面。
      // 高度要避开上面的神迹名字（舞台高度 13% 处）
      const x = geo.left + geo.width * 0.31;
      const y = geo.top + Math.max(128, geo.height * 0.29);
      const show = smooth(0, 0.1, k) * (1 - smooth(0.92, 1, k));
      const off = k < 0.5 ? -(1 - smooth(0.12, 0.42, k)) * 110 : smooth(0.62, 0.92, k) * 110;
      const covered = 1 - Math.min(1, Math.abs(off) / 50);
      let g = ctx.createRadialGradient(x, y, 10, x, y, 96);
      g.addColorStop(0, `rgba(255,233,168,${0.75 * show * (1 - covered * 0.6)})`);
      g.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 100, y - 100, 200, 200);
      ctx.fillStyle = `rgba(255,236,170,${show})`;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, TAU);
      ctx.fill();
      // 飞船的底面
      ctx.fillStyle = `rgba(22,18,48,${show})`;
      ctx.beginPath();
      ctx.arc(x + off, y, 31, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(58,50,104,${show})`;
      ctx.beginPath();
      ctx.arc(x + off, y, 13, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + k * 3;
        ctx.fillStyle = `rgba(255,138,92,${show * (0.5 + 0.5 * Math.sin(k * 40 + i * 2))})`;
        ctx.beginPath();
        ctx.arc(x + off + Math.cos(a) * 23, y + Math.sin(a) * 23, 2.6, 0, TAU);
        ctx.fill();
      }
      if (covered > 0.5) {
        ctx.strokeStyle = `rgba(255,233,168,${(covered - 0.5) * 1.6 * show})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 33, 0, TAU);
        ctx.stroke();
      }
    },
  },
};

/** 观察：几圈扫描光从村子中心扩散开 */
export function drawScan(c, v, k) {
  for (let i = 0; i < 3; i++) {
    const kk = k * 1.4 - i * 0.2;
    if (kk <= 0 || kk >= 1) continue;
    const col = C('#5fd4b8', (1 - kk) * 0.9);
    const n = 44;
    for (let j = 0; j < n; j++) {
      const q = polar(v.c, v.e1, v.e2, (j / n) * TAU + i, kk * (VILLAGE_RADIUS + 6) * U);
      if (!c.facing(q, 0.03)) continue;
      frame(c.alpha, q, anyPerp(q), R + 0.6, 1);
      c.alpha.disc(1.2, 5, col, true);
    }
  }
  const beam = Math.sin(Math.min(1, k * 1.3) * Math.PI);
  frame(c.alpha, v.c, v.e1, R, 1);
  c.alpha.cyl(VILLAGE_RADIUS * 0.5, 3, 42, 14, C('#5fd4b8', 0.1 * beam), true);
}
