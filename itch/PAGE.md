# itch.io 页面材料（草稿，待作者确认）

> 2026-12-12 由 AI 准备。页面要作者自己登录 itch.io 建，AI 的浏览器里没有登录，也过不了 itch 的人机验证。
> 英文是要贴到页面上的原文，每段后面的中文是给作者看的翻译，不用贴。
> 文案和设置都是 AI 的建议，哪一条不合适直接改。

## 1. 这个文件夹里有什么

| 文件 | 用在哪里 |
|---|---|
| `uplift-intern-web.zip` | 上传的游戏本体。用 `python tools/make_itch_zip.py` 生成（不进 Git，改了游戏要重新生成） |
| `cover.png`（630×500） | Cover image，列表和 jam 作品墙上显示的封面 |
| `cover-anim.gif`（472×375，66 帧，2.9 MB） | 动图封面，itch 上用的就是它（2026-12-26 重录，修掉了转速忽快忽慢；正好转一圈，首尾相接）。`cover-anim-630.gif` 是 630×500、33 帧的另一版 |
| `banner.png`（1920×600） | Edit theme 里的 Banner，页面最上面代替标题文字。如果 itch 显示得太大，换 `banner-960.png` |
| `background.png`（1920×1080） | Edit theme 里的 Background，星空底图，设成平铺 |
| `embed-bg.png`（1280×720） | Edit theme 里的 Embed BG：点 Run game 之前游戏框里显示的画面（开局画面压暗） |
| `screenshot-1-misread.png` … `screenshot-5-review.png`、`screenshot-7-story.png` | Screenshots（2026-12-25 晚除开场故事外全部按第七轮之后的画面重拍，脚本是 `src/capture/screens.py`；itch 上放五张，顺序是 3、7、1、4、5） |
| `screenshot-6-halted.png`、`screenshot-8-title.png` | 备用：任务中止（F 级）、主页面（还是 2026-12-24 的旧画面，要用先重拍） |
| `update.html` | **更新 itch 页面和参赛作品时照着做的那一页**：每一步做什么、贴什么，文字带"复制"按钮和中文对照。由 `python itch/src/build_update.py` 从 `description.html` 和 `SUBMISSION_LOGBOOK.md` 生成，同时生成 `preview.html` |
| `drop.gif`（640×500，76 帧，约 1 MB，2026-12-26 逐格重录，带解读卡片；itch 正文图片上限 3 MB） | 动图：把指南针投到村子旁边，被当成圣物。放在正文最上面（怎么放见第 2 节） |
| `description.html` | 页面正文。在 Description 编辑框里点 `<>`（HTML 模式）整段粘贴 |
| `preview.html` | 本地预览：双击打开，看横幅、配色、正文、截图放在一起的样子。**它是仿的，不是 itch 本身** |
| `src/` | 封面、横幅、背景的源文件（HTML），想改字或构图改这里再重新截图。`src/gif-encoder.html` 是 AI 写的动图编码器，`src/capture/` 是截图和录动图用的脚本（要先开本地服务器和一个不显示窗口的 Chrome，路径按自己的机器改） |

所有截图都是真实的游戏画面（英文界面，1440×810 的窗口放大到 1920×1080；第 1、2 张和动图是种子 `MOON-23`，其余是 `PZSG-3RB4`）。封面和横幅是在真实画面上加了标题文字。

## 2. 建页面时每一栏填什么

打开 `https://itch.io/game/new`。

| 栏目 | 填什么 |
|---|---|
| Title | `Uplift Intern` |
| Project URL | `uplift-intern` |
| Short description or tagline | 见第 3 节 |
| Classification | Games |
| Kind of project | **HTML**（在浏览器里玩） |
| Release status | Released |
| Pricing | No payments（或 $0 or donate，你定） |
| Uploads | 上传 `uplift-intern-web.zip`，勾上 **This file will be played in the browser** |
| Embed options | **Embed in page** |
| Viewport dimensions | **1280 × 720** |
| Frame options | 只勾 **Fullscreen button**。Mobile friendly、Automatically start on page load、Enable scrollbars 都不勾 |
| Description | 点 `<>` 切到 HTML 模式，粘贴 `description.html` 的全部内容（2026-12-13 起动图已经写在最前面并居中，引用的是已经上传到 itch 的那张图；如果以后换了动图，要先在编辑器里上传新图，再把正文第一行里的图片地址换掉） |
| Genre | Simulation |
| Tags | `god-game`, `comedy`, `aliens`, `management`, `low-poly`, `short`, `singleplayer`, `real-time`, `funny`, `space` |
| AI generation disclosure | **Yes**，四项都勾：Graphics、Sound、Text & Dialog、Code |
| Community | Comments |
| Visibility & access | 先 **Draft**，全部弄好、自己在页面上玩过一遍之后再改成 **Public** |
| Cover image | `cover.png` |
| Screenshots | `screenshot-1` 到 `screenshot-5`，按编号顺序 |

保存之后，页面顶部的 **Metadata** 里再填：

| 栏目 | 填什么 |
|---|---|
| Platforms | HTML5 |
| Languages | English、Chinese (Simplified) |
| Inputs | Mouse、Keyboard |
| Average session | A few minutes |

为什么是 1280×720：游戏在比这更小的框里界面会挤在一起（AI 试过 960×600，面板互相重叠）。1280×720 能正常玩，但投放仓要滚动；全屏最舒服，所以要勾全屏按钮，正文里也提了一句。

## 3. 文案

### Short description or tagline

```
Drop gifts on a tiny planet. Watch its people misunderstand every single one.
```

中文意思：把礼物投到一颗小星球上，看那里的人把每一件都理解错。

### 正文（`description.html` 里是同样的内容）

**第一段**

> **You are the new intern at the Galactic Aid Bureau.** Below your ship is a small Stone Age planet. Your job is to uplift its people until they can answer our signal.
>
> The cargo bay is full of helpful gifts: rope, fire, a compass, a steam engine, a rubber duck. Drag one onto the planet, next to a village, and let go. A moment later the villagers decide what it is.
>
> They will get it wrong. That is normal. Probably.

中文：**你是银河援助局新来的实习生。**飞船下面是一颗还在石器时代的小星球。你的工作是提升那里的居民，直到他们能回应我们的信号。

投放仓里装满了有用的礼物：绳子、火种、指南针、蒸汽机、橡皮鸭。把其中一件拖到星球上的某个村落旁边，松手。片刻之后，村民会决定它是什么。

他们会理解错的。这很正常。大概吧。

（最后三句是游戏里主管开场白的原话。）

**How it plays（怎么玩）**

> - **Every gift gets misread.** The same item can end up as a tool, a toy, a weapon or a holy relic, depending on who finds it. No two villages are quite alike. Watch them closely.
> - **It all happens live.** Time keeps moving unless you pause. A gift is judged the moment it lands, and you cannot take it back.
> - **Three moods to keep out of the red.** Contentment, Faith and Aggression. Leave any one of them in the crisis zone for a minute and the mission is over.
> - **Share the gifts around.** Keep spoiling one village and the others notice. They do not take it well.
> - **Miracles for emergencies.** Rain, a bountiful harvest, an eclipse, a well-aimed bolt of lightning. They all cost energy.
> - **Build what the bay is missing.** Collect plant, animal and mineral samples from the planet to unlock new items. Try not to be seen doing it.
> - **24 gifts, 7 combos, 14 endings.** The Galactic Council grades every run. Most endings are not what the Bureau had in mind.
>
> The first mission opens with a half-minute narrated film (Space skips it). A full run, from the Stone Age to Radio, takes about ten minutes. If it all goes wrong, your supervisor will approve one rollback. Once. Every run has a seed you can replay.

中文：
- **每件礼物都会被理解错。**同一件东西可能被当成工具、玩具、武器或者圣物，要看是谁捡到的。没有两个村落是完全一样的。仔细观察他们。
- **一切都是实时发生的。**除非你暂停，时间一直在走。礼物落地的那一刻就被认定，而且收不回来。
- **三种情绪别让它们进红区。**满足、信仰、好斗。任何一项在危机区停留一分钟，任务就结束。
- **礼物要分着给。**老是偏心一个村，别的村会发现，而且不会高兴。（2026-12-13 AI 加的一条，对应偏心规则）
- **应急用的神迹。**降雨、丰收、日食、一道瞄得很准的闪电。都要消耗能量。
- **仓里缺的自己造。**从星球上采集植物、动物和矿物样本来解锁新物品。尽量别被看见。
- **24 件礼物，7 种组合，14 个结局。**银河议会给每一局打分。大多数结局都不是援助局原本想要的。

第一次任务开头有一段半分钟的带旁白的短片（按空格跳过）。完整的一局从石器时代到无线电时代，大约十分钟。如果全搞砸了，主管会批准一次回退。只有一次。每一局都有一个可以重玩的种子。

**Controls（操作）**

> - **Drag** an item from the cargo bay onto the planet and **release** to drop it
> - **Drag the planet** to spin it, **mouse wheel** to zoom in on a village
> - **Space** pause or resume, **1** normal speed, **2** double speed
> - **Hover** over anything in the cargo bay for details
>
> Made for desktop browsers with a mouse. The fullscreen button is recommended. English and 中文: language and volume are under Settings, on the title screen or in the top right corner (Esc).

中文：
- 把物品从投放仓**拖**到星球上，**松手**就投下去
- **拖动星球**可以旋转，**滚轮**放大看某个村落
- **空格**暂停或继续，**1** 正常速度，**2** 两倍速
- 鼠标**停在**投放仓里的任何东西上可以看详情

为带鼠标的桌面浏览器制作。建议用全屏按钮。有英文和中文：语言和音量在"设置"里，主页面上或游戏里右上角都能打开（Esc 键）。

**Made for the Honest AI Jam（为 Honest AI Jam 制作）**

> Theme: *We Come in Peace (Probably)*.
>
> All code, 3D art, sound effects and text drafts in this game were made with AI (Claude). I directed the design, play-tested it and made the decisions. The planet, the villagers and every sound effect are generated by code while the game runs. Two things are files instead: the short opening film (AI video from Seedance 2.0, AI narration from Seed Audio 1.5) and the music (seven CC0 tracks by human composers from OpenGameArt, which I picked by ear). The cover, banner and screenshots on this page are real in-game captures arranged by Claude. The details are in the logbook below and in the in-game credits.

中文：主题：*We Come in Peace (Probably)*。

这个游戏的全部代码、3D 美术和文案草稿都是用 AI（Claude）做的。我负责把握设计方向、试玩和做决定。星球和村民是游戏运行时由代码生成的。有三样东西是文件：开场短片（Seedance 2.0 生成的 AI 视频，Seed Audio 1.5 生成的 AI 旁白）、音乐（七首 CC0 曲子，是人写的，来自 OpenGameArt，由我亲耳挑选）和大部分音效（来自 OpenGameArt 的 CC0 短录音，由 Claude 挑选）。这个页面上的封面、横幅和截图是真实的游戏画面，由 Claude 排版。详细情况见下面的 logbook 和游戏里的制作名单。

**Logbook**

后面接的是 `SUBMISSION_LOGBOOK.md` 里你已经确认过的 5 段英文答案，一字未改（中文翻译在那个文件里）。比赛要求把 logbook 贴在游戏页面上，所以放在正文最后。

## 4. 页面主题（Edit theme）

页面保存后，在游戏页面顶部点 **Edit theme**。下面的栏目名称已经对照作者 2026-12-12 发来的截图改过。

| 栏目 | 值 | 来源 |
|---|---|---|
| BG（页面底色） | `#12102b` | 游戏里的太空底色 |
| BG 2（正文区底色） | `#1b1740` | 游戏面板的颜色 |
| Text | `#f3ead6` | 游戏里的米白色文字，略压暗一点，长文不刺眼 |
| Link | `#5fd4b8` | 游戏里的青绿色 |
| Headers（在 More options 里） | 留空，或 `#ffd166`（游戏里的黄色，想让小标题更显眼时用） | |
| Buttons（在 More options 里） | `#ff8a5c` | 游戏里的珊瑚色（"NEW RUN" 按钮的颜色） |
| BG2 Alpha | 拉到最右（不透明） | |
| Font | `Nunito` | |
| Size | Normal 或 Large 都行，正文很长，Large 会让页面更长 | |
| Header font | Default font | |
| Screenshots | Sidebar（放在正文右侧） | |
| Banner | 上传 `banner.png`，Align = Center | |
| Background | 上传 `background.png`，Repeat = Both，Align = Center，Fixed 不勾 | |
| Embed BG | 上传 `embed-bg.png`（1280×720）。**这一栏是图片不是颜色**：它是点 Run game 之前游戏框里显示的画面 | |

改完要点最下面的 **Save**。

## 5. 提交到 jam

1. 页面改成 Public，自己在页面上完整玩一遍（比赛规则要求作者本人玩过、测过）。
2. 打开 `https://itch.io/jam/honest-ai-jam`，点 Submit your project，选这个页面。
3. 表单里的 5 个问题，用 `SUBMISSION_LOGBOOK.md` 里的 5 段英文原文。

**这一轮之后，5 段答案里有一处建议补充（要你确认才改）：**

第 1 段 Tools 现在没有提到页面素材。建议在第 1 段末尾加一句：

```
The itch page (cover, banner, screenshots and the description text) was also prepared by Claude: the images are real in-game captures taken with a script it wrote, and I reviewed the text.
```

中文意思：itch 页面（封面、横幅、截图和正文）也是 Claude 准备的：图片是用它写的脚本截下来的真实游戏画面，文字我审过。（"我审过"要在你确实看过之后才成立。）

其余四段 AI 对照了 12/11 之后的改动（圆润的模型、以鼠标为中心的缩放、居民不再挤成一团、去掉 3×、加了快捷键），没有发现哪一句变得不属实。

## 6. AI 不确定、没验证的地方

- **itch 的真实页面 AI 只看过作者发来的两张 Edit theme 截图。**第 4 节已经照截图改正（原来把 Embed BG 写成了颜色，其实是图片；原来写的 Border 一栏截图里没有）。第 2 节建页面的栏目名称仍是凭 AI 对 itch 的了解写的。`preview.html` 是仿的版式。
- **压缩包只在本机试过。**AI 把它解压到一个子目录里，放进跨域的内嵌框架，用 1280×720 打开，游戏能启动、新手引导正常出现。没有在 itch 上试过。
- **正文里的每一句"我"都是替作者写的**，要作者看过、认可才算数。
- **标签和分类是 AI 选的。**
- **动图只抽帧看过。**AI 用浏览器自己的解码器读出了全部 99 帧，抽了 7 帧看内容和画质，没有看它连续播放的样子。itch 正文里的图片有没有大小上限 AI 没有核对（动图约 0.8 MB）。

## 7. itch 上还欠的更新（最后一次性做，作者 2026-12-12 决定）

> **2026-12-15：GitHub 仓库公开了**（https://github.com/TayChunWee/Uplift-Intern ）。itch 页面上还没有放源码链接：要不要放、放在哪儿由作者定；改页面文字属于"更新页面"，投票期间先不动。
>
> **2026-12-26：封面动图和正文动图重录并换上了**（作者说“新的动图在颤抖”）。封面是录制脚本没有放开镜头对准，星球每转一格就被拉回去；正文动图是实时录屏取帧不匀。重录办法：`cover_anim.py 输出目录 cover`（脚本里会自己核对每帧的角度）；`SEED=MOON-23 WANT=relic record.py compass`，再用 ffmpeg 按每秒 12.5 帧、200 色压，最后一帧停 3.5 秒（`-final_delay 350`），不用再去噪。**换动图之后要逐帧量位移，不能只抽帧看。itch 上现在不欠东西。**
>
> **2026-12-25 夜：封面、横幅、嵌入背景也换成新画面了**（作者说“也重做”）。文字和构图没变，换的是底下的真实画面；公开页面上的图和本地文件逐字节一致，其余主题设置没动。**itch 页面上现在没有旧画面了。** 页面说明的操作一栏随后也补上了键盘、右键和点村名（英中日各四条，“需要鼠标”改成鼠标或键盘都行；文字先给作者看过，作者说“放上去”）。**itch 上现在不欠东西。**重做办法：`cover_anim.py` 的 `cover` 和 `banner`（底图是 `src/base-cover.png`、`src/base-banner.png`），再跑 `stills.py` 把 `src/` 下三个网页截下来。操作经验：横幅和嵌入背景在游戏页面的 Edit theme 里，要先点 Remove image 才出现 Upload，点 Save 之前公开页面不受影响。
>
> **2026-12-25 晚：截图和动图换成新画面了。** AI 在作者的 Chrome 里换了四张截图（城镇、误解、简报、评估表；开场故事那张没变）和正文动图；公开页面上的图和本地文件逐字节一致，正文文字没有变。封面、横幅、嵌入背景随后也换了（见上一条）。重拍命令：`SEED=MOON-23 WANT=relic ITEMS=compass python screens.py 输出目录 play`；动图先 `record.py compass` 再用 ffmpeg 去噪、降到每秒 10 帧、160 色（直接用 `encode.py` 会有 3.9 MB，超过上限）。`screens.py` 的 `halted` 这次没有跑过。
>
> **2026-12-25 19:20：新包作者已传到 itch**（upload id 21906704，AI 核对：116 个文件里 115 个逐字节一致，`index.html` 只多了 itch 自己插的一行脚本）。离开页面的提醒在 itch 真实页面上试过，会弹。devlog 已发（`devlog-rounds-3-7.md`）。**上传包现在不欠东西**；截图和动图当晚已换（见上一条），页面说明的操作一栏当晚也已补上。操作经验：传配图时网页会打开系统的选文件窗口，先在页面里拦住 file 输入框的 `click`，再把它挪进表单里交文件。
>
> **2026-12-25 晚：itch 上现在欠一次上传。**（已传，见上一条。） 作者说“更新并打包”后，网页版已更新到第七轮和复核更正之后的版本（`1798193449-4c22`，对应提交 `09d73ce` 的游戏文件，116 个文件逐个核对一致），`uplift-intern-web.zip` 已重新生成（116 个文件，约 19 MB，和提交逐字节一致）。下面几条里“只在本地”“没有重新生成”的说法到此为止。**作者要做的**：在 itch 的 Edit game 页传上新的 `uplift-intern-web.zip`，勾上 "This file will be played in the browser"，保存；旧文件先别删，新版在页面上能玩了再删。传完告诉 AI 核对。
>
> **2026-12-25 傍晚：第五、六、七轮已经在 GitHub 上了**（18:19 从作者的电脑推送，不是 AI 推的）；网页版和 `uplift-intern-web.zip` 仍是第四轮那一版。复核后的更正（离开页面的提醒、性能数字）随后也推送了，作者决定。
>
> **2026-12-25 下午：第七轮（不误触、键盘焦点、只按键盘玩完一局、离开页面前先问）也只在本地。** 作者要求不推送、不发布。`uplift-intern-web.zip` 没有重新生成。以后换包时，页面说明的操作一栏如果要提键盘，写法照两份 README 的最后一行。
>
> **2026-12-25 上午：第六轮（操作、停留时间、每帧开销、形状标记）也只在本地。** 作者要求不推送、不发布。`uplift-intern-web.zip` 没有重新生成，仍然和网页版一致。以后换包时，页面说明里的操作一栏要不要补上“方向键 / WASD 转星球、+ - 缩放、右键放下”由作者定（两份 README 已经写了）。
>
> **2026-12-25 凌晨：第五轮（大窗口里界面放大、动态效果开关）只在本地。** 作者要求这一轮不发布、不推送。`uplift-intern-web.zip` 没有重新生成，还是和网页版一致的那一份，可以照下一条直接上传。
>
> **2026-12-24 夜：itch 上现在欠一次上传。** 作者说“推送并更新”后，网页版已更新到第三、四轮优化之后的版本（`1798123583-cc7e`，对应提交 `c03f2e8` 的游戏文件），`uplift-intern-web.zip` 已重新生成（111 个文件，和仓库里的游戏文件逐个一致）。**作者要做的**：在 itch 的 Edit game 页传上新的 `uplift-intern-web.zip`，勾上 "This file will be played in the browser"，保存；旧文件先别删，新版在页面上能玩了再删。传完告诉 AI 核对。截图、动图、封面里还是旧的星球，要不要按新画面重拍等作者定。
>
> **2026-12-24：第三轮优化只在本地，itch 和网页版都还没有。**（当晚网页版已更新，见上一条。） 作者要求这一轮不发布、不推送。等作者试玩认可后再做：重新生成上传包（`python tools/make_itch_zip.py`）并由作者上传；截图、动图、封面里的星球和神迹都变了样，要按新画面重拍。**线上版还带着一个会挡住玩家的问题**：窗口宽度小于 1140 像素、界面是英文时，投放仓的格子会被挤成一条线，点不了；这一轮已修，更新后就好了。
>
> **2026-12-24 02:35：新包作者已传到 itch**（upload id 21816903，AI 核对：96 个文件里 95 个逐字节一致，`index.html` 只多了 itch 自己插的一行脚本）。同一天 AI 在作者的 Chrome 里换了四张截图、正文动图、嵌入背景，在"赛后加了什么"后面补了一句，发了 devlog（`devlog-review-pass.md`）。**itch 上现在不欠东西。** 封面、横幅、开场故事那张截图没换。操作经验：itch 编辑页只有在 Chrome 露在最前面时才稳定响应；截图的增删即时生效，不用点 Save；往编辑器里写完内容要真的按一次键，隐藏字段才会同步。
>
> **2026-12-24：itch 上现在欠一次上传。**（已传，见上一条。） 赛后全面排查的修改（提交 `bb0177d`）已发布到网页版（版本 `1798041338-cf7f`，和本地逐个一致），`uplift-intern-web.zip` 已重新生成（96 个文件）。**要作者做的**：在 itch 的 Edit game 页传上新的 `uplift-intern-web.zip`，勾上 "This file will be played in the browser"，保存；旧文件先别删，新版在页面上能玩了再删。传完告诉 AI 核对。页面文字和截图这次没有改。
>
> **2026-12-22（晚）：页面说明加了中文和日文的游戏介绍**（作者指出"玩家可能看到全是英文就划走了"）。最上面、作者的 "Playtest…" 一段后面有两行引导语（中文一句、日文一句），英文的 Controls 后面是"中文介绍"和"日本語の紹介"两整段（介绍、玩法、操作），再往下才是 Honest AI Jam 和 Logbook。中日文是 AI 照英文说明写的，用词和游戏里一致；日文没有请母语者看过，日文那一段里照实写了。本地 `itch/description.html` 已同步。在编辑器里用脚本插标题时，颜色要连同 `data-redactor-span`、`data-redactor-style-cache` 两个属性一起加，不然编辑器一同步就把颜色去掉。
>
> **2026-12-22：itch 上现在不欠东西。** 作者上传了带日文的新包（upload id 21753776，AI 核对：91 个文件里 90 个逐字节一致，`index.html` 只多了 itch 自己插的一行脚本；在 itch 的页面上切到日本語正常）。AI 在作者的 Chrome 里做了三件事：页面说明原地改了两处（语言那一句加上日本語；"Theme" 一行后面加了一段名次和赛后改动），Metadata 的 Languages 加了 Japanese，发了 devlog（`itch/devlog-japanese.md`）。**线上的说明最上面有一段 "Playtest…" 是作者自己在 itch 上加的，本地 `itch/description.html` 里没有：以后改页面说明只在线上原地改，不要拿本地文件整段覆盖。** AI 的失误：加 Languages 时下拉列表没收起就去点保存，误选了 "Aymara"，保存前发现并去掉了。
>
> **2026-12-21：投票结束，itch 上现在欠一次上传。**（12/22 已传，见上一条。） 作者说"更新并打包"后，网页版已更新到"村名可以点"这一版，`uplift-intern-web.zip` 已重新生成（90 个文件，和仓库里的游戏文件逐个一致）。**作者要做的**：在 itch 的 Edit game 页把旧的 `uplift-intern-web.zip` 删掉、传上新的，勾上 "This file will be played in the browser"，保存。页面文字、截图不用动。传完告诉 AI 核对。
>
> **2026-12-15：投票期间做的改动，itch 上还没有（也不该有）**：村名可以点、点了转过去。只在 Git 里；itch、网页版、`uplift-intern-web.zip` 都还是 12/14 03:50 那一版。**投票结束（本地 12/21 04:00）之后要做：发布网页版、重新打包、作者重新上传。** 在那之前不要重新生成压缩包，免得误传。
>
> **2026-12-14 04:12：发了一篇 devlog**（文字帖，上英下中，草稿在 `devlog-final-build.md`），地址 https://taychunwee.itch.io/uplift-intern/devlog/1859359/the-final-jam-build-what-changed-since-my-first-upload 。帖子底下自动挂上的文件行作者后来摘掉了（04:29 AI 复查：帖子里没有文件栏，游戏文件没受影响）。没有上传新文件。
>
> **2026-12-14 03:52：截止前最后一次核对。** 作者贴了带排版和黄色小标题的正文、换了动图封面、截图减到 5 张，并在 03:50 上传了"村名一直显示"的压缩包。AI 核对：正文文字一致、九个小标题是黄色；itch 上 90 个游戏文件和本地压缩包（提交 `1458281`）一致；村名在 itch 上生效。**现在 itch 和本地一致，没有欠着的东西。04:00 起是投票期，不再换版本（除非是"玩不了"的 bug）。**
>
> **2026-12-14 03:30：`description.html` 加了排版（两条分隔线、八处加粗，文字没变），作者贴不贴还没定**；贴之前 itch 上是不带这些格式的同一段文字。封面作者已换成动图 `cover-anim.gif`。
>
> **2026-12-14 02:58（本地）：第三次更新作者也已经换好，AI 核对过**（正文 37 段逐段一致；itch 上的 90 个游戏文件全部下载比对，除了 itch 自己在 `index.html` 末尾加的一行脚本，都和本地压缩包一致；在 itch 页面上 19 个音效文件全部读到；jam 页的 Tools、Art、My three decisions、Where the AI got it wrong 四栏一致）。现在 itch 上和本地（提交 `a1a69bd` 的游戏文件）一致，没有欠着的东西。
>
> **2026-12-13 晚第三次更新（已完成）**：作者让 AI 挑了音效放进游戏（作者听过六轮，12/14 0 点前后全部定下来：17 种声音用 CC0 录音，`assets/sfx/`；手机消息和发现组合选回了合成的；对应提交 `a1a69bd` 的游戏文件）。游戏文件、`description.html`、`SUBMISSION_LOGBOOK.md` 都改了，上传包重新生成了。**要作者再做三件事：重新上传 `uplift-intern-web.zip`（并重新勾"在浏览器里游玩"）、重新粘贴正文、把 jam 表单的 Art 一栏换成新的**（`itch/update.html` 第 1、2、4 步）。截止是本地 12/14 04:00。
>
> **2026-12-13 20:37（本地）：第二次更新作者也已经换好，AI 核对过**（正文一致、动图居中、27 个抽查文件一致、制作名单显示 ovob）。现在 itch 上和本地（提交 `e60d366` 的游戏文件）一致，没有欠着的东西。
>
> **2026-12-13 晚第二次更新（已完成）**：作者要求把制作名单的署名改成 "ovob"、把页面最上面的动图居中。游戏文件和 `description.html` 都改了，上传包重新生成了。**要作者再做两件事：重新上传 `uplift-intern-web.zip`（并重新勾"在浏览器里游玩"），重新粘贴正文**（动图现在写在正文最前面，用的是已经传到 itch 上的那张图的地址，`<p class="text-center">` 是 itch 自己的居中写法，不用再手动插图）。
>
> **2026-12-13 20:16（本地）：作者已经照 `itch/update.html` 把 itch 页面和 jam 提交页都换成了新版，AI 用内置浏览器核对过**：正文逐字一致，抽查的 19 个游戏文件和本地一致，jam 页的四栏文字逐字一致。下面的清单都已完成。之后如果再改游戏，要重新打包、重新上传，并且只能在截止（本地 12/14 04:00）之前。
>
> **2026-12-13 晚：要换的东西都准备好了**（作者要求："帮我整理更新用的文本（游戏介绍界面和参赛作品介绍界面那五题），zip包等所有东西"）。照着 `itch/update.html` 一步步做就行：换上传包、换正文、换截图和横幅、改 jam 表单的 Tools 和 Art 两栏、最后自己在 itch 页面上玩一遍。下面的清单是之前逐条记下的欠账，内容都已经包含在这次准备的材料里；**真正换到 itch 上要作者本人登录去做，做完之前都还是"欠着"。** Tools 和 Art 两段里 12/13 新写的句子作者当时还没有确认（2026-12-14 都确认了）。

截止时间是本地 12/14 04:00，之后进入投票期，不能再换文件。

- [ ] 重新生成并替换上传包（`python tools/make_itch_zip.py`），替换后重新勾选"在浏览器里游玩"。欠着的改动：主页面和设置、顶栏底板、16 件物品模型、全部图标、手机聊天界面、入场动画、保存说明、日志和数值条的显示优化（含数值变化时跳数字）、偏心规则（规则变了，页面上"怎么玩"的说明要不要提一句由作者定）、开场故事（可以考虑截一张做页面截图）。
- [ ] 页面正文里"语言切换和声音按钮在右上角"那一句换成第 3 节里的新句子。
- [ ] 截图和动图里还是旧图标、旧顶栏，没有主页面：按最终界面重拍（脚本在 `itch/src/capture/`，现在要先调 `window.ui.start()`）。
- [ ] 封面、横幅、嵌入背景看一眼是否需要跟着换。
- [ ] **把 itch 上的 logbook 换成新文字（必须在截止前做，Honesty 是评分项）**：新文字作者已确认（2026-12-12，"就这么改，但不要写价格"），已写进 `SUBMISSION_LOGBOOK.md` 和 `itch/description.html`。还要做两件事：① 在 itch 后台把游戏页面正文换成新的 `description.html`；② 在 jam 提交页上把 Tools 和 Art 两栏改成新文字（Tools 最后一句、Art 开头两句和新加的那一段）。
- [ ] 上传包现在包含 `assets/story/` 里的视频（打包脚本已改）。五幕视频都已放进游戏（2026-12-12），最后打包时会带上。
- [ ] **旁白用了语音生成工具（2026-12-13）**：开场故事现在有 Seed Audio 1.5 生成的旁白录音，页面上"No image, music or voice generators"和"No audio files"两句又不属实了。新文字要先给作者看过（AI 已起草，等作者确认），确认后改 `SUBMISSION_LOGBOOK.md`、`itch/description.html`、`itch/preview.html`，最后和上传包一起换到 itch 页面和 jam 表单里。上传包现在也包含 `.mp3`（打包脚本已改）。
- [ ] 开场故事改成了连着放的一段（2026-12-13 改短后约 30 秒，铺满整个画面），页面文字或截图里如果提到"五幕""翻页"要对一下。
- [ ] 旁白的声音换成了作者选的两个（2026-12-13）。给作者看过的 logbook 草稿里"Claude cannot hear, so it picked the voices by measuring pitch"这句已经不对了（声音是作者听过后选的），定稿时要改。
- [ ] **游戏里现在有七首 CC0 配乐（2026-12-13，作者选的）**：页面上"Sound and music: AI, as code. No audio files, no asset packs, no music generator"这一段不对了，要改成：音效是代码合成的；音乐是作者从 OpenGameArt 的 CC0 曲子里亲耳挑的七首，列出曲名和作者（见 `data/credits.js`）。jam 表单里 Art, sound and music 一栏也要一起改。新措辞要作者确认。
- [ ] 上传包因为带了配乐，从 3.3 MB 变成约 19 MB。
- [ ] 通关后有制作名单，主页面多了"制作名单"按钮：截图或说明里可以提一句。

