// 全局常量（GDD §2、§3）。2026-12-06 起改成实时玩法：没有"过境"了，时间一直流动。
// 数值大多仍按"每周期"来写：一个周期 = 旧版一次过境的量，这样旧的平衡数据可以沿用。
export const CONFIG = {
  title: { en: 'Uplift Intern', zh: '银河援助局实习生', ja: '銀河援助局インターン' },
  tps: 10, // 引擎每秒走几步。固定步长，同一个种子 + 同样的操作时刻 = 同样的结果
  cycle: 50, // 一个周期有多少秒
  genSeconds: 2.5, // 界面上的"一代人"是多少秒
  // 飞船能量：投放、神迹、观察都花它，随时间充能
  energyMax: 6,
  energyStart: 5,
  energySeconds: 10, // 充 1 点要多少秒
  // 采集臂：只用来采集，单独充能
  beamMax: 3,
  beamStart: 3,
  beamSeconds: 6,
  revealSeconds: 1.6, // 物品落地后多久，居民认定它是什么
  miracleSeconds: 1, // 神迹施放后多久生效
  itemCooldown: 50, // 同一件物品投过之后要等多久才能再投（代替旧版"每次过境一次"）
  miracleCooldown: 50,
  beastsAwaySeconds: 100, // "驱赶野兽"之后猛兽多久不出现（只影响画面）
  baseTech: 20, // 每周期的基础科技增长
  techPerEra: 100,
  crisisSeconds: 60, // 某条数值连续停在危机区这么久就失败
  signalEra: 8, // 走到这个时代（无线电）就发出信号，一局结束
  termCycles: 24, // 议会的耐心：这么多周期还没发出信号，就按当前进度结算（AI 加的兜底，待作者确认）
  rollbackGradeCap: 'A', // 用过特批回退后，评级最高到这里
  sBreadth: 8, // 评 S 至少要送过这么多种不同的礼物（2026-12-23 排查后加的；开局能投的只有 3 种）
  checkpointKeep: 4, // 保留几份周期存档，回退时从里面挑最近一份没有危机的
  warWeary: 6, // 接连两件礼物被当成武器时，第二件额外扣多少满足
  // 神迹留下的心情：这段时间里送到的礼物，更容易被看成某一种
  moodSeconds: 30,
  moods: { harvest: { interp: 'toy', mult: 2 }, eclipse: { interp: 'relic', mult: 2 } },
  // 偏心（GDD §5.2，2026-12-12 作者决定）：一个村已经比收得最少的村多收了 gap 件，还接着投给它，别的村会不满：
  // 不满的程度 n = base + 每多一件 step，最多 max；每条数值变 n × per 里的倍数
  // gap: 2 = 第三件就开始不满（作者 2026-12-12 看过 200 个种子的对比数据后选定，原来是 4）。只扣满足不起作用，所以两条都动
  envy: { gap: 2, base: 1, step: 1, max: 3, per: { contentment: -1, aggression: 1 } },
};

// 科技增长修正（GDD §3.3）。条件区间为闭区间。
export const TECH_MODS = [
  { stat: 'contentment', min: 30, max: 70, delta: 10, label: { en: 'stable society', zh: '社会稳定', ja: '安定した社会' } },
  { stat: 'contentment', min: 81, delta: -15, label: { en: 'too comfortable', zh: '太安逸', ja: '快適すぎる' } },
  { stat: 'contentment', max: 19, delta: -10, label: { en: 'social chaos', zh: '社会混乱', ja: '社会の混乱' } },
  { stat: 'aggression', min: 71, delta: 5, label: { en: 'war drives invention', zh: '战争推动科技', ja: '戦争が発明を進める' } },
];
