// 画面动多少。默认听系统的（“减少动态效果”，Windows 里叫“动画效果”），玩家可以在设置里自己改。
// 减少的时候：入场跳过，失败演出只定格最后一幕，海浪、光波、自转停住，天雷不闪。样式里对应的是 :root.calm
// （index.html 开头那段脚本在加载时就先挂上了，判断要和这里一致）。
const KEY = 'upliftIntern.motion';
const CHOICES = ['full', 'less'];
const system = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

let choice = null; // 玩家自己选的；null = 没选过，听系统的
try {
  const saved = localStorage.getItem(KEY);
  if (CHOICES.includes(saved)) choice = saved;
} catch {
  /* 不让存就听系统的 */
}

/** 现在要不要少动一点 */
export const calm = () => (choice ? choice === 'less' : !!system?.matches);

/** 系统关了动画、玩家又没在游戏里选过：主页面上提一句，不然不知道自己少看了什么 */
export const calmBySystem = () => !choice && !!system?.matches;

export function applyMotion() {
  document.documentElement.classList.toggle('calm', calm());
}

export function setMotion(next) {
  if (!CHOICES.includes(next)) return;
  choice = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* 不让存就只管这一次 */
  }
  applyMotion();
}

system?.addEventListener?.('change', applyMotion);
