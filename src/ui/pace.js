// 一秒画多少次。高刷新率的屏幕（120、144、240 赫兹）每次刷新都把星球重画一遍，显卡要多干一倍多的活，
// 笔记本会发烫，画面却看不出差别。所以隔一两次刷新画一次，但始终保持在每秒 60 次上下或更多。
// 只管画多少次：每次推进多久仍然按真实时间算，游戏快慢不受影响。
const GAP = 9; // 毫秒，离上一次画不到这么久就先不画：60、75、100 赫兹每次都画，120 → 60，144 → 72，165 → 82，240 → 80
const AWAY_GAP = 30; // 窗口不在前台（切去了别的应用，游戏还露在外面）：每秒 30 次左右就够了

let away = false;

/** 玩家切到别的应用（true）或者回来了（false） */
export const slowDown = (on) => (away = on);

/** 造一个节拍器：每次刷新拿 requestAnimationFrame 给的时间问它一声，返回 true 才画。每个循环用自己的一个 */
export function makePace() {
  let last = -Infinity;
  return (now) => {
    const gap = now - last;
    if (gap >= 0 && gap < (away ? AWAY_GAP : GAP)) return false; // gap 是负数：时间戳偶尔会倒退一点，照画
    last = now;
    return true;
  };
}
