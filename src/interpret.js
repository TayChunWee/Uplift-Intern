// 解读系统（GDD §4.1、§4.2、§5.1）。不碰 DOM。
import { CONFIG } from '../data/config.js';
import { INTERPS, INTERP_IDS, GAP_WEIGHTS, AFFINITY_MULT, STAT_WEIGHT_MODS, OBSOLETE } from '../data/interpretations.js';
import { weighted } from './rng.js';
import { bodyOf, expressionOf } from './state.js';

/** 把倍率按人种显现程度打折：expr = 0 时没有影响，expr = 1 时完全生效 */
const scaled = (mult, expr) => 1 + (mult - 1) * expr;

/**
 * 返回四种解读的权重（未归一化）。
 * village：村落编号。传 null 表示"不考虑村落的人种"，界面在人种还没被揭示时用它，避免泄露隐藏信息。
 */
export function interpretWeights(state, item, village = null) {
  const gap = item.tier - state.era;
  const row = GAP_WEIGHTS.find((r) => gap <= r.maxGap);
  const w = { ...row.w };
  // 1. 物品亲和
  for (const id of item.affinity ?? []) w[id] *= AFFINITY_MULT;
  // 2. 接收的村落是什么人种
  if (village != null) {
    const expr = expressionOf(state);
    for (const [id, mult] of Object.entries(bodyOf(state, village).interp ?? {})) w[id] *= scaled(mult, expr);
  }
  // 3. 数值状态
  for (const m of STAT_WEIGHT_MODS) {
    if (state.stats[m.stat] >= m.min) w[m.interp] *= m.mult;
  }
  // 4. 神迹刚过去：丰收之后爱玩，日食之后敬畏
  if (state.mood && state.tick < state.mood.until) w[state.mood.interp] *= state.mood.mult;
  return w;
}

/** 归一化成概率，给 UI / 调试面板显示 */
export function interpretProbabilities(state, item, village = null) {
  const w = interpretWeights(state, item, village);
  const total = INTERP_IDS.reduce((a, id) => a + w[id], 0);
  return Object.fromEntries(INTERP_IDS.map((id) => [id, w[id] / total]));
}

export function rollInterpretation(state, item, village) {
  return weighted(state.rng, interpretWeights(state, item, village));
}

/**
 * 事后解释：这一次为什么被认成了 interp。把各个因素挨个拿掉，看这种看法的机会掉多少，掉得最多的就是主因。
 * 返回最多两条，从大到小：'ahead' 太超前 / 'still' 太超前，而且以前就收过一件 / 'looks' 东西本来就像 / 'aggression' 'faith' 'contentment' 当时的风气 /
 * 'harvest' 'eclipse' 神迹刚过 / 'village' 这个村的脾气 / 'ready' 正好用得上 / 'old' 早就有了，帮不上多少 / 'luck' 超前很多却看懂了。
 * 没有哪条说得上是原因（碰巧）就返回空数组。要在数值变化之前调。只读，不掷随机数，不影响结果。
 */
export function whyRead(state, item, interp, village) {
  const w = interpretWeights(state, item, village);
  const share = (x) => x[interp] / INTERP_IDS.reduce((a, id) => a + x[id], 0);
  const gap = item.tier - state.era;
  const found = [];
  const test = (why, mults) => {
    const x = { ...w };
    for (const [id, m] of Object.entries(mults)) x[id] /= m;
    found.push([why, share(w) / share(x)]);
  };
  const row = GAP_WEIGHTS.find((r) => gap <= r.maxGap).w;
  if (gap > 0) test('ahead', Object.fromEntries(INTERP_IDS.map((id) => [id, row[id] / GAP_WEIGHTS[0].w[id]])));
  if (item.affinity?.length) test('looks', Object.fromEntries(item.affinity.map((id) => [id, AFFINITY_MULT])));
  const expr = expressionOf(state);
  test('village', Object.fromEntries(Object.entries(bodyOf(state, village).interp ?? {}).map(([id, m]) => [id, scaled(m, expr)])));
  for (const m of STAT_WEIGHT_MODS) if (state.stats[m.stat] >= m.min) test(m.stat, { [m.interp]: m.mult });
  if (state.mood && state.tick < state.mood.until) {
    test(Object.keys(CONFIG.moods).find((id) => CONFIG.moods[id].interp === state.mood.interp), { [state.mood.interp]: state.mood.mult });
  }
  // 被当成工具是"看懂了"：没有特别大的助力时，要么正好到了用得上的时候，要么是运气好
  const enough = interp === 'tool' ? 1.3 : 1.15;
  const out = found.filter(([, lift]) => lift >= enough).sort((a, b) => b[1] - a[1]).map(([why]) => why);
  if (out[0] === 'ahead' && state.artifacts.some((a) => a.itemId === item.id && a.village === village)) out[0] = 'still';
  if (interp === 'tool') out.push(gap >= 3 ? 'luck' : obsoleteMult(state, item) < 1 ? 'old' : 'ready');
  return out.slice(0, 2);
}

/** 这件物品现在是不是已经过时了：返回效果的折扣（1 = 不打折） */
export function obsoleteMult(state, item) {
  const gap = item.tier - state.era;
  return OBSOLETE.find((r) => gap <= r.maxGap)?.mult ?? 1;
}

/** 某件物品被某个村落理解成某种解读时的数值变化 */
export function interpretationEffects(state, item, interpId, village = null) {
  const def = INTERPS[interpId];
  const out = {};
  const add = (k, v) => (out[k] = (out[k] ?? 0) + v);
  for (const [k, v] of Object.entries(def.perPower ?? {})) add(k, v * item.power);
  for (const [k, v] of Object.entries(def.flat ?? {})) add(k, v);
  for (const [k, v] of Object.entries(item.extra?.[interpId] ?? {})) add(k, v);
  // 过时的东西：所有效果打折
  const old = obsoleteMult(state, item);
  if (old !== 1) for (const k of Object.keys(out)) out[k] = Math.round(out[k] * old);
  // 有的人种"想得少、做得多"：科技收益打折，其他效果放大
  const effect = village != null ? bodyOf(state, village).effect : null;
  if (effect) {
    const expr = expressionOf(state);
    for (const k of Object.keys(out)) out[k] = Math.round(out[k] * scaled(k === 'tech' ? effect.tech : effect.other, expr));
  }
  return out;
}
