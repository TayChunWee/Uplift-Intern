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
    name: { en: "Rope", zh: "绳子" },
    desc: { en: "A long thing for tying other things. Entry-level uplift.", zh: "一条用来绑东西的长东西。入门级援助。" },
    lines: {
      tool: {
        en: "The sky-vine ties what our hands cannot hold. We now own more things than we can carry, and carry them anyway.",
        zh: "天藤能绑住手拿不下的东西。我们拥有的东西比背得动的多了，但还是都背着。",
      },
      toy: {
        en: "Two children pulled the sky-vine from each end. Now the whole tribe pulls. Nobody remembers why.",
        zh: "两个孩子各拉天藤的一头。现在全部落都在拉，没人记得为什么。",
      },
      weapon: {
        en: "Ugg found that the sky-vine trips a running neighbour. Neighbours now walk slowly near Ugg.",
        zh: "乌格发现天藤能绊倒奔跑的邻居。如今邻居们路过乌格都走得很慢。",
      },
      relic: {
        en: "We cannot find where the sky-vine begins. The elders say the other end is tied to the sky.",
        zh: "我们找不到天藤的起点。长老说它的另一头系在天上。",
      },
    },
  },
  {
    id: "ember",
    tier: 1,
    cost: 1,
    power: 2,
    affinity: ["tool", "relic"],
    name: { en: "Ember", zh: "火种" },
    desc: { en: "Portable fire. Hard to misunderstand, one would think.", zh: "便携火源。按理说很难被误解。" },
    lines: {
      tool: {
        en: "A burning seed fell from the sky. We learned to carry fire from cave to cave. Nights are shorter now.",
        zh: "一颗燃烧的种子从天上落下。我们学会了把火从一个山洞带到另一个山洞。夜晚变短了。",
      },
      toy: {
        en: "The children pass the sky-ember around, daring each other to hold it longest. Few eyebrows remain.",
        zh: "孩子们轮流传递天火，比谁拿得最久。部落里没剩几根眉毛了。",
      },
      weapon: {
        en: "Brak waved the sky-ember at the next valley. The next valley ran. Brak has not put it down since.",
        zh: "布拉克举着天火冲向隔壁山谷。隔壁山谷的人跑了。从此布拉克再也没放下过它。",
      },
      relic: {
        en: "The sky-ember sleeps in a ring of stones. Whoever lets it die is not invited to dinner.",
        zh: "天火被供奉在石圈里。谁让它熄灭，谁就没饭吃。",
      },
    },
  },
  {
    id: "pot",
    tier: 1,
    cost: 1,
    power: 1,
    affinity: ["tool"],
    name: { en: "Clay Pot", zh: "陶罐" },
    desc: { en: "Holds things. Soup, mostly.", zh: "能装东西。主要是汤。" },
    lines: {
      tool: {
        en: "The hollow stone holds water without leaking. We invented soup the same afternoon.",
        zh: "空心石头装水不漏。当天下午我们就发明了汤。",
      },
      toy: {
        en: "Hit the hollow stone and it sings. We have a drummer now. We did not ask for one.",
        zh: "敲一下空心石头它就唱歌。我们现在有鼓手了，虽然没人要过。",
      },
      weapon: {
        en: "The hollow stone fits a head exactly. Some wear it to war; some throw it.",
        zh: "空心石头正好套住一个脑袋。有人戴着它打仗，有人拿它砸人。",
      },
      relic: {
        en: "Nobody may look inside the Sky-Pot. Everyone has looked. It is empty. We do not speak of it.",
        zh: "谁也不许往天罐里看。大家都看过了，里面是空的。我们对此闭口不提。",
      },
    },
  },
  {
    id: "fishhook",
    tier: 1,
    cost: 1,
    power: 1,
    affinity: ["tool", "weapon"],
    name: { en: "Fishhook", zh: "鱼钩" },
    desc: { en: "Small, sharp, patient.", zh: "小，尖，有耐心。" },
    lines: {
      tool: {
        en: "The bent thorn pulls fish out of the river while we sit. Sitting is now called working.",
        zh: "弯刺能在我们坐着的时候把鱼从河里拉上来。从此坐着也算干活。",
      },
      toy: {
        en: "The children hang the bent thorn from their ears. The elders are upset. So it spreads.",
        zh: "孩子们把弯刺挂在耳朵上。长老很不高兴，所以这事传开了。",
      },
      weapon: {
        en: "The bent thorn goes in easily and comes out badly. The river tribe learned this first.",
        zh: "弯刺进去容易，出来难看。河边的部落最先领教了这一点。",
      },
      relic: {
        en: "The Thorn of the Sky catches no fish for those who doubt. So far it has caught no fish at all.",
        zh: "天刺不为怀疑者钓鱼。到目前为止，它一条鱼也没钓上来。",
      },
    },
  },
  {
    id: "seeds",
    tier: 2,
    cost: 1,
    power: 2,
    affinity: ["tool"],
    name: { en: "Seed Pouch", zh: "种子袋" },
    desc: { en: "A pouch of polite, fast-growing grain.", zh: "一袋很听话、长得很快的谷物。" },
    lines: {
      tool: {
        en: "We buried the sky-pebbles and food came up in rows. We stopped following the herds. The herds seem relieved.",
        zh: "我们把天石子埋下去，食物成排地长出来。我们不再追着兽群跑了，兽群似乎松了口气。",
      },
      toy: {
        en: "The sky-pebbles rattle in their pouch. We shake it at feasts. Nobody has thought to plant one.",
        zh: "天石子在袋子里哗啦响。宴会上我们摇它助兴，没人想过种一颗。",
      },
      weapon: {
        en: "Whoever holds the pouch decides who eats. Thrown hard, the pebbles also sting, but less.",
        zh: "谁拿着袋子，谁决定谁有饭吃。用力扔出去石子也打人，但没那么疼。",
      },
      relic: {
        en: "We ate the gift of the sky in one sacred meal. It was delicious. We pray for a second pouch.",
        zh: "我们在一顿神圣的饭里把天赐吃光了。很好吃。我们祈祷再来一袋。",
      },
    },
  },
  {
    id: "wheel",
    tier: 2,
    cost: 2,
    power: 2,
    affinity: ["tool", "toy"],
    name: { en: "Wheel", zh: "轮子" },
    desc: { en: "Round. Rolls. Revolutionary.", zh: "圆的，会滚，划时代。" },
    lines: {
      tool: {
        en: "The round stone rolls, and heavy things roll with it. We carry less and think more.",
        zh: "圆石会滚，重物也跟着滚。我们扛得少了，想得多了。",
      },
      toy: {
        en: "Every festival now ends with a race: who can chase the round stone furthest downhill.",
        zh: "每个节日都以一场比赛收尾：看谁追着圆石滚下山最远。",
      },
      weapon: {
        en: "We found the round stone flattens enemies when released from high places. Diplomacy has improved.",
        zh: "我们发现从高处放下圆石能把敌人压扁。外交关系明显改善。",
      },
      relic: {
        en: "The Sky-Wheel rolled into the river. We now worship the river.",
        zh: "天轮滚进了河里。我们现在崇拜那条河。",
      },
    },
  },
  {
    id: "bronze",
    tier: 3,
    cost: 2,
    power: 2,
    affinity: ["weapon"],
    name: { en: "Bronze Ingot", zh: "青铜锭" },
    desc: { en: "A bar of metal that becomes whatever you hit it into.", zh: "一块金属，敲成什么样就是什么样。" },
    lines: {
      tool: {
        en: "The sun-stone melts and becomes whatever we pour it into: ploughs, pins, pots that do not break.",
        zh: "太阳石熔化后，倒进什么模子就变成什么：犁、别针、摔不碎的锅。",
      },
      toy: {
        en: "Polished, the sun-stone shows your own face. The chief has not left his hut in a month.",
        zh: "太阳石磨亮了能照出自己的脸。首领已经一个月没出屋了。",
      },
      weapon: {
        en: "The sun-stone holds an edge. The valley now has one opinion, and it is ours.",
        zh: "太阳石磨得出刃。现在山谷里只剩一种意见，就是我们的。",
      },
      relic: {
        en: "The sun-stone sits on the high altar. Too holy to melt, say the priests, eyeing it.",
        zh: "太阳石供在高坛上。祭司们一边盯着它一边说，它太神圣了，不能熔。",
      },
    },
  },
  {
    id: "flute",
    tier: 3,
    cost: 1,
    power: 1,
    affinity: ["toy"],
    name: { en: "Flute", zh: "笛子" },
    desc: { en: "A hollow stick with opinions.", zh: "一根有主见的空心棍子。" },
    lines: {
      tool: {
        en: "Different whistles now mean different things: wolf, rain, dinner. We have signals. Dinner is the popular one.",
        zh: "不同的哨声有了不同的意思：狼来了，下雨了，开饭了。我们有了信号。最受欢迎的是开饭。",
      },
      toy: {
        en: "The singing reed makes sounds that feel like something. We dance until the fields are, briefly, forgotten.",
        zh: "会唱歌的芦管吹出的声音让人心里有感觉。我们跳舞跳到暂时忘了地里的活。",
      },
      weapon: {
        en: "Blown wrongly, the reed is unbearable. We blow it wrongly at our enemies before every battle.",
        zh: "吹错了的时候，芦管的声音无法忍受。每次开战前我们都对着敌人吹错。",
      },
      relic: {
        en: "Only the priest may breathe into the Sky-Reed. When he does, the gods answer. They sound a lot like the reed.",
        zh: "只有祭司可以往天笛里吹气。他一吹，神就回应。神的声音听起来很像笛子。",
      },
    },
  },
  {
    id: "alphabet",
    tier: 4,
    cost: 2,
    power: 2,
    affinity: ["tool", "relic"],
    name: { en: "Alphabet Tablet", zh: "字母石板" },
    desc: { en: "Twenty-six shapes. Some assembly required.", zh: "二十六个形状。需要自行组装。" },
    lines: {
      tool: {
        en: "The marks hold words still so they cannot be changed after dinner. Debts are now permanent. So is poetry.",
        zh: "这些记号能把话定住，饭后也改不了口。债从此赖不掉了，诗也是。",
      },
      toy: {
        en: "We arrange the marks into rude shapes. Then ruder ones. Literature has begun.",
        zh: "我们把记号拼成不雅的图案，然后拼更不雅的。文学诞生了。",
      },
      weapon: {
        en: "He who reads the marks says the marks say he is in charge. Nobody else can check.",
        zh: "认得记号的人说，记号上写着由他说了算。别人没法核对。",
      },
      relic: {
        en: "The Sacred Marks may not be spoken, read, or understood. We are extremely good at the third one.",
        zh: "圣符不可念，不可读，不可懂。第三条我们做得特别好。",
      },
    },
  },
  {
    id: "abacus",
    tier: 4,
    cost: 2,
    power: 1,
    affinity: ["tool", "toy"],
    name: { en: "Abacus", zh: "算盘" },
    desc: { en: "Beads on rails. Does sums if you ask nicely.", zh: "串在杆子上的珠子。客气点问，它会帮你算数。" },
    lines: {
      tool: {
        en: "Slide the beads and the grain count comes out the same every time. The grain-keeper has resigned.",
        zh: "拨一拨珠子，粮食每次数出来都一样。管粮仓的人辞职了。",
      },
      toy: {
        en: "The beads go click. Click click. We have been clicking since the harvest. It is very calming.",
        zh: "珠子会咔嗒响。咔嗒咔嗒。从收割那天起我们一直在咔嗒，非常解压。",
      },
      weapon: {
        en: "Tax is now exact. The collector carries the bead-frame like a club, and it works like one.",
        zh: "税现在算得一分不差。收税的人像拎棍子一样拎着珠架，效果也跟棍子一样。",
      },
      relic: {
        en: "The Counting God knows how many days you have left. Each dawn the priest slides one bead across, slowly.",
        zh: "计数之神知道你还剩多少天。祭司每天清晨慢慢拨过去一颗珠子。",
      },
    },
  },
  {
    id: "compass",
    tier: 5,
    cost: 2,
    power: 2,
    affinity: ["tool"],
    name: { en: "Compass", zh: "指南针" },
    desc: { en: "Always points the same way. Stubborn, but useful.", zh: "永远指着同一个方向。固执，但有用。" },
    lines: {
      tool: {
        en: "The little fish always faces the cold. Our ships now come back, which surprised their families.",
        zh: "小鱼永远朝着冷的那边。我们的船现在回得来了，家属们很意外。",
      },
      toy: {
        en: "Spin it, and whoever it points at must sing. It always points at the same poor man.",
        zh: "转一下，它指着谁谁就得唱歌。它每次都指着同一个倒霉的人。",
      },
      weapon: {
        en: "With the little fish our fleet finds every coast. Every coast has noticed.",
        zh: "有了小鱼，我们的舰队找得到每一条海岸。每一条海岸也都注意到了。",
      },
      relic: {
        en: "The needle points to where the gods live. Three expeditions have gone to ask. It is very cold there.",
        zh: "针指着神住的地方。已经派了三支远征队去问。那边非常冷。",
      },
    },
  },
  {
    id: "telescope",
    tier: 6,
    cost: 2,
    power: 2,
    affinity: ["relic"],
    name: { en: "Telescope", zh: "望远镜" },
    desc: { en: "Makes far things near. Do not point it at this ship.", zh: "把远处的东西拉近。请勿对准本飞船。" },
    lines: {
      tool: {
        en: "The long eye shows that the wandering lights are worlds. One of them seems to have something parked beside it.",
        zh: "长眼睛让我们看清，那些游走的光点是一个个世界。其中一个旁边好像停着什么东西。",
      },
      toy: {
        en: "The long eye is mostly used on the neighbours' windows. The neighbours have bought curtains. Trade is up.",
        zh: "长眼睛主要用来看邻居的窗户。邻居们都买了窗帘，生意兴隆。",
      },
      weapon: {
        en: "From the tower, the long eye sees armies three days off. Nobody surprises us now. We surprise them.",
        zh: "站在塔上，长眼睛能看见三天路程外的军队。再没人偷袭得了我们。现在是我们偷袭别人。",
      },
      relic: {
        en: "Through the Eye of Heaven the priests have seen the face of god. It is round, grey, and has craters.",
        zh: "祭司们透过天眼看见了神的脸。圆的，灰的，上面有坑。",
      },
    },
  },
  {
    id: "press",
    tier: 6,
    cost: 3,
    power: 3,
    affinity: ["tool"],
    name: { en: "Printing Press", zh: "印刷机" },
    desc: { en: "Copies words faster than monks. The monks were not consulted.", zh: "抄书比修士快。没有征求过修士的意见。" },
    lines: {
      tool: {
        en: "One book became a thousand. Ideas now travel faster than horses, and the horses are furious.",
        zh: "一本书变成了一千本。思想现在跑得比马快，马很生气。",
      },
      toy: {
        en: "We print jokes, songs, and pictures of the duke with a pig's nose. The duke prints back.",
        zh: "我们印笑话，印歌，印长着猪鼻子的公爵。公爵也印东西回敬。",
      },
      weapon: {
        en: "Ten thousand sheets say the neighbours eat children. The neighbours have a press too. The war is going well for paper.",
        zh: "一万张纸上写着邻国吃小孩。邻国也有印刷机。这场战争里，纸是最大的赢家。",
      },
      relic: {
        en: "The Machine printed one holy page. Then we stopped it forever, in case the second page disagreed.",
        zh: "机器印出一页圣典后，我们就把它永远停掉了，免得第二页说的不一样。",
      },
    },
  },
  {
    id: "gunpowder",
    tier: 6,
    cost: 2,
    power: 3,
    affinity: ["weapon"],
    name: { en: "Gunpowder", zh: "火药" },
    desc: { en: "Black powder. Store away from civilizations.", zh: "黑色粉末。请远离文明存放。" },
    lines: {
      tool: {
        en: "The thunder-dust moves mountains out of the way of roads. Miners love it. There are also fewer miners.",
        zh: "雷尘能把挡路的山挪开。矿工们很喜欢它。矿工也变少了。",
      },
      toy: {
        en: "We pack the thunder-dust into paper and the night sky fills with flowers. Nobody sleeps. Nobody minds.",
        zh: "我们把雷尘包进纸里，夜空就开满了花。谁也睡不着，谁也不介意。",
      },
      weapon: {
        en: "Walls used to mean something. The thunder-dust has explained to the walls that they no longer do.",
        zh: "城墙曾经是有意义的。雷尘已经向城墙解释清楚：现在没有了。",
      },
      relic: {
        en: "One pinch of thunder-dust is burned each year so the gods may clear their throat. Everyone stands well back.",
        zh: "雷尘每年只烧一小撮，让神清清嗓子。所有人都站得远远的。",
      },
    },
  },
  {
    id: "clock",
    tier: 6,
    cost: 2,
    power: 2,
    affinity: ["relic", "tool"],
    name: { en: "Clock", zh: "钟表" },
    desc: { en: "Chops the day into equal pieces. Side effects: punctuality.", zh: "把一天切成相等的小块。副作用：守时。" },
    lines: {
      tool: {
        en: "The ticking box tells everyone the same hour. We can now be late, and we have invented blame.",
        zh: "嘀嗒盒子告诉所有人同一个钟点。我们现在可以迟到了，还发明了怪罪。",
      },
      toy: {
        en: "A small bird leaps out of the box and shouts. Crowds gather every hour to be shouted at.",
        zh: "一只小鸟从盒子里跳出来大叫。每到整点，人群就聚过来挨它叫。",
      },
      weapon: {
        en: "Both armies now attack at dawn, exactly. The generals call it progress.",
        zh: "两支军队现在都在黎明准点进攻。将军们管这叫进步。",
      },
      relic: {
        en: "The Heartbeat of Heaven must never stop. One family has wound it for six generations. They would like a holiday.",
        zh: "天之心跳绝不能停。一家人已经给它上了六代发条。他们想放个假。",
      },
    },
  },
  {
    id: "steam",
    tier: 7,
    cost: 3,
    power: 3,
    affinity: ["tool"],
    name: { en: "Steam Engine", zh: "蒸汽机" },
    desc: { en: "Boils water with ambition.", zh: "有野心地烧开水。" },
    lines: {
      tool: {
        en: "The iron lung pulls more than a hundred oxen and never asks for hay. The cities have turned grey and enormous.",
        zh: "铁肺拉得动一百头牛都拉不动的东西，还不吃草。城市变得又灰又大。",
      },
      toy: {
        en: "We built a small one that carries children in a circle. Adults queue for it. Nobody admits this.",
        zh: "我们造了个小号的，载着孩子转圈。大人也在排队，只是没人承认。",
      },
      weapon: {
        en: "The iron lung now sits inside a ship with guns. It arrives against the wind, which the old admirals call cheating.",
        zh: "铁肺现在装在带炮的船里。它逆着风就开过来了，老海军们说这是作弊。",
      },
      relic: {
        en: "Priests feed the Breathing Iron coal day and night. It does no work. Work would be beneath it.",
        zh: "祭司日夜给呼吸铁喂煤。它什么活也不干。干活有失它的身份。",
      },
    },
  },
  {
    id: "duck",
    tier: 7,
    cost: 1,
    power: 1,
    affinity: ["toy", "relic"],
    name: { en: "Rubber Duck", zh: "橡皮鸭" },
    desc: { en: "Yellow. Squeaks. Standard debugging equipment.", zh: "黄色，会吱吱叫。标准调试设备。" },
    lines: {
      tool: {
        en: "It floats where stones sink. Our shipwrights studied its belly for a year. The fleet is now yellow.",
        zh: "石头沉的地方它浮着。造船匠研究了它的肚子一整年。现在舰队是黄色的。",
      },
      toy: {
        en: "Squeeze it and it screams with joy. So do we. The bathhouse has never been so full.",
        zh: "捏它一下，它就高兴得尖叫。我们也是。澡堂从来没这么满过。",
      },
      weapon: {
        en: "Its cry at night cannot be endured. We leave it outside the enemy's gate and wait.",
        zh: "它在夜里的叫声谁也受不了。我们把它放在敌人城门外，然后等着。",
      },
      relic: {
        en: "The Yellow One does not blink, does not sink, and does not answer. Its temple has a small pond.",
        zh: "黄神不眨眼，不沉没，不回答。它的神庙里有个小池塘。",
      },
    },
  },
  {
    id: "bulb",
    tier: 8,
    cost: 2,
    power: 2,
    affinity: ["relic"],
    name: { en: "Light Bulb", zh: "灯泡" },
    desc: { en: "A small glass sun. Sun not included.", zh: "一个玻璃做的小太阳。不含太阳。" },
    lines: {
      tool: {
        en: "The glass star pushed the night back. The factories run two shifts and the owls have filed a complaint.",
        zh: "玻璃星把黑夜推了回去。工厂开始两班倒，猫头鹰提出了抗议。",
      },
      toy: {
        en: "We turn it on. We turn it off. On. Off. A whole generation has done little else.",
        zh: "开一下，关一下。开，关。整整一代人没怎么干别的。",
      },
      weapon: {
        en: "Shone in the eyes at the right moment, the glass star ends an interrogation quickly.",
        zh: "在恰当的时候照着眼睛，玻璃星能让一场审讯很快结束。",
      },
      relic: {
        en: "The Captive Star hangs in the great hall. Nobody knows what it eats. A committee leaves it fruit.",
        zh: "被囚禁的星星挂在大殿里。没人知道它吃什么。有个委员会负责给它上供水果。",
      },
    },
  },
  {
    id: "radio",
    tier: 8,
    cost: 3,
    power: 3,
    affinity: ["tool"],
    name: { en: "Radio", zh: "收音机" },
    desc: { en: "Talks across the sky. The point of the entire mission, really.", zh: "隔着天空说话。说实话，整个任务就是为了它。" },
    lines: {
      tool: {
        en: "The box hears voices from beyond the hills, and when we speak into it the hills answer. We wonder who else is listening.",
        zh: "盒子听得见山那边的声音；我们对它说话，山那边也会回答。我们开始好奇还有谁在听。",
      },
      toy: {
        en: "Each evening the whole street gathers at the box for the detective story. Crime is down. It is the detective's hour.",
        zh: "每天傍晚整条街都围着盒子听侦探故事。犯罪率下降了，因为那是侦探的播出时间。",
      },
      weapon: {
        en: "One voice now reaches every home at once. It is a very loud voice, and it has plans.",
        zh: "现在一个声音可以同时传进每一户人家。那个声音很响，而且有计划。",
      },
      relic: {
        en: "The box hisses the true name of god, all day, on every setting. The faithful are learning to hiss it back.",
        zh: "盒子整天在每个档位上嘶嘶地念着神的真名。信徒们正在学着嘶回去。",
      },
    },
  },
  {
    id: "laser",
    tier: 9,
    cost: 2,
    power: 2,
    affinity: ["weapon", "toy"],
    name: { en: "Laser Pointer", zh: "激光笔" },
    desc: { en: "A red dot. Cats and civilizations react similarly.", zh: "一个红点。猫和文明的反应差不多。" },
    lines: {
      tool: {
        en: "The red thread is perfectly straight. Our builders follow it, and for once the new bridge met in the middle.",
        zh: "红线笔直得毫无偏差。工匠们跟着它干活，新桥头一回在正中间合拢了。",
      },
      toy: {
        en: "The red dot cannot be caught. A whole city has tried. The cats are winning.",
        zh: "红点抓不住。全城的人都试过了。目前猫领先。",
      },
      weapon: {
        en: "Where the red dot rests, something bad follows, we told them. Now the dot alone is enough.",
        zh: "我们告诉他们，红点停在哪里，哪里就要倒霉。现在光有红点就够了。",
      },
      relic: {
        en: "The Red Eye chooses the next king by landing on his forehead. The priest's hand is very steady.",
        zh: "红眼落在谁的额头上，谁就是下一任国王。祭司的手非常稳。",
      },
    },
  },
  {
    id: "microwave",
    tier: 9,
    cost: 3,
    power: 2,
    affinity: ["relic"],
    name: { en: "Microwave", zh: "微波炉" },
    desc: { en: "Heats lunch. Needs a socket, which is their problem.", zh: "热午饭用的。需要插座，这是他们的问题。" },
    lines: {
      tool: {
        en: "Somebody finally read the back panel. We do not have its lightning yet, but now we know lightning can live in a wall.",
        zh: "终于有人读了背面的铭牌。我们还没有它要的闪电，但知道了闪电可以养在墙里。",
      },
      toy: {
        en: "The door opens. The door closes. The plate inside turns if you push it. Best box we ever had.",
        zh: "门能开，门能关，里面的盘子推一下会转。这是我们有过的最好的箱子。",
      },
      weapon: {
        en: "Dropped from the wall, the humming box ended the siege. It is heavy, and it has corners.",
        zh: "从城墙上扔下去，嗡嗡箱结束了围城。它很沉，而且有棱角。",
      },
      relic: {
        en: "Offerings go into the Box of Waiting. The door is closed. Nothing happens. The waiting is the point, say the priests.",
        zh: "供品放进等待之箱，关上门。什么也没发生。祭司说，等待本身就是意义。",
      },
    },
  },
  {
    id: "smartphone",
    tier: 9,
    cost: 3,
    power: 3,
    affinity: ["relic", "weapon"],
    name: { en: "Smartphone", zh: "智能手机" },
    desc: { en: "A spare handset from the supply cupboard. 3% battery.", zh: "物资柜里的备用机。电量 3%。" },
    lines: {
      tool: {
        en: "Pressing the slab makes light and numbers. Our counters now count very fast. Nobody knows what they are counting.",
        zh: "按一下石板，就会出现光和数字。我们的计数员现在数得飞快，虽然没人知道他们在数什么。",
      },
      toy: {
        en: "The children found that the slab sings when poked. Its song is now the most famous song in the world.",
        zh: "孩子们发现戳一下石板它就会唱歌。这首歌成了世上最有名的歌。",
      },
      weapon: {
        en: "The slab is flat, heavy and very hard. It has settled many arguments, permanently.",
        zh: "这块石板又平又重又硬。它已经永久地解决了许多争端。",
      },
      relic: {
        en: "The Holy Slab glowed for three days, then went dark forever. We have prayed for it to wake ever since.",
        zh: "圣板发光了三天，然后永远黑了下去。从那以后我们一直祈祷它醒来。",
      },
    },
  },
  {
    id: "selfie",
    tier: 9,
    cost: 1,
    power: 1,
    affinity: ["weapon", "toy"],
    name: { en: "Selfie Stick", zh: "自拍杆" },
    desc: { en: "A stick for holding things further away. Peak civilization.", zh: "一根把东西举远一点的棍子。文明的巅峰。" },
    lines: {
      tool: {
        en: "The reaching stick picks fruit from the high branch and pokes the fire from a safe distance. Modest. Useful.",
        zh: "伸长棍能够到高枝上的果子，也能站远点捅火。朴素，有用。",
      },
      toy: {
        en: "We take turns holding nothing at the end of the stick and smiling at it. Somehow it feels correct.",
        zh: "我们轮流举着棍子，对着空空的棍头微笑。不知为什么，感觉很对。",
      },
      weapon: {
        en: "It extends. The enemy did not expect it to extend.",
        zh: "它能伸长。敌人没想到它能伸长。",
      },
      relic: {
        en: "The priest raises the Staff and the people look up at where it points, and smile, as the old carvings show.",
        zh: "祭司举起权杖，人们就朝它指的方向抬头微笑，跟古老刻画里一模一样。",
      },
    },
  },
  {
    id: "lunchbox",
    tier: 9,
    cost: 1,
    power: 1,
    affinity: ["relic"],
    name: { en: "Intern's Lunchbox", zh: "实习生的饭盒" },
    desc: { en: "You dropped WHAT? That was in the fridge with your name on it.", zh: "你把什么扔下去了？那是冰箱里写着你名字的那个。" },
    lines: {
      tool: {
        en: "The lid seals with a click and nothing rots inside. We have sent meat across the desert. The lid is our greatest secret.",
        zh: "盖子咔一声扣上，里面的东西就不会坏。我们把肉送过了沙漠。盖子是我们的最高机密。",
      },
      toy: {
        en: "Click. Open. Click. Open. Also, the sandwich was shared among four hundred people. Each got a smell.",
        zh: "咔，开。咔，开。另外，那块三明治分给了四百个人，每人分到一口气味。",
      },
      weapon: {
        en: "Whatever was in the box has sat in the sun for a century. We open it only towards the enemy.",
        zh: "盒子里的东西已经晒了一百年。我们只朝着敌人的方向打开它。",
      },
      relic: {
        en: "It bears a name in the language of the gods. Scholars agree it reads: PROPERTY OF INTERN. DO NOT EAT.",
        zh: "它上面有一个用神的语言写的名字。学者们一致认为写的是：实习生所有，请勿食用。",
      },
    },
  },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
