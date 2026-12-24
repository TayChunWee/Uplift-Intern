// 什么时候该让村里过个节（演出在 planet/festival.js）。只看日志和礼物记录，不碰画面，也不影响结算。
// 会看数值的打法，中后期常有四五十秒没有任何"第一次发生"的事：投的是投过的，认成的也是认成过的。
// 这种时候才办，头三个时代各一场、以后各两场封顶；刚出过事、正在倒计时都不办。
import { CONFIG } from '../../data/config.js';

const QUIET = 28 * CONFIG.tps; // 这么久没有新鲜事了
const SETTLED = 6 * CONFIG.tps; // 离上一件礼物、神迹至少这么久，先让人看完那边
const RETRY = 8 * CONFIG.tps; // 想办但没办成（没空地、人不够）：过一会儿再说
const perEra = (era) => (era < 3 ? 1 : 2); // 头几个时代短，新鲜事也多
const TRY = 6; // 场地找不到时最多换几个试
const BALLOON_ERA = 3; // 会缝气球的时代

/** 这条日志是不是一种没见过的事。返回它的名字，不算事的返回 null */
function what(e) {
  switch (e.kind) {
    case 'item': return `item/${e.itemId}/${e.interp}`;
    case 'combo': return `combo/${e.combo}`;
    case 'rediscover': return `late/${e.itemId}`;
    case 'miracle': return `miracle/${e.id}`;
    case 'era': return `era/${e.era}`;
    case 'crisis':
    case 'warn': return `${e.kind}/${e.stat}/${e.side}`;
    default: return null;
  }
}

/** log：已经发生过的事（回退、换种子之后从头喂一遍） */
export function newLull(log = [], tick = 0) {
  const m = { seen: new Set(), fresh: tick, stir: tick, held: 0, last: -1, kinds: {}, items: new Set() };
  for (const e of log) noteLull(m, e);
  m.fresh = m.stir = tick;
  m.held = 0;
  return m;
}

export function noteLull(m, e) {
  const k = what(e);
  if (!k) return;
  m.stir = e.tick;
  if (e.kind === 'era') m.held = 0;
  if (m.seen.has(k)) return;
  m.seen.add(k);
  m.fresh = e.tick;
}

/**
 * 现在能办的节日，想办的排在前面：[{ village, kind, itemId }]；不该办就是空的。order：各村离镜头从近到远。
 * 哪件礼物都能拿来过节，按它被认成的那一类过。先挑这一局办得少的类型、没用过的礼物、别的村，
 * 不然会看数值的人一局里五场都是放气球。
 */
export function festivalsDue(m, state, order) {
  if (state.phase !== 'play' || m.held >= perEra(state.era) || Object.keys(state.crisis).length) return [];
  if (state.tick - m.fresh < QUIET || state.tick - m.stir < SETTLED) return [];
  const list = [];
  for (let i = state.artifacts.length - 1; i >= 0; i--) {
    const a = state.artifacts[i];
    const near = order.indexOf(a.village);
    if (near < 0 || (a.interp === 'tool' && state.era < BALLOON_ERA)) continue;
    if (list.some((h) => h.village === a.village && h.kind === a.interp && h.itemId === a.itemId)) continue;
    const cost = (m.kinds[a.interp] ?? 0) * 3 + (m.items.has(a.itemId) ? 2 : 0) + (a.village === m.last ? 2 : 0) + near * 0.5;
    list.push({ village: a.village, kind: a.interp, itemId: a.itemId, cost });
  }
  return list.sort((a, b) => a.cost - b.cost).slice(0, TRY);
}

/** 记下办了哪一场；没办成传 null */
export function heldFestival(m, state, fest) {
  if (!fest) {
    m.fresh = state.tick - QUIET + RETRY;
    return;
  }
  m.fresh = state.tick;
  m.held++;
  m.last = fest.village;
  m.kinds[fest.kind] = (m.kinds[fest.kind] ?? 0) + 1;
  m.items.add(fest.itemId);
}
