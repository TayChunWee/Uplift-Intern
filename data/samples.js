// 采集和解锁（GDD §2.2，2026-12-06 作者提出："投放的物品改成用在星球上采集的东西来解锁"）。
// 三种样本、产量、代价和每件物品的配方都是 AI 草稿，待作者确认。
// 在村落附近采，一次拿得多，但当地人看得见，会有反应；在野外采没人知道，但拿得少。
export const SAMPLES = [
  {
    id: 'flora',
    name: { en: 'Plant samples', zh: '植物样本', ja: '植物サンプル' },
    short: { en: 'Plant', zh: '植物', ja: '植物' },
    local: { contentment: -4 }, // 在村落附近采集时，对整个星球数值的影响
  },
  {
    id: 'fauna',
    name: { en: 'Animal samples', zh: '动物样本', ja: '動物サンプル' },
    short: { en: 'Animal', zh: '动物', ja: '動物' },
    local: { faith: 4, contentment: -1 },
  },
  {
    id: 'mineral',
    name: { en: 'Mineral samples', zh: '矿物样本', ja: '鉱物サンプル' },
    short: { en: 'Mineral', zh: '矿物', ja: '鉱物' },
    local: { faith: -3, aggression: 2 }, // 看见天上的船也要自己动手挖石头，敬畏就少了一点
  },
];

export const SAMPLE_IDS = SAMPLES.map((s) => s.id);
export const SAMPLE_BY_ID = Object.fromEntries(SAMPLES.map((s) => [s.id, s]));

export const GATHER = { wildYield: 1, villageYield: 2 };

// 开局就能投的物品
export const STARTING_ITEMS = ['rope', 'ember', 'pot'];

// 解锁配方：物品 id → 需要的样本。没写的物品不用解锁。
export const RECIPES = {
  fishhook: { fauna: 1 },
  seeds: { flora: 2 },
  wheel: { flora: 1, mineral: 1 },
  bronze: { mineral: 2 },
  flute: { flora: 1, fauna: 1 },
  alphabet: { flora: 1, fauna: 1, mineral: 1 },
  abacus: { flora: 2, mineral: 1 },
  compass: { mineral: 3 },
  telescope: { mineral: 3, flora: 1 },
  press: { flora: 2, mineral: 2 },
  gunpowder: { mineral: 3, fauna: 1 },
  clock: { mineral: 2, flora: 1, fauna: 1 },
  steam: { mineral: 3, flora: 2 },
  duck: { fauna: 2, flora: 1 },
  bulb: { mineral: 3, flora: 2 },
  radio: { mineral: 4, fauna: 1 },
  laser: { mineral: 4, flora: 1, fauna: 1 },
  microwave: { mineral: 3, fauna: 2, flora: 1 },
  smartphone: { mineral: 4, flora: 1, fauna: 1 },
  selfie: { flora: 2, fauna: 1 },
  lunchbox: { fauna: 2, flora: 1 },
};
