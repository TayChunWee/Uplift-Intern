// 神迹（GDD §7）。效果是确定的，不经过解读判定，但会抬高信仰。
// 神迹定为这 5 个。"治愈瘟疫"和"托梦"依赖的随机事件和名人已在 2026-12-11 砍掉（GDD 第 2.3 节）。
// "天雷"原设计会移除一位名人，名人已砍掉，这里只保留数值效果。文案为 AI 草稿。
// early：时代 0–2 放神迹时代替 line（那时还没有水井、田地和军队）。
export const MIRACLES = [
  {
    id: 'rain',
    cost: 2,
    effects: { contentment: 10, faith: 8 },
    name: { en: 'Rain', zh: '降雨', ja: '雨' },
    desc: { en: 'Water, from above, on schedule.', zh: '水，从天上来，而且准时。', ja: '水が、上から、予定どおりに。' },
    line: {
      en: 'Rain came the very day the wells went dry. The old songs about the sky have new verses.',
      zh: '井干的那一天，雨就来了。关于天空的老歌添了新词。',
      ja: '井戸が涸れたまさにその日、雨が来た。空をうたう古い歌に、新しい節が加わった。',
    },
    early: {
      en: 'Rain came the very day the stream ran dry. The old songs about the sky have new verses.',
      zh: '溪水见底的那一天，雨就来了。关于天空的老歌添了新词。',
      ja: '沢が涸れたまさにその日、雨が来た。空をうたう古い歌に、新しい節が加わった。',
    },
  },
  {
    id: 'beasts',
    cost: 2,
    effects: { aggression: -8, faith: 6 },
    name: { en: 'Scare Beasts', zh: '驱赶野兽', ja: '獣払い' },
    desc: { en: 'A loud noise only predators can hear.', zh: '一种只有猛兽听得见的巨响。', ja: '猛獣にだけ聞こえる大音響。' },
    line: {
      en: 'The wolves left in one night and did not come back. The spears now mostly hold up laundry.',
      zh: '狼群一夜之间走光了，再没回来。长矛现在主要用来晾衣服。',
      ja: 'オオカミはひと晩でいなくなり、戻ってこなかった。槍はいま、主に洗濯物を干すのに使われている。',
    },
  },
  {
    id: 'harvest',
    cost: 2,
    effects: { contentment: 15, tech: -5, faith: 8 },
    name: { en: 'Bountiful Harvest', zh: '丰收', ja: '大豊作' },
    desc: { en: 'Too much food. They will cope.', zh: '食物太多了。他们应付得来。', ja: '食べ物が多すぎる。彼らなら何とかする。' },
    line: {
      en: 'The fields gave three harvests in one season. Nobody has invented anything since. Why would they.',
      zh: '田里一季收了三茬。从那以后没人发明过任何东西。何必呢。',
      ja: '畑はひと季節に三度も実った。それ以来、誰も何も発明していない。する理由がない。',
    },
    early: {
      en: 'Every bush bore fruit three times in one season. Nobody has invented anything since. Why would they.',
      zh: '漫山的果子一季熟了三茬。从那以后没人发明过任何东西。何必呢。',
      ja: '野の実がひと季節に三度も熟れた。それ以来、誰も何も発明していない。する理由がない。',
    },
  },
  {
    id: 'smite',
    cost: 2,
    effects: { aggression: -10, contentment: -10, faith: 15 },
    name: { en: 'Smite', zh: '天雷', ja: '天罰' },
    desc: { en: 'One bolt. A point is made.', zh: '一道雷。把话说明白。', ja: '稲妻をひとつ。言いたいことは伝わる。' },
    line: {
      en: 'Lightning struck the war-drum from a clear sky. The meeting ended early and quietly.',
      zh: '晴空里一道雷劈中了战鼓。那次集会提前散了，散得很安静。',
      ja: '晴れた空から、稲妻が戦太鼓に落ちた。集会は早めに、静かに終わった。',
    },
  },
  {
    id: 'eclipse',
    cost: 3,
    effects: { aggression: -20, contentment: -10, faith: 20 },
    name: { en: 'Eclipse', zh: '日食', ja: '日食' },
    desc: { en: 'Park the ship in front of their sun for a bit.', zh: '把飞船在他们的太阳前面停一会儿。', ja: '船をしばらく、彼らの太陽の前に停めておく。' },
    line: {
      en: 'The sun went out at noon. Both armies dropped their weapons and held hands until it came back.',
      zh: '正午时分太阳熄灭了。两支军队都扔下武器，手拉着手等它回来。',
      ja: '正午に太陽が消えた。両軍は武器を取り落とし、太陽が戻るまで手を握り合っていた。',
    },
    early: {
      en: 'The sun went out at noon. Both war bands dropped their spears and held hands until it came back.',
      zh: '正午时分太阳熄灭了。两拨正要开打的人扔下长矛，手拉着手等它回来。',
      ja: '正午に太陽が消えた。にらみ合っていた二つの群れは槍を取り落とし、太陽が戻るまで手を握り合っていた。',
    },
  },
];

export const MIRACLE_BY_ID = Object.fromEntries(MIRACLES.map((m) => [m.id, m]));
