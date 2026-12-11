// 自动对局策略。调试面板和以后的 tools/sim.js 共用。不碰 DOM。
// 策略自己的随机流和结算随机流分开，这样同一个种子下手动打和自动打的结算结果可以对照。
// 每过 1 秒让策略决定一次要不要做点什么。
import { CONFIG } from '../data/config.js';
import { ITEMS } from '../data/items.js';
import { MIRACLES } from '../data/miracles.js';
import { SAMPLES, SAMPLE_IDS } from '../data/samples.js';
import {
  dropItem, canDropItem, castMiracle, canCastMiracle, gather, canGather, unlockItem, canUnlock, isUnlocked,
  missingFor, foundedVillages, zoneOf,
} from './state.js';
import { stepGame } from './resolve.js';
import { makeRng, next } from './rng.js';

export function makeStrategyRng(state, name = 'random') {
  return makeRng(`${state.seed}/strategy/${name}`);
}

const pickOne = (rs, arr) => arr[Math.floor(next(rs) * arr.length)];

/** 随机策略：想到什么做什么 */
function randomAct(state, rs) {
  const vs = foundedVillages(state);
  if (canGather(state) && next(rs) < 0.5) gather(state, pickOne(rs, SAMPLE_IDS), next(rs) < 0.5 ? pickOne(rs, vs).id : -1);
  const open = ITEMS.filter((i) => canUnlock(state, i.id));
  if (open.length && next(rs) < 0.5) unlockItem(state, pickOne(rs, open).id);
  if (next(rs) < 0.02) {
    const m = pickOne(rs, MIRACLES);
    if (canCastMiracle(state, m.id)) castMiracle(state, m.id);
  }
  if (next(rs) < 0.25) {
    const ready = ITEMS.filter((i) => canDropItem(state, i.id));
    if (ready.length) dropItem(state, pickOne(rs, ready).id, pickOne(rs, vs).id);
  }
}

/** 这组数值变化能不能把某条出问题的数值往安全区拉，而且不把别的推出去 */
function helps(state, deltas, statId, side) {
  const d = deltas[statId] ?? 0;
  if (side === 'low' ? d <= 0 : d >= 0) return false;
  for (const [k, v] of Object.entries(deltas)) {
    if (k === 'tech' || k === statId) continue;
    if (zoneOf(state.stats[k] + v) !== 'safe') return false;
  }
  return true;
}

/**
 * 谨慎策略（大致模仿一个会看数值的玩家）：
 * 数值离开安全区就先想办法拉回来；否则投不超前太多的物品；缺什么样本就去野外采什么，有的解锁就解锁。
 */
function carefulAct(state, rs) {
  const vs = foundedVillages(state);
  // ① 救数值：不等进警告区，偏到 30 以下或 70 以上就动手。偏得最远的先救
  const off = Object.entries(state.stats)
    .filter(([, v]) => v < 30 || v > 70)
    .sort((x, y) => Math.abs(y[1] - 50) - Math.abs(x[1] - 50));
  for (const [statId, v] of off) {
    const side = v < 50 ? 'low' : 'high';
    const m = MIRACLES.find((x) => canCastMiracle(state, x.id) && helps(state, x.effects, statId, side));
    if (m) {
      castMiracle(state, m.id);
      return;
    }
    const s = SAMPLES.find((x) => helps(state, x.local, statId, side));
    if (s && canGather(state)) {
      gather(state, s.id, pickOne(rs, vs).id);
      return;
    }
  }
  // ② 解锁：先解锁低级的
  const next1 = ITEMS.find((i) => !isUnlocked(state, i.id));
  if (next1) {
    if (canUnlock(state, next1.id)) unlockItem(state, next1.id);
    else if (canGather(state)) gather(state, Object.keys(missingFor(state, next1.id))[0], -1);
  }
  // ③ 投放：能量攒到 3 点才投。优先投不超前的（多半会被当成工具）；哪条数值偏高，就避开容易把它推得更高的东西
  if (state.energy < 3) return;
  const high = (id) => state.stats[id] > 60;
  const ok = (i) => {
    if (!canDropItem(state, i.id) || i.tier < state.era - 1 || i.tier > state.era + 1) return false;
    if (high('faith') && i.tier > state.era) return false;
    if (high('aggression') && i.affinity?.includes('weapon')) return false;
    if (high('contentment') && i.affinity?.includes('toy')) return false;
    return true;
  };
  const ready = ITEMS.filter(ok);
  if (!ready.length) return;
  const score = (i) => (i.tier <= state.era ? 10 : 0) + i.tier + i.power * 0.1;
  ready.sort((x, y) => score(y) - score(x));
  dropItem(state, ready[0].id, pickOne(rs, vs).id);
}

const STRATEGIES = { random: randomAct, careful: carefulAct };

/** 自动打若干秒 */
export function autoRun(state, rs, seconds, strategy = 'random') {
  const act = STRATEGIES[strategy] ?? randomAct;
  for (let i = Math.round(seconds * CONFIG.tps); i > 0 && state.phase === 'play'; i--) {
    if (state.tick % CONFIG.tps === 0) act(state, rs);
    stepGame(state);
  }
  return state;
}

export function autoPlayToEnd(state, rs, strategy = 'random') {
  return autoRun(state, rs, CONFIG.termCycles * CONFIG.cycle + 10, strategy);
}
