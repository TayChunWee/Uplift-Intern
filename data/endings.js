// 议会审查结局（GDD §9 + §15.1 分级通关）：文明发出信号时，或者议会的耐心用完时结算。
// 按顺序取第一个满足条件的。条件全是数据：minEra / maxEra / minStat / allSafe。
// 提前失败结局在 12/6 加入；信号回应演出、评语、特批回退上限 A 在 12/11 加入。
// 文案为 AI 草稿。
export const FINAL_ENDINGS = [
  {
    id: 'reverse_uplift',
    grade: 'A',
    // 原设计要到太空时代（9）。实时版在无线电时代（8）发出信号就结束，所以条件降到 8（AI 改的，待作者确认）
    when: { minEra: 8, minStat: { aggression: 70 } },
    name: { en: 'Reverse Uplift', zh: '反向提升', ja: '引き上げ返し' },
    text: {
      en: 'The signal was a courtesy. Their probe is already parked beside your ship. They come in peace. Probably.',
      zh: '那段信号只是打个招呼。他们的探测器已经停在你的飞船旁边了。他们是来和平访问的。大概吧。',
      ja: 'あの信号はただの挨拶だった。彼らの探査機は、もうあなたの船の隣に停まっている。彼らは平和のために来た。たぶん。',
    },
  },
  {
    id: 'worshipped',
    grade: 'A',
    when: { minEra: 8, minStat: { faith: 75 } },
    name: { en: 'Worshipped Intern', zh: '被供成神的实习生', ja: '崇められるインターン' },
    text: {
      en: 'They built a radio. They use it exclusively to pray to you, on every frequency, all day.',
      zh: '他们造出了无线电，然后专门用它向你祈祷，全频段，全天候。',
      ja: '彼らは無線機を作った。使い道はただひとつ、あなたに祈ること。全周波数で、一日中。',
    },
  },
  {
    id: 'answered',
    grade: 'S',
    when: { minEra: 8, allSafe: true },
    name: { en: 'They Answered', zh: '他们回应了', ja: '返事が来た' },
    text: {
      en: "A crackle, then a voice: 'Hello? Is this the sky?' The Council is moved. Mostly.",
      zh: '一阵噼啪声，然后是一个声音：“喂？是天上吗？”议会很感动。大部分人。',
      ja: "ザザッという雑音のあとに、声がした。「もしもし？　そちらは空ですか？」評議会は感動している。おおむね。",
    },
  },
  {
    // GDD 没覆盖"到了无线电时代但数值不在安全区、信仰也不到 75"的情况，这里先补一个兜底，待作者确认
    id: 'static',
    grade: 'A',
    when: { minEra: 8 },
    name: { en: 'Static on the Line', zh: '线路杂音', ja: '回線の雑音' },
    text: {
      en: 'They have radio. They answered. Nobody can agree on what they said.',
      zh: '他们有了无线电，也回应了。只是没人说得清他们回了什么。',
      ja: '彼らは無線を手に入れた。返事もした。何と言ったのかは、誰の意見も一致しない。',
    },
  },
  {
    id: 'smoke_signals',
    grade: 'B',
    when: { minEra: 7 },
    name: { en: 'Smoke Signals', zh: '浓烟信号', ja: 'のろし' },
    text: {
      en: "No radio yet, but their factory smoke spells something suspiciously like 'HELLO'. Passing grade.",
      zh: '还没有无线电，但他们工厂冒的烟拼出来很像“HELLO”。及格。',
      ja: "無線はまだない。だが工場の煙が、どうも「HELLO」と読める形になっている。合格点。",
    },
  },
  {
    id: 'late_bloomers',
    grade: 'C',
    // 门槛从 5 提到 6：什么都不做科技也会自己涨到第 6 时代前后，原来“还在钻木取火”根本走不到
    when: { minEra: 6 },
    name: { en: 'Late Bloomers', zh: '大器晚成', ja: '大器晩成' },
    text: {
      en: 'Promising. Slow. The Council has scheduled a follow-up review in 3,000 years.',
      zh: '很有潜力，就是慢。议会把复查安排在三千年后。',
      ja: '見込みはある。遅い。評議会は再審査を三千年後に予定した。',
    },
  },
  {
    id: 'rubbing_sticks',
    grade: 'D',
    when: {},
    name: { en: 'Still Rubbing Sticks', zh: '还在钻木取火', ja: 'まだ木をこすっている' },
    text: {
      en: 'The fire is going quite well, to be fair.',
      zh: '说句公道话，火生得还不错。',
      ja: '公平に言えば、火のほうはなかなか順調だ。',
    },
  },
];

// 提前失败结局（GDD §3.2）：某条数值连续停在危机区（≤10 或 ≥90）超过 CONFIG.crisisSeconds 秒。
// 按顺序取第一个满足条件的。minCycle：开局多少个周期之后才会触发；minEra：至少到哪个时代。文案为 AI 草稿。
export const FAIL_ENDINGS = [
  {
    id: 'tantrum',
    grade: 'F',
    stat: 'contentment',
    side: 'low',
    name: { en: 'The Great Tantrum', zh: '大暴动', ja: '大かんしゃく' },
    text: {
      en: 'They burned the granary, then the palace, then, for completeness, the fire brigade.',
      zh: '他们烧了粮仓，烧了宫殿，为了不留遗漏，把救火队也烧了。',
      ja: '彼らは穀物倉を焼き、宮殿を焼き、念のため消防団も焼いた。',
    },
  },
  {
    id: 'picnic',
    grade: 'F',
    stat: 'contentment',
    side: 'high',
    name: { en: 'Eternal Picnic', zh: '永恒野餐', ja: '永遠のピクニック' },
    text: {
      en: 'They are perfectly happy. They have stopped inventing things, including tomorrow.',
      zh: '他们幸福极了，什么都懒得发明了，连明天也懒得想。',
      ja: '彼らは完璧に幸せだ。発明するのをやめてしまった。明日も含めて。',
    },
  },
  {
    id: 'sky_liars',
    grade: 'F',
    stat: 'faith',
    side: 'low',
    minCycle: 3,
    name: { en: 'Sky Liars', zh: '天上的骗子', ja: '空のうそつき' },
    text: {
      en: 'They piled up every gift you ever sent and set fire to the heap. The smoke was aimed at you.',
      zh: '他们把你送过的每一件礼物堆在一起，点了一把火。烟是冲着你来的。',
      ja: '彼らはあなたが贈った物をすべて積み上げ、火をつけた。煙はあなたに向けられていた。',
    },
  },
  {
    id: 'waiting',
    grade: 'F',
    stat: 'faith',
    side: 'high',
    name: { en: 'Waiting for the Sky', zh: '等天上掉东西', ja: '空を待つ人々' },
    text: {
      en: 'They built a runway and sat down beside it. They are still sitting. They are sure you will come.',
      zh: '他们修了一条跑道，在旁边坐了下来。现在还坐着。他们确信你会来。',
      ja: '彼らは滑走路を作り、そのそばに座った。いまも座っている。あなたが来ると信じきっている。',
    },
  },
  {
    id: 'conquered',
    grade: 'F',
    stat: 'aggression',
    side: 'low',
    name: { en: 'Gently Conquered', zh: '被温柔地吞并', ja: 'やさしく征服された' },
    text: {
      en: 'The neighbours walked in and asked nicely. Your civilization said yes, and is now a province with good manners.',
      zh: '邻族走进来，客气地问了一句。你的文明说了好，如今是一个很有礼貌的行省。',
      ja: '隣の民が歩いて入ってきて、丁寧に頼んだ。あなたの文明は「はい」と答え、いまでは礼儀正しい属州になっている。',
    },
  },
  {
    id: 'glowing',
    grade: 'F',
    stat: 'aggression',
    side: 'high',
    minEra: 7,
    name: { en: 'Glowing Planet', zh: '发光的星球', ja: '光る惑星' },
    text: {
      en: 'The planet is visible at night now, from quite far away. This was not the signal we hoped for.',
      zh: '这颗星球现在夜里也看得见，隔很远都看得见。这不是我们期待的那种信号。',
      ja: 'この惑星は、いまや夜でもかなり遠くから見える。私たちが望んでいた信号は、これではなかった。',
    },
  },
  {
    id: 'forever_war',
    grade: 'F',
    stat: 'aggression',
    side: 'high',
    name: { en: 'Forever War', zh: '永恒战争', ja: '終わらない戦争' },
    text: {
      en: 'Nobody remembers who started it. Everyone remembers whose turn it is.',
      zh: '没人记得是谁先动的手。但每个人都记得现在轮到谁。',
      ja: '誰が始めたのか、もう誰も覚えていない。いまが誰の番なのかは、全員が覚えている。',
    },
  },
];

export const ENDING_BY_ID = Object.fromEntries([...FINAL_ENDINGS, ...FAIL_ENDINGS].map((e) => [e.id, e]));
