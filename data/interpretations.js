// 四种解读与解读概率（GDD §4.1、§4.2）
export const INTERP_IDS = ['tool', 'toy', 'weapon', 'relic'];

export const INTERPS = {
  tool: { name: { en: 'Tool', zh: '工具', ja: '道具' }, perPower: { tech: 15 }, flat: { contentment: 3 } },
  toy: { name: { en: 'Toy', zh: '玩具', ja: 'おもちゃ' }, perPower: { contentment: 8 }, flat: { tech: 3 } },
  weapon: { name: { en: 'Weapon', zh: '武器', ja: '武器' }, perPower: { aggression: 8 }, flat: { tech: 5, contentment: -2 } },
  relic: { name: { en: 'Relic', zh: '神物', ja: '神器' }, perPower: { faith: 10 }, flat: { contentment: 3 } },
};

// 第一步：超前度 gap = item.tier − era → 基础权重（取第一个 gap <= maxGap 的行）
export const GAP_WEIGHTS = [
  { maxGap: 0, w: { tool: 60, toy: 20, weapon: 15, relic: 5 } },
  { maxGap: 2, w: { tool: 40, toy: 20, weapon: 20, relic: 20 } },
  { maxGap: 5, w: { tool: 15, toy: 20, weapon: 25, relic: 40 } },
  { maxGap: Infinity, w: { tool: 5, toy: 15, weapon: 20, relic: 60 } },
];

// 第二步修正 1：物品亲和
export const AFFINITY_MULT = 1.5;

// 第二步修正 4：数值状态（min 为闭区间，">70" 写成 min: 71）
export const STAT_WEIGHT_MODS = [
  { stat: 'aggression', min: 71, interp: 'weapon', mult: 1.5 },
  { stat: 'faith', min: 71, interp: 'relic', mult: 1.5 },
  { stat: 'contentment', min: 71, interp: 'toy', mult: 1.3 },
];

// 过时的东西效果打折（AI 加的平衡规则，待作者确认）：物品比当前时代落后时，他们早就有类似的东西了。
// 取第一个 gap <= maxGap 的行；都不满足就不打折。
export const OBSOLETE = [
  { maxGap: -3, mult: 0.3 },
  { maxGap: -1, mult: 0.6 },
];
