// 村里的节日（纯画面，不影响结算，也不动镜头）。
// 中后期常有四五十秒没有新鲜事。这时挑一个村，拿玩家送过的一件礼物，按它被认成的那一类过个节：
//   神物 —— 几个人抬着它绕村游行，后面跟着捧蜡烛的人，最后一起跪下
//   玩具 —— 围着它跳圈舞，跳几步换一个位置，彩纸往下落
//   武器 —— 把它插在旗杆顶上，排成方阵操练，走过去再走回来
//   工具 —— 自己缝一个气球，把它送上天
// 节日的名字用礼物的名字（"绳子节"），让玩家看见自己送的东西后来怎么样了。
// 什么时候办由 app.js 决定；礼物落到这个村、放神迹、进危机、换时代时马上散场（index.js 的 stopFestival）。
import { C, TAU, clamp, cross, dot, norm, tangentToward, angleBetween } from './glkit.js';
import { PLANET_R, U, polar } from './scale.js';
import { FOOTPRINT, dropBlocks } from './sim.js';
import { buildItem, flame } from './models.js';
import { buildBalloon } from './traffic.js';
import { walk } from './ground.js';

const R = PLANET_R;
const GATHER = 2.4; // 先花这么久跑到位置上
const wood = C('#8a5a3c'), woodL = C('#c98a4b'), cream = C('#fff1d0'), red = C('#e8443c'), gold = C('#ffcf4d');
const PAPER = ['#ff6b6b', '#ffd166', '#5fd4b8', '#7cc4ff', '#c9a6ff', '#ff9ab5'].map((h) => C(h));
const HIDES = [['#d09a62', '#f3ead6'], ['#e8bd88', '#a06f42'], ['#f6efe0', '#ff8a5c']].map((p) => p.map((h) => C(h))); // 气球是兽皮和布头拼的

const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const frame = (mesh, p, fwd, height, scale = 1) => mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);

const wet = (world, p) => world.pondAt(p) || world.onPeak(p);

/** 村里不能站人的地方：房子、树、礼物、摆设，再加上庄稼地 */
function blocksOf(world, v) {
  const blocks = [...dropBlocks(world, v)];
  for (const pl of v.plots) if (pl.type === 'field') blocks.push({ p: pl.p, r: FOOTPRINT.field });
  return blocks;
}

/**
 * 找一块半径 rad 的空地，挑离镜头最近的那块（view 是玩家正看着的那一点）。没有就返回 null。
 * 返回 { p, a, b }：b 朝着村中心，a 是和它垂直的方向。
 */
function openGround(world, v, rad, view) {
  const blocks = blocksOf(world, v);
  let best = null;
  let bestD = -Infinity;
  for (const rho of [20, 31.5, 37, 43, 49, 54]) {
    for (let i = 0; i < 24; i++) {
      const p = polar(v.c, v.e1, v.e2, v.rot + (i / 24) * TAU, rho * U);
      const d = dot(p, view) - rho * 0.0003; // 差不多近时选离村子近的
      if (d <= bestD || blocks.some((b) => angleBetween(b.p, p) < (b.r + rad) * U)) continue;
      const b = tangentToward(p, v.c);
      const a = cross(p, b);
      let bad = wet(world, p);
      for (let k = 0; k < 8 && !bad; k++) bad = wet(world, walk(p, a, b, Math.cos((k / 8) * TAU) * rad, Math.sin((k / 8) * TAU) * rad));
      if (bad) continue;
      best = { p, a, b };
      bestD = d;
    }
  }
  return best;
}

/** 游行走哪条路：绕村一段弧，挑挡道的东西最少的。从离镜头近的地方走过 */
function route(world, v, length, view) {
  const blocks = blocksOf(world, v);
  let best = null;
  let bestBad = Infinity;
  for (const rho of [20, 31.5, 49, 53]) {
    const span = length / rho;
    for (let i = 0; i < 16; i++) {
      const from = v.rot + (i / 16) * TAU;
      const mid = polar(v.c, v.e1, v.e2, from + span / 2, rho * U);
      let bad = (dot(v.c, view) - dot(mid, view)) * 22 + rho * 0.01; // 村子在星球背面时也照样能办
      for (let k = 0; k <= 12; k++) {
        const q = polar(v.c, v.e1, v.e2, from + (k / 12) * span, rho * U);
        if (wet(world, q)) bad += 6;
        if (blocks.some((b) => angleBetween(b.p, q) < (b.r + 0.9) * U)) bad += 2;
      }
      if (bad < bestBad) {
        bestBad = bad;
        best = { rho, from };
      }
    }
  }
  return bestBad < 9 ? best : null;
}

const FESTS = {
  relic: {
    time: 16,
    prepare(world, s, view) {
      const pace = 3.3;
      const walkFor = this.time - 3.4;
      const tail = 13; // 队伍有多长
      const way = route(world, s.v, pace * (walkFor - GATHER) + tail, view);
      if (!way) return null;
      const { v, t0 } = s;
      const back = [0, 4.6, 7.2, 8.8, 10.4, 12]; // 每个人落后队头多远：前两个抬架子，后面的捧蜡烛
      return back.map((d, i) => ({
        at: (t) => polar(v.c, v.e1, v.e2, way.from + (tail - d + pace * clamp(t - t0 - GATHER, 0, walkFor - GATHER)) / way.rho, way.rho * U),
        act: i < 2 ? 'guard' : 'bow', carry: i < 2 ? 'litter' : 'candle', pace: 6,
      }));
    },
    draw(c, s) {
      const [front, rear] = s.crew;
      if (!front?.cast || !rear?.cast) return;
      const gap = angleBetween(front.p, rear.p) / U;
      if (gap > 9 || gap < 2) return; // 还没站好
      const p = norm([0, 1, 2].map((k) => front.p[k] + rear.p[k]));
      const fwd = tangentToward(p, front.p);
      const k = smooth(0, 0.7, (s.shown += c.dt));
      const y = R + 3.35 + Math.sin(c.time * 6) * 0.08;
      frame(c.dyn, p, fwd, y);
      c.dyn.scale(k);
      for (const x of [-0.95, 0.95]) c.dyn.tube(x, 0, -gap / 2 - 0.7, x, 0, gap / 2 + 0.7, 0.14, 0.14, 5, wood);
      c.dyn.at(0, 0.2, 0, () => c.dyn.rbox(2.7, 0.3, 2.3, 0.14, woodL));
      for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) c.dyn.at(x, 0.45, z, () => c.dyn.ball(0.24, gold, 0));
      c.dyn.at(0, 0.36, 0, () => {
        c.dyn.rotY(Math.PI / 2);
        c.dyn.scale(c.big);
        buildItem(c.dyn, s.itemId);
      });
      frame(c.alpha, p, fwd, y + 2);
      c.alpha.ball(3.4 + Math.sin(c.time * 2.4) * 0.25, C('#ffd166', 0.2 * k), 1, true);
      // 一路撒下金色的花瓣
      for (let i = 0; i < 12; i++) {
        const u = (c.time * 0.45 + hash(i, 2)) % 1;
        const q = walk(p, cross(p, fwd), fwd, (hash(i, 3) - 0.5) * 7, (hash(i, 4) - 0.5) * 6 - u * 2);
        frame(c.alpha, q, fwd, y + 2.8 - u * 5.6);
        c.alpha.ball(0.26, [1, 0.84, 0.42, k * Math.sin(Math.PI * u)], 0, true);
      }
    },
  },

  toy: {
    time: 14,
    prepare(world, s, view) {
      const g = openGround(world, s.v, 6.8, view);
      if (!g) return null;
      s.g = g;
      const n = 9;
      const beat = 2.3; // 每隔这么久，全圈一起往前跑一格
      return Array.from({ length: n }, (_, i) => ({
        at: (t) => {
          const u = Math.max(0, t - s.t0 - GATHER) / beat;
          const a = ((i + Math.floor(u) + smooth(0, 0.3, u % 1)) / n) * TAU;
          return walk(g.p, g.a, g.b, Math.cos(a) * 5.9, Math.sin(a) * 5.9);
        },
        face: g.p, act: 'dance', pace: 8,
      }));
    },
    draw(c, s) {
      const { g } = s;
      const k = smooth(1.2, 1.9, s.t) * (1 - smooth(s.def.time - 0.6, s.def.time, s.t));
      if (k <= 0) return;
      const up = Math.abs(Math.sin(c.time * 2.7));
      frame(c.dyn, g.p, g.a, R + 0.3 + up * 3.2, 1.35 * k * c.big);
      c.dyn.rotY(c.time * 2.2);
      buildItem(c.dyn, s.itemId);
      frame(c.alpha, g.p, g.a, R + 0.35);
      c.alpha.disc(2.6 - up, 12, [0.15, 0.1, 0.3, 0.22 * k], true);
      for (let i = 0; i < 30; i++) {
        const u = (c.time * (0.2 + hash(i, 1) * 0.12) + hash(i, 2)) % 1;
        const a = hash(i, 3) * TAU + Math.sin(u * 9 + i) * 0.15;
        const q = walk(g.p, g.a, g.b, Math.cos(a) * hash(i, 4) * 8.5, Math.sin(a) * hash(i, 4) * 8.5);
        frame(c.dyn, q, g.a, R + 0.3 + (1 - u) * 11, k);
        c.dyn.rotX(c.time * 4 + i);
        c.dyn.rotZ(c.time * 3 + i * 2);
        c.dyn.box(0.62, 0.05, 0.4, PAPER[i % PAPER.length], 1, true);
      }
    },
  },

  weapon: {
    time: 14,
    prepare(world, s, view) {
      const g = openGround(world, s.v, 8.5, view);
      if (!g) return null;
      s.g = g;
      const legs = 3.5; // 每隔这么久整队换到另一头
      const side = (t) => {
        const u = Math.max(0, t - s.t0 - GATHER) / legs;
        return Math.floor(u) + smooth(0, 0.42, u % 1);
      };
      const shift = (t) => -3.6 * Math.cos(Math.PI * side(t)); // −3.6 ↔ 3.6
      const heads = (t) => (Math.floor(Math.max(0, t - s.t0 - GATHER) / legs) % 2 ? 1 : -1);
      const spots = [];
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
        const px = (x - 1) * 2.7, py = (y - 1) * 2.7;
        spots.push({
          at: (t) => walk(g.p, g.a, g.b, px + shift(t), py),
          face: (t) => walk(g.p, g.a, g.b, 70 * heads(t), py), act: 'spar', tool: 'spear', carry: 'spear', pace: 6,
        });
      }
      spots.push({ p: walk(g.p, g.a, g.b, 1.4, 6.6), face: g.p, act: 'fist', pace: 7 }); // 喊口令的
      return spots;
    },
    draw(c, s) {
      const { g } = s;
      const k = smooth(1, 1.7, s.t) * (1 - smooth(s.def.time - 0.6, s.def.time, s.t));
      if (k <= 0) return;
      frame(c.dyn, walk(g.p, g.a, g.b, 0, 6.8), g.a, R);
      c.dyn.scale(1, k, 1);
      c.dyn.tube(0, 0, 0, 0, 7.6, 0, 0.2, 0.15, 6, wood);
      c.dyn.tube(0, 6.9, -1.3, 0, 6.9, 1.3, 0.12, 0.12, 5, wood);
      for (let i = 0; i < 3; i++) c.dyn.at(Math.sin(c.time * 3 - i * 0.7) * 0.12 * i, 6.3 - i * 0.95, 0, () => c.dyn.box(0.1, 1, 2.1 - i * 0.3, i === 1 ? cream : red, 1, true));
      c.dyn.at(0, 7.6, 0, () => {
        c.dyn.scale(0.75 * c.big);
        buildItem(c.dyn, s.itemId);
      });
    },
  },

  tool: {
    time: 16.5,
    prepare(world, s, view) {
      const g = openGround(world, s.v, 5.8, view);
      if (!g) return null;
      s.g = g;
      s.colors = HIDES[s.v.index % HIDES.length];
      return Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU;
        return { p: walk(g.p, g.a, g.b, Math.cos(a) * 4.9, Math.sin(a) * 4.9), face: g.p, act: 'swing', tool: 'hammer', pace: 7 };
      });
    },
    lift: 8,
    step(s) {
      if (s.t < this.lift || s.away) return;
      s.away = true;
      s.crew.forEach((r, i) => {
        if (!r?.cast) return;
        r.cast.act = i % 3 ? 'wave' : 'gaze';
        r.cast.tool = null;
      });
    },
    draw(c, s) {
      const { g } = s;
      const grown = smooth(1.4, 6.6, s.t); // 一点一点鼓起来
      if (grown <= 0) return;
      const u = Math.max(0, s.t - this.lift);
      const h = u * u * 0.62;
      const far = 1 - smooth(this.time - 1.8, this.time - 0.1, s.t);
      const p = walk(g.p, g.a, g.b, h * 0.32, Math.sin(u * 0.9) * 0.8);
      frame(c.dyn, p, g.a, R + 2.5 * c.big + h, 0.95 * c.big * Math.max(0.01, far));
      c.dyn.rotZ(Math.sin(c.time * 1.6) * 0.05);
      buildBalloon(c.dyn, s.colors, 0.12 + 0.88 * grown);
      c.dyn.at(0, -1.7, 0, () => {
        c.dyn.scale(0.55);
        buildItem(c.dyn, s.itemId);
      });
      if (grown > 0.2 && far > 0.5) c.dyn.at(0, -0.6, 0, () => flame(c.dyn, c.time, 0.5));
      if (u > 0) return;
      frame(c.dyn, g.p, g.a, R); // 还没放手：几根绳子拽着
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        c.dyn.tube(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4, Math.cos(a) * 0.6, 1.4, Math.sin(a) * 0.6, 0.05, 0.05, 3, cream);
      }
    },
  },
};

/**
 * 在 v 村办一场节日。kind 是怎么过（那件礼物被认成了哪一类），itemId 是拿来过节的礼物，view 是玩家正看着的那一点。
 * 只叫这个村的大人，正围着新礼物看的人不叫。没有空地、凑不够人时返回 null（这次就不办）。
 */
export function openFestival(world, v, kind, itemId, view) {
  const def = FESTS[kind];
  const s = { v, kind, itemId, def, t: 0, t0: world.time, shown: 0, crew: [] };
  const spots = def.prepare(world, s, view);
  if (!spots) return null;
  const free = new Set(world.residents.filter((r) => r.village === v && !r.kid && !r.cast && angleBetween(r.p, v.c) < 62 * U
    && !(r.target?.kind === 'artifact' && r.target.ref.pending)));
  if (free.size < Math.min(6, spots.length)) return null;
  s.crew = spots.map((spot) => {
    const goal = spot.at ? spot.at(world.time) : spot.p;
    let best = null;
    for (const r of free) if (!best || dot(r.p, goal) > dot(best.p, goal)) best = r;
    if (!best) return null;
    free.delete(best);
    // 离得远的跑快点，两秒多一点就到
    best.cast = { ...spot, p: goal, there: false, speed: Math.max(spot.pace, angleBetween(best.p, goal) / U / GATHER) };
    return best;
  });
  return s;
}

/** 推进。演完返回 false */
export function stepFestival(s, dt) {
  s.t += dt;
  s.def.step?.(s);
  if (s.t > GATHER + 0.6) for (const r of s.crew) if (r?.cast) r.cast.speed = Math.min(r.cast.speed, r.cast.pace + 2); // 跑到之后不再冲刺
  return s.t < s.def.time;
}

/** c = { dyn, alpha, time, dt, big }；big 是主角放大几倍（镜头拉远时大于 1） */
export function drawFestival(c, s) {
  s.def.draw(c, s);
}

/** 散场：各自接着干自己的事 */
export function closeFestival(s) {
  for (const r of s.crew) {
    if (!r?.cast) continue;
    r.cast = null;
    r.state = 'act';
    r.walkProp = null;
    r.tool = null;
    r.act = 'idle';
    r.until = r.t + 0.3 + (r.seed % 1) * 1.6; // 不一起转身走
  }
}
