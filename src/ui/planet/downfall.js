// 提前失败的演出（纯画面，不影响结算）。
// 某条数值停在危机区太久，任务被中止。以前这一刻星球上什么也不发生，直接盖下一张通知；
// 现在先让玩家看见"他们怎么了"，几秒后通知才落下来（节奏在 app.js 的 endRun）。
// 每一种演的都是那个结局的文字里说的事（data/endings.js）。
//
// 每一项：
//   time          演多久（秒），之后落下通知；玩家可以跳过
//   dread         危机倒计时期间一部分居民先做起来的动作 [动作, 道具]：玩家能提前看见苗头，救回来他们就散了
//   zoom / tilt   镜头推到多近、压低多少；不写就用通关演出的那一套
//   omen          没有派到位置的人做什么
//   prepare(w, s) 开演时布置：找空地、给居民派位置。s.aim 是镜头对准的地方
//   step(w, s, dt) 每帧推进（可选）
//   tint(t) / sky 整个画面的染色、天空泛出的颜色 [颜色, 强度]
//   draw(c, s)    画道具。c = { dyn, alpha, world, time, still, right, up, out, shipAlt, tint }；s.t 是演到第几秒
import { C, TAU, clamp, cross, dot, norm, tangentToward, angleBetween, moveAlong } from './glkit.js';
import { PLANET_R, U, polar } from './scale.js';
import { FOOTPRINT, activeVillages, dropBlocks, takePlaces } from './sim.js';
import { buildItem, drawResident, flame, shapeFor, updatePose } from './models.js';
import { roofTop } from './culture.js';
import { walk, patch } from './ground.js';

const R = PLANET_R;
const K = {
  wood: C('#a9744f'), woodD: C('#8a5a3c'), cream: C('#fff1d0'), coral: C('#ff6f61'), teal: C('#4fc3b0'), sun: C('#ffd166'),
  white: C('#ffffff'), slate: C('#4a4a66'), slateD: C('#3b3b54'), rock: C('#8f8aa8'), rockD: C('#77728f'), sack: C('#d8bd8a'), sackD: C('#bf9f6c'),
  red: C('#ff4b4b'), blue: C('#4b8bff'), sky: C('#5fb8e8'), skyD: C('#3f93c4'), skyL: C('#8fd2f5'), skin: C('#b9a2f5'), dim: C('#6d6a8a'),
  basket: C('#c98a4b'), basketD: C('#a56c36'), jam: C('#e0435c'), melon: C('#7ccf7a'),
};
const CLOTHS = [[K.coral, K.cream], [K.teal, K.cream], [K.sun, K.white]];

const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** 0、1、2……n-1，从正中间往两头排。派位置时用：人不够就先空两头 */
const fromMiddle = (n) => Array.from({ length: n }, (_, k) => (n >> 1) + (k % 2 ? -1 : 1) * ((k + 1) >> 1));
/** 固定的伪随机数（0–1） */
const hash = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** 染色从原样慢慢变到 to */
const tone = (to, k) => to.map((v) => 1 + (v - 1) * k);
const frame = (mesh, p, fwd, height, scale = 1) =>
  mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);
/** 方向 v 在 p 处的切线分量 */
const flat = (p, v) => {
  const d = dot(p, v);
  return norm([v[0] - p[0] * d, v[1] - p[1] * d, v[2] - p[2] * d]);
};

/**
 * 村子外面找一块空地：在离村中心 rho 远的一圈上，挑水、山、房子最少的地方。
 * probe：以那个点为原点要占哪些位置（[x, y]，x 沿着圈、y 朝着村子）。返回 { p, a, b }：a 沿圈，b 朝村子
 */
function clearing(world, v, rho, probe) {
  let best = null;
  let bestBad = Infinity;
  for (let i = 0; i < 36; i++) {
    const p = polar(v.c, v.e1, v.e2, v.rot + (i / 36) * TAU, rho * U);
    const b = tangentToward(p, v.c);
    const a = cross(p, b);
    let bad = 0;
    for (const [x, y] of probe) {
      const q = walk(p, a, b, x, y);
      if (world.pondAt(q) || world.onPeak(q)) bad += 5;
      for (const plot of world.plots) {
        if (plot.type && dot(plot.p, q) > 0.9 && angleBetween(plot.p, q) < ((FOOTPRINT[plot.type] ?? 4) + 3) * U) bad += 3;
      }
    }
    for (const d of world.deco) if (!d.gone && dot(d.p, p) > 0.99) bad += 0.05;
    if (bad < bestBad) {
      bestBad = bad;
      best = { p, a, b };
    }
  }
  return best;
}

/** 挡道的树和石头先收起来，演出收掉时放回去（见 finish） */
function clearTrees(world, s, hit) {
  for (const d of world.deco) {
    if (d.gone || !hit(d.p)) continue;
    d.gone = true;
    d.backAt = Infinity;
    s.cut.push(d);
  }
}

/** 一股从 p 往上冒的烟 */
function smoke(alpha, p, a, b, t, { h = R + 6, n = 5, rise = 15, size = 1.6, grow = 3.4, dark = 0.34, strength = 0.5, seed = 0, k = 1 }) {
  for (let i = 0; i < n; i++) {
    const u = (t * 0.26 + i / n + seed) % 1;
    const q = walk(p, a, b, Math.sin(u * 5 + i + seed * 9) * 1.6 + u * 2.4, Math.cos(u * 4 + i) * 1.1);
    const g = dark + u * 0.25;
    frame(alpha, q, a, h + u * rise);
    alpha.ball((size + u * grow) * k, [g, g * 0.95, g * 1.08, (1 - u) * strength * k], 1, true);
  }
}

/** 永远正对镜头的一个 Z */
function zed(alpha, p, h, c, size, a) {
  alpha.setFrame(c.right, c.up, c.out, [p[0] * h, p[1] * h, p[2] * h], size);
  const col = [1, 1, 1, a];
  alpha.beam(-0.8, 1, 0, 0.8, 1, 0, 0.36, col, true);
  alpha.beam(0.75, 0.9, 0, -0.75, -0.9, 0, 0.36, col, true);
  alpha.beam(-0.8, -1, 0, 0.8, -1, 0, 0.36, col, true);
}

/** 一面立在地上、会飘的旗。坐标系已经放在旗杆脚下 */
function bigFlag(b, h, w, hh, col, trim, t) {
  b.tube(0, 0, 0, 0, h, 0, 0.26, 0.18, 6, K.cream);
  b.at(0, h + 0.3, 0, () => b.ball(0.5, K.sun, 0, true));
  b.push();
  b.translate(0, h - hh - 0.3, 0);
  for (let i = 0; i < 3; i++) {
    b.rotY(Math.sin(t * 4 - i * 0.9) * 0.2);
    b.at(w / 6, 0, 0, () => {
      b.box(w / 3 + 0.05, hh, 0.14, col, 1, true);
      if (i === 1 && trim) b.at(0, hh / 2, 0, () => b.egg(hh * 0.26, hh * 0.26, 0.16, trim, 1, true));
    });
    b.translate(w / 3, 0, 0);
  }
  b.pop();
}

const LINE_UP = 3; // 永恒战争：两边站好队要这么久，之后才开始扔
const VISITOR = { tunic: K.sky, tunicD: K.skyD, tunicL: K.skyL, skin: K.skin, hat: 'beret' };
const BURNS = (type) => type && !['field', 'bush', 'stone', 'flint', 'campfire'].includes(type);

export const DOWNFALLS = {
  // 永恒野餐：全村铺开垫子躺下，没人再起来
  picnic: {
    time: 6.5,
    zoom: 4.9,
    dread: ['lounge'],
    omen: { act: 'lounge', share: 1 },
    sky: ['255,196,120', 0.55],
    tint: (t) => tone([1.07, 0.97, 0.8], smooth(0.3, 3.2, t)),
    prepare(world, s) {
      const v = s.village;
      const blocks = dropBlocks(world, v);
      for (const p of v.plots) if (p.type === 'field') blocks.push({ p: p.p, r: FOOTPRINT.field });
      const mats = [];
      for (const rho of [20, 31.5, 9.5, 46, 53]) {
        for (let k = 0; k < 20 && mats.length < 14; k++) {
          const p = polar(v.c, v.e1, v.e2, v.rot + (((k * 7) % 20) / 20) * TAU + rho, rho * U);
          if (world.pondAt(p) || world.onPeak(p) || blocks.some((b) => angleBetween(b.p, p) < (b.r + 1.9) * U)) continue;
          if (mats.some((m) => angleBetween(m.p, p) < 9.5 * U)) continue;
          const e = tangentToward(p, v.c);
          const g = hash(mats.length, 1) * TAU;
          const f = cross(p, e);
          const fwd = [0, 1, 2].map((i) => e[i] * Math.cos(g) + f[i] * Math.sin(g));
          mats.push({ p, fwd, side: cross(p, fwd), at: 0.4 + mats.length * 0.18, cloth: CLOTHS[mats.length % 3] });
        }
      }
      s.mats = mats;
      takePlaces(world, mats.flatMap((m, i) => [-1.35, 1.35].map((x, j) => ({
        p: walk(m.p, m.side, m.fwd, x, -0.9), face: walk(m.p, m.side, m.fwd, x, 9), act: hash(i * 2 + j, 3) < 0.72 ? 'lounge' : 'eat',
      }))));
    },
    draw(c, s) {
      s.mats.forEach((m, i) => {
        const k = smooth(m.at, m.at + 0.45, s.t);
        if (k <= 0) return;
        frame(c.dyn, m.p, m.fwd, R + 0.04);
        c.dyn.push();
        c.dyn.scale(k, 1, 1);
        for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) {
          c.dyn.at((x - 1.5) * 1.4, 0, (z - 1) * 1.4, () => c.dyn.box(1.4, 0.13, 1.4, m.cloth[(x + z) % 2]));
        }
        c.dyn.pop();
        if (k < 0.99) return;
        // 篮子、果酱、半个瓜
        c.dyn.at(0, 0.1, 1.35, () => {
          c.dyn.lathe([[0.6, 0], [0.78, 0.55], [0.7, 0.62]], 8, [K.basketD, K.basket, K.basketD]);
          c.dyn.tube(-0.7, 0.6, 0, 0, 1.35, 0, 0.07, 0.07, 4, K.basketD);
          c.dyn.tube(0, 1.35, 0, 0.7, 0.6, 0, 0.07, 0.07, 4, K.basketD);
        });
        c.dyn.at(i % 2 ? 1.7 : -1.7, 0.35, 1.2, () => c.dyn.egg(0.42, 0.36, 0.42, i % 3 ? K.melon : K.jam, 0));
      });
      if (s.t < 2.2) return;
      const on = smooth(2.2, 3.4, s.t);
      s.mats.forEach((m, i) => {
        const u = (c.time * 0.24 + hash(i, 5)) % 1;
        zed(c.alpha, walk(m.p, c.right, c.up, 1.2 + u * 2.4, 0), R + 4.2 + u * 8, c, 0.6 + u * 0.75, Math.sin(Math.PI * u) * 0.95 * on);
      });
    },
  },

  // 永恒战争：两拨人隔空互相扔石头，中间立着一块牌子，写明现在轮到谁
  forever_war: {
    time: 8.6,
    zoom: 5.6,
    dread: ['spar', 'spear'],
    omen: { act: 'spar', share: 0.7 },
    sky: ['255,120,90', 0.4],
    tint: (t) => tone([1.05, 0.91, 0.86], smooth(0.4, 3, t)),
    prepare(world, s) {
      const g = clearing(world, s.village, 60, [[-19, 0], [-9, 0], [0, 0], [9, 0], [19, 0], [-15, 8], [15, 8], [-15, -8], [15, -8]]);
      s.g = g;
      s.aim = walk(g.p, g.a, g.b, 0, 3);
      clearTrees(world, s, (p) => angleBetween(p, g.p) < 26 * U);
      const spots = [];
      // 两边轮流派：附近人不够 18 个时，两边也还是一样多
      for (const i of fromMiddle(9)) for (const side of [0, 1]) {
        const sg = side ? 1 : -1;
        const y = (i - 4) * 1.9;
        spots.push({ p: walk(g.p, g.a, g.b, sg * (15.5 + (i % 2) * 3), y), face: walk(g.p, g.a, g.b, -sg * 14, y * 0.7), act: 'spar', tool: 'spear', side, y });
      }
      s.folk = takePlaces(world, spots);
      s.turn = 0;
      s.arrow = 0;
    },
    step(world, s, dt) {
      const t = Math.max(0, s.t - LINE_UP);
      s.turn = Math.floor(t / 1.7) % 2;
      s.phase = s.t < LINE_UP ? -1 : t % 1.7;
      s.arrow += ((s.turn ? 0 : Math.PI) - s.arrow) * (1 - Math.exp(-dt * 9));
      for (const r of s.folk) {
        if (!r?.cast) continue;
        const mine = r.cast.side === s.turn;
        r.cast.act = s.phase < 0 ? 'spar' : mine ? 'hurl' : 'duck';
        r.cast.tool = s.phase < 0 ? 'spear' : mine && s.phase < 0.35 ? 'rock' : null;
      }
    },
    draw(c, s) {
      const { p, a, b } = s.g;
      const on = smooth(0.2, 1.2, s.t);
      patch(c.alpha, p, a, b, 0, 30, R + 0.14, C('#7a5a3c', 0.62 * on), { soft: true }); // 踩秃了的空地
      // 两边的工事和旗子
      for (const sg of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const q = walk(p, a, b, sg * (12.4 + hash(i, sg + 4) * 0.7), (i - 2.5) * 3.1);
          frame(c.dyn, q, flat(q, b), R - 0.1, on);
          if (i % 2) c.dyn.rbox(2.1, 1.8, 2.3, 0.3, K.wood, 1, 0.16);
          else {
            c.dyn.at(0, 0.6, 0, () => c.dyn.egg(1.1, 0.72, 1.6, K.sack, 0));
            c.dyn.at(0.1, 1.6, 0.1, () => c.dyn.egg(0.95, 0.6, 1.3, K.sackD, 0));
          }
        }
        const q = walk(p, a, b, sg * 21, 0);
        frame(c.dyn, q, flat(q, b), R, on);
        bigFlag(c.dyn, 11, 5.4, 3.2, sg > 0 ? K.red : K.blue, null, c.time + sg);
      }
      // 中间的牌子：箭头指着现在轮到的那一边
      frame(c.dyn, p, b, R, on);
      c.dyn.tube(0, 0, 0, 0, 7.2, 0, 0.34, 0.28, 6, K.woodD);
      c.dyn.push();
      c.dyn.translate(0, 6.2, 0);
      c.dyn.rotY(s.arrow);
      c.dyn.at(-0.4, 0, 0, () => c.dyn.box(4.6, 1.5, 0.34, K.sun, 1, true));
      for (let i = 0; i < 4; i++) c.dyn.at(2.1 + i * 0.5, -0.55 + i * 0.32, 0, () => c.dyn.box(0.52, 2.6 - i * 0.64, 0.34, K.sun, 1, true));
      c.dyn.pop();
      if (s.phase < 0) return;
      // 一轮齐射：石头划着弧线飞过去，落地扬尘
      const sg = s.turn ? 1 : -1;
      for (let i = 0; i < 6; i++) {
        const u = (s.phase - 0.28 - i * 0.07) / 0.95;
        if (u < 0 || u > 1.4) continue;
        const y0 = (i - 2.5) * 2.8, y1 = (hash(i, s.turn + 7) - 0.5) * 15;
        const x0 = sg * 15.5, x1 = -sg * (13 + hash(i, 8) * 6);
        const k = Math.min(1, u);
        const q = walk(p, a, b, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
        if (u <= 1) {
          frame(c.dyn, q, flat(q, a), R + 2.5 + (13 + hash(i, 9) * 5) * 4 * k * (1 - k));
          c.dyn.rotY(u * 9);
          c.dyn.rotX(u * 7);
          c.dyn.egg(0.95, 0.8, 0.85, i % 2 ? K.rock : K.rockD, 0);
        } else {
          const d = (u - 1) / 0.4;
          for (let j = 0; j < 4; j++) {
            const e = walk(q, a, b, Math.cos(j * 1.57) * (1 + d * 2.6), Math.sin(j * 1.57) * (1 + d * 2.6));
            frame(c.alpha, e, flat(e, a), R + 0.8 + d);
            c.alpha.ball(0.9 + d * 1.2, C('#ffe9cf', (1 - d) * 0.6), 0, true);
          }
        }
      }
    },
  },

  // 大暴动：房子一座接一座着火，举着火把的人绕着村子跑
  tantrum: {
    time: 6.8,
    zoom: 4.6,
    dread: ['protest'],
    omen: { act: 'protest', share: 0.8 },
    sky: ['255,110,70', 0.6],
    tint: (t) => tone([1.1, 0.84, 0.72], smooth(0.4, 3.4, t)),
    prepare(world, s) {
      const v = s.village;
      s.fires = v.plots
        .filter((p) => BURNS(p.type))
        .sort((x, y) => dot(y.p, v.c) - dot(x.p, v.c))
        .slice(0, 9)
        .map((plot, i) => ({ plot, h: roofTop(plot, world.era), at: 0.7 + i * 0.34, big: plot.role === 'landmark' ? 2.1 : 1.45 }));
      const mob = [];
      for (let n = 0; n < 18; n++) {
        const i = (n * 7) % 18; // 跳着派：人不够时也是绕着村子一圈都有，不会全挤在一侧
        const rho = i % 3 === 2 ? 31.5 : 19.8;
        const w = (i % 3 === 2 ? -0.27 : 0.42);
        const a0 = hash(i, 2) * 0.5 + (i / 18) * TAU;
        mob.push({ p: polar(v.c, v.e1, v.e2, a0, rho * U), at: (t) => polar(v.c, v.e1, v.e2, a0 + w * t, rho * U), act: 'protest', carry: i % 4 === 3 ? 'sign' : 'torch', pace: 11 });
      }
      takePlaces(world, mob);
    },
    draw(c, s) {
      s.fires.forEach((f, i) => {
        const k = smooth(f.at, f.at + 1.3, s.t);
        if (k <= 0) return;
        const { p, fwd } = f.plot;
        const side = cross(p, fwd);
        const h = R + Math.max(2, f.h) - 1.1;
        for (const [x, z, sc, o] of [[0, 0, 1, 0], [-1.7, 0.6, 0.62, 2], [1.6, -0.5, 0.7, 4]]) {
          frame(c.dyn, walk(p, side, fwd, x, z), fwd, h - (o ? 1 : 0));
          flame(c.dyn, c.time + i * 1.7 + o, f.big * sc * k);
        }
        smoke(c.alpha, p, side, fwd, c.time, { h: h + 3, seed: hash(i, 6), k, strength: 0.42, size: 1.5 * f.big, rise: 17 });
      });
    },
  },

  // 天上的骗子：你送过的礼物堆成一堆烧掉，烟柱冲着飞船来
  sky_liars: {
    time: 7.6,
    zoom: 5.2,
    dread: ['fist'],
    omen: { act: 'fist', share: 0.75 },
    sky: ['190,170,200', 0.4],
    tint: (t) => tone([1.0, 0.92, 0.86], smooth(1.6, 4, t)),
    prepare(world, s) {
      const g = clearing(world, s.village, 58, [[0, 0], [-11, 0], [11, 0], [0, 9], [0, -9]]);
      s.g = g;
      s.aim = walk(g.p, g.a, g.b, 0, 5);
      clearTrees(world, s, (p) => angleBetween(p, g.p) < 17 * U);
      // 村里的礼物都被搬到这儿来了
      const gifts = world.artifacts.filter((a) => !a.pending && !a.hidden);
      for (const a of gifts) {
        a.hidden = true;
        s.hid.push(a);
      }
      const ids = gifts.slice(-18).map((a) => a.itemId);
      const SPOTS = [[8, 4.6, 0], [6, 2.9, 2.1], [3, 1.3, 4], [1, 0, 5.7]];
      s.heap = [];
      for (const [n, r, h] of SPOTS) for (let i = 0; i < n && ids.length; i++) {
        s.heap.push({ id: ids.shift(), x: Math.cos((i / n) * TAU + h) * r, y: Math.sin((i / n) * TAU + h) * r, h, at: 0.5 + s.heap.length * 0.11, turn: hash(s.heap.length, 4) * TAU });
      }
      const spots = [];
      for (let n = 0; n < 18; n++) {
        const i = (n * 7) % 18; // 同上
        const q = walk(g.p, g.a, g.b, Math.cos((i / 18) * TAU) * (10.5 + (i % 2) * 3), Math.sin((i / 18) * TAU) * (10.5 + (i % 2) * 3));
        spots.push({ p: q, face: g.p, act: i % 3 === 1 ? 'protest' : 'fist' });
      }
      takePlaces(world, spots);
    },
    draw(c, s) {
      const { p, a, b } = s.g;
      for (const it of s.heap) {
        const k = clamp((s.t - it.at) / 0.4, 0, 1);
        if (k <= 0) continue;
        const q = walk(p, a, b, it.x, it.y);
        frame(c.dyn, q, flat(q, b), R + it.h + 14 * (1 - k) * (1 - k));
        c.dyn.rotY(it.turn);
        if (it.h) c.dyn.rotX(0.35);
        buildItem(c.dyn, it.id);
      }
      const burn = smooth(2.4, 4, s.t);
      if (burn <= 0) return;
      const FL = [[0, 0, 5.2, 2.6], [3.6, 1, 1.4, 1.6], [-3.4, 1.6, 1.4, 1.7], [0.8, -3.7, 1.2, 1.5], [-1.4, 3.8, 1.2, 1.5], [2.2, 2.6, 2.4, 1.3]];
      FL.forEach(([x, y, h, k], i) => {
        const q = walk(p, a, b, x, y);
        frame(c.dyn, q, flat(q, b), R + h);
        flame(c.dyn, c.time + i * 1.3, k * burn);
      });
      patch(c.alpha, p, a, b, 0, 20, R + 0.4, C('#ff9a3c', 0.55 * burn), { soft: true });
      // 烟柱：从火堆一路弯向飞船
      const top = p.map((v) => v * (R + 9));
      const ship = s.ship.map((v) => v * (c.shipAlt - 1));
      const reach = smooth(2.6, 6, s.t);
      const N = 24;
      for (let i = 0; i < N; i++) {
        const u = (c.time * 0.13 + i / N) % 1;
        if (u > reach) continue;
        const sway = Math.sin(u * 8 + c.time * 0.7) * 2.4 * Math.sin(Math.PI * u);
        const at = [0, 1, 2].map((k) => top[k] + (ship[k] - top[k]) * u + c.right[k] * sway + p[k] * Math.sin(Math.PI * u) * 6);
        const g = 0.3 + u * 0.22;
        c.alpha.setFrame(c.right, c.up, c.out, at, 1);
        c.alpha.ball(1.9 + u * 4.6, [g, g * 0.95, g * 1.08, 0.5 * (1 - u * 0.3)], 1, true);
      }
    },
  },

  // 等天上掉东西：修了一条跑道，灯一盏盏亮起来，两边坐满仰着头的人
  waiting: {
    time: 7.2,
    zoom: 4.1,
    dread: ['await'],
    omen: { act: 'await', share: 1 },
    tint: (t) => tone([0.6, 0.66, 0.98], smooth(0.8, 3.6, t)),
    prepare(world, s) {
      const probe = [];
      for (let x = -36; x <= 36; x += 9) probe.push([x, 0]);
      probe.push([-18, 7], [18, 7], [-18, -7], [18, -7]);
      const g = clearing(world, s.village, 62, probe);
      s.g = g;
      s.aim = walk(g.p, g.a, g.b, 0, 5);
      s.len = 36;
      clearTrees(world, s, (p) => dot(p, g.p) > 0.9 && Math.abs(dot(p, g.b) * R) < 11 && Math.abs(dot(p, g.a) * R) < s.len + 5);
      const spots = [];
      for (const i of fromMiddle(11)) for (const y of [-8.2, 8.2]) {
        const x = (i - 5) * 5.4 + hash(i, y) * 1.2;
        spots.push({ p: walk(g.p, g.a, g.b, x, y + (hash(i, y + 1) - 0.5) * 1.6), face: walk(g.p, g.a, g.b, x, 0), act: 'await' });
      }
      takePlaces(world, spots);
    },
    draw(c, s) {
      const { p, a, b } = s.g;
      const N = 26;
      const dx = (s.len * 2) / N;
      for (let i = 0; i < N; i++) {
        const k = smooth(0.4 + i * 0.055, 0.75 + i * 0.055, s.t);
        if (k <= 0) continue;
        const x = -s.len + (i + 0.5) * dx;
        const q = walk(p, a, b, x, 0);
        frame(c.dyn, q, flat(q, b), R - 0.06);
        c.dyn.box(dx * 1.04, 0.24, 9.8 * k, i % 2 ? K.slate : K.slateD);
        if (i % 2) c.dyn.at(0, 0.22, 0, () => c.dyn.box(dx * 0.72, 0.08, 0.7, K.cream, 1, true));
        if (i < 2 || i > N - 3) for (let j = -3; j <= 3; j++) c.dyn.at(0, 0.22, j * 1.3, () => c.dyn.box(dx * 0.8, 0.08, 0.6, K.cream, 1, true));
        // 两排灯：一道亮光从这头跑到那头，像在给谁引路
        if (i % 2 === 0) for (const z of [-5.5, 5.5]) {
          const run = (((i / 2 - c.time * 9) % 13) + 13) % 13;
          const lit = c.still || run > 10.4;
          c.dyn.tube(0, 0, z, 0, 0.8, z, 0.12, 0.12, 4, K.dim);
          c.dyn.at(0, 1.05, z, () => c.dyn.ball(lit ? 0.52 : 0.36, lit ? K.white : K.sun, 0, true));
          if (lit) c.alpha.setFrame(cross(q, flat(q, b)), q, flat(q, b), [q[0] * (R + 1), q[1] * (R + 1), q[2] * (R + 1)], 1), c.alpha.at(0, 0, z, () => c.alpha.ball(1.5, C('#ffe9a8', 0.35), 0, true));
        }
      }
      // 尽头的风向袋
      const on = smooth(1.8, 2.6, s.t);
      if (on > 0) {
        const q = walk(p, a, b, s.len + 3, 6.5);
        frame(c.dyn, q, flat(q, b), R, on);
        c.dyn.tube(0, 0, 0, 0, 6.6, 0, 0.2, 0.16, 5, K.cream);
        c.dyn.push();
        c.dyn.translate(0, 6.3, 0);
        c.dyn.rotY(Math.sin(c.time * 0.9) * 0.5);
        for (let i = 0; i < 4; i++) {
          c.dyn.rotX(Math.sin(c.time * 5 - i) * 0.08);
          c.dyn.tube(0, 0, 0, 0, 0, 1.15, 0.72 - i * 0.12, 0.62 - i * 0.12, 7, i % 2 ? K.white : K.coral, true);
          c.dyn.translate(0, 0, 1.1);
        }
        c.dyn.pop();
      }
    },
  },

  // 被温柔地吞并：一队邻族走进来，村中心换了面旗，大家互相鞠躬
  conquered: {
    time: 7.8,
    zoom: 4.7,
    dread: ['bow'],
    omen: { act: 'bow', share: 0.9 },
    sky: ['150,210,255', 0.4],
    tint: (t) => tone([0.98, 1.02, 1.05], smooth(1, 4, t)),
    prepare(world, s) {
      const v = s.village;
      // 从外面直通村中心、两边房子离得最远的一条路
      let dir = 0;
      let best = -Infinity;
      for (let i = 0; i < 48; i++) {
        const g = (i / 48) * TAU;
        let room = Infinity;
        for (let r = 14; r <= 62; r += 4) {
          const q = polar(v.c, v.e1, v.e2, g, r * U);
          if (world.pondAt(q) || world.onPeak(q)) room = Math.min(room, 0);
          for (const plot of v.plots) if (plot.type && plot.type !== 'field') room = Math.min(room, angleBetween(q, plot.p) / U - (FOOTPRINT[plot.type] ?? 4));
        }
        if (room > best) {
          best = room;
          dir = g;
        }
      }
      const along = (r, x) => {
        const q = polar(v.c, v.e1, v.e2, dir, r * U);
        const t = tangentToward(q, v.c);
        return walk(q, cross(q, t), t, x, 0);
      };
      s.along = along;
      s.guests = Array.from({ length: 14 }, (_, i) => {
        const row = i >> 1;
        const p = along(74 + row * 4.2, i % 2 ? 1.7 : -1.7);
        return {
          p, h: tangentToward(p, v.c), r: 74 + row * 4.2, stop: 15 + row * 4.2, x: i % 2 ? 1.7 : -1.7, kid: false, size: 0.66, seed: i * 3.7, t: i, phase: i % 2 ? 0 : Math.PI,
          state: 'walk', act: 'bow', tool: null, walkProp: i % 4 === 0 ? 'flag' : null, pose: null, shape: shapeFor('plain', 0),
        };
      });
      const spots = [];
      for (let i = 0; i < 9; i++) for (const x of [-5.6, 5.6]) spots.push({ p: along(13 + i * 4.4, x), face: along(13 + i * 4.4, 0), act: 'bow' });
      clearTrees(world, s, (p) => Array.from({ length: 13 }, (_, i) => along(20 + i * 5, 0)).some((q) => angleBetween(p, q) < 6 * U));
      takePlaces(world, spots);
    },
    step(world, s, dt) {
      for (const g of s.guests) {
        g.t += dt;
        if (g.r > g.stop) {
          g.r = Math.max(g.stop, g.r - 12.5 * dt);
          g.phase += dt * 11;
          g.p = s.along(g.r, g.x);
          g.h = tangentToward(g.p, s.village.c);
        } else g.state = 'act';
        updatePose(g, dt);
      }
    },
    draw(c, s) {
      for (const g of s.guests) {
        if (!g.pose) continue;
        const right = cross(g.p, g.h);
        c.dyn.setFrame(right, g.p, g.h, g.p.map((v) => v * R), g.size);
        drawResident(c.dyn, g, VISITOR, 1);
        c.alpha.setFrame(right, g.p, g.h, g.p.map((v) => v * R * 1.0006), g.size);
        c.alpha.disc(1.2, 8, C('#1a1440', 0.2), true);
      }
      const up = smooth(4.2, 5.8, s.t);
      const { base } = s;
      if (s.t > 3.4) {
        frame(c.dyn, base, tangentToward(base, s.village.c), R, smooth(3.4, 4.1, s.t));
        c.dyn.lathe([[1.9, 0], [1.7, 0.7], [1.2, 0.9]], 10, [K.rockD, K.rock, K.cream]);
        c.dyn.at(0, 0.8, 0, () => {
          if (up > 0) bigFlag(c.dyn, 5 + 11 * up, 7.4, 4.4, K.sky, K.sun, c.time);
        });
      }
    },
  },

  // 发光的星球：镜头拉远，整颗星球暗下来，一个村接一个村地亮起绿光
  glowing: {
    time: 6.8,
    zoom: 0.92,
    tilt: 0,
    dread: ['spar', 'spear'],
    omen: { act: 'duck', share: 0.9 },
    sky: ['120,255,150', 0.95],
    tint: (t) => tone([0.34, 0.56, 0.44], smooth(0.8, 3.6, t)),
    prepare(world, s) {
      const v = s.village;
      s.aim = v.c;
      const far = Array.from({ length: 5 }, (_, i) => polar(v.c, v.e1, v.e2, (i / 5) * TAU + hash(i, 1), (75 + hash(i, 2) * 80) * U));
      s.blasts = [v.c, ...activeVillages(world).filter((o) => o !== v && dot(o.c, v.c) > -0.3).map((o) => o.c), ...far]
        .slice(0, 9)
        .map((p, i) => {
          const a = norm(cross(p, Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
          return { p, a, b: cross(p, a), at: 1 + i * 0.5, size: i ? 0.75 + hash(i, 3) * 0.4 : 1.2 };
        });
    },
    draw(c, s) {
      // 整个画面被染暗了，光斑要反过来提亮，才像是自己在发光
      const lit = (hex, a) => C(hex, a).map((v, i) => (i < 3 ? v / c.tint[i] : v));
      const glow = (bl, r, height, hex, a) => patch(c.alpha, bl.p, bl.a, bl.b, 0, r, height, lit(hex, a), { soft: true });
      for (const bl of s.blasts) {
        const u = s.t - bl.at;
        if (u <= 0) continue;
        const beat = 1 + Math.sin(c.time * 2.2 + bl.at * 5) * 0.14;
        const on = smooth(0.1, 1.6, u);
        glow(bl, 40 * bl.size * on, R + 0.6, '#58ff86', 0.95 * on * beat);
        glow(bl, 17 * bl.size * on, R + 1, '#efffc8', 0.9 * on * beat);
        if (u < 1.5) patch(c.alpha, bl.p, bl.a, bl.b, 8 + u * 46 * bl.size, 13 + u * 52 * bl.size, R + 1.3, lit('#eaffd0', 0.75 * (1 - u / 1.5)));
        if (u < 0.9 && !c.still) {
          frame(c.alpha, bl.p, bl.a, R + 1);
          c.alpha.ball((4 + 17 * smooth(0, 0.5, u)) * bl.size, lit('#fff9cf', 0.92 * (1 - smooth(0.25, 0.9, u))), 2, true);
        }
      }
    },
  },
};

/** 演出收掉时把动过的东西还原：居民散开、砍掉的树长回来、被搬走的礼物回到原地 */
export function finishDownfall(world, s) {
  for (const r of world.residents) if (r.cast) {
    r.cast = null;
    r.until = 0;
  }
  for (const d of s.cut) d.gone = false;
  for (const a of s.hid) a.hidden = false;
  s.cut = [];
  s.hid = [];
}
