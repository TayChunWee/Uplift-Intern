<p align="center">
  <img src="itch/banner-960.png" alt="Uplift Intern：绿色小星球上一座热闹的工业时代城镇" width="960">
</p>

<h1 align="center">银河援助局实习生 / Uplift Intern</h1>

<p align="center">
  把礼物投到一颗小星球上，看那里的人把每一件都理解错。
</p>

<p align="center">
  <a href="https://itch.io/jam/honest-ai-jam/results"><img src="https://img.shields.io/badge/Honest%20AI%20Jam-3rd%20place%20overall-ffd166?style=for-the-badge" alt="Honest AI Jam：总分第三名"></a>
</p>

<p align="center">
  <a href="https://itch.io/jam/honest-ai-jam/results">Honest AI Jam</a> <b>总分第三名</b>，共 74 件参赛作品。
</p>

<p align="center">
  <a href="https://taychunwee.itch.io/uplift-intern"><b>在 itch.io 上用浏览器玩</b></a>
  &nbsp;·&nbsp;
  <a href="https://itch.io/jam/honest-ai-jam/rate/5581483">Honest AI Jam 参赛页</a>
  &nbsp;·&nbsp;
  <a href="README.md">English</a>
</p>

---

你是银河援助局新来的实习生。飞船下面是一颗还在石器时代的小星球，你的任务是把那里的人一路带上去，直到他们能回应我们的信号。投放仓里装满了有用的礼物：绳子、火种、指南针、蒸汽机、橡皮鸭。拖一件到星球上，放在村子旁边，松手。过一会儿，村民会自己决定这是什么东西。

他们会理解错的。这很正常。大概吧。

<p align="center">
  <img src="itch/drop.gif" alt="一个指南针落在村子旁边，村民认定它是神物" width="640">
</p>

这是 [Honest AI Jam](https://itch.io/jam/honest-ai-jam) 的参赛作品（主题：*We Come in Peace (Probably)*）。这个比赛要求用 AI 做游戏，然后如实说明是怎么做的。这个仓库就是完整的记录：游戏本体、设计文档，以及一份"谁做了什么"的日志，AI 出过的错也在里面。

## 比赛结果

《银河援助局实习生》在 [Honest AI Jam](https://itch.io/jam/honest-ai-jam)（2026 年 12 月）的 **74 件参赛作品里拿到总分第三名**。作品由其他参赛者按四项打分。

| 评分项 | 名次 | 得分 |
|---|---|---|
| **总分（Overall）** | **第 3** | 4.40 |
| 主题（Theme） | 第 2 | 4.60 |
| 诚实（Honesty） | 第 4 | 4.60 |
| 方向（Direction） | 第 4 | 4.20 |
| 好玩（Fun） | 第 6 | 4.20 |

以上排名来自 5 份评分。出处：[结果页](https://itch.io/jam/honest-ai-jam/results)和[参赛页](https://itch.io/jam/honest-ai-jam/rate/5581483)。

## 游戏

- **每件礼物都会被认错。** 同一件东西，落到不同的人手里，可能成了工具、玩具、武器或者神物。没有两个村子是完全一样的。
- **一切都是实时的。** 不暂停，时间就一直走。礼物落地的那一刻就定了性，收不回来。
- **三种情绪不能进红区。** 满足、信仰、好斗。任何一项在危机区里待满一分钟，任务就结束了。
- **礼物要分着给。** 总惯着一个村，别的村会发现。
- **神迹用来救急。** 降雨、丰收、日食、一道打得很准的闪电。都要花能量。
- **投放仓里没有的，自己造。** 从星球上采集植物、动物、矿物样本，用来解锁新物品。
- **24 件礼物、7 种组合、14 个结局。** 从石器时代打到无线电，一局大约十分钟。每一局都有种子，可以重玩同一局。

<table>
  <tr>
    <td><img src="itch/screenshot-3-town.png" alt="拉近看星球上的一座城镇"></td>
    <td><img src="itch/screenshot-1-misread.png" alt="一件礼物刚被村子认错"></td>
  </tr>
  <tr>
    <td><img src="itch/screenshot-7-story.png" alt="开场短片里的一帧"></td>
    <td><img src="itch/screenshot-5-review.png" alt="一局结束时银河议会的评估表"></td>
  </tr>
</table>

### 操作

| 操作 | 作用 |
|---|---|
| 从投放仓拖出一件物品，在星球上松手 | 投放 |
| 拖动星球 | 朝任意方向旋转 |
| 鼠标滚轮 | 以鼠标指着的地方为中心缩放 |
| 点村名 | 星球转到那个村 |
| 方向键或 `W` `A` `S` `D` | 转动星球，手里拿着东西时也行 |
| `+` / `-` | 拉近 / 拉远 |
| 右键或 `Esc` | 放下手里的东西 |
| `空格` | 暂停 / 继续 |
| `1` / `2` | 正常速度 / 两倍速 |
| 鼠标停在投放仓里的任何东西上 | 看详情 |
| Tab 走到投放仓，方向键挑一件礼物或工具，回车拿起来；再按 Tab 选地方（哪个村；采集是选哪棵树、哪只动物、哪块石头），回车 | 不用鼠标也能玩完一局 |

需要桌面浏览器，用鼠标或只用键盘都行。有英文、简体中文和日文，语言和音量在"设置"里。

## 在本地运行

不用安装，也不用构建。只需要 Python 3 来跑一个很小的本地服务器。

```sh
git clone https://github.com/TayChunWee/Uplift-Intern.git
cd Uplift-Intern
python tools/serve.py
```

然后打开 <http://127.0.0.1:8123/>。Windows 上也可以直接双击 `play.bat`。地址后面加 `?debug=1`（或者双击 `play-debug.bat`）会多出一个调试面板，可以指定种子、自动对局。

请用 `tools/serve.py`，不要用 `python -m http.server`：前者会告诉浏览器不要缓存，不会玩到旧文件。

## 怎么搭起来的

纯 HTML、CSS 和 JavaScript（ES Modules）。没有引擎，没有框架，没有第三方库，没有打包工具。大约一万五千行。

- **手写的 WebGL 渲染器。** 星球是真 3D。所有模型（村民、动物、树、石头、建筑、24 件物品）都是代码生成的低多边形，没有模型文件，也没有贴图。
- **可以复现的引擎。** 模拟按固定步长推进，所有随机数都来自存在游戏状态里的同一个带种子的生成器，所以同一个种子加上同样时刻的同样操作，能把一局原样重放。引擎不碰页面，平衡就是这么测的：让机器人用几百个种子各打一局，比较不同打法。
- **画面不做任何决定。** 星球这一层只读游戏状态。你看到的，是引擎已经算完的结果的一场演出。
- **全程三种语言。** 每一条内容都写成 `{ en, zh, ja }`。
- **文件丢了也有声音。** 大部分音效是短录音，但每一个都有一份用 WebAudio 合成的替身；音乐放不出来时退回一段合成的铺底。

```
index.html, style.css   入口和全部样式
src/                    引擎：状态、结算、解读、带种子的随机数、自动对局的机器人
src/ui/                 界面：主循环、数值条、投放仓、手机、开场短片、制作名单、声音
src/ui/planet/          WebGL 渲染器、代码生成的模型、村民的行为
data/                   内容：物品、解读、组合、结局、时代、制作名单
locales/                界面文字：英文、中文、日文
assets/                 仅有的媒体文件：开场短片和旁白、7 首配乐、19 个音效
tools/                  本地服务器、自动测试、itch.io 打包、音频和视频的处理脚本
itch/                   itch.io 页面上的全部素材，以及截取它们的脚本
```

## 谁做了什么

这是 Honest AI Jam 的参赛作品，所以直接说清楚。作者是 **ovob**；AI 是 **Claude**（Anthropic），通过 Claude Code 使用。

| 部分 | 谁做的 | 说明 |
|---|---|---|
| 方向、设计决定、试玩 | ovob | 定设计，玩每一版，指出哪里不对，决定改什么、砍什么 |
| 代码 | Claude | 全部。作者没有写过、也没有改过一行代码 |
| 3D 模型、图标、界面 | Claude | 全部写成代码。方向是作者选的，具体形状是 Claude 设计的 |
| 游戏里的文字 | Claude 起草，ovob 取舍和修改 | 英文和中文。日文是比赛之后加的：Claude 翻译，还没有请母语者看过 |
| 开场短片 | Seedance 2.0（AI 视频） | 作者否掉 Claude 用代码画的版本后要求的。提示词是 Claude 写的，参考图用的是真实的游戏截图 |
| 旁白 | Seed Audio 1.5（AI 语音） | 台词是 Claude 写的；两个声音是作者听着挑的 |
| 音乐 | 五位人类作曲者（七首曲子） | 现成的 CC0 曲子，作者听着挑的 |
| 音效 | CC0 录音，Claude 挑选 | Claude 听不到声音：它是靠文件名、测量数据和频谱图挑的。作者听过之后一批批退回去，一共六轮。另有五个声音是代码合成的 |
| itch.io 页面 | Claude 准备，ovob 审阅 | 每一张图都是真实的游戏画面 |
| 这份 README | Claude | 根据日志起草 |

有三个决定是作者做的，每一个都和 AI 一开始的答案相反。下面是作者提交给比赛的 logbook 里的原话（中文译文）：

> 1. 我把 AI 做的第一版界面整个扔掉了。Claude 照着设计文档做了一个深色的控制台面板界面。我玩了之后说，纯 UI 面板的 AI 味太重了：我想要一颗小星球，上面有居民走来走去、种地。后来我又推了一次，从侧视的 2D 小圆球改成可以旋转和缩放的真 3D 星球。
>
> 2. 在核心循环上，我否决了 AI 的意见。游戏原本是回合制：先排好要投放的东西，结束这次过境，再读报告。我请 Claude 就改成实时玩法给一个客观的意见。它推荐了一个折中方案，并且认为只剩一周时间，不建议做完全实时。我还是改成了实时，所以每件物品落地的那一刻就被认定；我还加了自己的想法：新物品要用从星球上采集的样本来解锁。
>
> 3. 我拒绝把失败变得更容易避免。Claude 的测试机器人显示，随便乱玩大约三分钟就会失败，它提议加一段保护期。我没有改：早早失败正是让玩家体验失败的好办法。我转而要求在失败时加一句语音："我的天。我说我不是故意的，你们相信吗？"，因为这就是主题里的那个"也许"。

同一份 logbook 里，AI 出错的两处：

> Claude 做的第一版"拖拽投放"并不是真的拖拽即放。把物品拖到村落上只是把它排进队列、在地上画个标记；要等你结束这个回合，东西才真的掉下来，而且要先按住鼠标一小会儿才能开始拖。我玩了之后说投放的手感很差。修法：我让它重做，拖的时候物品悬在落点上方，一松手立刻落地。
>
> 第二个例子是 Claude 自己发现的：它加了神迹和采集之后，游戏里没有任何东西能降低"信仰"。它自己的测试机器人在 60 局里有 38 局死于信仰过高。它改了在村落附近采矿的代价，并重新跑了 200 局来检查。

完整的记录都在仓库里：

| 文件 | 是什么 |
|---|---|
| [`SUBMISSION_LOGBOOK.md`](SUBMISSION_LOGBOOK.md) | 提交给比赛的五段答案（工具、代码、美术和声音、我的三个决定、AI 哪里出了错）。英文，附中文翻译 |
| [`LOGBOOK.md`](LOGBOOK.md) | 开发过程中一条条记下来的日志：AI 做了什么，作者决定了什么，AI 出了哪些错。中文。标着"草稿-待确认"的条目，作者还没有确认 |
| [`GDD.md`](GDD.md) | 设计文档。中文 |
| [`CLAUDE.md`](CLAUDE.md) | AI 干活时一直遵守的项目规则。中文 |

## 致谢

**音乐**，全部是 CC0，来自 OpenGameArt：

| 用在哪里 | 曲子 | 作者 |
|---|---|---|
| 主页面 | [Exploration Theme](https://opengameart.org/content/exploration-theme) | CleytonKauffman |
| 开场短片 | [Space Music: Out There](https://opengameart.org/content/space-music-out-there) | yd |
| 任务中，平时和危机 | [Gravity Turn](https://opengameart.org/content/gravity-turn)（两首） | vitalezzz |
| 成功的评估 | [Calm Ambient 1 (Synthwave 4k)](https://opengameart.org/content/calm-ambient-1-synthwave-4k) | cynicmusic |
| 任务中止 | [Calm Ambient 3 (Lifewave 2k)](https://opengameart.org/content/calm-ambient-3-lifewave-2k) | cynicmusic |
| 制作名单 | [Morning Sky](https://opengameart.org/content/morning-sky) | Centurion_of_war |

**音效**，全部是 CC0，来自 OpenGameArt：
Kenney 的 [Interface Sounds](https://opengameart.org/content/interface-sounds)、
[63 Digital sound effects](https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc)、
[50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects)；
rubberduck 的 [75 CC0 breaking / falling / hit sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx)；
BMacZero 的 [Metal Impact Sounds](https://opengameart.org/content/metal-impact-sounds)；
cogitollc 的 [Pop sounds](https://opengameart.org/content/pop-sounds)；
PWL 的 [Bell dings/chimes](https://opengameart.org/content/bell-dingschimes)；
Fupi 的 [Win Jingle](https://opengameart.org/content/win-jingle)；
fvcalderan 的 [Classic fanfare lick](https://opengameart.org/content/classic-fanfare-lick)；
artisticdude 的 [Swishes Sound Pack](https://opengameart.org/content/swishes-sound-pack)；
frosty ham 的 [Alert/Notification Sound](https://opengameart.org/content/alertnotification-sound)；
yd 的 [Short alarm](https://opengameart.org/content/short-alarm)。

**AI 工具：** Claude（Anthropic）负责代码、模型、文字草稿和这个仓库的维护；Seedance 2.0 生成开场短片的五段画面；Seed Audio 1.5 生成旁白。

## 现在的状态

- 参加评分的是比赛截止（2026 年 12 月 13 日 20:00 CET）之前上传的那一版，在这个仓库里是 [`jam-build`](https://github.com/TayChunWee/Uplift-Intern/tree/jam-build) 这个标签。
- 投票已在 2026 年 12 月 20 日结束。`main` 分支在比赛版本之后又有改动（村名可以点了，加了日文翻译），2026 年 12 月 22 日起 itch.io 上也是这个新版本。
- 已知的缺口：不支持触摸屏；游戏进度不会保存。

## 许可

代码还没有选定许可证，所以目前保留所有权利：欢迎阅读和运行，想复用请先问一声。音乐和音效是第三方的 CC0 作品，仍然是 CC0，出处见上面的链接。
