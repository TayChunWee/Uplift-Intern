// 三条双向情绪条（GDD §3.2）。危机/失败规则在 12/6 实现。
export const STATS = [
  {
    id: 'contentment',
    init: 50,
    name: { en: 'Contentment', zh: '满足', ja: '満足' },
    drift: { toward: 50, amount: 5 },
  },
  {
    id: 'faith',
    init: 30,
    name: { en: 'Faith', zh: '信仰', ja: '信仰' },
    drift: { delta: -5 },
  },
  {
    id: 'aggression',
    init: 40,
    name: { en: 'Aggression', zh: '好斗', ja: '闘争心' },
    drift: { delta: 2, minEra: 3 },
  },
];

export const STAT_BY_ID = Object.fromEntries(STATS.map((s) => [s.id, s]));

// 区间：≤10 / ≥90 危机；11–19 / 81–89 警告；20–80 安全
export const ZONES = { crisisLow: 10, safeMin: 20, safeMax: 80, crisisHigh: 90 };
