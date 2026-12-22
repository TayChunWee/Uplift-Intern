// 任务失败时，实习生（玩家）对着通讯器说的一句辩解。游戏里用英文语音念出来，界面上同时显示字幕。
// 第 1 句是作者的原话（英文是 AI 翻的）；后面 3 句是 AI 仿着写的草稿，待作者挑选改写。
// 每失败一次换下一句，第一次失败一定是第 1 句。
export const EXCUSES = [
  {
    en: 'Oh my god. Would you believe me if I said that was not on purpose?',
    zh: '我的天。我说我不是故意的，你们相信吗？',
    ja: 'なんてこった。わざとじゃないって言ったら、信じてもらえます？',
  },
  {
    en: 'In my defense, it looked harmless in the catalogue.',
    zh: '我得替自己说一句：目录上它看着挺无害的。',
    ja: '言い訳させてください。カタログでは無害そうに見えたんです。',
  },
  {
    en: 'Nobody panic. I am panicking, but nobody else panic.',
    zh: '谁都别慌。我在慌，但别人都别慌。',
    ja: '誰も慌てないで。私は慌ててますけど、ほかの人は慌てないで。',
  },
  {
    en: 'That was not in the manual. I checked. Twice.',
    zh: '手册里没写这个。我查过，两遍。',
    ja: 'マニュアルには載ってませんでした。確認したんです。二回。',
  },
];
