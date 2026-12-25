# Devlog：第三到第七轮这一版

状态：**已发**（2026-12-25，AI 在作者的 Chrome 里发的，作者先上传了新包）。
地址：https://taychunwee.itch.io/uplift-intern/devlog/1909002/a-rebuilt-planet-reasons-you-can-read-and-a-whole-run-without-a-mouse
类型 Major update，不附游戏文件，配两张新截图。上半部分英文，下半部分中文，和前几篇一样。

标题（英文）：`A rebuilt planet, reasons you can read, and a whole run without a mouse`

---

## 正文

### English

**A new build is up**

The rules and the balance are the same as in the last build. What changed is how much the game shows you, and how it feels to control.

**New things to see**

- **A rebuilt planet.** Seas with islands, snow, desert, autumn woods, and real shadows. It is easier to tell where you are.
- **Villages show their habits.** Keep getting your gifts read as weapons, and war banners go up around the square. Toys bring balloons.
- **Seven failure scenes.** When a run goes wrong, you now watch it happen on the planet before the notice arrives.
- **Village festivals.** In quiet moments, a village may throw a party for something you gave it, for the wrong reason.

**Reasons you can read**

- After each gift, the card tells you why the village saw it that way and what it changed.
- Point at a miracle and the bars show where they will end up before you spend the energy.
- When a run fails, the notice shows how that number got there, what pushed it, whether there was still time to save it, and one thing to try next.

**Controls**

- The whole game can be played from the keyboard. Arrow keys or WASD turn the planet, + and - zoom, and Tab picks a place.
- Right-click or Esc puts down what you are holding.
- The game now checks what is under your pointer at every moment, so zooming out while dragging no longer drops a gift into the wrong place.
- The interface grows in large windows, and Settings has a switch for animations.
- Your browser asks before you close a run in progress. The game does not save, so closing it by accident used to lose everything.

**Honest notes**

- Claude found the problems, chose the fixes and wrote the code and the new lines. I chose which areas to look at first and set the limits.
- The checks were automated runs and screenshots, in Chrome only. The touchpad pinch was simulated. Firefox and Safari have not been tested.
- Claude got one of its own claims wrong. Its notes said a frame now costs half as much work. I asked it to check whether the numbers were comparable, and a fairer measurement came out at about a tenth. The logbook on GitHub has the correction.
- The new Japanese lines were translated by Claude, and no native speaker has checked them yet.

If something still does not make sense in your first few minutes, please tell me in the comments.

### 中文

**新版本上线了**

规则和平衡跟上一版一样。变的是游戏愿意告诉你多少，以及操作起来的感觉。

**新的看点**

- **星球重做了。** 有带小岛的海、雪原、沙漠和秋天的树林，也有了真正的影子，更容易认出自己在哪儿。
- **看得出村子的习惯。** 礼物老被当成武器，广场周围就会竖起战旗；老被当成玩具，就会飘起气球。
- **七种失败各有一段演出。** 一局出事时，你会先在星球上看着它发生，然后通知才落下来。
- **村里会过节。** 安静的时候，某个村可能会为你送的一件东西办场庆典，理由当然是错的。

**看得懂为什么**

- 每件礼物揭晓后，卡片会说明这个村为什么这么看，以及改变了什么。
- 指着一个神迹，数值条会先画出会被推到哪里，再决定要不要花能量。
- 失败时，通知会画出那条数值是怎么走到那一步的、被什么推过去的、当时还来不来得及救，再给一条下次可以试的建议。

**操作**

- 整局都可以只用键盘玩。方向键或 WASD 转星球，+ 和 - 缩放，Tab 选地方。
- 右键或 Esc 放下手里的东西。
- 游戏随时按鼠标底下现在是什么来判断，拖着礼物拉远时，不会再掉到错的地方。
- 大窗口里界面会跟着放大，设置里可以开关动画。
- 一局没玩完就关页面，浏览器会先问一声。游戏不存进度，以前不小心关掉就全没了。

**如实说明**

- 问题是 Claude 找的，怎么修是它定的，代码和新台词也是它写的。我定的是先看哪几块，以及做到哪里为止。
- 这一版是用自动运行和截图检查的，只在 Chrome 里。触摸板捏合是模拟的，Firefox 和 Safari 没有试过。
- Claude 有一句话说错了。它的记录里写每一帧的计算量减了一半，我要它核对那些数字能不能比，更公平地量过之后，大约只省一成。更正写在 GitHub 上的日志里。
- 新增的日文台词是 Claude 翻译的，还没有请日语母语者看过。

开头几分钟要是还有看不明白的地方，请在评论里告诉我。
