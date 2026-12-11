// 神迹（GDD §7）。效果是确定的，不经过解读判定，但会抬高信仰。
// 神迹定为这 5 个。"治愈瘟疫"和"托梦"依赖的随机事件和名人已在 2026-12-11 砍掉（GDD 第 2.3 节）。
// "天雷"原设计会移除一位名人，名人已砍掉，这里只保留数值效果。文案为 AI 草稿。
export const MIRACLES = [
  {
    id: 'rain',
    cost: 2,
    effects: { contentment: 10, faith: 8 },
    name: { en: 'Rain', zh: '降雨' },
    desc: { en: 'Water, from above, on schedule.', zh: '水，从天上来，而且准时。' },
    line: {
      en: 'Rain came the very day the wells went dry. The old songs about the sky have new verses.',
      zh: '井干的那一天，雨就来了。关于天空的老歌添了新词。',
    },
  },
  {
    id: 'beasts',
    cost: 2,
    effects: { aggression: -8, faith: 6 },
    name: { en: 'Scare Beasts', zh: '驱赶野兽' },
    desc: { en: 'A loud noise only predators can hear.', zh: '一种只有猛兽听得见的巨响。' },
    line: {
      en: 'The wolves left in one night and did not come back. The spears now mostly hold up laundry.',
      zh: '狼群一夜之间走光了，再没回来。长矛现在主要用来晾衣服。',
    },
  },
  {
    id: 'harvest',
    cost: 2,
    effects: { contentment: 15, tech: -5, faith: 8 },
    name: { en: 'Bountiful Harvest', zh: '丰收' },
    desc: { en: 'Too much food. They will cope.', zh: '食物太多了。他们应付得来。' },
    line: {
      en: 'The fields gave three harvests in one season. Nobody has invented anything since. Why would they.',
      zh: '田里一季收了三茬。从那以后没人发明过任何东西。何必呢。',
    },
  },
  {
    id: 'smite',
    cost: 2,
    effects: { aggression: -10, contentment: -10, faith: 15 },
    name: { en: 'Smite', zh: '天雷' },
    desc: { en: 'One bolt. A point is made.', zh: '一道雷。把话说明白。' },
    line: {
      en: 'Lightning struck the war-drum from a clear sky. The meeting ended early and quietly.',
      zh: '晴空里一道雷劈中了战鼓。那次集会提前散了，散得很安静。',
    },
  },
  {
    id: 'eclipse',
    cost: 3,
    effects: { aggression: -20, contentment: -10, faith: 20 },
    name: { en: 'Eclipse', zh: '日食' },
    desc: { en: 'Park the ship in front of their sun for a bit.', zh: '把飞船在他们的太阳前面停一会儿。' },
    line: {
      en: 'The sun went out at noon. Both armies dropped their weapons and held hands until it came back.',
      zh: '正午时分太阳熄灭了。两支军队都扔下武器，手拉着手等它回来。',
    },
  },
];

export const MIRACLE_BY_ID = Object.fromEntries(MIRACLES.map((m) => [m.id, m]));
