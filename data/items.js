// 物品（GDD §4.4），共 24 件。tier / 能量 / 强度 / 亲和照搬 GDD 的清单。
// 这个文件由 AI 生成：desc 是投放仓里的说明，lines 是每种解读下的编年史文案（原始人口吻）。
// 全部是 AI 草稿，待作者挑选改写。extra：某种解读下的专属额外效果（可选），会叠加在基础效果上。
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
        ja: "ウグは、天のつるで走っている隣人を転ばせられると気づいた。隣人たちはいま、ウグのそばではゆっくり歩く。",
      },
      relic: {
        en: "We cannot find where the sky-vine begins. The elders say the other end is tied to the sky.",
        zh: "我们找不到天藤的起点。长老说它的另一头系在天上。",
        ja: "天のつるがどこから始まるのか、見つけられない。長老たちは、もう一方の端は空に結ばれていると言う。",
      },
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
        ja: "曲がりトゲは、われらが座っているあいだに川から魚を引き上げる。座ることは、いまや仕事と呼ばれている。",
      },
      toy: {
        en: "The children hang the bent thorn from their ears. The elders are upset. So it spreads.",
        zh: "孩子们把弯刺挂在耳朵上。长老很不高兴，所以这事传开了。",
        ja: "子どもたちは曲がりトゲを耳にぶら下げる。長老たちは怒っている。だから流行る。",
      },
      weapon: {
        en: "The bent thorn goes in easily and comes out badly. The river tribe learned this first.",
        zh: "弯刺进去容易，出来难看。河边的部落最先领教了这一点。",
        ja: "曲がりトゲは、入るのはたやすく、抜くのはひどい。川の部族がまずそれを学んだ。",
      },
      relic: {
        en: "The Thorn of the Sky catches no fish for those who doubt. So far it has caught no fish at all.",
        zh: "天刺不为怀疑者钓鱼。到目前为止，它一条鱼也没钓上来。",
        ja: "天のトゲは、疑う者には魚を釣らせない。いまのところ、一匹も釣れていない。",
      },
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
        ja: "丸石は転がり、重い物も一緒に転がる。われらは担ぐのを減らし、考えるのを増やした。",
      },
      toy: {
        en: "Every festival now ends with a race: who can chase the round stone furthest downhill.",
        zh: "每个节日都以一场比赛收尾：看谁追着圆石滚下山最远。",
        ja: "どの祭りも、いまでは競走で終わる。丸石を追って、誰がいちばん遠くまで坂を下れるか。",
      },
      weapon: {
        en: "We found the round stone flattens enemies when released from high places. Diplomacy has improved.",
        zh: "我们发现从高处放下圆石能把敌人压扁。外交关系明显改善。",
        ja: "丸石は、高い所から放すと敵を平らにするとわかった。外交は改善した。",
      },
      relic: {
        en: "The Sky-Wheel rolled into the river. We now worship the river.",
        zh: "天轮滚进了河里。我们现在崇拜那条河。",
        ja: "天の輪は川へ転がり落ちた。われらはいま、川を崇めている。",
      },
    },
  },
  {
    id: "bronze",
    tier: 3,
    cost: 2,
    power: 2,
    affinity: ["weapon"],
    name: { en: "Bronze Ingot", zh: "青铜锭", ja: "青銅の塊" },
    desc: { en: "A bar of metal that becomes whatever you hit it into.", zh: "一块金属，敲成什么样就是什么样。", ja: "叩いた形のとおりの物になる、金属の棒。" },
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
        ja: "太陽石は刃がつく。谷の意見はいまやひとつになった。われらの意見だ。",
      },
      relic: {
        en: "The sun-stone sits on the high altar. Too holy to melt, say the priests, eyeing it.",
        zh: "太阳石供在高坛上。祭司们一边盯着它一边说，它太神圣了，不能熔。",
        ja: "太陽石は高い祭壇に置かれている。溶かすには神聖すぎる、と祭司たちは言う。それを見つめながら。",
      },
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
        ja: "歌う葦は、何かを感じさせる音を出す。われらは踊る。畑のことを、しばし忘れるまで。",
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
        ja: "しるしは言葉を留めておく。夕食のあとで言い換えることはできない。借りは消えなくなった。詩もだ。",
      },
      toy: {
        en: "We arrange the marks into rude shapes. Then ruder ones. Literature has begun.",
        zh: "我们把记号拼成不雅的图案，然后拼更不雅的。文学诞生了。",
        ja: "われらはしるしを並べて下品な形を作る。それから、もっと下品な形を。文学が始まった。",
      },
      weapon: {
        en: "He who reads the marks says the marks say he is in charge. Nobody else can check.",
        zh: "认得记号的人说，记号上写着由他说了算。别人没法核对。",
        ja: "しるしを読める者が、しるしには自分が長だと書いてあると言う。ほかの誰にも確かめられない。",
      },
      relic: {
        en: "The Sacred Marks may not be spoken, read, or understood. We are extremely good at the third one.",
        zh: "圣符不可念，不可读，不可懂。第三条我们做得特别好。",
        ja: "聖なるしるしは、口にしても、読んでも、理解してもならない。三つ目は、われらの大の得意だ。",
      },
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
        ja: "長い目は、さまよう光が世界であることを見せてくれた。そのひとつの隣に、何かが停まっているようだ。",
      },
      toy: {
        en: "The long eye is mostly used on the neighbours' windows. The neighbours have bought curtains. Trade is up.",
        zh: "长眼睛主要用来看邻居的窗户。邻居们都买了窗帘，生意兴隆。",
        ja: "長い目は、もっぱら隣家の窓に向けられている。隣人たちはカーテンを買った。商いは上向きだ。",
      },
      weapon: {
        en: "From the tower, the long eye sees armies three days off. Nobody surprises us now. We surprise them.",
        zh: "站在塔上，长眼睛能看见三天路程外的军队。再没人偷袭得了我们。现在是我们偷袭别人。",
        ja: "塔の上から、長い目は三日先の軍勢を見つける。もう誰もわれらの不意を突けない。突くのはわれらだ。",
      },
      relic: {
        en: "Through the Eye of Heaven the priests have seen the face of god. It is round, grey, and has craters.",
        zh: "祭司们透过天眼看见了神的脸。圆的，灰的，上面有坑。",
        ja: "祭司たちは天の目を通して神の顔を見た。丸く、灰色で、くぼみがある。",
      },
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
        ja: "一万枚の紙が、隣国は子どもを食べると言っている。隣国にも印刷機がある。この戦争で勝っているのは紙だ。",
      },
      relic: {
        en: "The Machine printed one holy page. Then we stopped it forever, in case the second page disagreed.",
        zh: "机器印出一页圣典后，我们就把它永远停掉了，免得第二页说的不一样。",
        ja: "機械は聖なる一枚を刷った。そこでわれらは永遠に止めた。二枚目が違うことを言うといけないから。",
      },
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
        ja: "小さな鳥が箱から飛び出して叫ぶ。毎時、叫ばれるために人だかりができる。",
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
        ja: "握ると、喜びの叫びを上げる。われらもだ。浴場がこんなに混んだことはない。",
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
        ja: "箱は丘の向こうの声を聞く。こちらが話しかければ、丘が答える。ほかに誰が聞いているのだろう。",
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
        zh: "红线笔直得毫无偏差。工匠们跟着它干活，新桥头一回在正中间合拢了。",
        ja: "赤い糸は完璧にまっすぐだ。大工たちはそれに従う。新しい橋は、今回ばかりは真ん中で出会った。",
      },
      toy: {
        en: "The red dot cannot be caught. A whole city has tried. The cats are winning.",
        zh: "红点抓不住。全城的人都试过了。目前猫领先。",
        ja: "赤い点は捕まえられない。街じゅうが試した。勝っているのは猫だ。",
      },
      weapon: {
        en: "Where the red dot rests, something bad follows, we told them. Now the dot alone is enough.",
        zh: "我们告诉他们，红点停在哪里，哪里就要倒霉。现在光有红点就够了。",
        ja: "赤い点が止まった所には悪いことが起きる、とわれらは彼らに言った。いまでは点だけで十分だ。",
      },
      relic: {
        en: "The Red Eye chooses the next king by landing on his forehead. The priest's hand is very steady.",
        zh: "红眼落在谁的额头上，谁就是下一任国王。祭司的手非常稳。",
        ja: "赤い目は、額に止まることで次の王を選ぶ。祭司の手はとても安定している。",
      },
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
        ja: "伸び棒は高い枝の実を取り、安全な距離から火をつつく。控えめ。役に立つ。",
      },
      toy: {
        en: "We take turns holding nothing at the end of the stick and smiling at it. Somehow it feels correct.",
        zh: "我们轮流举着棍子，对着空空的棍头微笑。不知为什么，感觉很对。",
        ja: "われらは代わる代わる、何もついていない棒の先を掲げて、それに微笑む。なぜか正しい気がする。",
      },
      weapon: {
        en: "It extends. The enemy did not expect it to extend.",
        zh: "它能伸长。敌人没想到它能伸长。",
        ja: "それは伸びる。敵は伸びるとは思っていなかった。",
      },
      relic: {
        en: "The priest raises the Staff and the people look up at where it points, and smile, as the old carvings show.",
        zh: "祭司举起权杖，人们就朝它指的方向抬头微笑，跟古老刻画里一模一样。",
        ja: "祭司が杖を掲げると、人々はそれが指す先を見上げ、微笑む。古い彫り物にあるとおりに。",
      },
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
  },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
