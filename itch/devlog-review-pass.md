# Devlog：赛后大检查这一版

状态：**已发**（2026-12-24，AI 在作者的 Chrome 里发的，作者先上传了新包）。
地址：https://taychunwee.itch.io/uplift-intern/devlog/1901144/57-fixes-a-gentler-first-mission-and-a-camera-on-the-ground
类型 Major update，没有附游戏文件，配了四张新截图，正文和下面逐段一致。

标题（英文）：`57 fixes, a gentler first mission, and a camera on the ground`

---

## 正文

### English

**A new build is up**

After the jam I asked Claude to go through the whole game and look for everything that could be better. It came back with a list of 57 items. I told it to fix all of them. This is the result.

**New things to see**

- **A camera on the ground.** When a village makes up its mind about your gift, a small window shows the villagers gathering around it, up close.
- **A gentler first mission.** The cargo bay starts with a few items and the rest arrive with later eras. Miracles stay folded away until you need them. If you would rather have everything at once, there is a button for that.
- **More to say.** For eight common gifts, villagers have new lines when they meet the same thing again. Stone Age villages also stopped mentioning things they could not know about yet.
- **A fuller review.** The final sheet now has a comment from your supervisor, the strangest reading of the run, the combinations you found, and the reason you missed an S.
- **A proper ending scene** when the planet finally answers.
- **Full item names** in the cargo bay. They used to be cut off.

**Rules that changed**

- An S grade now needs at least 8 different kinds of gift. Before this, dropping only the three starting items over and over was enough.
- Combinations now count every copy of an item. Before, only the first copy counted, so some combinations were lost for good after one bad reading. "Early Contact" could never trigger at all; now it can.
- The one rollback now takes you back to the last save that was not already in a crisis.

The overall difficulty should be about the same. In 200 automated runs, the careful bot failed 74 times. Before the changes it failed 72.

**Honest notes**

- Claude found the problems, chose how to fix each one, and wrote all the code and the new lines. My part was deciding to do the whole list.
- It was checked with automated runs and screenshots. Those can tell you that something works, not that it is fun. If the first few minutes feel better or worse to you, I would like to hear it.
- The new Japanese lines were also translated by Claude, and no native speaker has checked them yet.

### 中文

**新版本上线了**

比赛结束后，我让 Claude 把整个游戏翻一遍，找出所有还能改进的地方。它列了 57 条，我让它全部修掉。这一版就是结果。

**新的看点**

- **地面上的镜头。** 村民认定你的礼物是什么的时候，会弹出一个小窗口，近距离看他们围上来的样子。
- **第一次任务更好上手。** 投放仓一开始只有几件东西，其余的随时代陆续到货。神迹先收着，需要时再展开。想一次看全，点一下按钮就行。
- **话变多了。** 有八件常见的礼物，村民再次碰到时会说新的话。石器时代的村子也不再提他们不可能知道的东西。
- **评估表更完整。** 多了上司的一句评语、本局最离谱的误解、你触发过的组合，以及为什么没拿到 S。
- **结局有了正式的演出**，在星球终于回应的时候。
- **物品名字显示完整了。** 以前投放仓里会被截断。

**改了的规则**

- 评 S 现在至少要送过 8 种不同的礼物。以前只靠开局那三样反复投就够了。
- 组合现在会算上同一种物品的每一件。以前只认第一件，第一次被理解歪了，有些组合就再也触发不了。"提前接触"以前根本触发不了，现在可以了。
- 唯一的一次回退，现在会回到最近一份还没有陷入危机的存档。

整体难度应该和以前差不多：自动对局 200 局里，谨慎打法失败 74 局，改之前是 72 局。

**如实说明**

- 问题是 Claude 找的，每一条怎么修是它定的，代码和新台词也都是它写的。我做的决定是：整张清单都做。
- 这一版是用自动对局和截图检查的。它们能说明东西能用，说明不了好不好玩。开头几分钟你觉得变好了还是变差了，都请告诉我。
- 新增的日文台词也是 Claude 翻译的，还没有请日语母语者看过。
