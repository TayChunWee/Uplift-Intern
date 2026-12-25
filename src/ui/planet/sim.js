// 3D 小星球上的"生活模拟"：村落、地块，以及居民的行走和行为。
// 纯表现层，不影响结算。位置都是单位向量（球面上的方向），星球半径 = PLANET_R。地形在 terrain.js。
// 随机走 rng.js，但用独立的随机流（seed + '/planet3d'）。
import { makeRng, next } from '../../rng.js';
import { TAU, clamp, dot, cross, norm, anyPerp, tangentToward, moveAlong, angleBetween } from './glkit.js';
import { PLANET_R, U, VILLAGE_RADIUS, DROP_RANGE, DROP_ZONE, rnd, randomDir, polar } from './scale.js';
import { createTerrain, plantDeco } from './terrain.js';
import { VILLAGE_FOUNDED } from '../../../data/villages.js';
import { actFor } from './acts.js';

export { PLANET_R, VILLAGE_RADIUS, DROP_RANGE, DROP_ZONE, polar };
const MAX_ARTIFACTS = 36;
const MAX_PER_VILLAGE = 8;

// ───── 建筑表：每类地块在 0–9 各时代显示什么 ─────
const HOME = ['cave', 'tent', 'hut', 'hut', 'house', 'house', 'house', 'townhouse', 'townhouse', 'tower'];
const CRAFT = ['flint', 'campfire', 'campfire', 'forge', 'forge', 'forge', 'forge', 'factory', 'factory', 'factory'];
const FOOD_A = ['bush', 'bush', 'field', 'field', 'field', 'field', 'windmill', 'windmill', 'windmill', 'windmill'];
const FOOD_B = ['bush', 'bush', 'field', 'field', 'field', 'field', 'field', 'field', 'field', 'field'];
// 村落中心的地标：每个时代有几种，各村按编号轮流取，避免全星球一个样
const LANDMARKS = [
  ['stone'],
  ['totem', 'stone'],
  ['granary', 'totem'],
  ['ziggurat', 'totem', 'granary'],
  ['ziggurat', 'temple', 'granary'],
  ['castle', 'temple', 'ziggurat'],
  ['castle', 'observatory', 'temple'],
  ['clocktower', 'observatory', 'castle', 'temple'],
  ['clocktower', 'radiotower', 'observatory', 'castle', 'temple'],
  ['rocket', 'radiotower', 'clocktower', 'observatory'],
];

// 建筑占地半径（长度单位）。居民不会走进这个圈，干活时站在圈外一点。
export const FOOTPRINT = {
  cave: 5, tent: 3.8, hut: 4, house: 4.4, townhouse: 4.2, tower: 4.6,
  bush: 2.2, field: 6.5, windmill: 3.6, flint: 2.6, campfire: 1.4, forge: 4.6, factory: 7,
  stone: 3, totem: 2.2, granary: 3.2, ziggurat: 8.5, temple: 7.6, castle: 8.5,
  observatory: 4.6, clocktower: 2.8, radiotower: 3.2, rocket: 4.6,
};
const WALKABLE = new Set(['field']);

// 6 个村落建立的时代（和结算用的是同一张表）。越晚建立的村落，地块也越晚盖满。
const FOUNDED = VILLAGE_FOUNDED;
// 每个村落 20 个地块：[角色, 比建村晚几个时代出现, 所在的环（0 中心 / 1 内环 / 2 中环 / 3 外环）]
const VILLAGE_PLOTS = [
  ['landmark', 0, 0],
  ['craft', 0, 1], ['home', 0, 1], ['foodA', 0, 1], ['home', 1, 1], ['home', 2, 1],
  ['home', 2, 2], ['foodB', 1, 2], ['home', 3, 2], ['home', 4, 2], ['craft', 4, 2], ['home', 5, 2],
  ['home', 3, 3], ['foodB', 2, 3], ['home', 4, 3], ['home', 5, 3], ['foodA', 3, 3], ['home', 6, 3], ['craft', 5, 3], ['home', 6, 3],
];
const RING_SIZE = [1, 5, 6, 8];
const RING_OFFSET = [0, 0, TAU / 12, TAU / 32];
const RING_RADIUS = [0, 14, 25.5, 38]; // 长度单位
const VILLAGE_NEAR = Math.cos((VILLAGE_RADIUS + 10) / PLANET_R);

export function plotType(plot, era) {
  if (era < plot.from) return null;
  switch (plot.role) {
    case 'home': return HOME[era];
    case 'craft': return CRAFT[era];
    case 'foodA': return FOOD_A[era];
    case 'foodB': return FOOD_B[era];
    default: {
      const opts = LANDMARKS[era];
      return opts[plot.village.index % opts.length];
    }
  }
}

// ───── 生成世界 ─────
export function createWorld(seed) {
  const rng = makeRng(seed + '/planet3d');

  // 6 个村落中心：正八面体的 6 个顶点，整体随机转一下再各自抖动
  const ax = randomDir(rng);
  const ay = norm(cross(ax, randomDir(rng)));
  const az = cross(ax, ay);
  const centers = [ax, ay, az, ax.map((v) => -v), ay.map((v) => -v), az.map((v) => -v)].map((c) =>
    moveAlong(c, anyPerp(c), rnd(rng, 0, 0.2))
  );
  // 打乱顺序，让"哪个村先建立"每局不同
  for (let i = centers.length - 1; i > 0; i--) {
    const j = Math.floor(next(rng) * (i + 1));
    [centers[i], centers[j]] = [centers[j], centers[i]];
  }

  const villages = centers.map((c, index) => {
    const e1 = anyPerp(c);
    const e2 = cross(c, e1);
    return { index, c, e1, e2, founded: FOUNDED[index], plots: [], rot: next(rng) * TAU };
  });

  const plots = [];
  for (const v of villages) {
    const ringCount = [0, 0, 0, 0];
    for (const [role, delay, ring] of VILLAGE_PLOTS) {
      const k = ringCount[ring]++;
      const bearing = v.rot + (k / RING_SIZE[ring]) * TAU + RING_OFFSET[ring] + rnd(rng, -0.07, 0.07);
      const rho = (RING_RADIUS[ring] + (ring ? rnd(rng, -1, 1) : 0)) * U;
      const p = ring === 0 ? v.c : polar(v.c, v.e1, v.e2, bearing, rho);
      // 建筑正面（+z）朝向村中心；中心地标随便朝一个方向
      const fwd = ring === 0 ? polar(v.c, v.e1, v.e2, v.rot, 0.2) : v.c;
      const plot = {
        village: v, role, p, from: v.founded + delay,
        fwd: tangentToward(p, fwd),
        v: next(rng), type: null, pop: 1,
      };
      v.plots.push(plot);
      plots.push(plot);
    }
  }

  // 地貌、海、山，以及长在上面的树和石头（terrain.js）
  const land = createTerrain(rng, [ax, ay, az], villages);
  const deco = plantDeco(rng, land, plots);

  // 每个村落周围的树、灌木、石头：居民会去那里采集、砍树、歇脚
  for (const v of villages) v.deco = deco.filter((d) => angleBetween(d.p, v.c) < (VILLAGE_RADIUS + 16) * U);

  const world = {
    seed, rng, villages, plots, deco, ...land, // land：regions、ponds、peaks、noise、regionAt、pondAt、coastAt、onPeak
    residents: [],
    artifacts: [], // { index, itemId, interp, p, village, hidden, born, pending }
    pendingSeq: 0,
    omen: null, // { act, until, share, p?, cos? }：神迹发生时，居民停下来做同一件事
    fauna: null, // 动物，由 fauna.js 管
    era: -1,
    stats: { contentment: 50, faith: 30, aggression: 40 },
    time: 0,
    dread: null, // { act, tool, share, since }：有数值在危机倒计时，这么多人先露出那个结局的样子（downfall.js 的 dread）
    notices: [], // 玩家刚做的事惊动了谁（见 notice）
  };
  setEra(world, 0, true);
  return world;
}

// ───── 时代切换 ─────
export const activeVillages = (world) => world.villages.filter((v) => world.era >= v.founded);
const homesOf = (v) => v.plots.filter((p) => p.role === 'home' && p.type);

export function setEra(world, era, instant = false) {
  if (era === world.era) return false;
  world.era = era;
  for (const plot of world.plots) {
    const type = plotType(plot, era);
    if (type !== plot.type) {
      plot.type = type;
      plot.pop = instant ? 1 : 0;
    }
  }
  // 新盖起来的建筑可能压到地上的文物：只挪被建筑压住的那几件，挪到旁边的空地。
  // 树、石头或别的文物挨得近不算：村里东西多的时候那样会让文物每换一个时代就跳一次，玩家选的落点就丢了
  for (const art of world.artifacts ?? []) if (underBuilding(art.village, art.p)) art.p = clearSpot(world, art.village, art.p, art);
  // 人口：随时代增长，按各村的住房数量分配
  const want = 48 + era * 24;
  const vs = activeVillages(world);
  const weights = vs.map((v) => 1 + homesOf(v).length);
  const total = weights.reduce((a, b) => a + b, 0);
  while (world.residents.length < want) {
    let roll = next(world.rng) * total;
    let v = vs[0];
    for (let i = 0; i < vs.length; i++) {
      roll -= weights[i];
      if (roll < 0) {
        v = vs[i];
        break;
      }
    }
    world.residents.push(spawnResident(world, v));
  }
  world.residents.length = Math.min(world.residents.length, want);
  return true;
}

function spawnResident(world, village) {
  const { rng } = world;
  const homes = homesOf(village);
  const base = homes.length ? homes[Math.floor(next(rng) * homes.length)].p : village.c;
  const p = ringPoint(world, base, rnd(rng, 5, 9));
  const kid = next(rng) < 0.22;
  const r = {
    p,
    h: anyPerp(p),
    village,
    home: village.index, // 出生的村子：决定长相，搬家也不会变
    kid,
    size: kid ? rnd(rng, 0.36, 0.44) : rnd(rng, 0.56, 0.68), // 大人大约是小屋的一半高
    speed: kid ? rnd(rng, 4.6, 6) : rnd(rng, 3, 4.3),
    hue: Math.floor(next(rng) * 100),
    hatRoll: next(rng),
    side: next(rng) < 0.5 ? -1 : 1, // 绕障碍物时习惯往哪边走
    seed: next(rng) * 100,
    state: 'act',
    act: 'idle',
    tool: null,
    walkProp: null,
    target: null,
    t: next(rng) * 10,
    until: 0,
    phase: next(rng) * TAU, // 走路的步伐相位
    pose: null,
  };
  r.until = r.t + next(rng) * 4;
  return r;
}

/** 把切线向量 v 绕法线 n 旋转角度 a */
function rotateAbout(v, n, a) {
  const c = Math.cos(a), s = Math.sin(a);
  const w = cross(n, v);
  return norm([v[0] * c + w[0] * s, v[1] * c + w[1] * s, v[2] * c + w[2] * s]);
}

/** p 点附近、离 center 距离 dist（长度单位）的随机一点 */
function ringPoint(world, center, dist) {
  return moveAlong(center, rotateAbout(anyPerp(center), center, next(world.rng) * TAU), dist * U);
}

// ───── 文物 ─────
/** 离 p 最近的、已经建立的村落（DROP_RANGE 以内）；没有就返回 null */
export function villageNear(world, p) {
  let best = null;
  let bestA = DROP_RANGE * U;
  for (const v of activeVillages(world)) {
    const a = angleBetween(p, v.c);
    if (a <= bestA) {
      best = v;
      bestA = a;
    }
  }
  return best;
}

const plotRadius = (plot) => (FOOTPRINT[plot.type] ?? 4) + 1;
/** p 是不是压在村子里某座建筑的占地上 */
const underBuilding = (v, p) => v.plots.some((plot) => plot.type && !WALKABLE.has(plot.type) && angleBetween(p, plot.p) < plotRadius(plot) * U);

/**
 * 村子里放不了东西的地方：建筑、树和石头、已经在地上的文物。
 * 返回 [{ p, r }]，r 是长度单位。判定和画面上的红圈用的是同一份。
 */
export function dropBlocks(world, v, skip = null) {
  const out = [];
  for (const plot of v.plots) {
    if (!plot.type || WALKABLE.has(plot.type)) continue;
    out.push({ p: plot.p, r: plotRadius(plot) });
  }
  for (const d of v.deco) if (!d.gone) out.push({ p: d.p, r: 2.4 * d.s });
  for (const art of world.artifacts) if (art !== skip && art.village === v) out.push({ p: art.p, r: 4 });
  return out;
}

/**
 * 物品能不能投在 p。village：这里算哪个村（-1 = 不靠近任何村落）；
 * ok：能不能放；why：放不了的原因，'far' = 在村落的投放范围外，'blocked' = 有东西挡着。
 */
export function dropCheck(world, p) {
  const v = villageNear(world, p);
  if (!v) return { village: -1, ok: false, why: 'far' };
  if (angleBetween(p, v.c) > DROP_ZONE * U) return { village: v.index, ok: false, why: 'far' };
  for (const blk of dropBlocks(world, v)) {
    if (angleBetween(p, blk.p) < blk.r * U) return { village: v.index, ok: false, why: 'blocked' };
  }
  return { village: v.index, ok: true, why: null };
}

/** 把 p 挪到村子里的一块空地上（自动落点、读档、建筑后来盖到文物上时用；玩家亲手选的合法落点不会被挪动） */
function clearSpot(world, v, p, skip = null) {
  let q = p;
  const maxR = DROP_ZONE * U;
  const blocks = dropBlocks(world, v, skip);
  for (let pass = 0; pass < 8; pass++) {
    if (angleBetween(q, v.c) > maxR) q = moveAlong(v.c, tangentToward(v.c, q), maxR);
    let moved = false;
    for (const blk of blocks) {
      const d = angleBetween(q, blk.p);
      const rad = blk.r * U;
      if (d >= rad) continue;
      q = moveAlong(blk.p, d < 1e-5 ? anyPerp(blk.p) : tangentToward(blk.p, q), rad + 0.4 * U);
      moved = true;
    }
    if (!moved) break;
  }
  return q;
}

/** 没有指定落点时（自动对局、读档），在村子的内环和中环之间随便挑一处 */
function autoPoint(world, v) {
  return polar(v.c, v.e1, v.e2, next(world.rng) * TAU, rnd(world.rng, 18, 22) * U);
}

/** 玩家刚投下的物品：先落在地上，居民围过来，过一两秒才认定它是什么 */
export function addPending(world, itemId, villageIndex, p) {
  const v = world.villages[villageIndex] ?? world.villages[0];
  const art = {
    index: -1 - world.pendingSeq++, itemId, interp: null, pending: true,
    p: clearSpot(world, v, p ?? autoPoint(world, v)), village: v, hidden: false, born: world.time,
  };
  world.artifacts.push(art);
  return art;
}

/**
 * 给新文物腾地方：每个村和全星球都有上限，最老的（index 最小的）被岁月埋掉。
 * 先看村里的、再看全星球的，这样结果和 syncArtifacts 里"从新到旧挑"完全一致。
 */
function makeRoom(world, v) {
  const oldest = (list) => list.reduce((a, b) => (b.index < a.index ? b : a));
  const mine = world.artifacts.filter((a) => !a.pending && a.village === v);
  if (mine.length >= MAX_PER_VILLAGE) removeArtifact(world, oldest(mine));
  const settled = world.artifacts.filter((a) => !a.pending);
  if (settled.length >= MAX_ARTIFACTS) removeArtifact(world, oldest(settled));
}

/** 居民认定之后，把"刚投下的物品"转正成第 index 件文物（位置不变） */
export function settleArtifact(world, art, index) {
  makeRoom(world, art.village);
  art.pending = false;
  art.index = index;
  return art;
}

/** 把文物放到指定村落。p：指定的落点（可选） */
export function placeArtifact(world, index, itemId, interp, villageIndex = 0, p = null) {
  const existing = world.artifacts.find((a) => a.index === index);
  if (existing) {
    existing.itemId = itemId;
    existing.interp = interp;
    return existing;
  }
  const v = world.villages[villageIndex] ?? world.villages[0];
  makeRoom(world, v);
  const art = { index, itemId, interp, p: clearSpot(world, v, p ?? autoPoint(world, v)), village: v, hidden: false, born: world.time };
  world.artifacts.push(art);
  return art;
}

export function removeArtifact(world, art) {
  const i = world.artifacts.indexOf(art);
  if (i >= 0) world.artifacts.splice(i, 1);
}

/** 让文物和结算后的 state.artifacts 对齐（保留已有落点） */
export function syncArtifacts(world, stateArtifacts) {
  // 先定下该留在地上的是哪几件（从新到旧挑，受每村和全星球上限的限制），再删掉多余的、补上缺的。
  // 不能把所有文物挨个放一遍：被埋掉的旧文物会挤掉新的，新的又被补回来，整村的东西全换了位置
  const keep = new Set();
  const count = new Map();
  for (let i = stateArtifacts.length - 1; i >= 0 && keep.size < MAX_ARTIFACTS; i--) {
    const v = stateArtifacts[i].village ?? 0;
    const n = count.get(v) ?? 0;
    if (n >= MAX_PER_VILLAGE) continue;
    count.set(v, n + 1);
    keep.add(i);
  }
  for (const a of [...world.artifacts]) if (!a.pending && !keep.has(a.index)) removeArtifact(world, a);
  for (let i = 0; i < stateArtifacts.length; i++) {
    if (!keep.has(i)) continue;
    const a = stateArtifacts[i];
    placeArtifact(world, i, a.itemId, a.interp, a.village ?? 0).rediscovered = !!a.rediscovered;
  }
}

/**
 * 给键盘投放用：村子附近现在能投东西的一个位置（判定和鼠标投放一样用 dropCheck），没有就返回 null。
 * 不掷随机数：同样的局面总是给同一个点。
 */
export function openSpot(world, villageIndex) {
  const v = world.villages[villageIndex];
  if (!v || world.era < v.founded) return null;
  const blocks = dropBlocks(world, v);
  let best = null;
  let bestScore = -Infinity;
  for (const rho of [20, 24, 16, 30, 36, 12, 42, 48, 53, 8]) {
    for (let k = 0; k < 24; k++) {
      const p = polar(v.c, v.e1, v.e2, v.rot + (k / 24) * TAU, rho * U);
      const chk = dropCheck(world, p);
      if (!chk.ok || chk.village !== villageIndex) continue;
      // 周围越空越好（超过 6 个单位就算够空了），同样空的话挑离内环近的
      let gap = 6;
      for (const b of blocks) gap = Math.min(gap, angleBetween(p, b.p) / U - b.r);
      const score = gap - Math.abs(rho - 20) * 0.1;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }
  return best;
}

// ───── 采集 ─────
const DECO_SAMPLE = { tree: 'flora', pine: 'flora', shrub: 'flora', rock: 'mineral' };

/**
 * p 这里能采到什么：离 p 最近的那样东西说了算（树 / 灌木 = 植物，石头 = 矿物，动物 = 动物）。
 * 返回 { kind, village, thing }；village 是这里算哪个村的地界（-1 = 野外）。附近什么都没有就返回 null。
 */
export function gatherProbe(world, p, radius) {
  const cos = Math.cos(radius * U);
  let best = null;
  // 动物和石头个头小、数量少，不容易点中，所以算距离的时候给它们一点优待
  const consider = (kind, thing, pull) => {
    const d = dot(p, thing.p);
    if (d <= cos) return;
    const score = angleBetween(p, thing.p) / pull;
    if (!best || score < best.score) best = { kind, thing, score };
  };
  for (const d of world.deco) if (!d.gone) consider(DECO_SAMPLE[d.kind], d, d.kind === 'rock' ? 1.6 : 1);
  for (const a of world.fauna?.animals ?? []) if (!a.gone && a.scale > 0.5) consider('fauna', a, 2.4);
  if (!best) return null;
  const near = villageNear(world, p);
  return { kind: best.kind, village: near ? near.index : -1, thing: best.thing };
}

/**
 * 键盘采集用：村子 village 附近（-1 = 野外）每种样本各挑离 from 最近的一样，按植物、动物、矿物排。
 * 返回 [{ kind, village, thing, p }]，在 p 那儿用 gatherProbe 正好采到 thing。
 */
export function samplesNear(world, village, from) {
  const best = {};
  const look = (kind, thing) => {
    const d = dot(from, thing.p);
    if (d > (best[kind]?.d ?? -2) && (villageNear(world, thing.p)?.index ?? -1) === village) best[kind] = { kind, village, thing, p: thing.p, d };
  };
  for (const d of world.deco) if (!d.gone) look(DECO_SAMPLE[d.kind], d);
  for (const a of world.fauna?.animals ?? []) if (!a.gone && a.scale > 0.5) look('fauna', a);
  return ['flora', 'fauna', 'mineral'].flatMap((k) => best[k] ?? []);
}

/** 被采走的树和石头过一阵会长回来。有变化时返回 true（要重新烤装饰物的网格） */
export function regrowDeco(world) {
  let changed = false;
  for (const d of world.deco) {
    if (d.gone && world.time > d.backAt) {
      d.gone = false;
      changed = true;
    }
  }
  return changed;
}

/**
 * 结局演出：给居民派位置。每个位置找最近的一个还没派到的人，叫他小跑过去，到了就一直做指定的动作。
 * spots：[{ p, face, act, tool, carry, at, pace }]。at(t) 是会动的位置（绕着村子跑）；carry 是跑的时候举着什么。
 * 返回按 spots 的顺序派到的人（人不够时后面的是 null）。
 */
export function takePlaces(world, spots) {
  const free = new Set(world.residents);
  return spots.map((spot) => {
    let best = null;
    let bestD = Math.cos(95 * U); // 太远的不叫：跑到戏都演完了
    for (const r of free) {
      const d = dot(r.p, spot.p);
      if (d > bestD) {
        bestD = d;
        best = r;
      }
    }
    if (!best) return null;
    free.delete(best);
    best.cast = { ...spot, there: false, speed: Math.max(spot.pace ?? 7, angleBetween(best.p, spot.p) / U / 2.6) };
    return best;
  });
}

/**
 * 叫人过来看刚松手的东西：趁它还在往下掉，附近的人先跑起来，这样落地时旁边已经有人了。
 * 离得远的跑得更快，尽量三秒内赶到。
 */
export function summon(world, art, count = 9) {
  attractResidents(world, art, count);
  for (const r of world.residents) {
    if (r.target?.ref !== art || r.state !== 'walk') continue;
    const dist = angleBetween(r.p, r.target.p) / U;
    r.rush = Math.max(2.4, dist / (3 * r.speed * (r.shape?.speed ?? 1)));
  }
}

// 玩家的一举一动，附近的人看见了是什么反应。act / alt：两种动作，altShare 是做后一种的比例；
// share：多少人有反应；reach：离多远看得见（长度单位）；secs：多久
const NOTICES = {
  carry: { act: 'gaze', alt: 'gape', altShare: 0.45, share: 0.7, reach: 17, secs: 0.4 }, // 有东西悬在头顶（悬着的时候一直续）
  drop: { act: 'gape', alt: 'wave', altShare: 0.5, share: 1, reach: 36, secs: 0.8 },
  scan: { act: 'gaze', alt: 'wave', altShare: 0.35, share: 0.75, reach: 34, secs: 2.6 },
  hello: { act: 'wave', alt: 'gaze', altShare: 0.4, share: 0.4, reach: 34, secs: 2.4 }, // 点了村名
  flora: { act: 'fist', alt: 'gape', altShare: 0.4, share: 0.6, reach: 30, secs: 3.6 }, // 少了柴火
  fauna: { act: 'pray', alt: 'fist', altShare: 0.4, share: 0.6, reach: 30, secs: 3.6 }, // 祭司说是好兆头，牧人不这么看
  mineral: { act: 'gape', alt: 'gaze', altShare: 0.5, share: 0.6, reach: 30, secs: 3.6 }, // 天上的人也要自己挖石头
  envy: { act: 'fist', alt: 'gape', altShare: 0.35, share: 0.6, reach: 34, secs: 4 }, // 又是那个村
  turn: { act: 'dance', alt: 'wave', altShare: 0.45, share: 0.85, reach: 34, secs: 4.5 }, // 冷落了半天，终于轮到自己
  relief: { act: 'sit', alt: 'wave', altShare: 0.4, share: 0.75, reach: 34, secs: 4 }, // 倒计时停了，松一口气
};

/** 让 p 附近的人对玩家刚做的事有反应。face：他们朝哪儿看（不写就是 p）。同一种反应只留最新的一个 */
export function notice(world, kind, p, face = p, key = kind) {
  const n = NOTICES[kind];
  world.notices = world.notices.filter((x) => x.key !== key && x.until > world.time);
  world.notices.push({ ...n, key, p, face, cos: Math.cos(n.reach * U), until: world.time + n.secs });
}

/** 这个人现在对哪件事有反应。正围着礼物看的人不分心 */
function noticedBy(world, r) {
  if (r.target?.kind === 'artifact') return null;
  for (let i = world.notices.length - 1; i >= 0; i--) {
    const n = world.notices[i];
    if (world.time < n.until && (r.seed * 4.73) % 1 < n.share && dot(r.p, n.p) > n.cos) return n;
  }
  return null;
}

/** 物品落地：最近的一批居民跑过去围观 */
export function attractResidents(world, art, count = 9) {
  const near = world.residents
    .map((r) => ({ r, d: angleBetween(r.p, art.p) }))
    .filter((x) => x.d < 70 * U)
    .sort((a, b) => a.d - b.d);
  for (const { r } of near.slice(0, count)) {
    // 已经站在它旁边的人不用再走一趟，原地换个动作就行（比如刚认定这是什么）；正往这儿跑的接着跑
    if (r.target?.ref !== art) goTo(world, r, 'artifact', art);
    else if (r.state !== 'walk') chooseAct(world, r);
  }
  for (const r of world.residents) if (r.target?.ref === art && r.state !== 'walk' && r.act === 'peek' && art.interp) chooseAct(world, r);
}

// ───── 居民：选目标 ─────
/** 有多少人正要去、或者已经在 ref 这儿 */
function crowdAt(world, ref, skip = null) {
  let n = 0;
  for (const o of world.residents) if (o !== skip && o.target?.ref === ref) n++;
  return n;
}

/**
 * 在 center 周围、离它 lo–hi 远的一圈里挑一个站位。已经有人要去同一个地方时，多试几个位置，
 * 选离其他人的站位最远的那个：大家围成一圈，而不是挤在同一小段上。人多了圈也跟着放宽。
 */
function spreadPoint(world, r, ref, center, lo, hi) {
  const { rng } = world;
  const taken = [];
  for (const o of world.residents) if (o !== r && o.target?.ref === ref) taken.push(o.target.p);
  if (!taken.length) return ringPoint(world, center, rnd(rng, lo, hi));
  const wide = hi + Math.min(taken.length, 14) * 0.22;
  let best = null;
  let bestGap = -1;
  for (let i = 0; i < 6; i++) {
    const p = ringPoint(world, center, rnd(rng, lo, wide));
    let gap = Infinity;
    for (const q of taken) gap = Math.min(gap, 1 - dot(p, q));
    if (gap > bestGap) {
      bestGap = gap;
      best = p;
    }
  }
  return best;
}

function goTo(world, r, kind, ref) {
  const { rng } = world;
  let p;
  let face = null;
  if (kind === 'artifact') {
    p = spreadPoint(world, r, ref, ref.p, 2.4, 5);
    face = ref.p;
  } else if (kind === 'plot') {
    const fp = FOOTPRINT[ref.type] ?? 4;
    if (WALKABLE.has(ref.type)) {
      p = ringPoint(world, ref.p, rnd(rng, 0.5, fp * 0.72));
    } else {
      const lo = fp + (ref.type === 'campfire' ? 1.6 : 0.9);
      p = spreadPoint(world, r, ref, ref.p, lo, lo + (ref.type === 'campfire' ? 0.8 : 0.9));
      face = ref.p;
    }
  } else if (kind === 'resident') {
    p = ringPoint(world, ref.p, 1.15);
    face = ref.p;
  } else if (kind === 'deco') {
    p = ringPoint(world, ref.p, ref.kind === 'rock' ? 2.2 : 1.9 * ref.s + 0.6);
    face = ref.p;
  } else {
    p = ringPoint(world, ref.c, rnd(rng, 3, VILLAGE_RADIUS));
  }
  r.target = { kind, ref, p, face };
  r.state = 'walk';
  r.rush = 1; // 跑多快（见 summon）
  r.best = Infinity; // 离目标最近到过多远、是什么时候：用来发现"被堵住走不动了"
  r.bestT = r.t;
  r.giveUp = r.t + 12 + (angleBetween(r.p, p) / U / r.speed) * 1.6; // 走太久还没到（目标被挡住）就放弃
  // 路上手里拿什么
  const roll = next(rng);
  const era = world.era;
  if (r.kid) r.walkProp = null;
  else if (era <= 1) r.walkProp = roll < 0.28 ? 'spear' : null;
  else if (era === 5) r.walkProp = roll < 0.25 ? 'spear' : roll < 0.45 ? 'load' : null;
  else r.walkProp = roll < 0.22 ? 'load' : null;
}

function chooseTarget(world, r) {
  const { rng } = world;
  const v = r.village;
  const roll = next(rng);
  const arts = world.artifacts.filter((a) => a.village === v && !a.hidden);
  const fresh = arts.filter((a) => world.time - a.born < 70);

  // 去看物品。一件东西旁边围的人有上限（新东西 12 个，旧东西 5 个），满了就去干别的，免得全村都堵在那儿
  if (fresh.length && roll < 0.4) {
    const art = fresh[Math.floor(next(rng) * fresh.length)];
    if (crowdAt(world, art, r) < 12) return goTo(world, r, 'artifact', art);
  } else if (arts.length && roll < 0.12) {
    const art = arts[Math.floor(next(rng) * arts.length)];
    if (crowdAt(world, art, r) < 5) return goTo(world, r, 'artifact', art);
  }

  // 偶尔搬去另一个村落（长途跋涉）
  if (!r.kid && roll > 0.955) {
    const others = activeVillages(world).filter((o) => o !== v);
    if (others.length) {
      r.village = others[Math.floor(next(rng) * others.length)];
      const plots = r.village.plots.filter((p) => p.type);
      if (plots.length) return goTo(world, r, 'plot', plots[Math.floor(next(rng) * plots.length)]);
    }
  }
  // 找人聊天
  if (roll > 0.86) {
    const other = world.residents[Math.floor(next(rng) * world.residents.length)];
    if (other !== r && other.village === v && angleBetween(other.p, r.p) < 30 * U) return goTo(world, r, 'resident', other);
  }
  // 随便走走（小孩更爱乱跑）
  if (roll > (r.kid ? 0.5 : 0.78)) return goTo(world, r, 'wander', v);
  // 去村子周围的树林、灌木丛。建筑越少的村子，越多人在野外活动
  const builtCount = v.plots.reduce((n, p) => n + (p.type ? 1 : 0), 0);
  if (v.deco.length && roll > 0.78 - clamp(0.42 - builtCount * 0.04, 0.1, 0.42)) {
    return goTo(world, r, 'deco', v.deco[Math.floor(next(rng) * v.deco.length)]);
  }

  const plots = v.plots.filter((p) => p.type);
  if (!plots.length) return goTo(world, r, 'wander', v);
  // 干活的地方比住处更常去
  const weights = plots.map((p) => (p.role === 'home' ? 1 : 2.2));
  let pick = next(rng) * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < plots.length; i++) {
    pick -= weights[i];
    if (pick < 0) return goTo(world, r, 'plot', plots[i]);
  }
  return goTo(world, r, 'plot', plots[plots.length - 1]);
}

// ───── 居民：到了之后做什么 ─────
function chooseAct(world, r) {
  const { rng, era, stats } = world;
  const set = (act, tool = null) => {
    r.act = act;
    r.tool = tool;
  };
  const roll = next(rng);
  const coin = next(rng);

  // 数值直接体现在居民身上
  const pProtest = clamp((35 - stats.contentment) / 50, 0, 0.5);
  const pSpar = r.kid ? 0 : clamp((stats.aggression - 50) / 100, 0, 0.45);
  const pPray = clamp((stats.faith - 45) / 110, 0, 0.45);
  const pParty = clamp((stats.contentment - 65) / 70, 0, 0.4);
  let acc = 0;
  if (roll < (acc += pProtest)) return set('protest');
  if (roll < (acc += pSpar)) return set('spar');
  if (roll < (acc += pPray)) return set('pray');
  if (roll < (acc += pParty)) return set('dance');

  const kind = r.target?.kind;
  if (kind === 'artifact') {
    // 围着物品做的动作要跟这件东西对得上（围着火种烤火，而不是对着它挥锤子），见 acts.js
    const art = r.target.ref;
    const [act, tool] = actFor(art.itemId, art.interp, coin, r.kid);
    return set(act, tool ?? null);
  }
  if (kind === 'resident') return set('talk');
  if (kind === 'deco') {
    const d = r.target.ref.kind;
    if (r.kid) return coin < 0.5 ? set('dance') : set('idle');
    if (d === 'rock') return era <= 1 && coin < 0.6 ? set('swing', 'rock') : set('sit');
    if (d === 'shrub') return set('gather');
    return era >= 3 && coin < 0.55 ? set('swing', 'axe') : era <= 2 && coin < 0.7 ? set('gather') : set('idle');
  }
  if (kind === 'wander') return r.kid ? (coin < 0.6 ? set('dance') : set('idle')) : coin < 0.25 ? set('sit') : set('idle');
  if (r.kid) return coin < 0.5 ? set('dance') : coin < 0.75 ? set('wave') : set('idle');

  switch (r.target?.ref.type) {
    case 'bush': return set('gather');
    case 'flint': return set('swing', 'rock');
    case 'campfire': return coin < 0.6 ? set('sit') : set('dance');
    case 'field': return coin < 0.7 ? set('swing', 'hoe') : set('gather');
    case 'forge':
    case 'factory': return coin < 0.75 ? set('swing', 'hammer') : set('idle');
    case 'stone':
    case 'totem': return coin < 0.5 ? set('dance') : set('pray');
    case 'ziggurat': return set('pray');
    case 'temple': return coin < 0.5 ? set('read') : set('pray');
    case 'castle': return set('guard');
    case 'observatory': return set('stargaze');
    case 'clocktower': return coin < 0.5 ? set('read') : set('idle');
    case 'radiotower': return set('listen');
    case 'rocket': return set('wave');
    case 'windmill':
    case 'granary': return coin < 0.5 ? set('talk') : set('idle');
    default:
      // 住处：休息；有文字后读书；有无线电后听广播
      if (era >= 8 && coin < 0.45) return set('listen');
      if (era >= 4 && coin < 0.35) return set('read');
      return era <= 2 && coin < 0.55 ? set('sit') : coin < 0.8 ? set('idle') : set('talk');
  }
}

// ───── 每帧更新 ─────
/** 把居民推出一个圆形障碍（中心 c、角半径 rad），并顺势往侧面滑，好绕过去 */
export function pushOut(r, c, rad) {
  const d = dot(r.p, c);
  if (d < Math.cos(rad)) return;
  const ang = Math.acos(clamp(d, -1, 1));
  const toward = tangentToward(r.p, c);
  const away = [-toward[0], -toward[1], -toward[2]];
  const sideDir = cross(r.p, away);
  const depth = rad - ang;
  const k = r.side * 0.9;
  r.p = moveAlong(r.p, norm([away[0] + sideDir[0] * k, away[1] + sideDir[1] * k, away[2] + sideDir[2] * k]), depth);
}

/** 绕开池塘、建筑和村里的摆设 */
function avoid(world, r) {
  for (const pond of world.ponds) pushOut(r, pond.c, pond.r + 1.2 * U);
  for (const v of world.villages) {
    if (dot(r.p, v.c) < VILLAGE_NEAR) continue; // 离这个村落很远，不用检查
    for (const plot of v.plots) {
      if (!plot.type || WALKABLE.has(plot.type)) continue;
      pushOut(r, plot.p, (FOOTPRINT[plot.type] + 0.5) * U);
    }
    for (const prop of v.props ?? []) pushOut(r, prop.p, prop.r * U); // 栅栏、立石这些（culture.js）
  }
}

export function stepWorld(world, dt) {
  world.time += dt;
  let popDone = false;
  for (const plot of world.plots) {
    if (plot.pop < 1) {
      plot.pop = Math.min(1, plot.pop + dt * 2);
      if (plot.pop >= 1) popDone = true;
    }
  }

  const omen = world.omen && world.time < world.omen.until ? world.omen : null;
  const dread = world.dread;
  const residents = world.residents;
  const turn = 1 - Math.exp(-dt * 9);

  for (const r of residents) {
    r.t += dt;
    let facing = null;
    let look = null;

    if (r.cast) {
      // 结局演出里派到了位置：小跑过去，到了就一直做那个动作
      const c = r.cast;
      const goal = c.at ? c.at(world.time) : c.p;
      const left = angleBetween(r.p, goal);
      if (left > (c.there && !c.at ? 2.5 : 0.5) * U) {
        const dir = tangentToward(r.p, goal);
        r.p = moveAlong(r.p, dir, Math.min(left, c.speed * dt * U));
        r.state = 'walk';
        r.walkProp = c.carry ?? null;
        r.phase += (Math.min(c.speed, 9) * dt * 0.95) / r.size;
        facing = dir;
        avoid(world, r);
      } else {
        c.there = true;
        r.state = 'act';
        r.act = c.act;
        r.tool = c.tool ?? null;
        if (c.face) facing = tangentToward(r.p, typeof c.face === 'function' ? c.face(world.time) : c.face);
      }
    } else if (omen && !(omen.spare && r.target?.ref === omen.spare) && (r.seed * 7.31) % 1 < omen.share && (!omen.p || dot(r.p, omen.p) > omen.cos)) {
      // 神迹：停下手里的事，一起仰望 / 祈祷 / 跳舞
      r.state = 'act';
      // alt：一部分人做另一个动作（结局里有人跪拜、有人举手）；face：大家朝着哪儿
      r.act = omen.alt && (r.seed * 3.17) % 1 < omen.altShare ? omen.alt : omen.act;
      r.tool = null;
      r.until = r.t + 0.6;
      if (omen.p || omen.face) facing = tangentToward(r.p, omen.p ?? omen.face);
    } else if (world.notices.length && (look = noticedBy(world, r))) {
      // 玩家刚做的事惊动了他：停下来看、指、挥拳头。之后各自散开，不会一起转身
      r.state = 'act';
      r.act = (r.seed * 2.91) % 1 < look.altShare ? look.alt : look.act;
      r.tool = null;
      r.until = r.t + 0.3 + (r.seed % 1) * 0.9;
      facing = tangentToward(r.p, look.face);
    } else if (r.state === 'walk' && r.target) {
      const remain = angleBetween(r.p, r.target.p);
      const speed = r.speed * (r.shape?.speed ?? 1) * (r.walkProp === 'spear' ? 1.3 : 1) * (remain > 7 * U ? r.rush ?? 1 : 1);
      const step = speed * dt * U;
      if (remain < r.best - 0.3 * U) {
        r.best = remain;
        r.bestT = r.t;
      }
      const stuck = r.t - r.bestT;
      if (r.t > r.giveUp || (stuck > 4 && remain >= 6 * U)) {
        chooseTarget(world, r);
      } else if (remain <= step + 0.4 * U || (stuck > 1.2 && remain < 6 * U)) {
        // 到了；或者就差几步但位置被别人占着：不往里硬挤，站在外圈就开始
        r.state = 'act';
        chooseAct(world, r);
        r.until = r.t + 4 + next(world.rng) * 7;
      } else {
        const dir = tangentToward(r.p, r.target.p);
        r.p = moveAlong(r.p, dir, step);
        r.phase += (speed * dt * 0.95) / r.size; // 个子小步子就碎
        facing = dir;
        avoid(world, r);
      }
    } else if (
      dread && r.target?.kind !== 'artifact' && (r.seed * 5.17) % 1 < dread.share && world.time > dread.since + ((r.seed * 2.3) % 1) * 3
    ) {
      // 有数值在倒计时：一部分人已经不干活了，站在原地演那个结局的苗头；救回来之后各自散开
      r.act = dread.act;
      r.tool = dread.tool;
      r.until = r.t + 0.6 + (r.seed % 1) * 2;
    } else {
      if (r.t > r.until) chooseTarget(world, r);
      else if (r.target?.face) facing = tangentToward(r.p, r.target.face);
    }

    // 平滑转身：朝向慢慢转过去，而不是瞬间翻面
    if (facing) {
      r.h = [r.h[0] + (facing[0] - r.h[0]) * turn, r.h[1] + (facing[1] - r.h[1]) * turn, r.h[2] + (facing[2] - r.h[2]) * turn];
    }
    const hd = dot(r.h, r.p);
    r.h = norm([r.h[0] - r.p[0] * hd, r.h[1] - r.p[1] * hd, r.h[2] - r.p[2] * hd]);
  }

  // 居民之间互相让开，不叠在一起。
  // 两个都在走路：擦身而过，不互相推（否则迎面走来会顶牛，一群人堵成一团）。
  // 一个在走、一个站着干活：只有走路的那个让开，站着的不会被挤走。
  const minD = 1.0 * U;
  const minD2 = minD * minD;
  for (let i = 0; i < residents.length; i++) {
    const a = residents[i];
    for (let j = i + 1; j < residents.length; j++) {
      const b = residents[j];
      const dx = a.p[0] - b.p[0];
      if (dx > minD || dx < -minD) continue;
      const dy = a.p[1] - b.p[1];
      const dz = a.p[2] - b.p[2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= minD2 || d2 < 1e-12) continue;
      const aw = a.state === 'walk';
      const bw = b.state === 'walk';
      if (aw && bw) continue;
      const d = Math.sqrt(d2);
      const push = ((minD - d) / d) * 0.25;
      const ka = aw ? 2 : bw ? 0 : 1;
      const kb = 2 - ka;
      if (ka) a.p = norm([a.p[0] + dx * push * ka, a.p[1] + dy * push * ka, a.p[2] + dz * push * ka]);
      if (kb) b.p = norm([b.p[0] - dx * push * kb, b.p[1] - dy * push * kb, b.p[2] - dz * push * kb]);
    }
  }
  return popDone;
}
