# CLAUDE.md — Uplift Intern 项目规则

## 项目
- Honest AI Jam 参赛作品。主题是 "We Come in Peace (Probably)"。截止时间为 2026-12-13 20:00 CET，也就是作者本地时间 12/14 04:00。
- **设计以 `GDD.md` 为准。** 遇到设计冲突时，先问作者，不要自己决定。
- 和作者交流全程用中文。

## Logbook 规则（必须遵守，否则作品无效）
1. 每完成一个有意义的改动（新系统、新内容批次、修了 bug、作者做了决定或亲手改动），都要往 `LOGBOOK.md` 追加记录：
   - 在最下面的"开发日志"里加一条**带日期**的条目，写清楚三件事：**AI 做了什么**、**作者做了什么决定或改动**、**AI 哪里出了错以及怎么修的**。
   - 同时把相关内容补进上面 5 节中对应的那一节（Tools / Code / Art, sound and music / My three decisions / Where the AI got it wrong）。
2. 新条目一律标记 `[草稿-待确认]`。作者确认后才能去掉标记。不要自己去掉。
3. **理由只记录作者亲口说过的话。** 不要替作者编造动机。作者没说理由时，写"理由待作者补充"。
4. 要分清"AI 提议、作者采纳"和"AI 提议、作者否决"，也要分清哪些是作者自己的想法。Direction 评分项看的就是这些。
5. AI 出的错要如实记录，包括 AI 自己写出的 bug。

## 技术约定
- 纯 HTML/CSS/JS + ES Modules，不用打包工具，也不用第三方运行时依赖。
- 内容数据放在 `data/*.js` 里，文本字段统一写成 `{ en, zh }`；UI 字符串放在 `locales/en.json`、`locales/zh.json` 里。
- 引擎代码（`src/state.js`、`src/resolve.js`、`src/interpret.js`、`src/rng.js`）不能碰 DOM，也不能依赖 i18n，要保证以后能在 Node 里跑 `tools/sim.js`。
- 所有随机数都走 `src/rng.js`，并且使用存放在 state 里的种子状态，这样同一个种子可以完整复现。
- 不要用 emoji 做图标。
- 本地预览：双击项目根目录的 `play.bat`（或带调试面板的 `play-debug.bat`）；也可以运行 `python tools/serve.py`，然后打开 `http://localhost:8123/?debug=1`。不要用 `python -m http.server`，浏览器会缓存旧文件。
- 作者平时用网页版试玩（Claude Artifact，slug `e0d58451-de68-45cc-b469-b64bc72e9c8f`）。这个页面在 2026-12-05 被设成了**公开链接**，所以每次更新它之前都要先问作者，得到明确同意后再用 `publish_files` 发布（先用 `get_artifact` 取当前版本号和分享状态）。只发布 `index.html`、`style.css`、`src/`、`data/`、`locales/`，不要发布文档。托管页面传不进地址参数，调试面板用地址末尾的 `#debug` 打开。
- 设计以 GDD 第 5.1 节为准：物品要投到具体的村落；每个村落有一种隐藏的人种，长相随时代显现。界面和文案里不能直接说出"长相 = 性格"。
- 平衡用的自动对局可以在浏览器控制台里直接 `import('/src/state.js')`、`import('/src/autoplay.js')` 来跑（机器上没有 Node）。`autoPlayToEnd(state, rng, 'careful')` 是会看数值的打法，`'random'` 是乱按。
- 视觉方向（GDD 第 11.1、11.2 节）：小星球是主角，扁平卡通配色，界面是浮在四周的半透明圆角小块。不要做回"深色面板 + 等宽字体"的控制台风格，作者认为那样 AI 味太重。
- 星球是真 3D（GDD 第 11.2 节）：手写 WebGL，低多边形模型全部由代码生成，不引入 three.js 之类的第三方库。可以任意方向拖动旋转、滚轮缩放。星空背景仍是 Canvas 2D。
- 星球表现层在 `src/ui/planet/`（`glkit.js` 渲染和数学工具、`sim.js` 球面上的村落和居民行为、`fauna.js` 动物、`fx.js` 神迹和观察的演出、`models.js` 建筑 / 物品 / 居民模型、`index.js` 场景和镜头），只读取游戏状态，不能影响结算。
- 内置预览面板的刷新率只有十几帧，这是面板本身的限制，不代表游戏性能。看性能要用 `window.planet.debug().perf`（每帧各阶段的毫秒数）。预览面板不在前台时动画完全不走，这时用 `window.planet.debug().advance(秒数)` 把模拟往前推并重画一帧，再截图看。
- 2026-12-06 起是实时玩法（GDD 第 2.1、2.2 节，作者决定）：没有"过境"了。时间一直流动，引擎用固定步长的 `stepGame` 推进；物品落地后 1.6 秒当场揭晓解读，投下去不能收回；物品要用从星球上采集的样本解锁。不要改回回合制，除非作者明确要求。
- 界面分两种更新：`render*` 搭结构（开局、换语言、换时代、结局时才调用），`refresh*` 每帧只改数字和样式。不要每帧重建按钮，否则点击和拖拽会失灵。
- 引擎发生的事都追加在 `state.log` 里，界面按顺序读新条目来更新日志和星球。
- 预览面板不在前台时游戏的主循环也不走：用 `window.ui.run(秒数)` 推进游戏，再用 `window.planet.debug().advance(秒数)` 推进星球画面。
- 版本管理：2026-12-11 起项目是一个 Git 仓库，远端是 GitHub 上的私有仓库 `TayChunWee/Uplift-Intern`（分支 `main`）。**每一轮改动做完并验证后，自动提交并推送到 `main`**（作者 2026-12-11 决定），不用再问；提交说明用英文写清这一轮改了什么。只提交这一轮自己改过的文件。本仓库的提交邮箱设成了 GitHub 的匿名邮箱，不要改回个人邮箱。`where-the-stars-were/` 是别的项目，已在 `.gitignore` 里，不要提交它。把仓库改成公开之前先问作者。
- 投票期间不更新版本。比赛页面的原话是：投票期间不要上传新版本，除非是修"让人玩不了"的 bug。
- 比赛规则（2026-12-11 读自 https://itch.io/jam/honest-ai-jam ）：提交截止 12/13 20:00 CET，投票到 12/20 20:00 CET；提交时在表单里回答 5 个短问题（Tools / Code / Art, sound and music / My three decisions / Where the AI got it wrong），并把 logbook 贴在游戏页面上；游戏必须由作者本人玩过、测过；优先做成浏览器可玩；只有提交了作品的人能投票，评 Fun / Direction / Honesty / Theme 四项。
- 声音在 `src/ui/audio.js`：全部用 WebAudio 合成，不放音频文件。它是表现层，不能影响结算；需要随机的地方用 `src/rng.js` 的独立随机流。
- 投放仓的格子是图标加名字（图标在 `src/ui/icons.js`，是代码写的 SVG）。详细信息只放在悬停提示里（`cargo.js` 的 `renderTip`），不要再加回下方的大段说明文字（作者 2026-12-11 要求）。
- 失败时的英文语音用浏览器自带的朗读（`audio.speak`），句子在 `data/excuses.js`，第 1 句是作者的原话。结局前的信号回应在 `review.js` 的 `renderSignal`。
- 作者 2026-12-11 决定：一局约十分钟不缩短，新手容易失败也不放宽。不要再提议改这两点，除非作者问起。
- 新手引导（`app.js` 里的 coach）只是界面提示，不改规则。第一局开局暂停是引导的一部分。
- 2026-12-11 作者决定砍掉：名人、随机事件、"治愈瘟疫"和"托梦"神迹、图鉴、`tools/sim.js`、触摸屏支持（GDD 第 2.3 节）。不要再做这些，除非作者明确要求。
