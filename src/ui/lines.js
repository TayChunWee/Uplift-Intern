// 台词挑选：同一件东西在不同时代、第几次被认成同一种时说不同的话。只读游戏状态，不影响结算。
import { COMBO_BY_ID } from '../../data/combos.js';
import { INTERPS, STAT_WEIGHT_MODS } from '../../data/interpretations.js';
import { ITEM_BY_ID } from '../../data/items.js';
import { MIRACLE_BY_ID } from '../../data/miracles.js';
import { SAMPLE_BY_ID } from '../../data/samples.js';
import { BODY_TYPES } from '../../data/villages.js';
import { isVillageRevealed } from '../state.js';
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

/**
 * 这件东西为什么被这么看（引擎记在日志里的 e.why，见 interpret.js 的 whyRead）。
 * 主因是村子的脾气、而玩家还没摸清这个村时不说破（GDD §5.1），只说"说不清"。
 */
export function whyLine(s, e) {
  const [first, second] = e.why ?? [];
  const known = isVillageRevealed(s, e.village);
  let id = first === 'village' && !known ? 'unsure' : first ?? second ?? 'chance';
  const tier = ITEM_BY_ID[e.itemId]?.tier;
  // 用得上有四种：正好是那个时代的东西、他们早就过了那个时代、超前一级、超前两级
  if (id === 'ready' && tier >= e.era) id = ['even', 'close'][tier - e.era] ?? 'reach';
  // 太超前：把物品格子上的 T 和他们的时代对着说；风气：说出是哪条数值过了多少
  const n = (STAT_WEIGHT_MODS.find((m) => m.stat === id)?.min ?? 1) - 1;
  return t('report.why', { text: t(`why.${id}`, { village: s.villages[e.village]?.name, tier, era: e.era, n, as: INTERPS[e.interp].name }) });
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

/** 一条动过数值的日志，用几个字说是哪件事：数值条的悬停说明里用 */
export function pushName(e) {
  const mid = (a, b) => `${tx(a)} · ${tx(b)}`;
  switch (e.kind) {
    case 'item': return mid(ITEM_BY_ID[e.itemId].name, INTERPS[e.interp].name);
    case 'miracle': return tx(MIRACLE_BY_ID[e.id].name);
    case 'gather': return `${t('gather.name')} · ${tx(SAMPLE_BY_ID[e.sample].short)}`;
    case 'combo': return tx(COMBO_BY_ID[e.combo].name);
    case 'rediscover': return t('report.rediscoverHead', { item: ITEM_BY_ID[e.itemId].name });
    default: return t('report.envyRow');
  }
}

/** 这件礼物有没有惹别的村不高兴：返回紧跟着它的那条 envy 日志（引擎在同一次结算里写下的），没有就是 undefined */
export function envyAfter(s, e) {
  for (let i = s.log.indexOf(e) + 1; i > 0 && i < s.log.length && s.log[i].kind !== 'item' && s.log[i].tick === e.tick; i++) {
    if (s.log[i].kind === 'envy') return s.log[i];
  }
  return undefined;
}
