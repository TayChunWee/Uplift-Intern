// 神迹的演出（GDD §7）：全部画在星球上，纯表现，不影响结算。
// 每个神迹：time 时长（秒）、color 天空泛出的颜色、omen 居民的反应、draw(c, k) 画在星球上的东西（k = 0–1 的进度）、
// tint(k) 整个画面的染色、glow(k) 天空泛光的强度、front(ctx, k, geo) 画在星球前面那层 2D 画布上的东西。
// c = { dyn, alpha, facing, time, world, center, e1, e2, right, up, eye, px }，center 是演出的中心（星球表面上的方向），
// right / up 是屏幕的右和上，eye 是镜头的位置，px 是屏幕上一个像素相当于多长（细的东西按它定粗细，镜头远了也看得见）。
import { TAU, C, clamp, cross, norm, anyPerp } from './glkit.js';
import { PLANET_R, VILLAGE_RADIUS, polar, activeVillages } from './sim.js';
import { patch } from './ground.js';
import { drawRainCloud } from './clouds.js';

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
  gold: C('#ffd166'), green: C('#63c07c'), bolt: [1.8, 1.75, 1.45, 1], // 比白还亮：天色压暗的时候闪电仍然是白的
  sprout: C('#9be36a'),
  wheat: C('#f2b63c'), stalk: C('#d9b04a'), pumpkin: C('#f08a35'), pumpkinL: C('#ffa14d'),
};

// 降雨要用到的位置。同一场雨里不变，所以只在换了中心时算一次
const RAIN_REACH = 62; // 雨下多大一片（长度单位）
const BLOOMS = [C('#ff9fc0'), C('#ffe066'), C('#ffffff'), C('#ff8a5c')];
let rainAt = null;
function rainSpots(p, e1, e2) {
  if (rainAt?.p === p) return rainAt;
  // 半径开根号，撒得均匀
  const spot = (i, salt, near, far) => polar(p, e1, e2, hash(i, salt) * TAU, Math.sqrt((near / far) ** 2 + hash(i, salt + 1) * (1 - (near / far) ** 2)) * far * U);
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const flat = (q) => {
    const a = anyPerp(q);
    return { p: q, a, b: cross(q, a) };
  };
  rainAt = {
    p,
    clouds: many(11, (i) => ({ a: ((i + hash(i, 1) * 0.6) / 11) * TAU, rho: 38 + hash(i, 2) * 28, size: 1.05 + hash(i, 3) * 0.6, lift: hash(i, 4) * 7 })),
    drops: many(460, (i) => ({ p: spot(i, 11, 0, RAIN_REACH), phase: hash(i, 13) })),
    splashes: many(80, (i) => ({ ...flat(spot(i, 21, 0, RAIN_REACH)), phase: hash(i, 23) })),
    pools: many(16, (i) => ({ ...flat(spot(i, 31, 12, RAIN_REACH - 6)), r: 1.6 + hash(i, 33) * 2.6, late: hash(i, 34) * 0.16 })),
    sprouts: many(64, (i) => ({ ...flat(spot(i, 41, 9, RAIN_REACH - 4)), size: 0.8 + hash(i, 43) * 0.8, late: hash(i, 44) * 0.14, bloom: i % 3 ? null : BLOOMS[i % 4] })),
  };
  return rainAt;
}

const BANDS = ['#ff6b6b', '#ffa54a', '#ffe066', '#74dd8c', '#5fb8ff', '#a98bff'];
/** 一道彩虹：foot 是圆心，side / up 是它所在平面的两个方向，r 最外圈半径，w 每一色多宽 */
function rainbow(mesh, foot, side, up, r, w, alpha) {
  const N = 36;
  mesh._ensure(BANDS.length * N * 6);
  const at = (a, q) => foot.map((v, n) => v + side[n] * Math.cos(a) * q + up[n] * Math.sin(a) * q);
  BANDS.forEach((hex, b) => {
    const r1 = r - b * w, r0 = r1 - w;
    for (let j = 0; j < N; j++) {
      const a0 = (j / N) * Math.PI, a1 = ((j + 1) / N) * Math.PI;
      const c0 = C(hex, alpha * smooth(0, 0.5, Math.sin(a0))), c1 = C(hex, alpha * smooth(0, 0.5, Math.sin(a1)));
      const [p, q, s, t] = [at(a0, r0), at(a0, r1), at(a1, r1), at(a1, r0)];
      for (const [v, col] of [[p, c0], [q, c0], [s, c1], [p, c0], [s, c1], [t, c1]]) mesh._vert(v[0], v[1], v[2], 0, 0, 0, col);
    }
  });
}

const STRIKES = [0.34, 0.5, 0.64]; // 天雷：三道闪电各在什么进度落下
// 系统开了"减少动态效果"时天雷不闪：画面不忽然变亮，落点没有光球，闪电出现后留到云散而不是一闪就没
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const striking = (k) => !calm?.matches && STRIKES.some((s) => k >= s && k < s + 0.08);

export const MIRACLE_FX = {
  // 降雨：天阴下来，云从四周聚到村子上空，一场看得见的大雨；居民先仰头接着，再跳起舞来；
  // 雨停的时候云变白散开，地上冒出新芽，天上挂一道彩虹
  rain: {
    time: 6.4,
    color: '124,176,230',
    omen: { act: 'await', share: 0.7, then: 'dance', at: 0.3 },
    glow: (k) => 0.42 * smooth(0, 0.2, k) * (1 - smooth(0.6, 0.8, k)) + 0.3 * smooth(0.62, 0.78, k) * (1 - smooth(0.9, 1, k)),
    tint: (k) => {
      const d = 0.34 * smooth(0, 0.18, k) * (1 - smooth(0.58, 0.76, k)); // 阴天
      const sun = 0.07 * smooth(0.62, 0.78, k) * (1 - smooth(0.92, 1, k)); // 雨后那一下比平时亮
      return [1 - d + sun, 1 - d * 0.82 + sun, 1 - d * 0.42 + sun * 0.4];
    },
    draw(c, k) {
      const { center: p, e1, e2 } = c;
      const gather = smooth(0, 0.2, k);
      const leave = smooth(0.62, 0.86, k);
      const wet = smooth(0.12, 0.24, k) * (1 - smooth(0.58, 0.7, k));
      const rain = rainSpots(p, e1, e2);

      // 云围成一圈，正中间空着：从天上往下看，才看得见村子里的人
      for (const [i, q] of rain.clouds.entries()) {
        const a = q.a + c.time * 0.03;
        const rho = q.rho + (1 - gather) * 46 + leave * 38;
        const at = polar(p, e1, e2, a, rho * U);
        if (!c.facing(at, 0.3)) continue;
        // 镜头拉近时，靠画面下方的云会挡在眼前，让它们淡掉
        const low = [0, 1, 2].reduce((v, n) => v + (at[n] - p[n]) * c.up[n], 0) / (rho * U);
        const near = (1 - smooth(0.16, 0.4, c.px)) * (1 - smooth(-0.4, 0.15, low));
        const fade = gather * (1 - smooth(0.74, 0.94, k)) * (1 - near);
        // 下完雨，雨云变回白云
        if (fade > 0.03) drawRainCloud(c.alpha, at, R + 33 + q.lift + Math.sin(c.time * 0.6 + i), q.size, 1 - leave, fade, c.eye);
      }

      // 地面打湿，积起水洼
      const damp = smooth(0.14, 0.3, k) * (1 - smooth(0.74, 0.96, k));
      if (damp > 0.02) {
        patch(c.alpha, p, e1, e2, 0, RAIN_REACH + 14, R + 0.16, C('#123f73', 0.42 * damp), { soft: true });
        for (const q of rain.pools) {
          if (c.facing(q.p, 0.05)) patch(c.alpha, q.p, q.a, q.b, 0, q.r * smooth(0.16 + q.late, 0.4 + q.late, k) * (1 - smooth(0.8, 0.96, k)) + 0.01, R + 0.22, C('#9fdcff', 0.75), { seg: 12 });
        }
      }

      // 雨丝：每一根是一条朝着镜头的细长条，上头淡、下头亮；落地溅开一小圈
      if (wet > 0.02) {
        const w = Math.max(0.16, c.px * 0.75);
        const long = 5 + c.px * 5;
        const m = c.alpha;
        m._ensure(rain.drops.length * 6);
        const top = C('#d8f0ff', 0), foot = C('#eaf8ff', 0.8 * wet);
        for (const q of rain.drops) {
          if (!c.facing(q.p, 0.02)) continue;
          const t = (c.time * 1.9 + q.phase) % 1;
          const h = R + 32 * (1 - t);
          const lean = 1.6; // 雨斜着下
          const at = (up, side) => [0, 1, 2].map((n) => q.p[n] * up + e1[n] * lean * ((up - R) / 32) + c.right[n] * side);
          const a = at(h, -w), b = at(h, w), d = at(h + long, w), e = at(h + long, -w);
          for (const [v, col] of [[a, foot], [b, foot], [d, top], [a, foot], [d, top], [e, top]]) m._vert(v[0], v[1], v[2], 0, 0, 0, col);
        }
        for (const q of rain.splashes) {
          if (!c.facing(q.p, 0.05)) continue;
          const t = (c.time * 1.5 + q.phase) % 1;
          const r = (0.5 + t * 1.7) * Math.max(1, c.px * 1.6);
          patch(m, q.p, q.a, q.b, r * 0.72, r, R + 0.3, C('#eaf8ff', 0.85 * wet * (1 - t)), { seg: 9 });
        }
      }

      // 雨停之后冒出来的新芽和小花
      for (const q of rain.sprouts) {
        const g = smooth(0.44 + q.late, 0.6 + q.late, k) * (1 - smooth(0.93, 1, k));
        if (g < 0.02 || !c.facing(q.p, 0.05)) continue;
        frame(c.dyn, q.p, q.a, R - 0.1, q.size * g);
        c.dyn.cyl(0.55, 0, 2.6, 4, K.sprout);
        c.dyn.at(0.55, 0, 0.3, () => c.dyn.cyl(0.4, 0, 1.8, 4, K.green));
        if (q.bloom) c.dyn.at(0, 2.7, 0, () => c.dyn.ball(0.62, q.bloom, 0));
      }

      // 彩虹：立在村子后面，微微朝镜头仰着；两只脚淡进地里
      const bow = smooth(0.6, 0.76, k) * (1 - smooth(0.9, 1, k));
      if (bow > 0.02) {
        const up = norm([0, 1, 2].map((n) => p[n] * 0.75 + c.up[n] * 0.75));
        const side = norm(cross(up, cross(c.right, up)));
        const foot = p.map((v, n) => v * (R - 3) + c.up[n] * Math.min(10, c.px * 26));
        const r = clamp(c.px * 175, 20, 50); // 镜头近的时候小一点，整道都在画面里
        rainbow(c.alpha, foot, side, up, r, r * 0.042, 0.62 * bow);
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
        const r = 6 + kk * 150;
        const fade = 1 - kk;
        patch(c.alpha, c.center, c.e1, c.e2, Math.max(0, r - 5 - kk * 7), r, R + 0.5, C('#ff9a5c', fade * 0.5), { seg: 60 });
        patch(c.alpha, c.center, c.e1, c.e2, r, r + Math.max(0.8, c.px * 2), R + 0.55, C('#fff0c8', fade * 0.85), { seg: 60 });
        // 声波推着走的一圈土
        for (let j = 0; j < 18; j++) {
          const q = polar(c.center, c.e1, c.e2, ((j + hash(j, i)) / 18) * TAU, r * U);
          if (!c.facing(q, 0.04)) continue;
          frame(c.alpha, q, anyPerp(q), R + 0.8 + hash(j, i + 9) * 1.6, 1);
          c.alpha.ball(0.9 + kk * 1.5, C('#e9d9b4', fade * 0.55), 0, true);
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
        patch(c.alpha, v.c, v.e1, v.e2, 0, VILLAGE_RADIUS + 20, R + 0.2, C('#ffd75e', 0.62 * shine), { soft: true });
        for (let i = 0; i < 84; i++) {
          const delay = hash(i, v.index + 1) * 0.3;
          const g = smooth(delay, delay + 0.22, k) * fade;
          if (g < 0.02) continue;
          const q = polar(v.c, v.e1, v.e2, hash(i, 11 + v.index) * TAU, (7 + Math.sqrt(hash(i, 23 + v.index)) * (VILLAGE_RADIUS + 2)) * U);
          if (!c.facing(q, 0.05)) continue;
          frame(c.dyn, q, anyPerp(q), R - 0.1, g * (0.85 + hash(i, 5) * 0.5) * (1 + 0.06 * Math.sin(c.time * 6 + i)));
          if (i % 9 === 0) {
            // 大南瓜
            for (const x of [-0.75, 0, 0.75]) c.dyn.at(x, 1, 0, () => c.dyn.egg(0.95, 1.1, 1.25, x ? K.pumpkin : K.pumpkinL));
            c.dyn.at(0, 1.9, 0, () => c.dyn.cyl(0.22, 0.14, 0.8, 5, K.green));
          } else {
            // 一丛麦子
            for (const [x, z, lean] of [[0, 0, 0.05], [0.55, 0.2, -0.24], [-0.5, 0.15, 0.26]]) {
              c.dyn.at(x, 0, z, () => {
                c.dyn.rotZ(lean);
                c.dyn.cyl(0.16, 0.13, 3.4, 3, K.stalk);
                c.dyn.at(0, 3.9, 0, () => c.dyn.egg(0.42, 1.05, 0.42, i % 2 ? K.gold : K.wheat));
              });
            }
          }
        }
        for (let i = 0; i < 26; i++) {
          const kk = (k * 2.4 + hash(i, 40 + v.index)) % 1;
          const q = polar(v.c, v.e1, v.e2, hash(i, 50 + v.index) * TAU, hash(i, 60 + v.index) * VILLAGE_RADIUS * U);
          if (!c.facing(q, 0.05)) continue;
          frame(c.alpha, q, anyPerp(q), R + 2 + kk * 22, 1);
          c.alpha.ball(Math.max(0.5, c.px * 1.5), C('#fff0a8', (1 - kk) * 0.95 * fade * smooth(0, 0.2, k)), 0, true);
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
      if (striking(k)) return [1.18, 1.18, 1.26];
      const d = 0.3 * smooth(0, 0.25, k) * (1 - smooth(0.78, 1, k));
      return [1 - d, 1 - d, 1 - d * 0.6];
    },
    draw(c, k) {
      const grow = smooth(0, 0.22, k) * (1 - smooth(0.86, 1, k));
      const fade = 1 - smooth(0.84, 1, k);
      // 乌云压在村子上头，靠画面上方，别挡住底下
      const away = norm([0, 1, 2].map((n) => c.center[n] + c.up[n] * 0.11));
      for (const [i, [a, rho, size]] of [[0, 0, 2.3], [1.2, 13, 1.7], [3.6, 14, 1.8], [5.1, 11, 1.5]].entries()) {
        const at = polar(away, c.e1, c.e2, a, rho * U);
        const dim = striking(k) ? 1.5 : 0.5; // 闪的那一下，云从里面亮起来
        drawRainCloud(c.alpha, at, R + 40 + i * 1.5, size * (0.6 + 0.4 * grow), 1, grow, c.eye, dim);
      }
      const from = away.map((v) => v * (R + 36));
      STRIKES.forEach((s, i) => {
        const d = k - s;
        if (d < 0) return;
        const p = polar(c.center, c.e1, c.e2, i * 2.4 + 0.6, (3 + i * 5) * U);
        const foot = p.map((v) => v * R);
        const a = anyPerp(p), q = cross(p, a);
        const on = calm?.matches ? k < 0.86 : d < 0.13;
        if (on) {
          // 闪电：从云到地分六段，左右拐着落下来；亮一下之后变细、熄掉
          const thick = (calm?.matches ? 0.8 : 1.5 * (1 - (d / 0.13) ** 2)) * Math.max(1, c.px * 3);
          const jag = calm?.matches || d < 0.03 ? 0 : d < 0.07 ? 5 : 9; // 换两次形状，像真的在闪（减少动态效果时不换）
          c.dyn.identity();
          let at = foot;
          for (let j = 1; j <= 6; j++) {
            const w = j === 6 ? 0 : 4.2;
            const to = [0, 1, 2].map((n) => foot[n] + ((from[n] - foot[n]) * j) / 6 + (hash(i * 7 + j, 3 + jag) - 0.5) * w * c.right[n] * 2 + (hash(i * 7 + j, 4 + jag) - 0.5) * w * a[n]);
            c.dyn.beam(at[0], at[1], at[2], to[0], to[1], to[2], thick, K.bolt, true);
            if (j === 3 && thick > 0.4) {
              const fork = [0, 1, 2].map((n) => to[n] - (from[n] - foot[n]) * 0.24 + c.right[n] * (i % 2 ? 7 : -7));
              c.dyn.beam(to[0], to[1], to[2], fork[0], fork[1], fork[2], thick * 0.5, K.bolt, true);
            }
            at = to;
          }
          if (!calm?.matches) patch(c.alpha, p, a, q, 0, 20, R + 0.5, C('#fff7c2', 0.9 * (1 - d / 0.13)), { soft: true, seg: 20 });
        }
        // 落地：一圈往外推的亮边，一块烧焦的地，几缕烟
        const out = d / 0.16;
        if (out < 1) patch(c.alpha, p, a, q, out * 24, out * 24 + 1.6, R + 0.45, C('#fff0b8', (1 - out) * 0.9), { seg: 28 });
        patch(c.alpha, p, a, q, 0, 6.5, R + 0.3, C('#1a1440', 0.8 * fade), { soft: true, seg: 16 });
        for (let j = 0; j < 5; j++) {
          const t = d * 2.6 - j * 0.12;
          if (t <= 0 || t >= 1) continue;
          frame(c.alpha, p, a, R + 1 + t * 13, 1);
          c.alpha.at((hash(j, i) - 0.5) * 3, 0, (hash(j, i + 4) - 0.5) * 3, () => c.alpha.ball(0.9 + t * 2.4, C('#ece8f5', 0.55 * (1 - t) * fade), 1, true));
        }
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
