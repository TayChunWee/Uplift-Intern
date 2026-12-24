// 结局演出（纯画面）：最大的那个村里立起一座大天线，一圈圈光从那里传向飞船。
// 不同结局看得出差别：回应了 = 稳定的光环；线路杂音 = 断断续续；反向提升 = 一艘小探测器飞上来停在飞船旁边；
// 被供成神 = 全星球的人朝天跪拜或举手。没走到无线电时代的结局只有镜头推近（镜头在 index.js 里控制）。
// 提前失败的七种演出在 downfall.js。
import { C, TAU, clamp, cross, norm, anyPerp, moveAlong, tangentToward, angleBetween, dot } from './glkit.js';
import { PLANET_R, activeVillages } from './sim.js';
import { DOWNFALLS, finishDownfall } from './downfall.js';

const R = PLANET_R;
const U = 1 / PLANET_R;
export const ORBIT = R + 40; // 飞船轨道半径
const MAST = 40; // 天线高度：要高过村里最高的楼
const CROWD = 14; // 失败的演出至少要这么多人才演得起来（一场通常派 18 个位置）

// 各结局的光环颜色和居民反应。列在这里的就是走到了无线电时代的结局（见 data/endings.js）
const SHOWS = {
  answered: { ring: '#aef5e4', omen: { act: 'dance', share: 0.55 } },
  static: { ring: '#cfc8ee', broken: true, omen: { act: 'peek', share: 0.65 } }, // peek 会挠头：没人说得清回了什么
  reverse_uplift: { ring: '#ffb08a', probe: true, omen: { act: 'wave', share: 0.65 } },
  worshipped: { ring: '#ffd166', omen: { act: 'pray', alt: 'admire', altShare: 0.35, share: 1 } },
};

const K = {
  red: C('#ff6b6b'), cream: C('#f6e7c8'), iron: C('#55506a'), white: C('#f4f1ff'), gold: C('#ffd166'),
  coral: C('#ff8a5c'), teal: C('#5fd4b8'), lav: C('#8f79d1'),
};

const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const frame = (mesh, p, fwd, height, scale) =>
  mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);

/** 人最多的村子（一样多就看建筑多的） */
function biggestVillage(world) {
  let best = null;
  let bestScore = -1;
  for (const v of activeVillages(world)) {
    const score = folkOf(world, v) * 100 + v.plots.reduce((n, p) => n + (p.type ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best ?? world.villages[0];
}

const folkOf = (world, v) => world.residents.reduce((n, r) => n + (r.village === v ? 1 : 0), 0);

/**
 * 离 from 最近的、已经有几座房子的村：失败来得突然，镜头不要转过大半个星球。
 * 刚建起来的村常常只有几个人，在那儿演就冷清了（永恒战争演成过九个打一个），这时改去下一个近的
 */
function nearestVillage(world, from) {
  const built = activeVillages(world).filter((v) => v.plots.reduce((n, p) => n + (p.type ? 1 : 0), 0) >= 5);
  built.sort((a, b) => dot(b.c, from) - dot(a.c, from));
  return built.find((v) => folkOf(world, v) >= CROWD) ?? built[0] ?? biggestVillage(world);
}

/** from：玩家现在看着星球上的哪儿（方向） */
export function createShow(world, endingId, from) {
  const def = SHOWS[endingId] ?? DOWNFALLS[endingId] ?? null;
  const v = def?.draw ? nearestVillage(world, from) : biggestVillage(world);
  // 天线立在中心地标旁边、内环两座房子之间
  const e = anyPerp(v.c);
  const side = cross(v.c, e);
  const b = v.rot + TAU / 10;
  const dir = [0, 1, 2].map((k) => v.e1[k] * Math.cos(b) + v.e2[k] * Math.sin(b));
  const base = def ? moveAlong(v.c, dir, 11 * U) : v.c;
  const show = { id: endingId, def, village: v, base, e, side, t: 0, ship: null, aim: v.c, cut: [], hid: [] };
  def?.prepare?.(world, show); // 提前失败的几种要先布置场地（downfall.js）
  return show;
}

/** 演出收掉：把动过的东西还原 */
export function clearShow(world, show) {
  finishDownfall(world, show);
}

/** 居民的反应：做成和神迹一样的 omen，一直持续到演出被收掉 */
export function showOmen(show) {
  if (!show.def?.omen) return null;
  return { ...show.def.omen, until: Infinity, p: null, cos: 0, face: show.base };
}

/** 一圈光：以 center 为圆心、法线 n、半径 r。keep(j) 返回 false 的那一段不画 */
function ring(mesh, center, n, r, width, col, keep) {
  const a = anyPerp(n);
  const b = cross(n, a);
  const SEG = 32;
  mesh._ensure(SEG * 6);
  const pt = (j, rr) => {
    const c = Math.cos((j / SEG) * TAU) * rr, s = Math.sin((j / SEG) * TAU) * rr;
    return [center[0] + a[0] * c + b[0] * s, center[1] + a[1] * c + b[1] * s, center[2] + a[2] * c + b[2] * s];
  };
  const put = (p) => mesh._vert(p[0], p[1], p[2], 0, 0, 0, col);
  for (let j = 0; j < SEG; j++) {
    if (keep && !keep(j)) continue;
    const i0 = pt(j, r - width), o0 = pt(j, r + width), i1 = pt(j + 1, r - width), o1 = pt(j + 1, r + width);
    put(i0); put(o0); put(o1);
    put(i0); put(o1); put(i1);
  }
}

/** 对方的小探测器：和他们自己一个风格，顶上两根带金球的触角 */
function probeModel(b, t) {
  b.lathe([[0, -0.3], [1.6, 0], [3.4, 0.7], [3.3, 1.0], [1.7, 1.5], [1.2, 1.6]], 12, [K.lav, K.lav, K.coral, K.coral, K.white, K.white], true);
  b.at(0, 1.5, 0, () => b.egg(1.5, 1.4, 1.5, K.teal, 1));
  for (const x of [-1, 1]) {
    b.tube(x * 0.7, 2.6, 0, x * 1.5, 4.2, 0, 0.14, 0.1, 5, K.lav);
    b.at(x * 1.5, 4.3, 0, () => b.ball(0.42, K.gold, 0, true));
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    b.at(Math.cos(a) * 2.8, 0.55, Math.sin(a) * 2.8, () => b.egg(0.3, 0.24, 0.3, Math.sin(t * 6 + i * 2) > 0 ? K.gold : K.white, 0, true));
  }
}

/**
 * 画天线、光环、探测器。c = { dyn, alpha, time, still, screenRight }
 * still：系统开了"减少动态效果"时，断续的光环不再闪，只画成虚线。screenRight：屏幕右方在星球坐标系里的方向。
 */
export function drawShow(c, show) {
  const def = show.def;
  if (!def) return;
  if (def.draw) return def.draw(c, show); // 提前失败的演出各画各的
  const { dyn, alpha } = c;
  const t = show.t;
  // 天线从地里长出来
  const rise = smooth(1.0, 2.8, t);
  if (rise <= 0) return;
  const h = MAST * rise;
  frame(dyn, show.base, anyPerp(show.base), R - 0.3, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + TAU / 8;
    const x = Math.cos(a), z = Math.sin(a);
    dyn.tube(x * 5.4, 0, z * 5.4, x * 0.55, h, z * 0.55, 0.62, 0.3, 6, K.red);
  }
  for (let k = 1; k <= 4; k++) {
    const y = (h * k) / 5;
    const w = (5.4 - 4.85 * (k / 5)) * 0.707;
    dyn.tube(-w, y, -w, w, y, -w, 0.2, 0.2, 4, K.cream);
    dyn.tube(w, y, -w, w, y, w, 0.2, 0.2, 4, K.cream);
    dyn.tube(w, y, w, -w, y, w, 0.2, 0.2, 4, K.cream);
    dyn.tube(-w, y, w, -w, y, -w, 0.2, 0.2, 4, K.cream);
  }
  dyn.tube(0, h, 0, 0, h + 3.5 * rise, 0, 0.3, 0.16, 5, K.cream);
  dyn.at(0, h + 3.8 * rise, 0, () => dyn.ball(0.9 * rise, K.gold, 1, true));

  const top = show.base.map((v) => v * (R + h + 3.8 * rise));
  const shipAt = show.ship.map((v) => v * (ORBIT - 2));
  const d = [shipAt[0] - top[0], shipAt[1] - top[1], shipAt[2] - top[2]];
  const n = norm(d);

  // 光环：一圈接一圈从天线顶上飞向飞船，越飞越大
  const since = t - 2.8;
  if (since > 0) {
    const COUNT = 5;
    const speed = 0.42;
    for (let i = 0; i < COUNT; i++) {
      const run = since * speed - i / COUNT;
      if (run < 0) continue;
      const s = run % 1;
      const serial = Math.floor(run) * COUNT + i; // 第几圈：断续效果按它决定
      let a = Math.sin(Math.PI * Math.min(1, s * 0.96 + 0.02)) * 0.95;
      let r = 2.5 + s * 7.5;
      let keep = null;
      if (def.broken) {
        if (c.still) keep = (j) => j % 4 < 2;
        else {
          if (hash(serial, 3) < 0.3) continue; // 整圈没发出去
          const beat = Math.floor(c.time * 7);
          a *= hash(serial + beat * 13, 5) < 0.3 ? 0.25 : 1;
          r += (hash(serial + beat, 9) - 0.5) * 1.6;
          keep = (j) => hash(serial * 37 + (j >> 2), 11) > 0.38;
        }
      }
      const at = [top[0] + d[0] * s, top[1] + d[1] * s, top[2] + d[2] * s];
      const col = C(def.ring, a);
      ring(alpha, at, n, r, 0.55 + s * 0.5, col, keep);
      ring(alpha, at, n, r, 1.3 + s, C(def.ring, a * 0.28), keep);
    }
  }

  // 反向提升：他们的探测器从村里升上去，停在飞船右边
  if (def.probe) {
    const k = smooth(3.2, 8, t);
    if (t > 3.2) {
      const right = tangentToward(show.ship, [show.ship[0] + c.screenRight[0], show.ship[1] + c.screenRight[1], show.ship[2] + c.screenRight[2]]);
      const park = moveAlong(show.ship, right, 5.4 * U * 1.6 + 8 * U);
      const ang = angleBetween(show.base, park);
      const dir = ang > 1e-4 ? moveAlong(show.base, tangentToward(show.base, park), ang * k) : park;
      const alt = R + 4 + (ORBIT - R - 4) * k + (k >= 1 ? Math.sin(t * 2.3) * 0.6 : 0);
      frame(dyn, dir, anyPerp(dir), alt, 1.25);
      probeModel(dyn, c.time);
      if (k < 0.98) {
        frame(alpha, dir, anyPerp(dir), alt - 4.5, 1);
        alpha.egg(1.4, 3.6, 1.4, C('#ffd166', 0.45 * (1 - k * 0.5)), 0, true);
      }
    }
  }
}
