// 物品（GDD §4.4），共 24 件。tier / 能量 / 强度 / 亲和照搬 GDD 的清单。
// 这个文件由 AI 生成：desc 是投放仓里的说明，lines 是每种解读下的编年史文案（原始人口吻）。
// 全部是 AI 草稿，待作者挑选改写。extra：某种解读下的专属额外效果（可选），会叠加在基础效果上。
// more：同一局里第二、第三次认成同一种解读时换着用的句子（可以暗示见过一次，单独读也要成立）。
// early：时代 0–2（石器、火与部落、农耕）投放时代替 lines 里那一句，不出现当时还没有的东西。
// again：这件东西被重新发现时的专属台词，{gens} 是过了几代人；原先认成哪一种都要读得通。
export const ITEMS = [
  {
    id: "rope",
    tier: 0,
    cost: 1,
    power: 1,
    affinity: ["tool"],
    name: { en: "Rope", zh: "绳子", ja: "ロープ" },
    desc: { en: "A long thing for tying other things. Entry-level uplift.", zh: "一条用来绑东西的长东西。入门级援助。", ja: "ほかの物を縛るための長い物。入門レベルの援助。" },
    lines: {
      tool: {
        en: "The sky-vine ties what our hands cannot hold. We now own more things than we can carry, and carry them anyway.",
        zh: "天藤能绑住手拿不下的东西。我们拥有的东西比背得动的多了，但还是都背着。",
        ja: "天のつるは、手で持ちきれない物を縛ってくれる。われらは運べる以上の物を持つようになり、それでも全部運んでいる。",
      },
      toy: {
        en: "Two children pulled the sky-vine from each end. Now the whole tribe pulls. Nobody remembers why.",
        zh: "两个孩子各拉天藤的一头。现在全部落都在拉，没人记得为什么。",
        ja: "二人の子どもが天のつるを両端から引っ張った。いまでは部族全員が引っ張っている。なぜなのかは誰も覚えていない。",
      },
      weapon: {
        en: "Ugg found that the sky-vine trips a running neighbour. Neighbours now walk slowly near Ugg.",
        zh: "乌格发现天藤能绊倒奔跑的邻居。如今邻居们路过乌格都走得很慢。",
        ja: "ウグは気づいた。天のつるがあれば、走る隣人は転ぶ。以来、ウグのそばでは誰もがゆっくり歩く。",
      },
      relic: {
        en: "We cannot find where the sky-vine begins. The elders say the other end is tied to the sky.",
        zh: "我们找不到天藤的起点。长老说它的另一头系在天上。",
        ja: "天のつるがどこから始まるのか、見つけられない。長老たちは、もう一方の端は空に結ばれていると言う。",
      },
    },
    more: {
      tool: [
        {
          en: "Another sky-vine. This time we knew what to do: the meat hangs where no wolf can reach, and we sleep.",
          zh: "又一条天藤。这回我们知道该干什么了：把肉吊到狼够不着的地方，然后睡个好觉。",
          ja: "また天のつるが来た。今度は迷わない。肉を狼の届かぬ高さに吊るして、ぐっすり眠った。",
        },
        {
          en: "We tied a raft to the shore with it. For the first time, something left out at night was still there in the morning.",
          zh: "我们用天藤把木筏拴在岸边。头一回，夜里撂下的东西，早上还在原处。",
          ja: "天のつるで筏を岸につないだ。夜に置いたものが、朝もそこにある。初めてのことだ。",
        },
      ],
      toy: [
        {
          en: "The new sky-vine hangs from the old tree. Children swing out over the river and come back changed, mostly wetter.",
          zh: "新来的天藤挂在老树上。孩子们荡到河面上再荡回来，整个人都不一样了，主要是湿了。",
          ja: "新しい天のつるは老木に掛けられた。子どもたちは川の上まで揺れて戻り、見違えて帰る。おもに、びしょ濡れになって。",
        },
        {
          en: "Two swing the vine, one jumps. The eldest tried it once. She will not say she enjoyed it.",
          zh: "两个人甩藤，一个人跳。最老的长老也跳了一回，死活不承认好玩。",
          ja: "二人がつるを回し、一人が跳ぶ。最長老も一度だけ跳んだ。楽しかったとは決して言わない。",
        },
      ],
      weapon: [
        {
          en: "We made a loop at one end. Whatever steps in it stays. So far: two deer and one cousin.",
          zh: "我们在藤子一头打了个活套，钻进去的就走不掉了。目前逮到两头鹿，一个表哥。",
          ja: "つるの先に輪を作った。踏み込んだものは帰れない。今のところ鹿が二頭と、いとこが一人。",
        },
        {
          en: "With a sky-vine across each end of the path, Ugg no longer chases anyone. He waits, humming.",
          zh: "小路两头各绷一根天藤以后，乌格再也不用追人了。他蹲在那儿，哼着歌等。",
          ja: "小道の両端に天のつるを張ってから、ウグは誰も追いかけない。鼻歌まじりに待っている。",
        },
      ],
      relic: [
        {
          en: "Another sky-vine has come down. So the hand that holds us up there is not the only one.",
          zh: "天上又垂下来一根。看来上面牵着我们的，不止一只手。",
          ja: "天のつるがもう一本降りてきた。空の上でわれらの手を引くお方は、おひとりではないらしい。",
        },
        {
          en: "On clear nights the elders take the end of the sky-vine, tug twice, gently, and then wait a long while.",
          zh: "晴朗的夜里，长老握住天藤的一头，轻轻拽两下，然后等很久很久。",
          ja: "晴れた夜、長老たちは天のつるの端を握り、そっと二度引く。それから、長いこと待つ。",
        },
      ],
    },
  },
  {
    id: "ember",
    tier: 1,
    cost: 1,
    power: 2,
    affinity: ["tool", "relic"],
    name: { en: "Ember", zh: "火种", ja: "火種" },
    desc: { en: "Portable fire. Hard to misunderstand, one would think.", zh: "便携火源。按理说很难被误解。", ja: "持ち運べる火。誤解のしようがない、と思うだろう。" },
    lines: {
      tool: {
        en: "A burning seed fell from the sky. We learned to carry fire from cave to cave. Nights are shorter now.",
        zh: "一颗燃烧的种子从天上落下。我们学会了把火从一个山洞带到另一个山洞。夜晚变短了。",
        ja: "燃える種が空から落ちてきた。われらは火を洞窟から洞窟へ運ぶことを覚えた。夜が短くなった。",
      },
      toy: {
        en: "The children pass the sky-ember around, daring each other to hold it longest. Few eyebrows remain.",
        zh: "孩子们轮流传递天火，比谁拿得最久。部落里没剩几根眉毛了。",
        ja: "子どもたちは天の火を回し合い、誰がいちばん長く持てるか競っている。眉毛はほとんど残っていない。",
      },
      weapon: {
        en: "Brak waved the sky-ember at the next valley. The next valley ran. Brak has not put it down since.",
        zh: "布拉克举着天火冲向隔壁山谷。隔壁山谷的人跑了。从此布拉克再也没放下过它。",
        ja: "ブラクは天の火を隣の谷に向かって振りかざした。隣の谷は逃げた。ブラクはそれ以来、火を手放さない。",
      },
      relic: {
        en: "The sky-ember sleeps in a ring of stones. Whoever lets it die is not invited to dinner.",
        zh: "天火被供奉在石圈里。谁让它熄灭，谁就没饭吃。",
        ja: "天の火は石の輪の中で眠っている。火を絶やした者は、夕食に呼ばれない。",
      },
    },
    more: {
      tool: [
        {
          en: "Another falling ember. Nobody screamed. Someone simply held out a dry stick, as if expecting it.",
          zh: "又落下一颗火种。这回没人尖叫，有个人默默递过去一根干柴，像是早就等着了。",
          ja: "また火の種が落ちてきた。今度は誰も叫ばない。待っていたかのように、誰かが枯れ枝を差し出した。",
        },
        {
          en: "With fire at the cave mouth the dark stays outside. With nothing to fear until morning, we have started telling stories.",
          zh: "洞口生起火，黑夜就只能待在外头。天亮前没什么好怕的，我们开始讲故事。",
          ja: "洞口に火を焚けば、闇は中へ入れない。朝まで怖いものがないので、われらは物語を始めた。",
        },
      ],
      toy: [
        {
          en: "The children have a new game: walking the sky-ember home without letting the wind notice.",
          zh: "孩子们有了新玩法：护着火种走回家，不能让风发现。",
          ja: "子どもたちに新しい遊びができた。風に気づかれないように、火を家まで運ぶのだ。",
        },
        {
          en: "We toss pine cones into the sky-fire and bet which pops first. Great hunters have lost whole suppers.",
          zh: "我们往天火里扔松果，赌哪个先爆。好几个大猎手连晚饭都输光了。",
          ja: "松かさを天の火に投げ込み、どれが先にはぜるか賭ける。晩飯を丸ごと失った狩人もいる。",
        },
      ],
      weapon: [
        {
          en: "Brak has two embers now. When he disagrees with someone, he sets fire to the grass upwind of them.",
          zh: "布拉克现在有两份天火了。跟谁意见不合，他就到谁的上风头点草。",
          ja: "ブラクの火は二つになった。気の合わない者がいると、その風上で枯れ草に火をつける。",
        },
        {
          en: "At night the next valley sees countless torches coming. There are nine of us. We walk in circles.",
          zh: "夜里，隔壁山谷看见火把一路涌来，数都数不清。其实我们只有九个人，在绕着圈走。",
          ja: "夜、隣の谷からは数えきれぬ松明が迫って見える。われらは九人。ぐるぐる歩いているだけだ。",
        },
      ],
      relic: [
        {
          en: "The sky has sent fire again. The elders set the two flames side by side, so that neither will be lonely.",
          zh: "天又送来一团火。长老把两团火并排供着，好让它们都不孤单。",
          ja: "空はまた火をよこした。長老たちは二つの火を並べて置いた。どちらも寂しくないように。",
        },
        {
          en: "Each night someone stays awake by the sacred fire. Nobody ordered it. They like to watch it, and then look up.",
          zh: "每晚总有一个人守着圣火不睡。没人下过命令，只是喜欢看一会儿火，再看一会儿天。",
          ja: "毎晩、誰かひとりが聖なる火のそばで起きている。命じた者はいない。火を眺め、それから空を見るのが好きなのだ。",
        },
      ],
    },
  },
  {
    id: "pot",
    tier: 1,
    cost: 1,
    power: 1,
    affinity: ["tool"],
    name: { en: "Clay Pot", zh: "陶罐", ja: "土のつぼ" },
    desc: { en: "Holds things. Soup, mostly.", zh: "能装东西。主要是汤。", ja: "物を入れておける。たいていはスープ。" },
    lines: {
      tool: {
        en: "The hollow stone holds water without leaking. We invented soup the same afternoon.",
        zh: "空心石头装水不漏。当天下午我们就发明了汤。",
        ja: "空ろな石は、水を入れても漏れない。われらはその日の午後にスープを発明した。",
      },
      toy: {
        en: "Hit the hollow stone and it sings. We have a drummer now. We did not ask for one.",
        zh: "敲一下空心石头它就唱歌。我们现在有鼓手了，虽然没人要过。",
        ja: "空ろな石は、叩くと歌う。われらには太鼓打ちができた。頼んだ覚えはない。",
      },
      weapon: {
        en: "The hollow stone fits a head exactly. Some wear it to war; some throw it.",
        zh: "空心石头正好套住一个脑袋。有人戴着它打仗，有人拿它砸人。",
        ja: "空ろな石は、頭にぴったりはまる。かぶって戦に行く者もいれば、投げる者もいる。",
      },
      relic: {
        en: "Nobody may look inside the Sky-Pot. Everyone has looked. It is empty. We do not speak of it.",
        zh: "谁也不许往天罐里看。大家都看过了，里面是空的。我们对此闭口不提。",
        ja: "天のつぼの中をのぞいてはならない。全員がのぞいた。空っぽだった。この話は誰もしない。",
      },
    },
    more: {
      tool: [
        {
          en: "Another hollow stone. We filled this one with nuts and buried it for winter. We may even remember where.",
          zh: "又来一个空心石头。这个装满坚果，埋起来过冬，说不定到时候还记得埋在哪儿。",
          ja: "空ろな石がもう一つ。今度は木の実を詰めて、冬のために埋めた。場所も、たぶん覚えていられる。",
        },
        {
          en: "Water now goes to the old man who cannot walk to the river. He had forgotten how cold it tastes.",
          zh: "走不到河边的老人，如今也能喝上刚打的河水了。他都忘了那水有多凉。",
          ja: "川まで歩けない老人のもとへ、水が届くようになった。こんなに冷たいものだったかと、老人は言った。",
        },
      ],
      toy: [
        {
          en: "Two hollow stones, two different notes. The drummer is now a band. Talks are under way.",
          zh: "两个空心石头，敲出两个调。鼓手扩编成了乐队，大家正在设法交涉。",
          ja: "音の違う空ろな石が二つそろい、太鼓打ちは楽団になった。現在、話し合いが持たれている。",
        },
        {
          en: "The children hold the hollow stone to their ears and hear water far away. Grown-ups try it when no one is looking.",
          zh: "孩子们把空心石头扣在耳朵上，说听见了很远地方的水声。大人趁没人看见，也试了试。",
          ja: "子どもたちは空ろな石を耳に当て、遠くの水の音がすると言う。大人も、人目のないときに試している。",
        },
      ],
      weapon: [
        {
          en: "Fill the hollow stone with wasps, cover it, and give it to the neighbours as a present. We are proud of this one.",
          zh: "空心石头里装一窝马蜂，盖严实，当礼物送给邻居。这一招我们很得意。",
          ja: "空ろな石に蜂を詰め、ふたをして、隣への贈り物にする。われら会心の作だ。",
        },
        {
          en: "Our warriors wear hollow stones on their heads. Nothing hurts them. No order reaches them either.",
          zh: "勇士们头扣空心石头，怎么打都不怕，怎么喊也听不见。",
          ja: "戦士は空ろな石をかぶる。殴られても平気、号令も平気で聞き逃す。",
        },
      ],
      relic: [
        {
          en: "A second Sky-Pot. This time we did not look inside. Not knowing is much better.",
          zh: "第二个天罐到了。这回我们忍住没看。不知道里面有什么，感觉好多了。",
          ja: "天のつぼが二つ目。今度は中をのぞかなかった。わからないままのほうが、ずっといい。",
        },
        {
          en: "The Sky-Pot stands out in the open. On clear nights after rain it is full to the brim, with a few stars in it.",
          zh: "天罐露天供着。雨后放晴的夜里，它盛着满满一罐水，水里还装着几颗星星。",
          ja: "天のつぼは空の下に置かれている。雨上がりの夜には水を満たし、星をいくつか浮かべる。",
        },
      ],
    },
  },
  {
    id: "fishhook",
    tier: 1,
    cost: 1,
    power: 1,
    affinity: ["tool", "weapon"],
    name: { en: "Fishhook", zh: "鱼钩", ja: "釣り針" },
    desc: { en: "Small, sharp, patient.", zh: "小，尖，有耐心。", ja: "小さく、鋭く、辛抱強い。" },
    lines: {
      tool: {
        en: "The bent thorn pulls fish out of the river while we sit. Sitting is now called working.",
        zh: "弯刺能在我们坐着的时候把鱼从河里拉上来。从此坐着也算干活。",
        ja: "曲がりトゲは、座っているだけで川から魚を引き上げてくれる。おかげで、座ることも仕事になった。",
      },
      toy: {
        en: "The children hang the bent thorn from their ears. The elders are upset. So it spreads.",
        zh: "孩子们把弯刺挂在耳朵上。长老很不高兴，所以这事传开了。",
        ja: "子どもたちは曲がりトゲを耳にぶら下げる。長老たちは怒っている。だから流行る。",
      },
      weapon: {
        en: "The bent thorn goes in easily and comes out badly. The river tribe learned this first.",
        zh: "弯刺扎进去容易，往外拔才叫惨。河边的部落最先领教了这一点。",
        ja: "曲がりトゲは、刺さるのはたやすく、抜けるときがひどい。川の部族がまずそれを学んだ。",
      },
      relic: {
        en: "The Thorn of the Sky catches no fish for those who doubt. So far it has caught no fish at all.",
        zh: "天刺不为怀疑者钓鱼。到目前为止，它一条鱼也没钓上来。",
        ja: "天のトゲは、疑う者には魚を釣らせない。いまのところ、一匹も釣れていない。",
      },
    },
    more: {
      tool: [
        {
          en: "Another bent thorn. This one goes on a long line, down to the deep pool where the big one lives. He suspects.",
          zh: "又得一根弯刺。这根接上长线，直放到深潭里大鱼住的地方。大鱼已经有所察觉。",
          ja: "曲がりトゲがもう一本。長い糸をつけて、主の棲む深い淵へ垂らした。主もうすうす感づいている。",
        },
        {
          en: "Now the lame and the very old bring home supper too. They mention it often.",
          zh: "如今腿脚不好的、上了年纪的，也能拎着晚饭回家了。他们经常提起这件事。",
          ja: "足の悪い者も年寄りも、晩飯を提げて帰るようになった。本人たちは何度でもその話をする。",
        },
      ],
      toy: [
        {
          en: "With two bent thorns one can wear a pair. The single-ear style is over. It lasted nine days.",
          zh: "有了两根弯刺，就能一边耳朵挂一个了。单挂的老款式就此过时，它流行了九天。",
          ja: "曲がりトゲが二本になり、両耳に下げられるようになった。片耳の時代は終わった。九日続いた。",
        },
        {
          en: "The children fish for each other's fur caps. The elder's scores highest, and the running afterwards is superb.",
          zh: "孩子们拿弯刺钓皮帽子。长老那顶分最高，钓完逃跑那一段也最精彩。",
          ja: "子どもたちは曲がりトゲで毛皮の帽子を釣り合う。長老の帽子がいちばん高得点で、あとの逃げ足比べがまた楽しい。",
        },
      ],
      weapon: [
        {
          en: "We hang bent thorns at knee height along the path. Visitors now call out from very far away before coming.",
          zh: "小路两旁齐膝高挂满弯刺。现在客人老远就得喊一声，等主人来接才敢进。",
          ja: "小道の脇、膝の高さに曲がりトゲを吊るした。客は遠くから声をかけてから来るようになった。",
        },
        {
          en: "A thorn on a cord, swung hard, takes things from people without asking. Ears, for instance.",
          zh: "绳头拴着弯刺甩出去，招呼都不打就能把别人身上的东西钩走。比如耳朵。",
          ja: "紐につけたトゲを振り回せば、断りなしに人の持ち物をさらえる。たとえば耳。",
        },
      ],
      relic: [
        {
          en: "A second Thorn of the Sky. The elder holds one in each hand and still catches nothing, but twice as solemnly.",
          zh: "第二枚天刺降临。长老一手捧一枚，照样什么也没钓到，但庄严了一倍。",
          ja: "天のトゲの二本目が降りた。長老は両手に一本ずつ掲げる。相変わらず何も釣れないが、厳かさは倍になった。",
        },
        {
          en: "Perhaps, say the elders, it was never for fish. Perhaps someone up there is fishing, very gently, for us.",
          zh: "长老说，也许它本来就不是钓鱼用的。也许是天上有人，在轻轻地钓我们。",
          ja: "長老は言う。魚を釣るものではないのかもしれぬ。空の誰かが、そっとわれらを釣っているのかもしれぬ。",
        },
      ],
    },
  },
  {
    id: "seeds",
    tier: 2,
    cost: 1,
    power: 2,
    affinity: ["tool"],
    name: { en: "Seed Pouch", zh: "种子袋", ja: "種袋" },
    desc: { en: "A pouch of polite, fast-growing grain.", zh: "一袋很听话、长得很快的谷物。", ja: "行儀がよく、育ちの早い穀物がひと袋。" },
    lines: {
      tool: {
        en: "We buried the sky-pebbles and food came up in rows. We stopped following the herds. The herds seem relieved.",
        zh: "我们把天石子埋下去，食物成排地长出来。我们不再追着兽群跑了，兽群似乎松了口气。",
        ja: "天の小石を埋めたら、食べ物が列になって生えてきた。われらは獣の群れを追うのをやめた。群れはほっとしているようだ。",
      },
      toy: {
        en: "The sky-pebbles rattle in their pouch. We shake it at feasts. Nobody has thought to plant one.",
        zh: "天石子在袋子里哗啦响。宴会上我们摇它助兴，没人想过种一颗。",
        ja: "天の小石は袋の中でカラカラ鳴る。宴で振って鳴らす。植えてみようと思った者はいない。",
      },
      weapon: {
        en: "Whoever holds the pouch decides who eats. Thrown hard, the pebbles also sting, but less.",
        zh: "谁拿着袋子，谁决定谁有饭吃。用力扔出去石子也打人，但没那么疼。",
        ja: "袋を持つ者が、誰が食べるかを決める。強く投げれば小石も痛いが、そこまでではない。",
      },
      relic: {
        en: "We ate the gift of the sky in one sacred meal. It was delicious. We pray for a second pouch.",
        zh: "我们在一顿神圣的饭里把天赐吃光了。很好吃。我们祈祷再来一袋。",
        ja: "われらは天の授かり物を、聖なる一食で食べ尽くした。うまかった。二袋目を祈っている。",
      },
    },
    more: {
      tool: [
        {
          en: "A second pouch. Every pebble went into the ground on purpose, and we all stood round, being patient.",
          zh: "又来一袋天石子。这回一颗不落全埋进土里，然后大家围在旁边，耐着性子看。",
          ja: "二袋目が来た。今度は一粒残らず土に埋め、皆でまわりに立って、辛抱強く待った。",
        },
        {
          en: "We keep back a handful for spring. It is the first thing we have ever saved for people not yet born.",
          zh: "每顿都留下一把，等开春再种。这是我们头一回给还没出生的人存东西。",
          ja: "毎回ひと握りを取り分けて、次の春にまく。まだ生まれていない者のために何かを残すのは、初めてだ。",
        },
      ],
      toy: [
        {
          en: "Two pouches rattle better than one. A dance has been worked out. It is mostly hips.",
          zh: "两袋一起摇，比一袋响多了。现在还配了舞，主要是扭胯。",
          ja: "袋が二つになると音もいい。踊りもついた。おもに腰を使う。",
        },
        {
          en: "The children hid pebbles for a game. One was never found. By summer it was waving at us.",
          zh: "孩子们拿天石子玩藏宝，有一颗怎么也没找着。到了夏天，它在地里冲我们招手。",
          ja: "子どもたちが小石を隠して遊んだ。一粒だけ、ついに見つからなかった。夏になると、それは土の中から手を振っていた。",
        },
      ],
      weapon: [
        {
          en: "With two pouches a man can feed his friends twice and his critics not at all.",
          zh: "两个袋子在手，自己人吃双份，说闲话的一口也没有。",
          ja: "袋が二つあれば、身内には二人前、文句を言う者には何もなし、とできる。",
        },
        {
          en: "We scattered pebbles in the neighbours' camp by night. In spring things came up through their bedding.",
          zh: "夜里我们把天石子撒进邻居的营地。开春以后，东西从他们的铺盖底下长了出来。",
          ja: "夜、隣の野営地へ小石をばらまいた。春になると、あちらの寝床を突き破って芽が出た。",
        },
      ],
      relic: [
        {
          en: "This time we did not eat the gift. The pouch sits on a high rock, safe from us.",
          zh: "这回的天赐我们没吃。袋子供在高高的石头上，免遭我们毒手。",
          ja: "今度の授かり物は食べなかった。袋は高い岩の上に置いた。われらの手が届かぬように。",
        },
        {
          en: "One pebble slipped from the sacred pouch and sprouted. Nobody dares weed near it. People walk far to see it.",
          zh: "圣袋里漏出一颗，发了芽。谁也不敢动它周围的草，已经有人走很远的路专程来看它。",
          ja: "聖なる袋からこぼれた一粒が芽を出した。まわりの草は誰も抜けない。いまでは遠くから拝みに来る者がいる。",
        },
      ],
    },
  },
  {
    id: "wheel",
    tier: 2,
    cost: 2,
    power: 2,
    affinity: ["tool", "toy"],
    name: { en: "Wheel", zh: "轮子", ja: "車輪" },
    desc: { en: "Round. Rolls. Revolutionary.", zh: "圆的，会滚，划时代。", ja: "丸い。転がる。革命的。" },
    lines: {
      tool: {
        en: "The round stone rolls, and heavy things roll with it. We carry less and think more.",
        zh: "圆石会滚，重物也跟着滚。我们扛得少了，想得多了。",
        ja: "丸石は転がり、重い物も一緒に転がる。担ぐことが減り、考えることが増えた。",
      },
      toy: {
        en: "Every festival now ends with a race: who can chase the round stone furthest downhill.",
        zh: "每个节日都以一场比赛收尾：看谁追着圆石滚下山最远。",
        ja: "どの祭りも、いまでは競走で終わる。丸石を追って、誰がいちばん遠くまで坂を下れるか。",
      },
      weapon: {
        en: "We found the round stone flattens enemies when released from high places. Diplomacy has improved.",
        zh: "我们发现从高处放下圆石能把敌人压扁。外交关系明显改善。",
        ja: "丸石を高い所から放せば、敵は平たくなる。外交はめっきり改善した。",
      },
      relic: {
        en: "The Sky-Wheel rolled into the river. We now worship the river.",
        zh: "天轮滚进了河里。我们现在崇拜那条河。",
        ja: "天の輪は川へ転がり落ちた。われらはいま、川を崇めている。",
      },
    },
    more: {
      tool: [
        {
          en: "We put a box on the round stones. Grandmother rode it to the next village and back. She says it could go faster.",
          zh: "我们在圆石上架了个箱子。奶奶坐着去了趟邻村，回来说还可以再快点。",
          ja: "丸石の上に箱をのせた。祖母がそれに乗って隣村まで行って戻り、もっと速くできるはずだと言った。",
        },
        {
          en: "The path to the river has two grooves in it now. Without meaning to, our feet walk in them.",
          zh: "去河边的路上压出了两道沟。走着走着，脚自己就进了沟里。",
          ja: "川への道に、二本の溝ができた。気がつくと、足はその溝の中を歩いている。",
        },
      ],
      toy: [
        {
          en: "The children push it uphill so that it can come down again. The old men went to reason with them. The old men are now pushing too.",
          zh: "孩子们把它推上山，好让它再滚下来。老人们去跟他们讲道理，现在老人们也在推。",
          ja: "また転がり落ちるところが見たくて、子どもたちはそれを坂の上まで押していく。年寄りたちが言って聞かせに行った。いまは年寄りたちも押している。",
        },
      ],
      weapon: [
        {
          en: "The enemy has moved to the top of the hill. We had not thought about the hill.",
          zh: "敌人搬到山顶上去了。我们当初没想过山顶。",
          ja: "敵が丘の上へ引っ越した。丘の上のことは、考えていなかった。",
        },
      ],
      relic: [
        {
          en: "This Sky-Wheel is kept lying flat, so that it cannot leave us.",
          zh: "这一个天轮一直平放着，免得它又走了。",
          ja: "今度の天の輪は、寝かせて置いてある。また行ってしまわないように。",
        },
      ],
    },
  },
  {
    id: "bronze",
    tier: 3,
    cost: 2,
    power: 2,
    affinity: ["weapon"],
    name: { en: "Bronze Ingot", zh: "青铜锭", ja: "青銅の塊" },
    desc: { en: "A bar of metal that becomes whatever you hit it into.", zh: "一块金属，敲成什么样就是什么样。", ja: "叩けば叩いた形になる、金属の棒。" },
    lines: {
      tool: {
        en: "The sun-stone melts and becomes whatever we pour it into: ploughs, pins, pots that do not break.",
        zh: "太阳石熔化后，倒进什么模子就变成什么：犁、别针、摔不碎的锅。",
        ja: "太陽石は溶けて、注いだ型のとおりの物になる。鋤、留め針、割れない鍋。",
      },
      toy: {
        en: "Polished, the sun-stone shows your own face. The chief has not left his hut in a month.",
        zh: "太阳石磨亮了能照出自己的脸。首领已经一个月没出屋了。",
        ja: "磨いた太陽石は、自分の顔を映す。族長はひと月、小屋から出てこない。",
      },
      weapon: {
        en: "The sun-stone holds an edge. The valley now has one opinion, and it is ours.",
        zh: "太阳石磨得出刃。现在山谷里只剩一种意见，就是我们的。",
        ja: "太陽石は、研げば刃になる。谷の意見はいまやひとつになった。われらの意見だ。",
      },
      relic: {
        en: "The sun-stone sits on the high altar. Too holy to melt, say the priests, eyeing it.",
        zh: "太阳石供在高坛上。祭司们一边盯着它一边说，它太神圣了，不能熔。",
        ja: "太陽石は高い祭壇に置かれている。溶かすには神聖すぎる、と祭司たちは言う。それを見つめながら。",
      },
    },
    more: {
      tool: [
        {
          en: "Another sun-stone. This time it went straight into the fire, and came out a blade that skins a deer and does not chip.",
          zh: "又一块太阳石。这回知道直接往火里送了，趁热敲出一把刀，剥鹿皮一点不崩口。",
          ja: "太陽石がまた来た。今度は迷わず火にくべた。叩き出した刃は、鹿の皮を剥いでも欠けない。",
        },
        {
          en: "The old needle-maker beat a sliver thin and pierced it. Our furs now meet at the edges, and winter is shorter.",
          zh: "做针线的老婆婆敲下一小条，磨成了针。兽皮的边总算缝严实了，冬天像是短了一截。",
          ja: "針作りの婆さまが、ひとかけらを針に仕立てた。毛皮の合わせ目がふさがり、冬が少し短くなった。",
        },
      ],
      toy: [
        {
          en: "Tilt a sun-stone and a spot of light flies across the valley. After a while, someone over there sent one back.",
          zh: "太阳石一晃，光斑能飞到山谷对面。过了一会儿，对面也晃回来一个。",
          ja: "太陽石を傾けると、光が谷の向こうまで飛ぶ。しばらくして、向こうからも光が返ってきた。",
        },
        {
          en: "With a second shining stone the chief has seen the back of his own head. He is not happy with it.",
          zh: "首领得了第二块亮石头，终于看见了自己的后脑勺。他很不满意。",
          ja: "光る石が二つになり、族長はついに自分の後頭部を見た。ご不満のようだ。",
        },
      ],
      weapon: [
        {
          en: "More sun-stone, more edges. The flint-knappers have nothing to do and are sharpening their grievances.",
          zh: "太阳石多了，刀口也多了。打石器的师傅们没活可干，只好打磨怨气。",
          ja: "太陽石が増え、刃も増えた。石器職人は仕事がなくなり、恨みを研いでいる。",
        },
        {
          en: "Our spearheads flash at sunrise. The neighbours see it from their beds and start packing.",
          zh: "天一亮，我们的矛尖就闪闪发光。邻居躺在铺上瞧见了，爬起来收拾东西。",
          ja: "夜明けに、われらの槍先がきらりと光る。隣人は寝床からそれを見て、荷造りを始める。",
        },
      ],
      relic: [
        {
          en: "Another piece of the sun. The elders say it must be crumbling, and we are to keep the pieces safe for it.",
          zh: "又落下一块太阳。长老说太阳大概有点掉渣，我们得替它好好收着。",
          ja: "太陽のかけらがもう一つ。長老いわく、お日様は欠けはじめたらしい。われらが大事に預からねば。",
        },
        {
          en: "After dark the sacred stone is still a little warm from the day. We take turns touching it.",
          zh: "天黑下来以后，圣石还留着一点白天的温度。我们排着队，一人摸一下。",
          ja: "日が落ちても、聖なる石にはほんのり温もりが残る。われらは順番に、そっと触れる。",
        },
      ],
    },
    early: {
      tool: {
        en: "We put the sun-stone in the fire and beat it while it glowed: a knife, an awl, a very proud fish spear.",
        zh: "太阳石烧红了趁热敲，敲出一把刀、一根锥子，还有一杆得意非凡的鱼叉。",
        ja: "太陽石を赤く焼いて叩くと、小刀になり、錐になり、やけに誇らしげな魚突きになった。",
      },
      relic: {
        en: "The sun-stone sits on the high rock. Too holy to touch, say the elders, stroking it.",
        zh: "太阳石供在高石上。长老一边摸它一边说，它太神圣了，谁也不许摸。",
        ja: "太陽石は高い岩に置かれている。神聖ゆえ触れてはならぬ、と長老は言う。撫でながら。",
      },
    },
    again: {
      en: "{gens} generations later, a smith saw it was never one thing. It was all the things not yet made, waiting to be chosen.",
      zh: "过了 {gens} 代人，一位匠人明白了：它本身什么也不是，是一切还没打出来的东西，只等人拿主意。",
      ja: "{gens} 世代ののち、鍛冶が悟った。これは一つの道具ではない。まだ作られていない全ての物が、決められるのを待っていた。",
    },
  },
  {
    id: "flute",
    tier: 3,
    cost: 1,
    power: 1,
    affinity: ["toy"],
    name: { en: "Flute", zh: "笛子", ja: "笛" },
    desc: { en: "A hollow stick with opinions.", zh: "一根有主见的空心棍子。", ja: "言いたいことのある、空ろな棒。" },
    lines: {
      tool: {
        en: "Different whistles now mean different things: wolf, rain, dinner. We have signals. Dinner is the popular one.",
        zh: "不同的哨声有了不同的意思：狼来了，下雨了，开饭了。我们有了信号。最受欢迎的是开饭。",
        ja: "笛の音ごとに意味ができた。オオカミ、雨、夕食。われらは合図を手に入れた。人気があるのは夕食だ。",
      },
      toy: {
        en: "The singing reed makes sounds that feel like something. We dance until the fields are, briefly, forgotten.",
        zh: "会唱歌的芦管吹出的声音让人心里有感觉。我们跳舞跳到暂时忘了地里的活。",
        ja: "歌う葦の音を聞くと、胸の奥が騒ぐ。われらは踊る。畑のことを、しばし忘れるほどに。",
      },
      weapon: {
        en: "Blown wrongly, the reed is unbearable. We blow it wrongly at our enemies before every battle.",
        zh: "吹错了的时候，芦管的声音无法忍受。每次开战前我们都对着敌人吹错。",
        ja: "吹き方を間違えると、葦の音は耐えがたい。われらは戦のたびに、敵に向かって間違えて吹く。",
      },
      relic: {
        en: "Only the priest may breathe into the Sky-Reed. When he does, the gods answer. They sound a lot like the reed.",
        zh: "只有祭司可以往天笛里吹气。他一吹，神就回应。神的声音听起来很像笛子。",
        ja: "天の葦に息を吹き込めるのは祭司だけだ。吹くと、神々が答える。その声は葦によく似ている。",
      },
    },
    more: {
      tool: [
        {
          en: "The long whistle used to mean wolf. It now means: the wolf has gone, you may come down from the tree.",
          zh: "长哨原来是说狼来了。现在它的意思是：狼走了，可以从树上下来了。",
          ja: "長い音は、前は「狼が来た」だった。いまは「狼は行った、木から下りてよし」だ。",
        },
      ],
      toy: [
        {
          en: "A girl played the reed to the river at dusk. Somebody on the far bank played back. Neither has crossed. Neither has stopped.",
          zh: "傍晚，有个姑娘对着河吹芦管。河对岸有人吹了回来。谁也没过河，谁也没停下。",
          ja: "夕暮れ、娘が川に向かって葦を吹いた。向こう岸から、誰かが吹き返した。どちらも川を渡らない。どちらも吹くのをやめない。",
        },
        {
          en: "There are more reeds now, and they do not agree. We listen to them bicker until the moon is high.",
          zh: "芦管多起来了，谁也不肯跟谁一个调。我们听它们拌嘴，一直听到月亮升高。",
          ja: "葦の笛が増えた。どれも気が合わない。月が高くなるまで、その口げんかを聞いている。",
        },
      ],
      weapon: [
        {
          en: "They have learned to blow it wrongly too. The battle was called off. Both sides had headaches.",
          zh: "对面也学会吹错了。仗没打成，两边都头疼。",
          ja: "向こうも、わざと間違えて吹くことを覚えた。戦は取りやめになった。両軍とも頭が痛かった。",
        },
      ],
      relic: [
        {
          en: "The Sky-Reeds are laid side by side. On windy nights they sound by themselves, and nobody sleeps alone.",
          zh: "天笛都并排放着。起风的夜里它们自己会响，谁也不敢一个人睡。",
          ja: "天の葦は並べて置いてある。風の強い夜は、ひとりでに鳴る。そんな夜は、誰もひとりでは眠らない。",
        },
      ],
    },
    early: {
      toy: {
        en: "The singing reed makes sounds that feel like something. We dance until the meat on the fire is, briefly, forgotten.",
        zh: "会唱歌的芦管吹得人心里发痒。我们跳舞跳到暂时忘了火上还烤着肉。",
        ja: "歌う葦の音を聞くと、胸の奥が騒ぐ。われらは踊る。火にかけた肉を、しばし忘れるほどに。",
      },
    },
    again: {
      en: "{gens} generations later, someone played it beside a friend whom no words could comfort. It is for what has no words.",
      zh: "过了 {gens} 代人，有人坐在怎么劝也劝不好的朋友身边吹起了它。它是替说不出口的话开口的。",
      ja: "{gens} 世代ののち、どんな言葉も届かぬ友のそばで、誰かがそれを吹いた。言葉にならないもののための笛だった。",
    },
  },
  {
    id: "alphabet",
    tier: 4,
    cost: 2,
    power: 2,
    affinity: ["tool", "relic"],
    name: { en: "Alphabet Tablet", zh: "字母石板", ja: "文字の石板" },
    desc: { en: "Twenty-six shapes. Some assembly required.", zh: "二十六个形状。需要自行组装。", ja: "二十六の形。組み立ては各自で。" },
    lines: {
      tool: {
        en: "The marks hold words still so they cannot be changed after dinner. Debts are now permanent. So is poetry.",
        zh: "这些记号能把话定住，饭后也改不了口。债从此赖不掉了，诗也是。",
        ja: "しるしは言葉を留めておく。もう夕食のあとで「そんなことは言っていない」は通らない。借りは消えなくなった。詩もだ。",
      },
      toy: {
        en: "We arrange the marks into rude shapes. Then ruder ones. Literature has begun.",
        zh: "我们把记号拼成不雅的图案，然后拼更不雅的。文学诞生了。",
        ja: "われらはしるしを並べて下品な形を作る。それから、もっと下品な形を。文学が始まった。",
      },
      weapon: {
        en: "He who reads the marks says the marks say he is in charge. Nobody else can check.",
        zh: "认得记号的人说，记号上写着由他说了算。别人没法核对。",
        ja: "しるしの読める者が言う。「ここに、長はわしだと書いてある」。確かめられる者はいない。",
      },
      relic: {
        en: "The Sacred Marks may not be spoken, read, or understood. We are extremely good at the third one.",
        zh: "圣符不可念，不可读，不可懂。第三条我们做得特别好。",
        ja: "聖なるしるしは、口にしても、読んでも、理解してもならない。三つ目は、われらの大の得意だ。",
      },
    },
    more: {
      tool: [
        {
          en: "A second tablet, the same shapes. So they are no accident. We have begun copying them with great care.",
          zh: "第二块石板上还是那些形状。看来不是随手划的。我们开始一笔一画地照着描。",
          ja: "二枚目の石板にも同じ形があった。偶然ではないのだ。われらは一画ずつ、丁寧に写しはじめた。",
        },
        {
          en: "A hunter left marks on a rock: gone east, back by the full moon. His wife read it twice, then once more.",
          zh: "出远门的猎人在石头上留了记号：往东去了，月圆回来。他妻子看了两遍，又看了一遍。",
          ja: "遠出する狩人が岩にしるしを残した。「東へ行く。満月には戻る」。妻は二度読み、もう一度読んだ。",
        },
      ],
      toy: [
        {
          en: "Two tablets make two teams. Whoever finds the matching mark first is allowed to shriek.",
          zh: "两块石板正好分两队，谁先找出一样的记号，谁就有权尖叫。",
          ja: "石板が二枚あれば二組に分かれられる。同じしるしを先に見つけた者は、叫んでよい。",
        },
        {
          en: "Each child has taken a favourite mark as a name and answers to nothing else. Mothers are learning the shapes.",
          zh: "孩子们各认领一个记号当名字，叫别的一概不应。当妈的只好开始认字。",
          ja: "子どもたちは好きなしるしを名前に選び、それ以外では返事をしない。母親たちは字を覚えはじめた。",
        },
      ],
      weapon: [
        {
          en: "The chief had his enemy's name scratched on a rock and then struck through. The enemy has not slept since.",
          zh: "首领叫人把仇家的名字刻在石头上，再狠狠划掉。仇家从那天起就没睡过安稳觉。",
          ja: "族長は敵の名を岩に刻ませ、その上に線を引いた。敵はそれ以来、眠れずにいる。",
        },
        {
          en: "Now two men can read, and the tablets name two different chiefs. Clubs will settle the spelling.",
          zh: "认字的人现在有两个，两块石板上写的当家人还不是同一个。到底怎么念，靠棍子决定。",
          ja: "読める者が二人になり、石板の示す長も二人になった。どちらの読みが正しいかは、こん棒が決める。",
        },
      ],
      relic: [
        {
          en: "A second holy tablet. The elders laid it beside the first and say the two are talking. We keep our voices down.",
          zh: "第二块圣板到了。长老把它和第一块并排放好，说两位正在叙旧。我们说话都小点声。",
          ja: "聖なる石板の二枚目が届いた。長老は一枚目と並べ、いま語り合っておられると言う。われらは声をひそめる。",
        },
        {
          en: "A child who did not know it was forbidden drew one mark in the sand. It was beautiful. Then she was sent to bed.",
          zh: "有个孩子不知道这是犯忌，在沙地上描了一个记号。真好看。然后她就被撵去睡觉了。",
          ja: "掟を知らぬ子が、砂にしるしをひとつ描いた。見とれるほど美しかった。それから、早く寝ろと追い払われた。",
        },
      ],
    },
    again: {
      en: "{gens} generations later, a woman wrote down her mother's sayings, and grandchildren who never met the old lady heard her.",
      zh: "过了 {gens} 代人，有个女人把母亲常念叨的话刻了下来。没见过老人家的孙辈，也听到了。",
      ja: "{gens} 世代ののち、ある女が母の口ぐせを刻んだ。会ったこともない孫たちが、それを声に出して読んだ。",
    },
  },
  {
    id: "abacus",
    tier: 4,
    cost: 2,
    power: 1,
    affinity: ["tool", "toy"],
    name: { en: "Abacus", zh: "算盘", ja: "そろばん" },
    desc: { en: "Beads on rails. Does sums if you ask nicely.", zh: "串在杆子上的珠子。客气点问，它会帮你算数。", ja: "棒に通した珠。丁寧に頼めば計算してくれる。" },
    lines: {
      tool: {
        en: "Slide the beads and the grain count comes out the same every time. The grain-keeper has resigned.",
        zh: "拨一拨珠子，粮食每次数出来都一样。管粮仓的人辞职了。",
        ja: "珠をはじけば、穀物の数は毎回同じになる。穀物番は辞めた。",
      },
      toy: {
        en: "The beads go click. Click click. We have been clicking since the harvest. It is very calming.",
        zh: "珠子会咔嗒响。咔嗒咔嗒。从收割那天起我们一直在咔嗒，非常解压。",
        ja: "珠はカチッと鳴る。カチカチ。収穫のときからずっとカチカチやっている。とても落ち着く。",
      },
      weapon: {
        en: "Tax is now exact. The collector carries the bead-frame like a club, and it works like one.",
        zh: "税现在算得一分不差。收税的人像拎棍子一样拎着珠架，效果也跟棍子一样。",
        ja: "税はいまや正確だ。取り立て人は珠の枠をこん棒のように持ち歩く。効き目もこん棒と同じだ。",
      },
      relic: {
        en: "The Counting God knows how many days you have left. Each dawn the priest slides one bead across, slowly.",
        zh: "计数之神知道你还剩多少天。祭司每天清晨慢慢拨过去一颗珠子。",
        ja: "数えの神は、おまえの残りの日数を知っている。祭司は夜明けごとに、珠をひとつ、ゆっくりと動かす。",
      },
    },
    more: {
      tool: [
        {
          en: "Two bead-frames, two counters, one sum. When the answers differ, we finally know that somebody is wrong.",
          zh: "两副珠架，两个人，算同一笔账。对不上的时候，我们总算知道有人算错了。",
          ja: "珠の枠が二つ、数える者が二人、勘定はひとつ。答えが食い違えば、誰かが間違えたとようやくわかる。",
        },
      ],
    },
    early: {
      tool: {
        en: "Slide the beads and the dried fish count comes out the same every time. The man who counted on his toes has resigned.",
        zh: "拨一拨珠子，鱼干每次数出来都一样多。那位掰脚趾头数数的老兄辞职了。",
        ja: "珠をはじけば、干し魚の数は毎回同じになる。足の指で数えていた男は辞めた。",
      },
      toy: {
        en: "The beads go click. Click click. We started at first snow and it is now spring. It is very calming.",
        zh: "珠子会咔嗒响。咔嗒咔嗒。从下第一场雪一直拨到开春，非常解压。",
        ja: "珠はカチッと鳴る。カチカチ。初雪の日に始めて、もう春だ。とても落ち着く。",
      },
      weapon: {
        en: "Every share of the hunt is now exact. The one who counts carries the bead-frame like a club, and it works like one.",
        zh: "猎物现在分得一分不差。分肉的人像拎棍子一样拎着珠架，效果也跟棍子一样。",
        ja: "獲物の分け前は、いまや寸分の狂いもない。分け役は珠の枠をこん棒のように提げている。効き目もこん棒だ。",
      },
    },
    again: {
      en: "{gens} generations later, someone used the beads to share the winter stores. The smallest child got as much as the chief.",
      zh: "过了 {gens} 代人，有人拨着珠子分过冬的粮，最小的孩子和首领分得一样多。一口也不能少。",
      ja: "{gens} 世代ののち、誰かが珠をはじいて冬の蓄えを分けた。幼い子の分も族長と同じ。数えるのは、誰の分も欠かさぬためだった。",
    },
  },
  {
    id: "compass",
    tier: 5,
    cost: 2,
    power: 2,
    affinity: ["tool"],
    name: { en: "Compass", zh: "指南针", ja: "コンパス" },
    desc: { en: "Always points the same way. Stubborn, but useful.", zh: "永远指着同一个方向。固执，但有用。", ja: "いつも同じ方を指す。頑固だが役に立つ。" },
    lines: {
      tool: {
        en: "The little fish always faces the cold. Our ships now come back, which surprised their families.",
        zh: "小鱼永远朝着冷的那边。我们的船现在回得来了，家属们很意外。",
        ja: "小さな魚は、いつも寒いほうを向く。われらの船は帰ってくるようになった。家族は驚いた。",
      },
      toy: {
        en: "Spin it, and whoever it points at must sing. It always points at the same poor man.",
        zh: "转一下，它指着谁谁就得唱歌。它每次都指着同一个倒霉的人。",
        ja: "回して、指された者は歌わなければならない。いつも同じ気の毒な男を指す。",
      },
      weapon: {
        en: "With the little fish our fleet finds every coast. Every coast has noticed.",
        zh: "有了小鱼，我们的舰队找得到每一条海岸。每一条海岸也都注意到了。",
        ja: "小さな魚のおかげで、われらの艦隊はあらゆる岸にたどり着く。あらゆる岸がそれに気づいている。",
      },
      relic: {
        en: "The needle points to where the gods live. Three expeditions have gone to ask. It is very cold there.",
        zh: "针指着神住的地方。已经派了三支远征队去问。那边非常冷。",
        ja: "針は神々の住む場所を指している。尋ねに行った遠征隊は三つ。あそこはとても寒い。",
      },
    },
    more: {
      tool: [
        {
          en: "Another little fish, facing the cold like the first. Our hunters now walk past the last hill that has a name.",
          zh: "又一条小鱼，和上一条一样认准冷的那边。猎人带着它，敢走到没人起过名字的山后头去了。",
          ja: "また小さな魚。やはり寒いほうを向く。狩人はこれを懐に、まだ名のない山の向こうまで行く。",
        },
        {
          en: "In fog so thick we could not see our feet, the little fish still knew the way to supper.",
          zh: "雾大得看不见自己的脚，小鱼照样认得回去吃晚饭的路。",
          ja: "自分の足も見えぬ霧の中でも、小さな魚は晩飯への道を知っていた。",
        },
      ],
      toy: [
        {
          en: "Bring two little fish together and they chase each other round. The whole camp has stopped work to watch.",
          zh: "两条小鱼凑到一块儿，就你追我我追你地打转。全营地都停下手里的活看热闹。",
          ja: "小さな魚を二匹近づけると、追いかけ合ってくるくる回る。集落じゅうが手を止めて見物している。",
        },
        {
          en: "At hide-and-seek the children ask the little fish where to look. It always says north. Sometimes it is right.",
          zh: "捉迷藏的时候，孩子们问小鱼人藏在哪儿。它每次都说在北边，偶尔还真蒙对了。",
          ja: "かくれんぼでは、小さな魚に居場所をたずねる。答えはいつも北。たまに当たる。",
        },
      ],
      weapon: [
        {
          en: "Our raiders strike by night and walk straight home in the dark. The neighbours are still going in circles.",
          zh: "我们的人摸黑偷袭，打完直奔回家。追出来的邻居还在原地绕圈。",
          ja: "夜討ちをかけた者は、闇の中をまっすぐ帰る。追ってきた隣人は、まだ同じ所を回っている。",
        },
        {
          en: "We can now say 'meet north of their camp' and everyone arrives. This is new, and bad for them.",
          zh: "如今说一声“在他们营地北边碰头”，人人都找得到。这是新本事，对他们很不利。",
          ja: "「敵の野営の北で落ち合え」と言えば、全員がそろうようになった。前代未聞だ。敵には気の毒だが。",
        },
      ],
      relic: [
        {
          en: "A second needle points the same way as the first. The two agree. Whatever is out there is really there.",
          zh: "第二根针和第一根指着同一个方向。两位神意见一致：那边确实有点什么。",
          ja: "二つ目の針も、一つ目と同じ方を指した。二柱の意見が合ったのだ。あちらには、たしかに何かがある。",
        },
        {
          en: "We lay our dead to sleep with their heads the way the needle points, so they will not lose the road.",
          zh: "人走了，我们让他头朝着针指的方向安睡，免得路上走岔了。",
          ja: "死者は、針の指すほうへ頭を向けて眠らせる。道に迷わぬように。",
        },
      ],
    },
    early: {
      tool: {
        en: "The little fish always faces the cold. Our hunters now come back, which surprised their families.",
        zh: "小鱼永远朝着冷的那边。出门打猎的人现在回得来了，家里人很意外。",
        ja: "小さな魚は、いつも寒いほうを向く。狩りに出た者が帰ってくるようになった。家族は驚いた。",
      },
      weapon: {
        en: "With the little fish we can find every neighbouring camp. Every camp has noticed.",
        zh: "有了小鱼，我们找得到每一处邻居的营地。每一处营地也都注意到了。",
        ja: "小さな魚があれば、どの隣の野営地にもたどり着ける。どの野営地もそれに気づいている。",
      },
      relic: {
        en: "The needle points to where the gods live. Three people have put on furs and gone to ask. It is very cold there.",
        zh: "针指着神住的地方。已经有三个人裹上最厚的兽皮去问了。那边非常冷。",
        ja: "針は神々の住む場所を指している。毛皮を着込んで尋ねに行った者が三人。あそこはとても寒い。",
      },
    },
    again: {
      en: "{gens} generations later, a lost child held it and walked home. Never mind where the cold is. It is for coming back.",
      zh: "过了 {gens} 代人，走丢的孩子攥着它回了家。指哪儿不要紧，要紧的是人回得来。",
      ja: "{gens} 世代ののち、迷子がそれを握って家まで帰りついた。指す方角がどこでもよかった。帰ってくるための針だった。",
    },
  },
  {
    id: "telescope",
    tier: 6,
    cost: 2,
    power: 2,
    affinity: ["relic"],
    name: { en: "Telescope", zh: "望远镜", ja: "望遠鏡" },
    desc: { en: "Makes far things near. Do not point it at this ship.", zh: "把远处的东西拉近。请勿对准本飞船。", ja: "遠くの物を近くにする。この船には向けないこと。" },
    lines: {
      tool: {
        en: "The long eye shows that the wandering lights are worlds. One of them seems to have something parked beside it.",
        zh: "长眼睛让我们看清，那些游走的光点是一个个世界。其中一个旁边好像停着什么东西。",
        ja: "遠見の目でのぞくと、さまよう光はひとつひとつが世界だった。そのひとつの脇に、何かが停まっている。",
      },
      toy: {
        en: "The long eye is mostly used on the neighbours' windows. The neighbours have bought curtains. Trade is up.",
        zh: "长眼睛主要用来看邻居的窗户。邻居们都买了窗帘，生意兴隆。",
        ja: "遠見の目は、もっぱら隣家の窓に向けられている。隣人たちはカーテンを買った。商いは上向きだ。",
      },
      weapon: {
        en: "From the tower, the long eye sees armies three days off. Nobody surprises us now. We surprise them.",
        zh: "站在塔上，长眼睛能看见三天路程外的军队。再没人偷袭得了我们。现在是我们偷袭别人。",
        ja: "塔の上から、遠見の目は三日先の軍勢を見つける。もう誰もわれらの不意を突けない。突くのはわれらだ。",
      },
      relic: {
        en: "Through the Eye of Heaven the priests have seen the face of god. It is round, grey, and has craters.",
        zh: "祭司们透过天眼看见了神的脸。圆的，灰的，上面有坑。",
        ja: "祭司たちは天の目を通して神の顔を見た。丸く、灰色で、くぼみがある。",
      },
    },
    early: {
      tool: {
        en: "The long eye spots the herd before the herd spots us. At night it found a small light that does not move with the stars.",
        zh: "长眼睛让我们赶在鹿群发现之前先发现鹿群。到了夜里，它还找到一个小亮点，不跟别的星星一起走。",
        ja: "遠見の目は、鹿に気づかれる前に鹿を見つける。夜には、ほかの星と一緒に動かない小さな光も見つけた。",
      },
      toy: {
        en: "The long eye is mostly pointed at the neighbours' cave. They have hung up a hide. There is now great interest in the hide.",
        zh: "长眼睛主要用来瞧邻居的山洞。邻居在洞口挂了张兽皮，现在大家对那张皮很感兴趣。",
        ja: "遠見の目は、もっぱら隣の洞穴に向けられる。隣は入口に毛皮を垂らした。今度はその毛皮が注目の的だ。",
      },
      weapon: {
        en: "From the tall rock the long eye sees raiders a day off. Nobody surprises us now. We surprise them.",
        zh: "站在高石头上，长眼睛能看见还有一天路程的来犯者。再没人偷袭得了我们，现在是我们偷袭别人。",
        ja: "高い岩の上の遠見の目は、一日先の敵を見つける。もう誰もわれらの不意を突けない。突くのはわれらだ。",
      },
      relic: {
        en: "Through the Eye of Heaven the elders saw the face of the night god. Round, pale and pockmarked. They found it beautiful.",
        zh: "长老透过天眼看见了夜神的脸。圆圆的，白白的，一脸麻子。长老说很美。",
        ja: "長老は天の目で夜の神の顔を見た。丸く、青白く、あばたがある。美しかった、と長老は言った。",
      },
    },
    again: {
      en: "{gens} generations later, someone turned it skyward and did not lower it till dawn. Something may have been looking back.",
      zh: "过了 {gens} 代人，有人把它转向夜空，一直看到天亮。远方，好像也有谁在看这边。",
      ja: "{gens} 世代ののち、誰かがそれを夜空に向け、明け方まで下ろさなかった。遠くのほうも、こちらを見ている気がした。",
    },
  },
  {
    id: "press",
    tier: 6,
    cost: 3,
    power: 3,
    affinity: ["tool"],
    name: { en: "Printing Press", zh: "印刷机", ja: "印刷機" },
    desc: { en: "Copies words faster than monks. The monks were not consulted.", zh: "抄书比修士快。没有征求过修士的意见。", ja: "修道士より速く言葉を写す。修道士には相談していない。" },
    lines: {
      tool: {
        en: "One book became a thousand. Ideas now travel faster than horses, and the horses are furious.",
        zh: "一本书变成了一千本。思想现在跑得比马快，马很生气。",
        ja: "一冊の本が千冊になった。考えはいまや馬より速く旅をする。馬はひどく怒っている。",
      },
      toy: {
        en: "We print jokes, songs, and pictures of the duke with a pig's nose. The duke prints back.",
        zh: "我们印笑话，印歌，印长着猪鼻子的公爵。公爵也印东西回敬。",
        ja: "われらは冗談と歌と、豚の鼻をつけた公爵の絵を刷る。公爵も刷り返してくる。",
      },
      weapon: {
        en: "Ten thousand sheets say the neighbours eat children. The neighbours have a press too. The war is going well for paper.",
        zh: "一万张纸上写着邻国吃小孩。邻国也有印刷机。这场战争里，纸是最大的赢家。",
        ja: "「隣の国は子どもを食う」と書いた紙が一万枚。隣の国にも印刷機がある。この戦、勝っているのは紙だ。",
      },
      relic: {
        en: "The Machine printed one holy page. Then we stopped it forever, in case the second page disagreed.",
        zh: "机器印出一页圣典后，我们就把它永远停掉了，免得第二页说的不一样。",
        ja: "機械は聖なる一枚を刷った。そこでわれらは永遠に止めた。二枚目が違うことを言うといけないから。",
      },
    },
    more: {
      tool: [
        {
          en: "A second printer opened across the square. Now there are two versions of everything, and for the first time people read both.",
          zh: "广场对面又开了一家印坊。现在什么事都有两个版本，人们头一回两份都看。",
          ja: "広場の向かいに二軒目の印刷屋ができた。何事にも二通りの話がある。人々は初めて、両方を読むようになった。",
        },
        {
          en: "Someone printed how to mend a roof. It sold out in the rain.",
          zh: "有人印了一本怎么补屋顶，下雨那天卖光了。",
          ja: "誰かが屋根の直し方を刷った。雨の日に売り切れた。",
        },
      ],
      toy: [
        {
          en: "One sheet folds into a boat, a hat, or a bird. The news is mostly birds now.",
          zh: "一张纸能折成船、帽子，或者一只鸟。如今的新闻大多是鸟。",
          ja: "一枚の紙は、船にも帽子にも鳥にもなる。近ごろの知らせは、たいてい鳥だ。",
        },
      ],
      weapon: [
        {
          en: "This time we printed their general's letters home. He misses his mother. Nobody over there takes his orders now.",
          zh: "这回我们印的是对方将军的家书。他想妈妈了。那边再没人听他的命令。",
          ja: "今度は敵の将軍が家に宛てた手紙を刷った。母に会いたい、とある。もう誰も彼の命令を聞かない。",
        },
      ],
      relic: [
        {
          en: "There is a new page on the Machine, and no one was near it. We read it aloud once, and locked the door.",
          zh: "机器上多了一页，当时谁也不在旁边。我们大声念了一遍，然后把门锁上了。",
          ja: "誰もいないのに、機械に新しい一枚が載っていた。一度だけ声に出して読み、扉に鍵をかけた。",
        },
      ],
    },
    early: {
      tool: {
        en: "The Machine stamps one handprint a hundred times. Every jar and every fork in the path is marked. Nobody has to ask whose.",
        zh: "机器能把一个手印按上一百遍。现在每只罐子、每个岔路口都有记号，谁的是谁的不用问了。",
        ja: "機械は手形ひとつを百回押せる。つぼにも分かれ道にもしるしがつき、誰のものか聞かずに済む。",
      },
      toy: {
        en: "We press pictures onto bark: beasts, birds, the chief with a pig's nose. The chief presses back.",
        zh: "我们往树皮上印画：印野兽，印飞鸟，印长着猪鼻子的首领。首领也印东西回敬。",
        ja: "われらは樹皮に絵を刷る。獣、鳥、豚の鼻をつけた族長。族長も刷り返してくる。",
      },
      weapon: {
        en: "We stamped the neighbours eating children onto every rock. Travellers believe it. They saw it on several rocks.",
        zh: "我们在一块块石头上印满邻居吃小孩的画。过路人信了，毕竟好几块石头上都这么画。",
        ja: "岩という岩に、隣人が子どもを食う絵を刷った。旅人は信じた。何しろ、あちこちの岩で見たのだから。",
      },
      relic: {
        en: "The Machine pressed one holy shape. Then we stopped it forever, in case the second shape disagreed.",
        zh: "机器印出一个神圣的图案后，我们就把它永远停掉了，免得第二个印得不一样。",
        ja: "機械は聖なる形をひとつ刷った。そこでわれらは永遠に止めた。二つ目が違うといけないから。",
      },
    },
    again: {
      en: "{gens} generations later, someone printed a lullaby, and children in a hundred villages fell asleep to one mother's song.",
      zh: "过了 {gens} 代人，有人印了一首摇篮曲，一百个村子的孩子听着同一位母亲的歌睡着了。",
      ja: "{gens} 世代ののち、ある子守唄が刷られ、百の村の子が、ひとりの母の歌で眠った。",
    },
  },
  {
    id: "gunpowder",
    tier: 6,
    cost: 2,
    power: 3,
    affinity: ["weapon"],
    name: { en: "Gunpowder", zh: "火药", ja: "火薬" },
    desc: { en: "Black powder. Store away from civilizations.", zh: "黑色粉末。请远离文明存放。", ja: "黒い粉。文明から離して保管すること。" },
    lines: {
      tool: {
        en: "The thunder-dust moves mountains out of the way of roads. Miners love it. There are also fewer miners.",
        zh: "雷尘能把挡路的山挪开。矿工们很喜欢它。矿工也变少了。",
        ja: "雷の粉は、道の邪魔になる山をどかしてくれる。坑夫たちは大喜びだ。坑夫の数も減った。",
      },
      toy: {
        en: "We pack the thunder-dust into paper and the night sky fills with flowers. Nobody sleeps. Nobody minds.",
        zh: "我们把雷尘包进纸里，夜空就开满了花。谁也睡不着，谁也不介意。",
        ja: "雷の粉を紙に詰めると、夜空が花でいっぱいになる。誰も眠れない。誰も気にしない。",
      },
      weapon: {
        en: "Walls used to mean something. The thunder-dust has explained to the walls that they no longer do.",
        zh: "城墙曾经是有意义的。雷尘已经向城墙解释清楚：现在没有了。",
        ja: "壁には、かつて意味があった。雷の粉が壁に説明した。もう意味はない、と。",
      },
      relic: {
        en: "One pinch of thunder-dust is burned each year so the gods may clear their throat. Everyone stands well back.",
        zh: "雷尘每年只烧一小撮，让神清清嗓子。所有人都站得远远的。",
        ja: "雷の粉は年にひとつまみだけ燃やされる。神々が咳払いできるように。全員、十分に下がって見守る。",
      },
    },
    more: {
      tool: [
        {
          en: "The new road runs straight. The old road went round the mountain, back when there was a mountain.",
          zh: "新路是直的。老路要绕山走，那时候还有座山。",
          ja: "新しい道はまっすぐだ。古い道は山をよけて曲がっている。あのころは、山があった。",
        },
      ],
      toy: [
        {
          en: "On the last night of the year we send up one flower for everyone who is far away. It takes until morning.",
          zh: "一年的最后一晚，每有一个人在外头，我们就往天上放一朵花。要放到天亮。",
          ja: "一年の最後の夜、遠くにいる人の数だけ、空に花を上げる。終わるころには朝になっている。",
        },
      ],
      weapon: [
        {
          en: "Both sides have the thunder-dust now. Nobody shouts across the river any more. It is very quiet, and nobody likes it.",
          zh: "现在两边都有雷尘了。没人再隔着河对骂。静得很，谁都不喜欢这种静。",
          ja: "いまではどちらの側にも雷の粉がある。川ごしに怒鳴り合う者は、もういない。とても静かだ。誰もこの静けさを好まない。",
        },
      ],
      relic: [
        {
          en: "This year the pinch was slightly larger. The gods cleared their throat, and we lost our hats.",
          zh: "今年那一撮抓得大了点。神清了清嗓子，我们的帽子都没了。",
          ja: "今年のひとつまみは、少し多かった。神々は咳払いをし、われらの帽子はどこかへ行った。",
        },
      ],
    },
    early: {
      tool: {
        en: "The thunder-dust split the boulder that blocked the path. The path is clear. Our ears are not.",
        zh: "雷尘崩开了堵路的大石头。路通了，大家的耳朵还没通。",
        ja: "雷の粉は道をふさぐ大岩を割った。道は通った。耳はまだ通らない。",
      },
      toy: {
        en: "We toss a pinch on the night fire and flowers of sparks burst out. Nobody sleeps. Nobody minds.",
        zh: "往夜里的火堆上撒一撮雷尘，火星像花一样炸开。谁也睡不着，谁也不介意。",
        ja: "夜の焚き火にひとつまみ撒くと、火の花が咲く。誰も眠れない。誰も気にしない。",
      },
      weapon: {
        en: "Stone walls round a camp used to mean something. The thunder-dust has explained to the stones that they no longer do.",
        zh: "营地外头垒石墙曾经是管用的。雷尘已经向石头解释清楚：现在不管用了。",
        ja: "野営を囲む石垣にも、昔は意味があった。もう意味はないのだと、雷の粉が石によく言い聞かせた。",
      },
      relic: {
        en: "One pinch of thunder-dust is burned on the longest night so the gods may clear their throat. Everyone stands well back.",
        zh: "每年最长的那一夜烧一小撮雷尘，让神清清嗓子。所有人都站得远远的。",
        ja: "一年でいちばん長い夜、雷の粉をひとつまみ燃やす。神々が咳払いできるように。全員、十分に下がって見守る。",
      },
    },
    again: {
      en: "{gens} generations later, they opened a road through the mountain with it. Beyond lived people known only from stories.",
      zh: "过了 {gens} 代人，他们用它在大山里开出一条路。路那头住着一些只在故事里听说过的人。",
      ja: "{gens} 世代ののち、彼らはそれで山を貫く道を開いた。道の先には、昔話でしか知らない人々が暮らしていた。",
    },
  },
  {
    id: "clock",
    tier: 6,
    cost: 2,
    power: 2,
    affinity: ["relic", "tool"],
    name: { en: "Clock", zh: "钟表", ja: "時計" },
    desc: { en: "Chops the day into equal pieces. Side effects: punctuality.", zh: "把一天切成相等的小块。副作用：守时。", ja: "一日を同じ大きさに切り分ける。副作用：時間厳守。" },
    lines: {
      tool: {
        en: "The ticking box tells everyone the same hour. We can now be late, and we have invented blame.",
        zh: "嘀嗒盒子告诉所有人同一个钟点。我们现在可以迟到了，还发明了怪罪。",
        ja: "チクタク箱は、全員に同じ時刻を告げる。われらは遅刻できるようになり、責めることを発明した。",
      },
      toy: {
        en: "A small bird leaps out of the box and shouts. Crowds gather every hour to be shouted at.",
        zh: "一只小鸟从盒子里跳出来大叫。每到整点，人群就聚过来挨它叫。",
        ja: "小さな鳥が箱から飛び出して叫ぶ。時が来るたび、叱られに人が集まる。",
      },
      weapon: {
        en: "Both armies now attack at dawn, exactly. The generals call it progress.",
        zh: "两支军队现在都在黎明准点进攻。将军们管这叫进步。",
        ja: "両軍とも、いまでは夜明けちょうどに攻める。将軍たちはこれを進歩と呼ぶ。",
      },
      relic: {
        en: "The Heartbeat of Heaven must never stop. One family has wound it for six generations. They would like a holiday.",
        zh: "天之心跳绝不能停。一家人已经给它上了六代发条。他们想放个假。",
        ja: "天の鼓動は決して止めてはならない。ある一家が六代にわたってねじを巻いてきた。彼らは休みが欲しい。",
      },
    },
    early: {
      tool: {
        en: "The ticking box moves its finger whether we watch or not. We can now agree to meet 'when it points down', and be late.",
        zh: "嘀嗒盒子的小指头，没人看也照样走。我们约好“指头朝下时碰面”，从此有了迟到。",
        ja: "チクタク箱の指は、見ていなくても進む。「指が下を向いたら」と約束できるようになり、遅刻が生まれた。",
      },
      toy: {
        en: "A small bird leaps out of the box and shouts. We all sit round it, waiting to be shouted at.",
        zh: "一只小鸟从盒子里跳出来大叫。大家围坐一圈，专等着挨它叫。",
        ja: "小さな鳥が箱から飛び出して叫ぶ。皆がまわりに座り、叱られるのを待っている。",
      },
      weapon: {
        en: "Our raiding party and theirs now set out at exactly the same moment, each to surprise the other. Very awkward.",
        zh: "两边的偷袭队伍现在掐着同一刻出发，半道上撞个正着。场面很尴尬。",
        ja: "夜討ちの刻が敵味方でぴたりと揃い、道の真ん中で鉢合わせする。たいへん気まずい。",
      },
      relic: {
        en: "The Heartbeat of Heaven must never stop. One family has wound it for as long as anyone remembers. They would like a nap.",
        zh: "天之心跳绝不能停。有一家人从记事起就轮班给它上弦。他们想睡个整觉。",
        ja: "天の鼓動は決して止めてはならない。ある一家が、記憶にある限りずっとねじを巻いている。一度ぐっすり眠りたいそうだ。",
      },
    },
    again: {
      en: "{gens} generations later, two people agreed to meet when the long hand stood up, and both came. It is for keeping promises.",
      zh: "过了 {gens} 代人，两个人约好长针指天的时候在桥头见，两个人都来了。它是帮人守约的。",
      ja: "{gens} 世代ののち、二人が「長い針が天を指すころ橋で」と約束し、二人とも来た。約束を守るための箱だった。",
    },
  },
  {
    id: "steam",
    tier: 7,
    cost: 3,
    power: 3,
    affinity: ["tool"],
    name: { en: "Steam Engine", zh: "蒸汽机", ja: "蒸気機関" },
    desc: { en: "Boils water with ambition.", zh: "有野心地烧开水。", ja: "野心を持って湯を沸かす。" },
    lines: {
      tool: {
        en: "The iron lung pulls more than a hundred oxen and never asks for hay. The cities have turned grey and enormous.",
        zh: "铁肺拉得动一百头牛都拉不动的东西，还不吃草。城市变得又灰又大。",
        ja: "鉄の肺は牛百頭より強く引き、干し草を欲しがらない。街は灰色に、そして巨大になった。",
      },
      toy: {
        en: "We built a small one that carries children in a circle. Adults queue for it. Nobody admits this.",
        zh: "我们造了个小号的，载着孩子转圈。大人也在排队，只是没人承认。",
        ja: "子どもを乗せてぐるぐる回る小さいのを作った。大人が列に並んでいる。誰も認めない。",
      },
      weapon: {
        en: "The iron lung now sits inside a ship with guns. It arrives against the wind, which the old admirals call cheating.",
        zh: "铁肺现在装在带炮的船里。它逆着风就开过来了，老海军们说这是作弊。",
        ja: "鉄の肺は、いまや大砲を積んだ船の中にある。風に逆らってやって来る。老提督たちはそれをずるいと言う。",
      },
      relic: {
        en: "Priests feed the Breathing Iron coal day and night. It does no work. Work would be beneath it.",
        zh: "祭司日夜给呼吸铁喂煤。它什么活也不干。干活有失它的身份。",
        ja: "祭司たちは息をする鉄に、昼も夜も石炭を食べさせる。それは何の仕事もしない。仕事など、その身分にふさわしくない。",
      },
    },
    more: {
      tool: [
        {
          en: "The iron lung has become our clock. Shops open when it breathes in and close when it breathes out.",
          zh: "铁肺成了大家的钟。它吸气，铺子开门；它呼气，铺子打烊。",
          ja: "鉄の肺が町の時計になった。吸えば店が開き、吐けば店が閉まる。",
        },
      ],
      toy: [
        {
          en: "We fixed a whistle to it. It has one note. It is requested at weddings.",
          zh: "我们给它装了个汽笛。它只会一个音，办喜事的人家都来请。",
          ja: "笛をつけてみた。音はひとつしか出ない。それでも婚礼には必ず呼ばれる。",
        },
      ],
      weapon: [
        {
          en: "It drags a gun so large that the enemy can walk away from where it points. They have to keep walking.",
          zh: "它拖来一门大得出奇的炮。敌人来得及从炮口前走开，只是得一直走。",
          ja: "鉄の肺は、途方もなく大きな大砲を引いてきた。敵は狙いから歩いて逃げられる。ただし、歩き続けなければならない。",
        },
      ],
    },
    early: {
      tool: {
        en: "The iron lung turns the millstone by itself and wants no supper. Grandmother does not know what to do with her hands.",
        zh: "铁肺自己就能推磨，还不用管饭。奶奶的两只手忽然没处放了。",
        ja: "鉄の肺は石臼をひとりで回し、晩飯をねだらない。婆さまは手のやり場に困っている。",
      },
      toy: {
        en: "The iron lung spins a log with children on it. Adults queue for it. Nobody admits this.",
        zh: "铁肺带着一根圆木转圈，孩子骑在上面。大人也在排队，只是没人承认。",
        ja: "鉄の肺が丸太をぐるぐる回し、子どもがまたがる。大人も並んでいる。誰ひとり認めないが。",
      },
      weapon: {
        en: "We put the iron lung on a raft bristling with spears. It comes upriver by itself, which the neighbours call cheating.",
        zh: "铁肺现在装在插满长矛的木筏上，自己逆着水往上开。邻居们说这是作弊。",
        ja: "槍をびっしり立てた筏に鉄の肺を載せた。ひとりで川をさかのぼってくる。隣人はそれをずるいと言う。",
      },
      relic: {
        en: "The elders feed the Breathing Iron firewood day and night. It does no work. Work would be beneath it.",
        zh: "长老日夜给呼吸铁添柴。它什么活也不干。干活有失它的身份。",
        ja: "長老たちは昼も夜も、息をする鉄に薪を食べさせる。鉄は何の仕事もしない。働くなど、身分が許さない。",
      },
    },
    again: {
      en: "{gens} generations later, someone set it to draw water, and the girls who used to carry it sat down to learn their letters.",
      zh: "过了 {gens} 代人，有人让它去抽水，从前挑水的姑娘坐下来认字了。它是把日子还给人的。",
      ja: "{gens} 世代ののち、誰かがそれに水汲みをさせた。水運びの娘たちは字を習いはじめた。人に時間を返す機械だった。",
    },
  },
  {
    id: "duck",
    tier: 7,
    cost: 1,
    power: 1,
    affinity: ["toy", "relic"],
    name: { en: "Rubber Duck", zh: "橡皮鸭", ja: "ゴムのアヒル" },
    desc: { en: "Yellow. Squeaks. Standard debugging equipment.", zh: "黄色，会吱吱叫。标准调试设备。", ja: "黄色い。キューと鳴く。標準的なデバッグ用具。" },
    lines: {
      tool: {
        en: "It floats where stones sink. Our shipwrights studied its belly for a year. The fleet is now yellow.",
        zh: "石头沉的地方它浮着。造船匠研究了它的肚子一整年。现在舰队是黄色的。",
        ja: "石が沈む所で、それは浮く。船大工たちは一年かけてその腹を調べた。艦隊はいま黄色い。",
      },
      toy: {
        en: "Squeeze it and it screams with joy. So do we. The bathhouse has never been so full.",
        zh: "捏它一下，它就高兴得尖叫。我们也是。澡堂从来没这么满过。",
        ja: "握れば歓声を上げる。われらも上げる。浴場がこんなに混んだことはない。",
      },
      weapon: {
        en: "Its cry at night cannot be endured. We leave it outside the enemy's gate and wait.",
        zh: "它在夜里的叫声谁也受不了。我们把它放在敌人城门外，然后等着。",
        ja: "夜のその鳴き声は耐えられない。われらはそれを敵の門の外に置いて、待つ。",
      },
      relic: {
        en: "The Yellow One does not blink, does not sink, and does not answer. Its temple has a small pond.",
        zh: "黄神不眨眼，不沉没，不回答。它的神庙里有个小池塘。",
        ja: "黄色きお方は、まばたきせず、沈まず、答えない。その神殿には小さな池がある。",
      },
    },
    more: {
      toy: [
        {
          en: "The chief takes it to meetings. When the talk goes badly, the chief squeezes it. The talk no longer goes badly.",
          zh: "首领开会也带着它。谈不拢的时候，首领就捏一下。现在没有谈不拢的了。",
          ja: "長は話し合いにもそれを持っていく。話がこじれると、ひと握りする。もう話はこじれない。",
        },
        {
          en: "There are more of them now. No bath is over until they have all been introduced.",
          zh: "现在有好几只了。洗澡得等它们互相认识完，才算洗好。",
          ja: "数が増えた。全員の紹介が済むまで、水浴びは終わらない。",
        },
      ],
      relic: [
        {
          en: "Another Yellow One has come. It looks exactly like the first. The priests have never seen a message so clear.",
          zh: "又来了一位黄神，和第一位长得一模一样。祭司们说，从没见过这么明白的神谕。",
          ja: "もうひとり、黄色きお方が来た。最初のお方とまったく同じお姿だ。これほど明らかなお告げは見たことがない、と祭司たちは言う。",
        },
        {
          en: "We asked the Yellow One whether to plant early. It drifted a little to the left. We planted early.",
          zh: "我们问黄神要不要早点下种。它往左漂了一点。我们就早早种下了。",
          ja: "早めに種をまくべきか、黄色きお方にたずねた。少し左へ流れた。早めにまいた。",
        },
      ],
    },
    early: {
      tool: {
        en: "It floats where stones sink. We studied its belly for a year and hollowed a log to match. All canoes are now yellow.",
        zh: "石头沉的地方它浮着。我们研究了它的肚子一整年，照样子挖出了独木舟。现在独木舟全涂成黄的。",
        ja: "石なら沈む水に、これは浮く。一年かけて腹を調べ、丸木舟を彫った。舟はいま、どれも黄色い。",
      },
      toy: {
        en: "Squeeze it and it screams with joy. So do we. The river has never had so many bathers.",
        zh: "捏它一下，它就高兴得尖叫。我们也是。河里从没挤过这么多洗澡的人。",
        ja: "握れば歓声を上げる。われらも上げる。川がこれほど水浴び客で混んだことはない。",
      },
      weapon: {
        en: "Its cry at night cannot be endured. We leave it at the mouth of the enemy's cave and wait.",
        zh: "它在夜里的叫声谁也受不了。我们把它放在敌人洞口，然后等着。",
        ja: "夜に聞くあの声は、とても耐えられない。われらはあれを敵の洞穴の口に置いて、待つ。",
      },
      relic: {
        en: "The Yellow One does not blink, does not sink, and does not answer. We have dug it a small pond.",
        zh: "黄神不眨眼，不沉没，不回答。我们给它挖了个小水坑。",
        ja: "黄色きお方は、まばたきせず、沈まず、答えない。われらは小さな池を掘ってさしあげた。",
      },
    },
    again: {
      en: "{gens} generations later, a mother floated it beside a child afraid of water. The child laughed. That is all. It is a lot.",
      zh: "过了 {gens} 代人，有位母亲把它放进水里陪怕水的孩子。孩子笑了。就这一个用处，可不小。",
      ja: "{gens} 世代ののち、水を怖がる子のそばに母親がそれを浮かべた。子どもは笑った。用途はそれだけ。それが、ずいぶん大きい。",
    },
  },
  {
    id: "bulb",
    tier: 8,
    cost: 2,
    power: 2,
    affinity: ["relic"],
    name: { en: "Light Bulb", zh: "灯泡", ja: "電球" },
    desc: { en: "A small glass sun. Sun not included.", zh: "一个玻璃做的小太阳。不含太阳。", ja: "ガラスの小さな太陽。太陽は付属しません。" },
    lines: {
      tool: {
        en: "The glass star pushed the night back. The factories run two shifts and the owls have filed a complaint.",
        zh: "玻璃星把黑夜推了回去。工厂开始两班倒，猫头鹰提出了抗议。",
        ja: "ガラスの星が夜を押し戻した。工場は二交代で動き、フクロウたちが苦情を申し立てた。",
      },
      toy: {
        en: "We turn it on. We turn it off. On. Off. A whole generation has done little else.",
        zh: "开一下，关一下。开，关。整整一代人没怎么干别的。",
        ja: "つける。消す。つける。消す。ひと世代まるごと、ほかのことをほとんどしていない。",
      },
      weapon: {
        en: "Shone in the eyes at the right moment, the glass star ends an interrogation quickly.",
        zh: "在恰当的时候照着眼睛，玻璃星能让一场审讯很快结束。",
        ja: "ここぞという瞬間に目に当てれば、ガラスの星は尋問を早く終わらせる。",
      },
      relic: {
        en: "The Captive Star hangs in the great hall. Nobody knows what it eats. A committee leaves it fruit.",
        zh: "被囚禁的星星挂在大殿里。没人知道它吃什么。有个委员会负责给它上供水果。",
        ja: "囚われの星は大広間に吊るされている。何を食べるのかは誰も知らない。委員会が果物を供えている。",
      },
    },
    early: {
      tool: {
        en: "The glass star pushed the night back past the edge of camp. Nets get mended after dark. The owls have filed a complaint.",
        zh: "玻璃星把黑夜推到了营地外头。天黑以后还能补渔网，猫头鹰提出了抗议。",
        ja: "ガラスの星が夜を野営の外まで押し戻した。日が暮れても網が繕える。フクロウたちは苦情を申し立てた。",
      },
      weapon: {
        en: "Shone in a sleeping enemy's face, the glass star begins a very short and very confused battle.",
        zh: "冲着熟睡敌人的脸一亮，玻璃星就能开启一场很短、很糊涂的战斗。",
        ja: "眠る敵の顔にいきなり当てれば、短くて支離滅裂な戦が始まる。",
      },
      relic: {
        en: "The Captive Star hangs in the deepest cave. Nobody knows what it eats. An old woman leaves it berries.",
        zh: "被囚禁的星星挂在最深的山洞里。没人知道它吃什么。有位老婆婆天天给它放几颗浆果。",
        ja: "囚われの星は洞窟のいちばん奥に吊るされている。何を食べるのか、誰も知らない。ある婆さまが木の実を供えている。",
      },
    },
    again: {
      en: "{gens} generations later, someone left it burning in a window for a traveller still on the road. It says: we are here.",
      zh: "过了 {gens} 代人，有人让它在窗口亮了一夜，等还在路上的人。它不是关着的星星，是在说：家在这儿。",
      ja: "{gens} 世代ののち、まだ道の途中にいる人のために、窓辺でひと晩じゅう灯された。囚われの星ではなく、「ここだよ」の明かりだった。",
    },
  },
  {
    id: "radio",
    tier: 8,
    cost: 3,
    power: 3,
    affinity: ["tool"],
    name: { en: "Radio", zh: "收音机", ja: "ラジオ" },
    desc: { en: "Talks across the sky. The point of the entire mission, really.", zh: "隔着天空说话。说实话，整个任务就是为了它。", ja: "空を越えて話す。正直、この任務のすべてはこのためにある。" },
    lines: {
      tool: {
        en: "The box hears voices from beyond the hills, and when we speak into it the hills answer. We wonder who else is listening.",
        zh: "盒子听得见山那边的声音；我们对它说话，山那边也会回答。我们开始好奇还有谁在听。",
        ja: "箱には丘の向こうの声が聞こえる。話しかければ、丘が返事をする。ほかに誰が聞いているのだろう。",
      },
      toy: {
        en: "Each evening the whole street gathers at the box for the detective story. Crime is down. It is the detective's hour.",
        zh: "每天傍晚整条街都围着盒子听侦探故事。犯罪率下降了，因为那是侦探的播出时间。",
        ja: "毎晩、通りじゅうの人が箱のまわりに集まって探偵物語を聞く。犯罪は減った。探偵の時間だからだ。",
      },
      weapon: {
        en: "One voice now reaches every home at once. It is a very loud voice, and it has plans.",
        zh: "现在一个声音可以同时传进每一户人家。那个声音很响，而且有计划。",
        ja: "ひとつの声が、いまやすべての家に同時に届く。とても大きな声で、しかも計画がある。",
      },
      relic: {
        en: "The box hisses the true name of god, all day, on every setting. The faithful are learning to hiss it back.",
        zh: "盒子整天在每个档位上嘶嘶地念着神的真名。信徒们正在学着嘶回去。",
        ja: "箱は神の真の名を、一日中、どの目盛りでもシューシューと唱えている。信者たちはシューと返すことを学んでいる。",
      },
    },
    early: {
      toy: {
        en: "Each evening we all gather at the box, where a voice tells a long story. Nobody goes out to fight. It is not finished yet.",
        zh: "每天傍晚大家都围着盒子听一个声音讲故事。没人出门打架，因为还没讲完。",
        ja: "毎晩、皆が箱を囲み、声の語る長い話に聞き入る。けんかに出かける者はいない。話がまだ終わらないからだ。",
      },
      weapon: {
        en: "One voice now reaches every camp at once. It is a very loud voice, and it has plans.",
        zh: "现在一个声音可以同时传进每一处营地。那个声音很响，而且有计划。",
        ja: "ひとつの声が、いまやすべての野営地に同時に届く。とても大きな声で、しかも企みがある。",
      },
      relic: {
        en: "The box hisses the true name of god, day and night, however we poke it. The faithful are learning to hiss it back.",
        zh: "盒子没日没夜地嘶嘶念着神的真名，怎么拨弄都一样。信徒们正在学着嘶回去。",
        ja: "箱は昼も夜も、どこをいじっても、神の真の名をシューシューと唱える。信者たちはシューと唱和する稽古を始めた。",
      },
    },
    again: {
      en: "{gens} generations later, someone spoke into it late at night and truly waited. It is for asking who else is there.",
      zh: "过了 {gens} 代人，有人深夜对着它说了句话，头一回认认真真地等回音。它是问“还有谁在”用的。",
      ja: "{gens} 世代ののち、誰かが夜更けにそれへ語りかけ、初めてじっと返事を待った。「ほかに誰かいるか」とたずねる箱だった。",
    },
  },
  {
    id: "laser",
    tier: 9,
    cost: 2,
    power: 2,
    affinity: ["weapon", "toy"],
    name: { en: "Laser Pointer", zh: "激光笔", ja: "レーザーポインター" },
    desc: { en: "A red dot. Cats and civilizations react similarly.", zh: "一个红点。猫和文明的反应差不多。", ja: "赤い点。猫と文明の反応はよく似ている。" },
    lines: {
      tool: {
        en: "The red thread is perfectly straight. Our builders follow it, and for once the new bridge met in the middle.",
        zh: "这根红丝拉得比什么都直。工匠照着它干活，新桥头一回在正中间合了龙。",
        ja: "赤い糸は完璧にまっすぐだ。大工たちはそれに従う。新しい橋は、今回ばかりは真ん中でぴたりとつながった。",
      },
      toy: {
        en: "The red dot cannot be caught. A whole city has tried. The cats are winning.",
        zh: "红点抓不住。全城的人都试过了。目前猫领先。",
        ja: "赤い点は捕まえられない。街じゅうが試した。勝っているのは猫だ。",
      },
      weapon: {
        en: "Where the red dot rests, something bad follows, we told them. Now the dot alone is enough.",
        zh: "我们告诉他们，红点停在哪里，哪里就要倒霉。现在光有红点就够了。",
        ja: "赤い点の止まる所には災いが来る。われらはそう教えてやった。いまでは点だけで事足りる。",
      },
      relic: {
        en: "The Red Eye chooses the next king by landing on his forehead. The priest's hand is very steady.",
        zh: "红眼落在谁的额头上，谁就是下一任国王。祭司的手非常稳。",
        ja: "赤い目は、額に止まることで次の王を選ぶ。祭司の手はとても安定している。",
      },
    },
    early: {
      tool: {
        en: "The red thread is perfectly straight. We drove the fish-trap stakes along it, and for once both ends met mid-river.",
        zh: "这根红丝拉得比什么都直。照着它打鱼栅的桩子，两头头一回在河心接上了。",
        ja: "赤い糸はどこまでもまっすぐだ。それに沿って梁の杭を打つと、両岸の杭が初めて川の真ん中でつながった。",
      },
      toy: {
        en: "The red dot cannot be caught. The whole tribe has tried. The wildcats are winning.",
        zh: "红点抓不住。全部落的人都试过了。目前山猫领先。",
        ja: "赤い点は捕まえられない。部族じゅうが試した。勝っているのは山猫だ。",
      },
      weapon: {
        en: "We rest the red dot on a man's chest and simply look at him. Nothing else is needed. He leaves the valley.",
        zh: "我们把红点停在那人胸口上，一声不吭地看着他。别的什么都不用做，他自己就搬走了。",
        ja: "赤い点を相手の胸に置き、黙って見つめる。それだけでいい。相手は自分から谷を出ていく。",
      },
      relic: {
        en: "The Red Eye chooses the next chief by landing on his forehead. The shaman's hand is very steady.",
        zh: "红眼落在谁的额头上，谁就是下一任首领。老巫祝的手非常稳。",
        ja: "赤い目は、額に止まることで次の族長を選ぶ。まじない師の手は、決して震えない。",
      },
    },
    again: {
      en: "{gens} generations later, a father used it to show his daughter one particular star. It is for saying: there, that one.",
      zh: "过了 {gens} 代人，有位父亲用它给女儿指一颗星星。它就是为这句话造的：看，就是那一颗。",
      ja: "{gens} 世代ののち、父親がそれで娘にひとつの星を指し示した。「ほら、あの星だよ」と言うための光だった。",
    },
  },
  {
    id: "microwave",
    tier: 9,
    cost: 3,
    power: 2,
    affinity: ["relic"],
    name: { en: "Microwave", zh: "微波炉", ja: "電子レンジ" },
    desc: { en: "Heats lunch. Needs a socket, which is their problem.", zh: "热午饭用的。需要插座，这是他们的问题。", ja: "昼食を温める。コンセントが要るが、それは彼らの問題だ。" },
    lines: {
      tool: {
        en: "Somebody finally read the back panel. We do not have its lightning yet, but now we know lightning can live in a wall.",
        zh: "终于有人读了背面的铭牌。我们还没有它要的闪电，但知道了闪电可以养在墙里。",
        ja: "ついに誰かが裏の板を読んだ。その稲妻はまだ持っていないが、稲妻が壁の中に住めることはわかった。",
      },
      toy: {
        en: "The door opens. The door closes. The plate inside turns if you push it. Best box we ever had.",
        zh: "门能开，门能关，里面的盘子推一下会转。这是我们有过的最好的箱子。",
        ja: "扉が開く。扉が閉まる。中の皿は押せば回る。われらが持った中で最高の箱だ。",
      },
      weapon: {
        en: "Dropped from the wall, the humming box ended the siege. It is heavy, and it has corners.",
        zh: "从城墙上扔下去，嗡嗡箱结束了围城。它很沉，而且有棱角。",
        ja: "壁の上から落とされて、うなる箱は包囲を終わらせた。重く、そして角がある。",
      },
      relic: {
        en: "Offerings go into the Box of Waiting. The door is closed. Nothing happens. The waiting is the point, say the priests.",
        zh: "供品放进等待之箱，关上门。什么也没发生。祭司说，等待本身就是意义。",
        ja: "供え物は待ちの箱に入れられる。扉が閉まる。何も起こらない。待つことこそが肝心なのだ、と祭司たちは言う。",
      },
    },
    early: {
      tool: {
        en: "Nobody understands the box, so we keep dried meat in it. The door shuts and the mice stay out. Best larder in the valley.",
        zh: "盒子里的门道没人懂，我们就拿它放肉干：门一关，老鼠进不去。全山谷最好的储物间。",
        ja: "箱の仕組みは誰にもわからないので、干し肉をしまうことにした。扉を閉めればネズミは入れない。谷でいちばんの蔵だ。",
      },
      weapon: {
        en: "Rolled off the cliff, the humming box ended our quarrel with the people below. It is heavy, and it has corners.",
        zh: "从悬崖上推下去，嗡嗡箱了结了我们和崖下人家的纠纷。它很沉，而且有棱角。",
        ja: "崖の上から落とせば、うなる箱は下の連中とのいさかいを終わらせる。重いうえに、角がある。",
      },
      relic: {
        en: "Offerings go into the Box of Waiting. The door is closed. Nothing happens. The waiting is the point, say the elders.",
        zh: "供品放进等待之箱，关上门。什么也没发生。长老说，等待本身就是意义。",
        ja: "供え物は待ちの箱に納め、扉を閉じる。何も起こらない。待つことこそが肝心なのだ、と長老は言う。",
      },
    },
    again: {
      en: "{gens} generations later, someone got home very late and had a hot supper in two minutes. It is for those who miss dinner.",
      zh: "过了 {gens} 代人，有人半夜才到家，两分钟就吃上了一碗热饭。它是留给没赶上饭点的人的。",
      ja: "{gens} 世代ののち、夜更けに帰った人が、二分で温かい飯にありついた。夕食に間に合わなかった人のための箱だった。",
    },
  },
  {
    id: "smartphone",
    tier: 9,
    cost: 3,
    power: 3,
    affinity: ["relic", "weapon"],
    name: { en: "Smartphone", zh: "智能手机", ja: "スマートフォン" },
    desc: { en: "A spare handset from the supply cupboard. 3% battery.", zh: "物资柜里的备用机。电量 3%。", ja: "備品棚にあった予備の端末。バッテリー残量 3%。" },
    lines: {
      tool: {
        en: "Pressing the slab makes light and numbers. Our counters now count very fast. Nobody knows what they are counting.",
        zh: "按一下石板，就会出现光和数字。我们的计数员现在数得飞快，虽然没人知道他们在数什么。",
        ja: "板を押すと、光と数字が出る。われらの勘定係は、いまやとても速く数える。何を数えているのかは誰も知らない。",
      },
      toy: {
        en: "The children found that the slab sings when poked. Its song is now the most famous song in the world.",
        zh: "孩子们发现戳一下石板它就会唱歌。这首歌成了世上最有名的歌。",
        ja: "子どもたちは、板をつつくと歌うことに気づいた。その歌はいま、世界でいちばん有名な歌だ。",
      },
      weapon: {
        en: "The slab is flat, heavy and very hard. It has settled many arguments, permanently.",
        zh: "这块石板又平又重又硬。它已经永久地解决了许多争端。",
        ja: "板は平たく、重く、とても硬い。多くの言い争いに、永久に決着をつけてきた。",
      },
      relic: {
        en: "The Holy Slab glowed for three days, then went dark forever. We have prayed for it to wake ever since.",
        zh: "圣板发光了三天，然后永远黑了下去。从那以后我们一直祈祷它醒来。",
        ja: "聖なる板は三日間光り、それから永遠に暗くなった。それ以来、われらは目覚めを祈り続けている。",
      },
    },
    early: {
      tool: {
        en: "Press the slab and it shines. We follow tracks by it after dark. A small red mark keeps appearing, as if it is worried.",
        zh: "按一下石板它就发光。夜里照着它认兽印，上头老冒出个红色的小记号，像在担心什么。",
        ja: "板を押すと光る。夜でも獣の足跡がたどれる。ときどき小さな赤いしるしが出る。何かを心配しているようだ。",
      },
      weapon: {
        en: "Brak holds the shining slab up at the next valley. They do not know what it does. Neither does Brak.",
        zh: "布拉克举着发光的石板对准隔壁山谷。那边不知道它会干什么。布拉克也不知道。",
        ja: "ブラクは光る板を隣の谷へ突きつける。向こうは何が起きるか知らない。ブラクも知らない。",
      },
      relic: {
        en: "The Holy Slab shone for three nights, then slept. At full moon we carry it outside, in case that is what it eats.",
        zh: "圣板亮了三个晚上就睡了。月圆的时候我们把它抱到外头晒一晒，万一它吃这个呢。",
        ja: "聖なる板は三晩光って、眠りについた。満月の夜には外へお連れする。月の光が食事かもしれないからだ。",
      },
    },
    again: {
      en: "{gens} generations later, they knew: it was for hearing one faraway voice. It had long gone dark. Someone still listened.",
      zh: "过了 {gens} 代人，他们懂了：它是用来听远方某个人说话的。早就不亮了，还是有人贴在耳边听了听。",
      ja: "{gens} 世代ののち、わかった。遠くの、たったひとりの声を聞く板だった。光はとうに失せたが、耳に当ててみる者がいた。",
    },
  },
  {
    id: "selfie",
    tier: 9,
    cost: 1,
    power: 1,
    affinity: ["weapon", "toy"],
    name: { en: "Selfie Stick", zh: "自拍杆", ja: "自撮り棒" },
    desc: { en: "A stick for holding things further away. Peak civilization.", zh: "一根把东西举远一点的棍子。文明的巅峰。", ja: "物をもっと遠くに持つための棒。文明の頂点。" },
    lines: {
      tool: {
        en: "The reaching stick picks fruit from the high branch and pokes the fire from a safe distance. Modest. Useful.",
        zh: "伸长棍能够到高枝上的果子，也能站远点捅火。朴素，有用。",
        ja: "伸び棒は高い枝の実を取り、安全な距離から火をつつく。地味だが、役に立つ。",
      },
      toy: {
        en: "We take turns holding nothing at the end of the stick and smiling at it. Somehow it feels correct.",
        zh: "我们轮流举着棍子，对着空空的棍头微笑。不知为什么，感觉很对。",
        ja: "われらは代わる代わる、何もついていない棒の先を掲げて、それに微笑む。なぜか正しい気がする。",
      },
      weapon: {
        en: "It extends. The enemy did not expect it to extend.",
        zh: "它能伸长。敌人没想到它能伸长。",
        ja: "伸びる。敵は、まさか伸びるとは思わなかった。",
      },
      relic: {
        en: "The priest raises the Staff and the people look up at where it points, and smile, as the old carvings show.",
        zh: "祭司举起权杖，人们就朝它指的方向抬头微笑，跟古老刻画里一模一样。",
        ja: "祭司が杖を掲げると、人々はそれが指す先を見上げ、微笑む。古い彫り物にあるとおりに。",
      },
    },
    more: {
      relic: [
        {
          en: "The pilgrims bring sticks of their own now, each a little longer than the last. The sky has been pointed at from every side.",
          zh: "朝圣的人都带了自己的棍子，一根比一根长。天已经被从四面八方指了个遍。",
          ja: "巡礼の者たちは、めいめいの棒を持ってくる。前の者より少しだけ長い。空はもう、あらゆる方から指されている。",
        },
      ],
      toy: [
        {
          en: "Two sticks can hold hands. This may be most of what they are for.",
          zh: "两根棍子能手拉手。它们大概主要就是干这个用的。",
          ja: "棒が二本あれば、手をつなげる。どうやら、おもにそのための物らしい。",
        },
      ],
    },
    early: {
      weapon: {
        en: "We tie a flint to the end, and then we extend it. The man across the stream had felt quite safe.",
        zh: "棍头绑上一块燧石，再往外一抽。溪对岸那位本来觉得自己很安全。",
        ja: "先に火打ち石をくくりつけ、そこから伸ばす。小川の向こうの男は、安全だと思っていた。",
      },
      relic: {
        en: "The elder raises the Staff and the people look up at where it points, and smile, as the old cave paintings show.",
        zh: "长老举起神杖，人们就朝它指的方向抬头微笑，跟山洞里的老壁画一模一样。",
        ja: "長老が杖を掲げると、人々はその先を見上げ、微笑む。洞窟の古い壁画にあるとおりに。",
      },
    },
    again: {
      en: "{gens} generations later, someone saw why it reaches: so whoever holds the camera can be in the picture too.",
      zh: "过了 {gens} 代人，终于有人明白：伸这么长，是让拍画的人自己也能进画里。一个都不落下。",
      ja: "{gens} 世代ののち、誰かが気づいた。長く伸びるのは、写す人も写真に入るためだ。誰ひとり欠けないように。",
    },
  },
  {
    id: "lunchbox",
    tier: 9,
    cost: 1,
    power: 1,
    affinity: ["relic"],
    name: { en: "Intern's Lunchbox", zh: "实习生的饭盒", ja: "インターンの弁当箱" },
    desc: { en: "You dropped WHAT? That was in the fridge with your name on it.", zh: "你把什么扔下去了？那是冰箱里写着你名字的那个。", ja: "何を落としたって？　それは冷蔵庫に、君の名前を書いて入れてあったやつだぞ。" },
    lines: {
      tool: {
        en: "The lid seals with a click and nothing rots inside. We have sent meat across the desert. The lid is our greatest secret.",
        zh: "盖子咔一声扣上，里面的东西就不会坏。我们把肉送过了沙漠。盖子是我们的最高机密。",
        ja: "ふたはカチッと閉まり、中の物は腐らない。われらは肉を砂漠の向こうへ送った。ふたはわれらの最大の秘密だ。",
      },
      toy: {
        en: "Click. Open. Click. Open. Also, the sandwich was shared among four hundred people. Each got a smell.",
        zh: "咔，开。咔，开。另外，那块三明治分给了四百个人，每人分到一口气味。",
        ja: "カチッ。開く。カチッ。開く。なお、サンドイッチは四百人で分けた。ひとりにつき、においがひと嗅ぎ。",
      },
      weapon: {
        en: "Whatever was in the box has sat in the sun for a century. We open it only towards the enemy.",
        zh: "盒子里的东西已经晒了一百年。我们只朝着敌人的方向打开它。",
        ja: "箱の中身は、百年のあいだ日なたに置かれていた。われらはそれを、敵に向けてしか開けない。",
      },
      relic: {
        en: "It bears a name in the language of the gods. Scholars agree it reads: PROPERTY OF INTERN. DO NOT EAT.",
        zh: "它上面有一个用神的语言写的名字。学者们一致认为写的是：实习生所有，请勿食用。",
        ja: "それには神々の言葉で名前が記されている。学者たちの読みは一致している。「インターン所有。食べるな。」",
      },
    },
    more: {
      relic: [
        {
          en: "The lid will not open for us, and we have stopped trying. It is enough to know there is lunch.",
          zh: "盖子不肯为我们打开，我们也不再试了。知道里面有午饭，就够了。",
          ja: "ふたは、われらには開かない。もう試すのはやめた。中に昼食がある。それを知っているだけでいい。",
        },
      ],
    },
    early: {
      weapon: {
        en: "Whatever was in the box has sat in the sun for many summers. We open it only towards the enemy.",
        zh: "盒子里的东西已经晒过不知多少个夏天。我们只朝着敌人的方向打开它。",
        ja: "箱の中身は、幾度もの夏を日なたで過ごした。われらはそれを、敵に向けてしか開けない。",
      },
      relic: {
        en: "It bears marks in the writing of the gods. The elders agree on what they say: PROPERTY OF INTERN. DO NOT EAT.",
        zh: "它上面有神写下的记号。长老们一致认定，写的是：实习生所有，请勿食用。",
        ja: "それには神々の記号が刻まれている。長老たちの読みは一致している。「インターン所有。食べるな。」",
      },
    },
    again: {
      en: "{gens} generations later, they understood: it was someone's lunch. Someone came a very long way and packed something to eat.",
      zh: "过了 {gens} 代人，他们明白了：这只是谁的午饭。有人出了趟很远很远的门，给自己装了点吃的。",
      ja: "{gens} 世代ののち、わかった。これはただ、誰かの弁当だったのだ。はるばる来るその人が、食べるものを詰めてきた。",
    },
  },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
