// 事后看：这次失败，进红区的那一刻还救得回来吗？下次该改哪一点？
// 不靠猜：拿那一刻的完整状态另开一份，用同一套引擎往前走，把几种最省事的救法挨个试一遍，
// 只报真能让倒计时停下来的。结算时用一次，不影响规则；不碰 DOM、不依赖 i18n（tools/test.mjs 里有测试）。
import { CONFIG } from '../data/config.js';
import { ENDING_BY_ID } from '../data/endings.js';
import { MIRACLES } from '../data/miracles.js';
import { SAMPLES } from '../data/samples.js';
import { STATS } from '../data/stats.js';
import { castMiracle, foundedVillages, gather, secondsOf, zoneOf } from './state.js';
import { stepGame } from './resolve.js';

const GATHER_MAX = 8; // 采集最多试几次：再多就不像"救急"了
const GATHER_COST = 0.45; // 排名时，采一次算几分之一个动作（比放神迹轻，但要点好几下）

/** 进红区那一刻的样子，留着事后推演。周期存档不带：里面是同一局更早的样子，又大又用不上 */
export function freeze(state) {
  const { checkpoints, ...rest } = state;
  return JSON.stringify(rest);
}

/** 照着 plan 走：每一步都是一有能量就做，别的什么也不干。倒计时停了就返回用了几秒、别的数值有几条被带偏；没救回来返回 null */
function attempt(json, stat, plan) {
  const s = JSON.parse(json);
  s.checkpoints = [];
  const from = secondsOf(s);
  const todo = plan.flatMap((step) => Array(step.n).fill(step));
  const act = (step) =>
    step.kind === 'miracle' ? castMiracle(s, step.id) : !!gather(s, step.id, foundedVillages(s)[0].id);
  // 开局不久的危机倒计时会长一些（见 crisisLeft），所以走到失败为止，另设一个上限
  while (s.phase === 'play' && secondsOf(s) - from < CONFIG.crisisSeconds * 4) {
    while (todo.length && act(todo[0])) todo.shift();
    stepGame(s);
    if (!s.crisis[stat]) {
      const spoiled = STATS.filter((d) => d.id !== stat && zoneOf(s.stats[d.id]) !== 'safe').length;
      return { after: Math.max(1, Math.round(secondsOf(s) - from)), spoiled };
    }
  }
  return null;
}

/**
 * 进红区之后最省事的救法。json 是 freeze 存下来的那一刻，stat / side 是哪条数值、偏向哪头。
 * 返回 { plan: [{ kind: 'miracle' | 'gather', id, n }], after: 几秒后倒计时停下 }；哪种都救不回来返回 null。
 */
export function rescueOf(json, stat, side) {
  const sign = side === 'low' ? 1 : -1;
  const helps = (effects) => (effects[stat] ?? 0) * sign > 0;
  const miracles = MIRACLES.filter((m) => helps(m.effects)).map((m) => ({ kind: 'miracle', id: m.id, n: 1 }));
  const plans = miracles.map((m) => [m]);
  for (const k of SAMPLES.filter((x) => helps(x.local))) {
    for (let n = 1; n <= GATHER_MAX; n++) plans.push([{ kind: 'gather', id: k.id, n }]);
  }
  for (const a of miracles) for (const b of miracles) if (a !== b) plans.push([a, b]);

  let best = null;
  for (const plan of plans) {
    const effort = plan.reduce((sum, p) => sum + (p.kind === 'gather' ? p.n * GATHER_COST : 1), 0);
    if (best && effort >= best.score) continue; // 已经有更省事的了
    const r = attempt(json, stat, plan);
    if (!r) continue;
    const score = effort + r.spoiled * 1.5 + r.after / 200;
    if (!best || score < best.score) best = { plan, after: r.after, score };
  }
  return best && { plan: best.plan, after: best.after };
}

// 每种失败里，哪些原因有专门的建议（其余的用这种失败的通用建议）。文字在 locales 的 review.next.*
const LESSONS = {
  'aggression.high': { 'item/weapon': 'weapon', envy: 'envy', 'gather/mineral': 'mineral', drift: 'drift' },
  'aggression.low': {},
  'faith.high': { 'item/relic': 'relic', miracle: 'miracle', 'gather/fauna': 'fauna' },
  'faith.low': { 'gather/mineral': 'mineral' },
  'contentment.high': { 'item/toy': 'toy', miracle: 'miracle' },
  'contentment.low': { 'item/weapon': 'weapon', envy: 'envy', 'gather/flora': 'flora', miracle: 'miracle' },
};

/** 下次该注意什么：最主要的那个原因对应哪句建议。causes 就是报告里列给玩家看的那几条（incidentOf 给的），这样建议和列出来的原因总对得上。返回 locales 里 review.next. 后面的部分 */
export function lessonOf(endingId, causes) {
  const end = ENDING_BY_ID[endingId];
  const where = `${end.stat}.${end.side}`;
  // 对应同一句建议的原因先加在一起（天雷和驱赶野兽都是"神迹"），再挑分量最大的。
  // 没有专门建议的那些（比如凑成了组合）要是大得多，就给通用的那句
  const by = new Map();
  for (const c of causes) {
    const lesson = LESSONS[where][`${c.kind}/${c.id}`] ?? LESSONS[where][c.kind] ?? '';
    by.set(lesson, (by.get(lesson) ?? 0) + c.sum);
  }
  const other = by.get('') ?? 0;
  by.delete('');
  const [id, sum] = [...by].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  return id && sum >= other * 0.5 ? `${where}.${id}` : where;
}

/** 所有可能用到的建议的键：测试拿它核对三种语言都写了 */
export const LESSON_KEYS = Object.entries(LESSONS).flatMap(([where, by]) => [where, ...Object.values(by).map((id) => `${where}.${id}`)]);
