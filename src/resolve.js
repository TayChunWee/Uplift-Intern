// 实时结算（GDD §2）。不碰 DOM。
// stepGame 把时间往前推一步（1 / CONFIG.tps 秒），顺序固定：
//   到点的投放和神迹生效 → 充能 → 被动漂移 → 科技进度和时代升级（升级时检查重新发现）→ 组合反应
//   → 区间提醒和危机倒计时（可能提前失败）→ 发出信号 / 任期到了 → 定期存档。
// 发生的事都记进 state.log，界面照着日志演出。随机事件和名人已在 2026-12-11 砍掉（GDD 第 2.3 节）。
import { CONFIG, TECH_MODS } from '../data/config.js';
import { ERAS, MAX_ERA } from '../data/eras.js';
import { STATS } from '../data/stats.js';
import { ITEM_BY_ID } from '../data/items.js';
import { MIRACLE_BY_ID } from '../data/miracles.js';
import { COMBOS, REDISCOVERY } from '../data/combos.js';
import { BODY_TYPES } from '../data/villages.js';
import { FINAL_ENDINGS, FAIL_ENDINGS, ENDING_BY_ID } from '../data/endings.js';
import {
  applyDeltas, zoneOf, foundedVillages, expressionOf, saveCheckpoint, pushLog, secondsOf, ticksOf, generationsBetween,
  giftCounts, envyOf,
} from './state.js';
import { rollInterpretation, interpretationEffects, whyRead } from './interpret.js';
import { chance } from './rng.js';

const inRange = (v, min = -Infinity, max = Infinity) => v >= min && v <= max;

/** 各村落的人种对整个星球的影响：按已建立的村落取平均，再按显现程度打折 */
function traitAverage(state, pick) {
  const vs = foundedVillages(state);
  if (!vs.length) return {};
  const expr = expressionOf(state);
  const sum = {};
  for (const v of vs) {
    for (const [k, d] of Object.entries(pick(BODY_TYPES[v.body]) ?? {})) sum[k] = (sum[k] ?? 0) + d;
  }
  const out = {};
  for (const [k, d] of Object.entries(sum)) {
    const r = (d / vs.length) * expr;
    if (r) out[k] = r;
  }
  return out;
}

/** 每个周期的被动漂移量。share：这一步占一个周期的多少（用来限制"回到中间"不越过中间） */
export function computeDrift(state, share = 1) {
  const deltas = {};
  for (const def of STATS) {
    const d = def.drift;
    if (!d) continue;
    if (d.minEra != null && state.era < d.minEra) continue;
    const v = state.stats[def.id];
    if (d.toward != null) {
      const diff = d.toward - v;
      deltas[def.id] = (Math.sign(diff) * Math.min(Math.abs(diff), d.amount * share)) / share;
    } else if (d.delta) {
      deltas[def.id] = d.delta;
    }
  }
  for (const [k, d] of Object.entries(traitAverage(state, (b) => b.drift))) deltas[k] = (deltas[k] ?? 0) + d;
  return deltas;
}

/** 每个周期的科技增长，以及它是怎么算出来的 */
export function computeTechGrowth(state) {
  const parts = [{ id: 'base', delta: CONFIG.baseTech }];
  for (const m of TECH_MODS) {
    if (inRange(state.stats[m.stat], m.min, m.max)) parts.push({ label: m.label, delta: m.delta });
  }
  const nature = traitAverage(state, (b) => (b.tech ? { tech: b.tech } : null)).tech;
  if (nature) parts.push({ id: 'nature', delta: nature });
  const total = Math.max(0, parts.reduce((a, p) => a + p.delta, 0));
  return { total, parts };
}

export function pickFinalEnding(state) {
  const ok = (when) => {
    if (when.minEra != null && state.era < when.minEra) return false;
    if (when.maxEra != null && state.era > when.maxEra) return false;
    for (const [k, v] of Object.entries(when.minStat ?? {})) if (state.stats[k] < v) return false;
    if (when.allSafe && !STATS.every((s) => zoneOf(state.stats[s.id]) === 'safe')) return false;
    return true;
  };
  return FINAL_ENDINGS.find((e) => ok(e.when)).id;
}

/** 最终评级。用过特批回退的话，最高只能到 A（GDD §15.1）。 */
export function gradeOf(state) {
  const ending = ENDING_BY_ID[state.ending];
  if (!ending) return '';
  if (ending.grade !== 'S') return ending.grade;
  if (state.rollbackUsed) return CONFIG.rollbackGradeCap;
  // 只靠开局那几样反复投也能把数值稳住，所以最高评级另外要求援助过足够多种东西
  if (breadthOf(state) < CONFIG.sBreadth) return 'A';
  return ending.grade;
}

/** 援助范围：这一局一共送到地面过几种不同的礼物 */
export const breadthOf = (state) => new Set(state.artifacts.map((a) => a.itemId)).size;

// ───── 到点生效的事 ─────
function settle(state, p) {
  if (p.type === 'item') {
    const item = ITEM_BY_ID[p.itemId];
    const interp = rollInterpretation(state, item, p.village);
    const why = whyRead(state, item, interp, p.village); // 给界面解释用，不影响结果
    const want = interpretationEffects(state, item, interp, p.village);
    // 上一件礼物刚被当成武器，这一件又是：大家厌战，满足额外下降
    const weary = interp === 'weapon' && state.artifacts.at(-1)?.interp === 'weapon';
    if (weary) want.contentment = (want.contentment ?? 0) - CONFIG.warWeary;
    const deltas = applyDeltas(state, want);
    state.artifacts.push({ itemId: item.id, interp, tick: state.tick, era: state.era, village: p.village, dropId: p.dropId });
    pushLog(state, { kind: 'item', itemId: item.id, interp, era: state.era, village: p.village, dropId: p.dropId, index: state.artifacts.length - 1, why, deltas });
    if (weary) pushLog(state, { kind: 'weary', village: p.village });
    // 偏心：这个村已经比别人多收了好几件，别的村看在眼里
    const envy = envyOf(state, p.village);
    Object.assign(state.gifts, giftCounts(state));
    state.gifts[p.village] = (state.gifts[p.village] ?? 0) + 1;
    if (envy) {
      const cost = applyDeltas(state, Object.fromEntries(Object.entries(CONFIG.envy.per).map(([k, m]) => [k, m * envy])));
      pushLog(state, { kind: 'envy', village: p.village, first: !state.envySeen, deltas: cost });
      state.envySeen = true;
    }
  } else if (p.type === 'miracle') {
    const miracle = MIRACLE_BY_ID[p.id];
    const deltas = applyDeltas(state, miracle.effects);
    const mood = CONFIG.moods[p.id];
    if (mood) state.mood = { interp: mood.interp, mult: mood.mult, until: state.tick + ticksOf(CONFIG.moodSeconds) };
    pushLog(state, { kind: 'miracle', id: p.id, era: state.era, deltas });
  }
}

// ───── 重新发现（GDD §4.3）：时代升级时，曾经被误解的文物有机会被搞懂 ─────
function rediscover(state) {
  for (const a of state.artifacts) {
    if (a.interp === 'tool' || a.rediscovered) continue;
    const item = ITEM_BY_ID[a.itemId];
    if (state.era < item.tier - 1) continue;
    if (item.tier - (a.era ?? 0) < REDISCOVERY.minGap) continue; // 投放时不够超前的不算伏笔
    if (!chance(state.rng, REDISCOVERY.chance)) continue;
    const from = a.interp;
    a.from = from;
    a.interp = 'tool';
    a.rediscovered = true;
    const deltas = applyDeltas(state, { tech: REDISCOVERY.techPerPower * item.power, faith: REDISCOVERY.faith });
    pushLog(state, { kind: 'rediscover', itemId: item.id, from, gens: generationsBetween(a.tick ?? 0, state.tick), deltas });
  }
}

function enterEra(state) {
  pushLog(state, { kind: 'era', era: state.era });
  for (const v of state.villages) if (v.founded === state.era) pushLog(state, { kind: 'village', village: v.id });
  rediscover(state);
}

function advanceEras(state) {
  while (state.tech >= CONFIG.techPerEra && state.era < MAX_ERA) {
    state.tech -= CONFIG.techPerEra;
    state.era++;
    enterEra(state);
  }
  if (state.era >= MAX_ERA) state.tech = Math.min(state.tech, CONFIG.techPerEra);
}

// ───── 组合反应（GDD §4.5）─────
function comboReady(state, when) {
  // 同一件物品可能投过好几次：只要其中任意一件符合要求就算数，不能只看最早那一件
  const fits = (id) => (a) =>
    a.itemId === id && (!when.allInterp || a.interp === when.allInterp) && (!when.allRediscovered || a.rediscovered);
  if (!(when.items ?? []).every((id) => state.artifacts.some(fits(id)))) return false;
  if (when.anyInterp && !state.artifacts.some((a) => when.items.includes(a.itemId) && a.interp === when.anyInterp)) return false;
  if (when.minEra != null && state.era < when.minEra) return false;
  for (const [k, v] of Object.entries(when.minStat ?? {})) if (state.stats[k] < v) return false;
  if (when.minInterpCount) {
    const n = state.artifacts.filter((a) => a.interp === when.minInterpCount.interp).length;
    if (n < when.minInterpCount.n) return false;
  }
  return true;
}

function checkCombos(state) {
  for (let round = 0; round < 4; round++) {
    let any = false;
    for (const combo of COMBOS) {
      if (state.combos.includes(combo.id) || !comboReady(state, combo.when)) continue;
      any = true;
      state.combos.push(combo.id);
      const want = { ...combo.deltas };
      for (const [k, v] of Object.entries(combo.randomSign ?? {})) want[k] = (want[k] ?? 0) + (chance(state.rng, 0.5) ? v : -v);
      const deltas = applyDeltas(state, want);
      pushLog(state, { kind: 'combo', combo: combo.id, deltas });
      if (combo.setEra != null && state.era < combo.setEra) {
        state.era = combo.setEra;
        state.tech = 0;
        enterEra(state);
      }
      advanceEras(state);
    }
    if (!any) break;
  }
}

// ───── 区间提醒、危机倒计时和提前失败（GDD §3.2）─────
const WARN_GAP = 20; // 同一条数值两次"警告"提醒之间至少隔多少秒

/** 这条失败结局现在够不够条件（不看倒计时） */
function failAllowed(state, e) {
  if (e.minCycle != null && secondsOf(state) < e.minCycle * CONFIG.cycle) return false;
  if (e.minEra != null && state.era < e.minEra) return false;
  return true;
}

function checkZones(state) {
  for (const def of STATS) {
    const v = state.stats[def.id];
    const zone = zoneOf(v);
    const side = v < 50 ? 'low' : 'high';
    const now = zone === 'safe' ? 'safe' : `${zone}:${side}`;
    const prev = state.zones[def.id] ?? 'safe';
    if (now === prev) continue;
    state.zones[def.id] = now;
    const key = `vrell.warn.${def.id}.${side}`;
    if (zone === 'crisis') {
      state.crisis[def.id] = { side, since: state.tick };
      // seconds：这一次实际还剩多少秒（开局不久时有的失败要晚一些才会触发，所以不一定是 60）
      pushLog(state, { kind: 'crisis', key, stat: def.id, side, seconds: Math.ceil(crisisLeft(state, def.id)) });
      continue;
    }
    if (state.crisis[def.id]) {
      delete state.crisis[def.id];
      pushLog(state, { kind: 'calm', stat: def.id });
    }
    if (zone === 'warn' && prev === 'safe' && state.tick - (state.warned[def.id] ?? -1e9) >= ticksOf(WARN_GAP)) {
      state.warned[def.id] = state.tick;
      pushLog(state, { kind: 'warn', key, stat: def.id, side });
    }
  }
  for (const e of FAIL_ENDINGS) {
    const c = state.crisis[e.stat];
    if (!c || c.side !== e.side || !failAllowed(state, e)) continue;
    if (state.tick - c.since < ticksOf(CONFIG.crisisSeconds)) continue;
    return e.id;
  }
  return null;
}

/** 这条数值的危机倒计时还剩多少秒；不在危机区返回 null */
export function crisisLeft(state, statId) {
  const c = state.crisis[statId];
  if (!c) return null;
  let left = CONFIG.crisisSeconds - (state.tick - c.since) / CONFIG.tps;
  // 有的失败结局要到一定时间之后才会触发（比如开局不久信仰本来就低）
  const e = FAIL_ENDINGS.find((x) => x.stat === statId && x.side === c.side && (x.minEra == null || state.era >= x.minEra));
  if (e?.minCycle != null) left = Math.max(left, e.minCycle * CONFIG.cycle - secondsOf(state));
  return Math.max(0, left);
}

/** 把时间往前推一步。修改 state；发生的事追加在 state.log 里。 */
export function stepGame(state) {
  if (state.phase !== 'play') return;
  state.tick++;
  const share = 1 / (CONFIG.tps * CONFIG.cycle); // 这一步占一个周期的多少

  // ① 到点生效的投放和神迹
  if (state.pending.length && state.pending.some((p) => p.at <= state.tick)) {
    const due = state.pending.filter((p) => p.at <= state.tick);
    state.pending = state.pending.filter((p) => p.at > state.tick);
    for (const p of due) settle(state, p);
  }

  // ② 充能
  state.energy = Math.min(CONFIG.energyMax, state.energy + 1 / (CONFIG.tps * CONFIG.energySeconds));
  state.beam = Math.min(CONFIG.beamMax, state.beam + 1 / (CONFIG.tps * CONFIG.beamSeconds));

  // ③ 被动漂移
  const drift = computeDrift(state, share);
  for (const k of Object.keys(drift)) drift[k] *= share;
  applyDeltas(state, drift);

  // ④ 科技进度与时代升级（升级时检查重新发现）
  state.tech += computeTechGrowth(state).total * share;
  advanceEras(state);

  // ⑤ 组合反应：每秒查一次就够了
  if (state.tick % CONFIG.tps === 0) checkCombos(state);

  // ⑥ 区间提醒和危机
  const failId = checkZones(state);

  // ⑦ 结局
  if (failId) {
    state.phase = 'review';
    state.ending = failId;
    state.failed = true;
    pushLog(state, { kind: 'fail', key: 'report.fail' });
  } else if (state.era >= CONFIG.signalEra) {
    state.phase = 'review';
    state.ending = pickFinalEnding(state);
    pushLog(state, { kind: 'final', key: 'report.final' });
  } else if (secondsOf(state) >= CONFIG.termCycles * CONFIG.cycle) {
    state.phase = 'review';
    state.ending = pickFinalEnding(state);
    pushLog(state, { kind: 'final', key: 'report.term' });
  } else if (state.tick % ticksOf(CONFIG.cycle) === 0) {
    saveCheckpoint(state);
  }
}

/** 连续推进若干秒（调试、自动对局用） */
export function advance(state, seconds) {
  for (let i = ticksOf(seconds); i > 0 && state.phase === 'play'; i--) stepGame(state);
  return state;
}

export const eraName = (era) => ERAS[Math.min(era, MAX_ERA)].name;
