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
    name: { en: 'Thinkers', zh: '智者', ja: '知恵者' },
    interp: { tool: 1.7, weapon: 0.8 },
    drift: { contentment: 5 }, // 容易变懒
    tech: 12,
    clue: {
      en: 'They can argue all evening about how a thing works. The thing itself stays on the ground, untouched.',
      zh: '他们能为一样东西的原理争上一整晚。东西本身一直放在地上，没人去碰。',
      ja: 'ある物の仕組みについて、彼らはひと晩じゅう議論できる。物そのものは地面に置かれたまま、誰も触らない。',
    },
    reveal: {
      en: 'Thinkers. They usually work out what a thing is really for. Then they lie down.',
      zh: '智者。他们多半能想明白一件东西到底是干什么用的，然后就躺下了。',
      ja: '知恵者。たいていの場合、物の本当の使い道を突き止める。それから横になる。',
    },
    // 同一种人的第二个村用这一套（lines.js 的 villageNote）
    second: {
      clue: {
        en: 'Somebody here has been counting the legs of one beetle since morning. It is still six. They would like to be sure.',
        zh: '这里有人从早上起就在数一只甲虫有几条腿。还是六条。他们想再确认一遍。',
        ja: '朝からずっと、一匹の甲虫の足を数えている者がいる。やはり六本だ。念のため、もう一度数えるそうだ。',
      },
      reveal: {
        en: 'Thinkers. Give them a thing and one evening, and they will know what it does. Do not expect them to get up.',
        zh: '智者。给他们一样东西和一个晚上，他们就知道它是做什么用的。别指望他们站起来。',
        ja: '知恵者。物をひとつと、ひと晩。それだけあれば使い道を突き止める。立ち上がることは期待しないほうがいい。',
      },
    },
  },
  lanky: {
    name: { en: 'Runners', zh: '疾行者', ja: '韋駄天' },
    interp: { tool: 0.55, toy: 1.3, weapon: 1.2 },
    tech: -12,
    effect: { tech: 0.6, other: 1.3 }, // 想得少、做得多：科技收益打折，其他效果放大
    clue: {
      en: 'They are always halfway to somewhere, carrying something. Ask what it is for and they look surprised.',
      zh: '他们总是扛着点什么，走在去某处的半路上。问那东西是干什么用的，他们一脸意外。',
      ja: '彼らはいつも何かを担いで、どこかへ向かう途中だ。何に使うのかとたずねると、驚いた顔をする。',
    },
    reveal: {
      en: 'Runners. Quick to act, slow to understand. Whatever they decide a thing is, they do a great deal of it.',
      zh: '疾行者。动手快，明白得慢。不管他们认定一件东西是什么，都会拿它大干一场。',
      ja: '韋駄天。動くのは早く、わかるのは遅い。物を何だと決めたにせよ、それを盛大にやる。',
    },
    // 同一种人的第二个村用这一套（lines.js 的 villageNote）
    second: {
      clue: {
        en: 'They were gone before we finished looking at them. They came back with somebody else\'s basket.',
        zh: '还没看清楚，他们已经跑没影了。回来的时候，手里提着别人的篮子。',
        ja: 'よく見る前に、もう走り去っていた。戻ってきたときには、誰か別の人のかごを提げていた。',
      },
      reveal: {
        en: 'Runners. They start before you have finished explaining, and they do not stop for corrections.',
        zh: '疾行者。你还没讲完，他们已经开始了，而且停不下来听你纠正。',
        ja: '韋駄天。説明が終わる前にもう始めている。訂正を聞くために止まったりはしない。',
      },
    },
  },
  burly: {
    name: { en: 'Brawlers', zh: '力士', ja: '力自慢' },
    interp: { weapon: 1.9, toy: 0.8 },
    drift: { aggression: 6 },
    clue: {
      en: 'Anything new gets tested the same way here: by hitting something with it.',
      zh: '这里检验新东西的办法只有一种：拿它砸点什么。',
      ja: 'ここでは新しい物の試し方はひとつしかない。それで何かを叩いてみる。',
    },
    reveal: {
      en: 'Brawlers. Most things look like weapons to them.',
      zh: '力士。在他们眼里，大多数东西都像武器。',
      ja: '力自慢。たいていの物が武器に見える。',
    },
    // 同一种人的第二个村用这一套（lines.js 的 villageNote）
    second: {
      clue: {
        en: 'They greet each other with a shoulder. The trees by the path all lean.',
        zh: '他们用肩膀互相打招呼。路边的树都是歪的。',
        ja: 'ここの挨拶は肩でする。道ばたの木は、どれも傾いている。',
      },
      reveal: {
        en: 'Brawlers. Whatever arrives, their first question is how far it can be thrown.',
        zh: '力士。不管来的是什么，他们先问能扔多远。',
        ja: '力自慢。何が届いても、最初の質問は「どこまで投げられるか」だ。',
      },
    },
  },
  mystic: {
    name: { en: 'Stargazers', zh: '望天者', ja: '星見びと' },
    interp: { relic: 1.9, tool: 0.8 },
    drift: { faith: 6 },
    clue: {
      en: 'They look up a great deal. Some of them have not looked down in years.',
      zh: '他们经常抬头看天。有些人已经好几年没低过头了。',
      ja: '彼らはよく空を見上げる。もう何年も下を向いていない者もいる。',
    },
    reveal: {
      en: 'Stargazers. Most things look holy to them.',
      zh: '望天者。在他们眼里，大多数东西都是神圣的。',
      ja: '星見びと。たいていの物が神聖に見える。',
    },
    // 同一种人的第二个村用这一套（lines.js 的 villageNote）
    second: {
      clue: {
        en: 'One stone here has been turned to face the sunrise. A second stone was brought later, to keep it company.',
        zh: '这里有块石头被人转过来，正对着日出。后来又搬来一块，陪着它。',
        ja: '石がひとつ、日の出に向けて据えてある。あとからもうひとつ、寂しくないようにと運ばれてきた。',
      },
      reveal: {
        en: 'Stargazers. Give them a thing and they will build something around it. After that, nobody may touch it.',
        zh: '望天者。给他们一样东西，他们就围着它盖点什么。盖好以后，谁都不许碰。',
        ja: '星見びと。物を渡すと、まわりに何かを建てる。建ったあとは、誰も触ってはいけない。',
      },
    },
  },
  plump: {
    name: { en: 'Revelers', zh: '乐天派', ja: 'お祭り好き' },
    interp: { toy: 1.9, weapon: 0.7 },
    drift: { contentment: 5 },
    tech: -6,
    clue: {
      en: 'Whatever falls from the sky, they first check whether it bounces, then whether it can be eaten.',
      zh: '不管天上掉下来什么，他们先看它弹不弹，再看它能不能吃。',
      ja: '空から何が落ちてきても、まず弾むかどうか、次に食べられるかどうかを確かめる。',
    },
    reveal: {
      en: 'Revelers. Most things look like fun to them.',
      zh: '乐天派。在他们眼里，大多数东西都很好玩。',
      ja: 'お祭り好き。たいていの物が楽しそうに見える。',
    },
    // 同一种人的第二个村用这一套（lines.js 的 villageNote）
    second: {
      clue: {
        en: 'They have three songs about lunch, and one very long one about the meal after that.',
        zh: '他们有三首唱午饭的歌，还有一首特别长的，唱的是下一顿。',
        ja: '昼ごはんの歌が三つある。それと、とても長いのがひとつ。その次のごはんの歌だ。',
      },
      reveal: {
        en: 'Revelers. If it rolls, squeaks or floats, nobody will be working tomorrow.',
        zh: '乐天派。只要它会滚、会叫、会漂，明天就没人干活了。',
        ja: 'お祭り好き。転がるか、鳴るか、浮かぶなら、明日は誰も働かない。',
      },
    },
  },
  plain: {
    name: { en: 'Ordinary folk', zh: '寻常人', ja: 'ふつうの人々' },
    interp: {},
    clue: {
      en: 'Nothing unusual. They squint at new things the way anyone would.',
      zh: '没什么特别的。他们眯着眼打量新东西的样子，换谁都一样。',
      ja: '変わったところはない。新しい物を見れば、誰でもするように目を細める。',
    },
    reveal: {
      en: 'Ordinary folk. No particular leaning.',
      zh: '寻常人。没有特别的倾向。',
      ja: 'ふつうの人々。これといった傾向はない。',
    },
  },
};

export const BODY_IDS = Object.keys(BODY_TYPES);

// 村名：前缀 + 后缀，中英各一套读音
export const NAME_PREFIX = [
  { en: 'Ug', zh: '乌格', ja: 'ウグ' }, { en: 'Bra', zh: '布拉', ja: 'ブラ' }, { en: 'Tom', zh: '托姆', ja: 'トム' }, { en: 'Ele', zh: '埃莱', ja: 'エレ' },
  { en: 'Kor', zh: '科尔', ja: 'コル' }, { en: 'Mun', zh: '蒙', ja: 'ムン' }, { en: 'Zar', zh: '扎尔', ja: 'ザル' }, { en: 'Ish', zh: '伊什', ja: 'イシュ' },
  { en: 'Odo', zh: '奥多', ja: 'オド' }, { en: 'Vel', zh: '维尔', ja: 'ヴェル' },
];
export const NAME_SUFFIX = [
  { en: 'gar', zh: '加', ja: 'ガル' }, { en: 'lin', zh: '林', ja: 'リン' }, { en: 'mok', zh: '莫', ja: 'モク' },
  { en: 'ssa', zh: '萨', ja: 'サ' }, { en: 'dun', zh: '顿', ja: 'ドゥン' }, { en: 'ro', zh: '罗', ja: 'ロ' },
];
