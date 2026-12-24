// 状态模型。纯数据 + 纯函数，不碰 DOM，不依赖 i18n（以后要在 Node 里跑 sim）。
// 2026-12-06 起是实时玩法：玩家的每个动作立刻生效（或在一两秒后生效），时间由 resolve.js 的 stepGame 一步步推进。
import { CONFIG } from '../data/config.js';
import { STATS, ZONES } from '../data/stats.js';
import { ITEMS, ITEM_BY_ID } from '../data/items.js';
import { MIRACLE_BY_ID } from '../data/miracles.js';
import { SAMPLE_IDS, SAMPLE_BY_ID, GATHER, RECIPES, STARTING_ITEMS } from '../data/samples.js';
import {
  VILLAGE_FOUNDED, EXPRESSION, BODY_TYPES, BODY_IDS, NAME_PREFIX, NAME_SUFFIX, OBSERVE_COST, MAX_SCANS,
} from '../data/villages.js';
import { makeRng, next, hashSeed } from './rng.js';

/**
 * 生成这一局的 6 个村落。用独立的随机流，不影响结算的随机序列。
 * 每个星球有 2 种"占多数"的人种，这就是这个星球的倾向。
 */
function makeVillages(seed) {
  const rs = makeRng(`${seed}/villages`);
  const special = BODY_IDS.filter((id) => id !== 'plain');
  const pool = [...special];
  const bias = [];
  for (let i = 0; i < 2; i++) bias.push(pool.splice(Math.floor(next(rs) * pool.length), 1)[0]);
  // 6 个村落的构成：两种多数人种各 2 个村，再加 1 个别的人种和 1 个寻常人村（或又一个别的人种），然后打乱。
  // 这样每个星球都有自己的倾向，但至少有 3 种人可以比较。
  const bodies = [bias[0], bias[0], bias[1], bias[1]];
  bodies.push(pool.splice(Math.floor(next(rs) * pool.length), 1)[0]);
  bodies.push(next(rs) < 0.6 ? 'plain' : pool[Math.floor(next(rs) * pool.length)]);
  for (let i = bodies.length - 1; i > 0; i--) {
    const j = Math.floor(next(rs) * (i + 1));
    [bodies[i], bodies[j]] = [bodies[j], bodies[i]];
  }

  const prefixes = [...NAME_PREFIX];
  const villages = bodies.map((body, id) => {
    const a = prefixes.splice(Math.floor(next(rs) * prefixes.length), 1)[0];
    const b = NAME_SUFFIX[Math.floor(next(rs) * NAME_SUFFIX.length)];
    return { id, body, founded: VILLAGE_FOUNDED[id], scans: 0, name: { en: a.en + b.en, zh: a.zh + b.zh, ja: a.ja + b.ja } };
  });
  return { villages, bias };
}

export function createGame(seed) {
  const stats = {};
  for (const s of STATS) stats[s.id] = s.init;
  const { villages, bias } = makeVillages(String(seed));
  const state = {
    version: 3,
    seed: String(seed),
    rng: makeRng(seed),
    phase: 'play', // 'play' | 'review'
    tick: 0, // 引擎走了多少步（CONFIG.tps 步 = 1 秒）
    era: 0,
    tech: 0, // 当前时代内的科技进度 0..100
    stats, // 三条情绪条，0–100，现在是小数（界面上取整显示）
    energy: CONFIG.energyStart,
    beam: CONFIG.beamStart, // 采集臂的充能
    samples: Object.fromEntries(SAMPLE_IDS.map((id) => [id, 0])),
    unlocked: [...STARTING_ITEMS], // 已解锁的物品 id（没有配方的物品不在这里，也算已解锁）
    ready: {}, // { 'item:rope' | 'miracle:rain': 第几步之后可以再用 }
    pending: [], // 已经做了、过一小会儿才生效的事：[{ at, type:'item', dropId, itemId, village } | { at, type:'miracle', id }]
    dropSeq: 0,
    artifacts: [], // [{ itemId, interp, tick, era, village, dropId, rediscovered?, from? }]
    villages, // [{ id, body, founded, scans, name }]
    gifts: {}, // { [村落编号]: 收到过几件礼物 }，偏心规则用（GDD §5.2）
    envySeen: false, // 这一局有没有出现过"别的村不满"
    planetBias: bias, // 这个星球上占多数的两种人种（隐藏，只给调试面板看）
    zones: {}, // { [statId]: 'safe' | 'warn:low' | 'crisis:high' … } 上一步所在的区间，用来只在变化时提醒一次
    crisis: {}, // { [statId]: { side:'low'|'high', since } } 从第几步起停在危机区
    warned: {}, // { [statId]: 上次发出"警告"提醒是第几步 }
    combos: [], // 已触发的组合 id
    mood: null, // { interp, mult, until } 神迹留下的心情（见 CONFIG.moods）
    beastsUntil: 0, // 猛兽被赶走到第几步（只影响画面）
    rollbackUsed: false,
    failed: false,
    log: [], // 地面日志：[{ seq, tick, gen, kind, … }]，seq 是编号，界面按顺序增量显示
    logSeq: 0,
    ending: null,
    checkpoints: [], // 每隔一段时间存一份的存档（JSON 字符串），给"特批回退"用
  };
  pushLog(state, { kind: 'intro', key: 'report.intro' });
  saveCheckpoint(state);
  return state;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function zoneOf(v) {
  if (v <= ZONES.crisisLow || v >= ZONES.crisisHigh) return 'crisis';
  if (v < ZONES.safeMin || v > ZONES.safeMax) return 'warn';
  return 'safe';
}

/** 给人看的整数：四舍五入，但不跨过黄区、红区的界线。89.6 写成 89：写 90 的话，同样是"90"，有时在倒计时有时没有 */
export function shownStat(v) {
  const n = Math.round(v);
  if (zoneOf(n) === zoneOf(v)) return n;
  return n > v ? n - 1 : n + 1;
}

// ───── 时间 ─────
export const secondsOf = (state) => state.tick / CONFIG.tps;
export const ticksOf = (seconds) => Math.round(seconds * CONFIG.tps);
/** 现在是第几代人（从 1 开始） */
export const generationOf = (state) => 1 + Math.floor(secondsOf(state) / CONFIG.genSeconds);
/** 议会的耐心有多少代人那么长：到这时还没发出信号，就按当时的进度结算 */
export const TERM_GENS = Math.round((CONFIG.termCycles * CONFIG.cycle) / CONFIG.genSeconds);
export const generationsBetween = (fromTick, toTick) => Math.max(1, Math.round((toTick - fromTick) / CONFIG.tps / CONFIG.genSeconds));

export function pushLog(state, entry) {
  // 编号叫 seq：条目自己会带 id（哪一种神迹）和 n（采到几份），用这两个名字会互相盖掉
  const e = { ...entry, seq: state.logSeq++, tick: state.tick, gen: generationOf(state) };
  state.log.push(e);
  return e;
}

// ───── 村落 ─────
export const isVillageFounded = (state, i) => state.era >= (state.villages[i]?.founded ?? Infinity); // 编号不对（-1 野外、null）一律算没有
export const foundedVillages = (state) => state.villages.filter((v) => state.era >= v.founded);
/** 人种特征现在显现到什么程度（0–1） */
export const expressionOf = (state) => EXPRESSION[Math.min(state.era, EXPRESSION.length - 1)];
export const bodyOf = (state, i) => BODY_TYPES[state.villages[i]?.body] ?? BODY_TYPES.plain;
export const isVillageRevealed = (state, i) => (state.villages[i]?.scans ?? 0) >= MAX_SCANS;

// ───── 礼物和偏心（GDD §5.2）─────
/** 各个已建立的村落收到过几件礼物。新建立的村落从当前最少的数量起算，免得它一出现别人就都成了"偏心" */
export function giftCounts(state) {
  const vs = foundedVillages(state);
  const known = vs.map((v) => state.gifts[v.id]).filter((n) => n != null);
  const floor = known.length ? Math.min(...known) : 0;
  return Object.fromEntries(vs.map((v) => [v.id, state.gifts[v.id] ?? floor]));
}

/** 这个村比收得最少的村多收了几件 */
export function leadOf(state, village) {
  const counts = giftCounts(state);
  return counts[village] == null ? 0 : counts[village] - Math.min(...Object.values(counts));
}

/** 现在再给这个村一件礼物，别的村会有多不满：返回满足要扣、好斗要加的量（0 = 没人有意见） */
export function envyOf(state, village) {
  const lead = leadOf(state, village);
  const { gap, base, step, max } = CONFIG.envy;
  return lead < gap ? 0 : Math.min(max, base + (lead - gap) * step);
}

/** 刚收到礼物的这个村，之前是不是被冷落的那个（当时有别的村领先到再收就惹人不满的程度）。给界面演"终于轮到我们"用 */
export function wasLeftOut(state, village) {
  if (!state.envySeen) return false;
  const counts = giftCounts(state);
  counts[village]--; // 算回收到这件之前
  const all = Object.values(counts);
  return counts[village] === Math.min(...all) && Math.max(...all) - counts[village] >= CONFIG.envy.gap;
}

/** 不满到这个程度，各条数值会变多少。结算和界面的预告用的是同一份 */
export const envyCost = (envy) => Object.fromEntries(Object.entries(CONFIG.envy.per).map(([k, m]) => [k, m * envy]));

// ───── 冷却 ─────
/** 还要等多少秒才能再用（0 = 现在就能用） */
export const cooldownLeft = (state, key) => Math.max(0, ((state.ready[key] ?? 0) - state.tick) / CONFIG.tps);
const startCooldown = (state, key, seconds) => (state.ready[key] = state.tick + ticksOf(seconds));

// ───── 解锁 ─────
export const recipeOf = (itemId) => RECIPES[itemId] ?? null;
export const isUnlocked = (state, itemId) => !RECIPES[itemId] || state.unlocked.includes(itemId);

/** 解锁这件物品还差哪些样本：{ flora: 1 }；不差就是空对象 */
export function missingFor(state, itemId) {
  const out = {};
  for (const [k, n] of Object.entries(recipeOf(itemId) ?? {})) {
    if (state.samples[k] < n) out[k] = n - state.samples[k];
  }
  return out;
}

export const canUnlock = (state, itemId) =>
  state.phase === 'play' && !!ITEM_BY_ID[itemId] && !isUnlocked(state, itemId) && Object.keys(missingFor(state, itemId)).length === 0;

/**
 * 等冷却的空当推荐去解锁哪一件（界面的提示用）：最快能凑齐的，同样快就挑早的。没有合适的返回 null。
 * 不推荐超前的（第一个时代放宽到 T1，不然没得选），有数值不稳时也不推荐：
 * 模拟过"照着做的玩家"，推荐得太宽的话，160 局里失败 143 局，收紧之后 72 局。
 */
export function suggestUnlock(state) {
  if (Object.values(state.stats).some((v) => v < 20 || v > 70)) return null;
  const lack = (id) => Object.values(missingFor(state, id)).reduce((n, x) => n + x, 0);
  return (
    ITEMS.filter((i) => !isUnlocked(state, i.id) && i.tier <= Math.max(1, state.era)).sort((a, b) => lack(a.id) - lack(b.id) || a.tier - b.tier)[0] ?? null
  );
}

export function unlockItem(state, itemId) {
  if (!canUnlock(state, itemId)) return false;
  for (const [k, n] of Object.entries(recipeOf(itemId))) state.samples[k] -= n;
  state.unlocked.push(itemId);
  return true;
}

// ───── 投放物品 ─────
export function canDropItem(state, itemId) {
  const item = ITEM_BY_ID[itemId];
  return (
    !!item && state.phase === 'play' && isUnlocked(state, itemId) && cooldownLeft(state, `item:${itemId}`) === 0 && state.energy >= item.cost
  );
}

/**
 * 把物品投给某个村落：能量立刻扣掉，过 revealSeconds 秒居民认定它是什么，那时才产生效果。
 * 返回这次投放的编号（> 0），失败返回 0。投下去就收不回来了。
 */
export function dropItem(state, itemId, village) {
  if (!canDropItem(state, itemId) || !isVillageFounded(state, village)) return 0;
  state.energy -= ITEM_BY_ID[itemId].cost;
  startCooldown(state, `item:${itemId}`, CONFIG.itemCooldown);
  const dropId = ++state.dropSeq;
  state.pending.push({ at: state.tick + ticksOf(CONFIG.revealSeconds), type: 'item', dropId, itemId, village });
  return dropId;
}

// ───── 神迹 ─────
export function canCastMiracle(state, id) {
  const m = MIRACLE_BY_ID[id];
  return !!m && state.phase === 'play' && cooldownLeft(state, `miracle:${id}`) === 0 && state.energy >= m.cost;
}

export function castMiracle(state, id) {
  if (!canCastMiracle(state, id)) return false;
  state.energy -= MIRACLE_BY_ID[id].cost;
  startCooldown(state, `miracle:${id}`, CONFIG.miracleCooldown);
  state.pending.push({ at: state.tick + ticksOf(CONFIG.miracleSeconds), type: 'miracle', id });
  if (id === 'beasts') state.beastsUntil = state.tick + ticksOf(CONFIG.beastsAwaySeconds);
  return true;
}

// ───── 观察：立刻花能量，立刻得到线索 ─────
export function canObserve(state, village) {
  return (
    state.phase === 'play' &&
    isVillageFounded(state, village) &&
    state.villages[village].scans < MAX_SCANS &&
    state.energy >= OBSERVE_COST
  );
}

export function observeVillage(state, village) {
  if (!canObserve(state, village)) return null;
  state.energy -= OBSERVE_COST;
  const v = state.villages[village];
  v.scans++;
  return { village, scans: v.scans, revealed: v.scans >= MAX_SCANS };
}

// ───── 采集（GDD §2.2）─────
export const canGather = (state) => state.phase === 'play' && state.beam >= 1;

/**
 * 采一次样本。kind：采到的是哪种；village：在哪个村落附近采的（-1 = 野外）。
 * 在村落附近拿得多，但当地人看得见：数值会变，日志里会记一笔。
 */
export function gather(state, kind, village = -1) {
  if (!canGather(state) || !SAMPLE_BY_ID[kind]) return null;
  const local = isVillageFounded(state, village);
  const n = local ? GATHER.villageYield : GATHER.wildYield;
  state.beam -= 1;
  state.samples[kind] += n;
  let deltas = {};
  if (local) {
    deltas = applyDeltas(state, SAMPLE_BY_ID[kind].local);
    pushLog(state, { kind: 'gather', sample: kind, village, n, deltas });
  }
  return { kind, n, village: local ? village : -1, deltas };
}

/**
 * 应用一组数值变化。键可以是三条情绪条的 id，或 'tech'。
 * 返回实际生效的变化量（被 0–100 夹住后的），只包含非零项。
 */
export function applyDeltas(state, deltas) {
  const applied = {};
  for (const [k, d] of Object.entries(deltas)) {
    if (!d) continue;
    if (k === 'tech') {
      const before = state.tech;
      state.tech = Math.max(0, state.tech + d);
      if (state.tech !== before) applied.tech = state.tech - before;
    } else if (k in state.stats) {
      const before = state.stats[k];
      state.stats[k] = clamp(before + d, 0, 100);
      if (state.stats[k] !== before) applied[k] = state.stats[k] - before;
    } else {
      throw new Error(`applyDeltas: unknown stat "${k}"`);
    }
  }
  return applied;
}

// ───── 存档和特批回退（GDD §15.1）─────
/** 每隔一段时间调用一次：记下这一刻的完整状态，只留最近几份（CONFIG.checkpointKeep） */
export function saveCheckpoint(state) {
  const { checkpoints, ...rest } = state;
  state.checkpoints = [...checkpoints, JSON.stringify(rest)].slice(-CONFIG.checkpointKeep);
}

export const canRollback = (state) => state.failed && !state.rollbackUsed && state.checkpoints.length > 0;

/**
 * 特批回退会回到哪一份存档：从最新那份之外的里面，挑最近一份“没有任何数值在危机区”的；
 * 危机要停满一个周期多才会失败，紧挨着的那份常常已经在危机里。实在没有就回最早那份。
 */
export function rollbackPoint(state) {
  const older = state.checkpoints.length > 1 ? state.checkpoints.slice(0, -1) : state.checkpoints;
  const calm = (json) => Object.keys(JSON.parse(json).crisis).length === 0;
  return [...older].reverse().find(calm) ?? older[0];
}

/**
 * 特批回退：全局只能用一次。回到哪里见 rollbackPoint。
 * 随机序列会被打乱，所以同样的操作不一定得到同样的结果。
 */
export function rollback(state) {
  if (!canRollback(state)) return false;
  const text = rollbackPoint(state);
  const saved = JSON.parse(text);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, saved);
  state.checkpoints = [text];
  state.rollbackUsed = true;
  state.rng.s = hashSeed(`${state.rng.s}/rollback`);
  pushLog(state, { kind: 'vrell', key: 'report.rollback' });
  return true;
}
