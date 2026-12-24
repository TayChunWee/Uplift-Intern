// 事故复盘：提前失败时，那条数值是什么时候失控的、被什么推过去的。
// 只读 state.log 和界面每秒记一次的数值，不影响规则；不碰 DOM、不依赖 i18n，能在 Node 里测（tools/test.mjs）。
import { CONFIG } from '../data/config.js';
import { ENDING_BY_ID } from '../data/endings.js';
import { STATS, ZONES } from '../data/stats.js';
import { shownStat } from './state.js';

/**
 * 记下此刻的三条数值：[第几步, 满足, 信仰, 好斗]（顺序同 STATS），每秒记一次就够画曲线。
 * 回退之后 tick 会变小，比现在晚的记录都作废。
 */
export function record(history, s) {
  while (history.length && history[history.length - 1][0] >= s.tick) history.pop();
  history.push([s.tick, ...STATS.map((d) => s.stats[d.id])]);
}

/** 离上次记录够一秒了没有 */
export const dueToRecord = (history, s) => !history.length || s.tick < history[history.length - 1][0] || s.tick - history[history.length - 1][0] >= CONFIG.tps;

/** 最近几件推动了这条数值的事，新的在前：[{ e: 日志条目, d: 推了多少 }]。数值条的悬停说明用 */
export function recentPushes(s, stat, most = 3) {
  const out = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < most; i--) {
    const d = s.log[i].deltas?.[stat];
    if (d && Math.round(Math.abs(d)) >= 1) out.push({ e: s.log[i], d });
  }
  return out;
}

/** 同一类原因归成一条：礼物按被认成什么，神迹按哪一种，采集按采的什么 */
function causeOf(e) {
  if (e.kind === 'item') return { kind: 'item', id: e.interp };
  if (e.kind === 'miracle') return { kind: 'miracle', id: e.id };
  if (e.kind === 'gather') return { kind: 'gather', id: e.sample };
  return { kind: e.kind, id: null }; // combo / envy / rediscover
}

/** 一条数值到第 until 步为止的走势，和从其中某个点往后各种原因推了多少。up：1 = 往高里看，-1 = 往低里看 */
function trace(s, history, stat, up, until = s.tick) {
  const at = 1 + STATS.findIndex((d) => d.id === stat);
  const points = history.filter((h) => h[0] < until).map((h) => [h[0], h[at]]);
  points.push([until, until < s.tick ? (history.find((h) => h[0] >= until)?.[at] ?? s.stats[stat]) : s.stats[stat]]);

  /** 最后一次还没越过 edge 是第几个点 */
  const lastBefore = (edge) => {
    let i = points.length - 1;
    while (i > 0 && (points[i][1] - edge) * up > 0) i--;
    return i;
  };
  /** 从第 i 个点往后，各种原因一共推了多少，从大到小；marks 里记下每一下推在哪一步 */
  const causesFrom = (i, marks) => {
    const found = new Map();
    let counted = 0;
    for (const e of s.log) {
      const d = e.deltas?.[stat];
      if (!d || e.tick <= points[i][0] || e.tick > until) continue;
      counted += d;
      if (d * up <= 0) continue;
      const c = causeOf(e);
      const key = `${c.kind}/${c.id}`;
      if (!found.has(key)) found.set(key, { ...c, n: 0, sum: 0 });
      const cause = found.get(key);
      cause.n++;
      cause.sum += d * up;
      marks?.push([e.tick, cause]);
    }
    const drift = (points[points.length - 1][1] - points[i][1] - counted) * up;
    const causes = [...found.values()];
    if (drift >= 1) causes.push({ kind: 'drift', id: null, n: 0, sum: drift });
    return causes.sort((a, b) => b.sum - a.sum);
  };
  return { points, lastBefore, causesFrom };
}

/** 到第 until 步为止，这条数值从上次在中间算起是被什么推过去的，从大到小。上司警告时用它挑说法 */
export function pushedBy(s, history, stat, side, until = s.tick) {
  const { lastBefore, causesFrom } = trace(s, history, stat, side === 'high' ? 1 : -1, until);
  return causesFrom(lastBefore(50));
}

/**
 * 失败的这一局出了什么事。没有失败（或不是数值出的事）返回 null。
 * up：1 = 冲过头，-1 = 掉到底；points：[第几步, 数值]；leftAt：从哪一步起离开安全区就没再回来；
 * from：从哪一步开始算原因（最后一次还在中间那会儿，0 = 从开局算起）；
 * causes：把它往坏的方向推的原因，从大到小，{ kind, id, n 次, sum 一共推了多少 }，kind 是 'drift' 的那条是没人管时自己变的；
 * marks：每一次推的那一下在曲线上的位置 [第几步, 原因]。
 */
export function incidentOf(s, history) {
  const end = ENDING_BY_ID[s.ending];
  if (!s.failed || !end?.stat || history.length < 2) return null;
  const up = end.side === 'high' ? 1 : -1;
  const { points, lastBefore, causesFrom } = trace(s, history, end.stat, up);
  const left = lastBefore(up > 0 ? ZONES.safeMax : ZONES.safeMin);
  const from = lastBefore(50);
  const marks = [];
  const causes = causesFrom(from, marks);
  return { stat: end.stat, up, points, from: points[from][0], leftAt: points[left][0], causes, marks };
}

/**
 * 报告上那行账：从几开始、最大的几项各推了多少、列不下的合起来多少、被拉回来多少，都是整数。
 * 起点 + 各项 + 其他 − 拉回来的，正好等于最后显示的那个数：各项分别取整会差一两点，差的并进后两项，不然看着像算错了。
 */
export function ledgerOf(r, most = 3) {
  const top = r.causes.slice(0, most).map((c) => ({ c, n: Math.max(1, Math.round(c.sum)) }));
  const from = r.points.find((p) => p[0] === r.from)[1];
  const to = r.points[r.points.length - 1][1];
  const pushed = r.causes.reduce((n, c) => n + c.sum, 0);
  const start = shownStat(from);
  const end = shownStat(to);
  let back = Math.max(0, Math.round(pushed - (to - from) * r.up));
  let rest = (end - start) * r.up - top.reduce((n, x) => n + x.n, 0) + back;
  if (rest < 0) [rest, back] = [0, back - rest];
  return { start, end, top, rest, back };
}

/**
 * 走完的一局里最险的一次：进过红区又救回来（或到结束时还没救回来）的那些里，倒计时剩得最少的。
 * 返回 { stat, left 还剩几秒, tick }；一次都没进过红区返回 null。
 */
export function closestCall(s) {
  const open = {};
  let worst = null;
  const close = (stat, tick) => {
    const c = open[stat];
    if (!c) return;
    delete open[stat];
    const left = Math.max(1, Math.round(c.seconds - (tick - c.tick) / CONFIG.tps));
    if (!worst || left < worst.left) worst = { stat, left, tick };
  };
  for (const e of s.log) {
    if (e.kind === 'crisis') open[e.stat] = e;
    else if (e.kind === 'calm') close(e.stat, e.tick);
  }
  for (const stat of Object.keys(open)) close(stat, s.tick);
  return worst;
}
