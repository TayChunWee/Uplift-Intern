// 界面大小：窗口比 1280×720 大不少时，四周的面板、名牌和提示跟着放大，星球画布不动。
// 放大靠 CSS 的 zoom：样式表里写着 zoom: var(--ui) 的那几块会变大，这里只负责算倍数、写进 --ui。
//
// 脚本里按像素摆位置时要分清两种像素，它们差 uiScale() 倍：
//   · 鼠标坐标、getBoundingClientRect、window.innerWidth：屏幕上的像素
//   · 放大过的元素自己的 offsetWidth、style.transform、style.left：放大前的像素
const KEY = 'upliftIntern.uiSize';
const BASE_W = 1280; // 界面是照着这个窗口（itch 上嵌的大小）排的版
const BASE_H = 720;
const SHORT = 800; // 折算回放大前不到这么高，就算"矮窗口"（样式里的 :root.short）

/** small = 不放大；auto = 放大一部分，多出来的地方留给星球和日志；large = 和 1280×720 时同样的比例 */
export const UI_SIZES = ['small', 'auto', 'large'];

/**
 * 窗口宽 w、高 h（像素）时界面放大几倍，一格 5%。
 * 放大之后，留给排版的地方不会小于 1280×720，所以小窗口里验证过的排版在这里都成立。
 */
export function scaleFor(mode, w, h) {
  const room = Math.min(w / BASE_W, h / BASE_H); // 按原来的排版，窗口能放下几倍大的界面
  if (mode === 'small' || !(room > 1)) return 1;
  if (mode === 'large') return Math.max(1, Math.floor(room * 20 + 1e-6) / 20);
  return Math.max(1, Math.round((1 + (room - 1.1) * 0.65) * 20) / 20); // 1920×1080 是 1.25，2560×1440 是 1.6
}

let mode = 'auto';
let scale = 1;
let standard = null; // 这个浏览器的 zoom 是不是标准的算法；没试过是 null

try {
  const saved = localStorage.getItem(KEY);
  if (UI_SIZES.includes(saved)) mode = saved;
} catch {
  /* 不让存就用默认的 */
}

/** 旧浏览器里放大过的元素报的坐标是另一套算法，名牌和提示会摆歪。先拿一个小方块试一下，不对就不放大 */
function zoomIsStandard() {
  if (standard !== null) return standard;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;visibility:hidden;zoom:2;transform:translate(5px,0)';
  document.body.appendChild(probe);
  const r = probe.getBoundingClientRect();
  standard = Math.abs(r.width - 20) < 0.5 && Math.abs(r.left - 10) < 0.5 && probe.offsetWidth === 10;
  probe.remove();
  return standard;
}

/** 界面现在放大了几倍 */
export const uiScale = () => scale;
export const uiSize = () => mode;

/** 这个窗口里三档有没有区别。没有的话设置里不用列出来 */
export const uiSizeMatters = () => zoomIsStandard() && scaleFor('large', window.innerWidth, window.innerHeight) > 1;

/** 照现在的窗口重新算一遍。开局、窗口变大小、改设置时调用 */
export function applyUiScale() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  scale = zoomIsStandard() ? scaleFor(mode, w, h) : 1;
  const root = document.documentElement;
  root.style.setProperty('--ui', scale);
  root.classList.toggle('short', h / scale <= SHORT);
}

export function setUiSize(next) {
  if (!UI_SIZES.includes(next)) return;
  mode = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* 不让存就只管这一次 */
  }
  applyUiScale();
}
