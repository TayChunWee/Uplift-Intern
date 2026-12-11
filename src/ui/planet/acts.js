// 居民围着一件物品时做什么动作。只管画面，不影响结算。
// 每件物品按"被认成了什么"分别列出：[动作, 手里拿的道具]，有几个就随机挑一个。
// 没列出来的情况用 DEFAULT_ACTS。被当成神物时一律是跪拜和仰望（见 sim.js 的 chooseAct）。
// 动作的姿势在 models.js 的 poseTarget 里，道具的样子在 drawProp 里。

export const DEFAULT_ACTS = {
  tool: [['swing', 'hammer'], ['read']],
  toy: [['dance']],
  weapon: [['spar', 'spear']],
};

export const ITEM_ACTS = {
  // 石器 / 火
  rope: { tool: [['tug', 'rope']], toy: [['skip', 'skiprope']], weapon: [['whip', 'lasso']] },
  ember: { tool: [['warm'], ['warm'], ['sit']], toy: [['dance'], ['warm']], weapon: [['torch', 'torch']] },
  pot: { tool: [['stir', 'ladle']], toy: [['drum']] },
  fishhook: { tool: [['fish', 'rod']], toy: [['fish', 'rod'], ['dance']] },
  // 农耕 / 青铜
  seeds: { tool: [['sow']], toy: [['toss', 'tossed']] },
  wheel: { tool: [['push']], toy: [['push'], ['dance']], weapon: [['push']] },
  bronze: { tool: [['swing', 'hammer']], toy: [['drum']] },
  flute: { tool: [['flute', 'flute']], toy: [['flute', 'flute'], ['dance']] },
  // 文字 / 铁
  alphabet: { tool: [['read']], toy: [['read'], ['dance']] },
  abacus: { tool: [['count', 'abacus']], toy: [['count', 'abacus'], ['dance']] },
  compass: { tool: [['point', 'compass']], toy: [['point', 'compass']] },
  telescope: { tool: [['stargaze']], toy: [['stargaze']] },
  // 古典 / 中世纪
  press: { tool: [['crank'], ['read']], toy: [['crank']] },
  gunpowder: { tool: [['flinch']], toy: [['flinch'], ['admire']], weapon: [['torch', 'torch']] },
  clock: { tool: [['check']], toy: [['check'], ['dance']] },
  steam: { tool: [['shovel', 'shovel']], toy: [['admire']] },
  // 工业以后
  duck: { tool: [['toss', 'tossed']], toy: [['toss', 'tossed'], ['dance']] },
  bulb: { tool: [['admire'], ['read']], toy: [['admire']] },
  radio: { tool: [['listen']], toy: [['listen'], ['dance']] },
  laser: { tool: [['point', 'laser']], toy: [['point', 'laser'], ['dance']], weapon: [['point', 'laser']] },
  microwave: { tool: [['warm'], ['eat', 'food']], toy: [['warm']] },
  smartphone: { tool: [['phone', 'phone']], toy: [['phone', 'phone'], ['selfie', 'stick']] },
  selfie: { tool: [['selfie', 'stick']], toy: [['selfie', 'stick']] },
  lunchbox: { tool: [['eat', 'food']], toy: [['eat', 'food'], ['toss', 'tossed']] },
};

/** 围着这件物品该做什么：返回 [动作, 道具]。coin 是 0–1 的随机数；interp 还没定时是好奇地凑近看 */
export function actFor(itemId, interp, coin, kid) {
  if (!interp) return coin < 0.7 ? ['peek'] : ['wave'];
  if (interp === 'relic') return coin < 0.8 ? ['pray'] : ['admire'];
  if (kid) return interp === 'toy' ? ['dance'] : coin < 0.5 ? ['peek'] : ['wave'];
  const opts = ITEM_ACTS[itemId]?.[interp] ?? DEFAULT_ACTS[interp] ?? [['wave']];
  return opts[Math.min(opts.length - 1, Math.floor(coin * opts.length))];
}
