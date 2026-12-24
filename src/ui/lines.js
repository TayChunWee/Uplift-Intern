// 台词挑选：同一件东西在不同时代、第几次被认成同一种时说不同的话。只读游戏状态，不影响结算。
import { ITEM_BY_ID } from '../../data/items.js';
import { MIRACLE_BY_ID } from '../../data/miracles.js';
import { BODY_TYPES } from '../../data/villages.js';
import { t, tx } from '../i18n.js';

const EARLY_ERA = 2; // 到农耕时代为止，台词里不能出现城市、军队这类还没有的东西

/** e：kind 为 'item' 的日志条目 */
export function itemLine(s, e) {
  const item = ITEM_BY_ID[e.itemId];
  const era = e.era ?? s.era;
  const first = (era <= EARLY_ERA && item.early?.[e.interp]) || item.lines[e.interp];
  // 这一局里同一件被认成同一种的第几次（用日志数，回退、换语言之后结果一样）
  let n = 0;
  for (const x of s.log) {
    if (x.seq >= e.seq) break;
    if (x.kind === 'item' && x.itemId === e.itemId && x.interp === e.interp) n++;
  }
  const pool = [first, ...(item.more?.[e.interp] ?? [])];
  return tx(pool[n % pool.length]);
}

/** e：kind 为 'miracle' 的日志条目 */
export function miracleLine(e) {
  const m = MIRACLE_BY_ID[e.id];
  return tx(((e.era ?? 9) <= EARLY_ERA && m.early) || m.line);
}

/** e：kind 为 'rediscover' 的日志条目 */
export function rediscoverLine(e) {
  const item = ITEM_BY_ID[e.itemId];
  if (item.again) return tx(item.again).replace('{gens}', String(e.gens));
  return t(`report.rediscover.${e.from}`, { gens: e.gens, item: item.name });
}

/** 一个村的观察文字，kind 是 'clue' 或 'reveal'。同一种人的第二个村换一套说法；按编号定，回退、重开评估表都不会变 */
export function villageNote(s, v, kind) {
  const body = BODY_TYPES[v.body];
  const second = s.villages.some((x) => x.id < v.id && x.body === v.body);
  return tx((second && body.second?.[kind]) || body[kind]);
}
