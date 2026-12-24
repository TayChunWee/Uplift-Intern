// 组合反应（GDD §4.5）和重新发现（GDD §4.3）。每个组合一局只触发一次。
// 条件全是数据：
//   items：这些物品都要作为文物存在
//   allInterp：上面这些文物都要是这种解读（被重新发现的算工具）
//   allRediscovered：上面这些文物都要被重新发现过
//   anyInterp：上面这些文物里至少有一件是这种解读
//   minEra：至少到了哪个时代
//   minStat：数值下限
//   minInterpCount：某种解读的文物至少有几件
// 效果：deltas 数值变化；randomSign 随机取正负；setEra 直接跳到某个时代。文案为 AI 草稿。
export const COMBOS = [
  {
    id: 'cooking',
    when: { items: ['ember', 'pot'], allInterp: 'tool' },
    deltas: { aggression: 6, tech: 15 },
    name: { en: 'The Cooking Revolution', zh: '烹饪革命', ja: '料理革命' },
    text: {
      en: 'Someone put the hollow stone on the sky-ember. Food is now soft, hot, and argued about at length.',
      zh: '有人把空心石头架在了天火上。食物从此又软又热，至于谁家做得对，一直吵到现在。',
      ja: '誰かが空ろな石を天の火にかけた。食べ物は柔らかく、熱くなり、どちらの味付けが正しいかで延々ともめるようになった。',
    },
  },
  {
    id: 'cart',
    when: { items: ['wheel', 'rope'], allInterp: 'tool' },
    deltas: { tech: 20 },
    name: { en: 'The First Cart', zh: '第一辆车', ja: '最初の荷車' },
    text: {
      en: 'Round stone, sky-vine, a plank, a reluctant ox. Things can now be somewhere else by evening.',
      zh: '圆石，天藤，一块木板，一头不情愿的牛。东西现在可以在天黑前到达别的地方了。',
      ja: '丸石、天のつる、板が一枚、気乗りしない牛が一頭。物は、日暮れまでに別の場所へ行けるようになった。',
    },
  },
  {
    id: 'library',
    when: { items: ['alphabet', 'press'], allInterp: 'tool' },
    deltas: { tech: 25 },
    name: { en: 'The Great Library', zh: '大图书馆', ja: '大図書館' },
    text: {
      en: 'Marks plus the copying machine: a building full of arguments nobody has to shout.',
      zh: '记号加上抄写机器：一座装满争论的大房子，而且谁也不用喊。',
      ja: 'しるしと写しの機械が合わさった。大きな建物が、怒鳴り声のしない言い争いでいっぱいになった。',
    },
  },
  {
    id: 'star_church',
    when: { items: ['telescope'], allInterp: 'relic', minStat: { faith: 61 } },
    deltas: { faith: 15 },
    name: { en: 'Church of the Long Eye', zh: '观星教会', ja: '遠見の目の教会' },
    text: {
      en: 'They have started looking for you, nightly, in shifts, with a rota.',
      zh: '他们开始找你了。每天晚上，轮班，还排了值日表。',
      ja: '彼らはあなたを探し始めた。毎晩、交代制で、当番表まで作って。',
    },
  },
  {
    id: 'arms_race',
    when: { items: ['gunpowder'], minInterpCount: { interp: 'weapon', n: 2 } },
    deltas: { aggression: 20 },
    name: { en: 'Arms Race', zh: '军备竞赛', ja: '軍拡競争' },
    text: {
      en: 'Thunder-dust met everything else they already hit each other with. Budgets have been approved.',
      zh: '雷尘遇上了他们原本就用来互殴的一切。预算批下来了。',
      ja: '雷の粉が、もともと殴り合いに使っていたあらゆる物と出会った。予算は承認された。',
    },
  },
  {
    id: 'duck_schism',
    when: { items: ['duck', 'microwave'], allInterp: 'relic' },
    deltas: { contentment: -15 },
    randomSign: { faith: 12 },
    name: { en: 'The Duck–Oven Schism', zh: '鸭神与烤箱之争', ja: 'アヒルとレンジの大分裂' },
    text: {
      en: 'The Yellow One floats. The Box of Waiting hums. Only one can be the true god. Families are not speaking.',
      zh: '黄神会浮，等待之箱会嗡嗡响。真神只能有一个。很多家庭已经不说话了。',
      ja: '黄色きお方は浮かぶ。待ちの箱はうなる。真の神はどちらかひとつ。口をきかなくなった家族もいる。',
    },
  },
  {
    id: 'early_contact',
    // 原来要求两件都被重新发现：手机要到最后一个时代才可能被搞懂，这个组合等于不存在。
    // 现在：两件都在地上、其中一件被当成工具（包括后来搞懂的），且至少到了火药时代前后
    when: { items: ['radio', 'smartphone'], anyInterp: 'tool', minEra: 5 },
    deltas: {},
    setEra: 8,
    name: { en: 'Early Contact', zh: '提前接触', ja: '早すぎた接触' },
    text: {
      en: 'They opened both. They compared the insides. Then, very carefully, they built a third one and switched it on.',
      zh: '他们把两样东西都拆开，对比了里面的构造，然后小心翼翼地造出第三台，按下了开关。',
      ja: '彼らは両方を開けた。中身を見比べた。それから、とても慎重に三つ目を組み立て、スイッチを入れた。',
    },
  },
];

export const COMBO_BY_ID = Object.fromEntries(COMBOS.map((c) => [c.id, c]));

// 重新发现：时代升级时，不是工具的文物如果 era ≥ tier − 1，有一定概率被搞懂。
// minGap 是 AI 加的平衡限制（待作者确认）：只有投放时超前当时时代至少这么多级的东西才算"伏笔"，
// 否则同时代的小物件会成片地被重新发现，科技一路连跳。
export const REDISCOVERY = {
  chance: 0.5,
  minGap: 3,
  techPerPower: 25,
  faith: -10,
};
