// 村落和"人种"（GDD §5.1，2026-12-05 作者提出）。
// 每局 6 个村落，各有一种隐藏的人种。人种决定这个村怎么理解天上掉下来的东西，
// 也会一点点改变整个星球的漂移和科技。人种的外形随时代慢慢显现（外形在 src/ui/planet/models.js），
// 游戏里从不明说"长相 = 性格"，要玩家自己摸索；花能量观察可以拿到文字线索。
// 作者定的三种：大头短肢（聪明但懒）、四肢修长头小（行动力高、智力不高、进展慢）、很壮（好战）。
// mystic、plump、plain 是 AI 补的，待作者确认。数值全部是 AI 草稿。

export const VILLAGE_COUNT = 6;
// 各村落建立的时代。开局就有 3 个，这样第一次过境就有地方可选。
export const VILLAGE_FOUNDED = [0, 0, 0, 2, 4, 6];
// 人种特征随时代显现的程度（0 = 大家都一样，1 = 完全分化）。同时作用于外形和数值。
export const EXPRESSION = [0, 0.25, 0.45, 0.65, 0.8, 0.9, 1, 1, 1, 1];
export const OBSERVE_COST = 1;
export const MAX_SCANS = 2; // 第 1 次给线索，第 2 次完全揭示

export const BODY_TYPES = {
  brainy: {
    name: { en: 'Thinkers', zh: '智者' },
    interp: { tool: 1.7, weapon: 0.8 },
    drift: { contentment: 5 }, // 容易变懒
    tech: 12,
    clue: {
      en: 'They can argue all evening about how a thing works. The thing itself stays on the ground, untouched.',
      zh: '他们能为一样东西的原理争上一整晚。东西本身一直放在地上，没人去碰。',
    },
    reveal: {
      en: 'Thinkers. They usually work out what a thing is really for. Then they lie down.',
      zh: '智者。他们多半能想明白一件东西到底是干什么用的，然后就躺下了。',
    },
  },
  lanky: {
    name: { en: 'Runners', zh: '疾行者' },
    interp: { tool: 0.55, toy: 1.3, weapon: 1.2 },
    tech: -12,
    effect: { tech: 0.6, other: 1.3 }, // 想得少、做得多：科技收益打折，其他效果放大
    clue: {
      en: 'They are always halfway to somewhere, carrying something. Ask what it is for and they look surprised.',
      zh: '他们总是扛着点什么，走在去某处的半路上。问那东西是干什么用的，他们一脸意外。',
    },
    reveal: {
      en: 'Runners. Quick to act, slow to understand. Whatever they decide a thing is, they do a great deal of it.',
      zh: '疾行者。动手快，明白得慢。不管他们认定一件东西是什么，都会拿它大干一场。',
    },
  },
  burly: {
    name: { en: 'Brawlers', zh: '力士' },
    interp: { weapon: 1.9, toy: 0.8 },
    drift: { aggression: 6 },
    clue: {
      en: 'Anything new gets tested the same way here: by hitting something with it.',
      zh: '这里检验新东西的办法只有一种：拿它砸点什么。',
    },
    reveal: {
      en: 'Brawlers. Most things look like weapons to them.',
      zh: '力士。在他们眼里，大多数东西都像武器。',
    },
  },
  mystic: {
    name: { en: 'Stargazers', zh: '望天者' },
    interp: { relic: 1.9, tool: 0.8 },
    drift: { faith: 6 },
    clue: {
      en: 'They look up a great deal. Some of them have not looked down in years.',
      zh: '他们经常抬头看天。有些人已经好几年没低过头了。',
    },
    reveal: {
      en: 'Stargazers. Most things look holy to them.',
      zh: '望天者。在他们眼里，大多数东西都是神圣的。',
    },
  },
  plump: {
    name: { en: 'Revelers', zh: '乐天派' },
    interp: { toy: 1.9, weapon: 0.7 },
    drift: { contentment: 5 },
    tech: -6,
    clue: {
      en: 'Whatever falls from the sky, they first check whether it bounces, then whether it can be eaten.',
      zh: '不管天上掉下来什么，他们先看它弹不弹，再看它能不能吃。',
    },
    reveal: {
      en: 'Revelers. Most things look like fun to them.',
      zh: '乐天派。在他们眼里，大多数东西都很好玩。',
    },
  },
  plain: {
    name: { en: 'Ordinary folk', zh: '寻常人' },
    interp: {},
    clue: {
      en: 'Nothing unusual. They squint at new things the way anyone would.',
      zh: '没什么特别的。他们眯着眼打量新东西的样子，换谁都一样。',
    },
    reveal: {
      en: 'Ordinary folk. No particular leaning.',
      zh: '寻常人。没有特别的倾向。',
    },
  },
};

export const BODY_IDS = Object.keys(BODY_TYPES);

// 村名：前缀 + 后缀，中英各一套读音
export const NAME_PREFIX = [
  { en: 'Ug', zh: '乌格' }, { en: 'Bra', zh: '布拉' }, { en: 'Tom', zh: '托姆' }, { en: 'Ele', zh: '埃莱' },
  { en: 'Kor', zh: '科尔' }, { en: 'Mun', zh: '蒙' }, { en: 'Zar', zh: '扎尔' }, { en: 'Ish', zh: '伊什' },
  { en: 'Odo', zh: '奥多' }, { en: 'Vel', zh: '维尔' },
];
export const NAME_SUFFIX = [
  { en: 'gar', zh: '加' }, { en: 'lin', zh: '林' }, { en: 'mok', zh: '莫' },
  { en: 'ssa', zh: '萨' }, { en: 'dun', zh: '顿' }, { en: 'ro', zh: '罗' },
];
