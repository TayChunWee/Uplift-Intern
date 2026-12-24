// 版面扫描：现在这个画面里，哪些字叠在一起、哪些字被截掉、哪些东西跑出了屏幕、哪些按钮太小。
//
// 用法：本地预览（tools/serve.py）打开游戏，在浏览器控制台里：
//   (await import('/tools/layout-scan.js')).scan()
// 换语言、换窗口宽度、换画面（提示、倒计时、失败通知……）各跑一次。改完界面至少看三种语言 × 800 和 1280 两种宽度。
// 只读不改。没有问题时四个数组都是空的；报出来的不一定是毛病（浮层盖住底下的字是正常的），要对着画面看。
const alpha = (c) => {
  const m = c.match(/[\d.]+/g);
  return !m ? 0 : m.length < 4 ? 1 : +m[3];
};

const chain = function* (el) {
  for (let e = el; e; e = e.parentElement) yield e;
};

/** 看得见吗：一路往上透明度乘起来不到四分之一，就当看不见（正在淡出的不算） */
function visible(el) {
  let o = 1;
  for (const e of chain(el)) {
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    if ((o *= +s.opacity) < 0.25) return false;
  }
  return true;
}

/** 一块文字真正露出来的部分：被外层的滚动框、窗口边缘切掉的不算 */
function clipped(el, r) {
  const a = { l: Math.max(r.left, 0), t: Math.max(r.top, 0), r: Math.min(r.right, innerWidth), b: Math.min(r.bottom, innerHeight) };
  for (const e of chain(el)) {
    const s = getComputedStyle(e);
    if (/hidden|auto|scroll|clip/.test(s.overflowX + s.overflowY)) {
      const b = e.getBoundingClientRect();
      a.l = Math.max(a.l, b.left);
      a.t = Math.max(a.t, b.top);
      a.r = Math.min(a.r, b.right);
      a.b = Math.min(a.b, b.bottom);
    }
    if (s.position === 'fixed') break;
  }
  return a;
}

/** 这段字的底板：往上找第一个有底色的 */
function plateOf(el) {
  for (const e of chain(el)) {
    if (e === document.body) return null;
    const s = getComputedStyle(e);
    if (alpha(s.backgroundColor) > 0.55 || /gradient/.test(s.backgroundImage)) return e;
  }
  return null;
}

const tag = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
const name = (e) => tag(e) + (e.parentElement ? ` < ${tag(e.parentElement)}` : '');

/** 直接写着字，或者字包在一层行内标签里（例如顶栏的 T 编号加时代名） */
const holdsText = (n) => (n.nodeType === 3 ? !!n.data.trim() : n.nodeType === 1 && getComputedStyle(n).display.startsWith('inline') && !!n.textContent.trim());

function visibleTexts() {
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    const p = n.parentElement;
    if (!n.data.trim() || !p || /SCRIPT|STYLE|TITLE|OPTION/.test(p.tagName) || p.closest('.sr-only, svg') || !visible(p)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const b of range.getClientRects()) {
      const c = clipped(p, b);
      const h = c.b - c.t;
      if (c.r - c.l < 3 || h < 3 || h < b.height * 0.5) continue;
      // 行高比字高：上下各收一点，免得正常的两行被当成叠在一起
      out.push({ p, l: c.l, r: c.r, t: c.t + h * 0.14, b: c.b - h * 0.14, text: n.data.trim().slice(0, 24) });
    }
  }
  return out;
}

export function scan() {
  const over = new Map();
  const texts = visibleTexts();
  const wide = (e) => e && e.getBoundingClientRect().width > 180;
  texts.forEach((a, i) => {
    for (const b of texts.slice(i + 1)) {
      if (a.p === b.p) continue;
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w < 3 || h < 2) continue;
      const [pa, pb] = [plateOf(a.p), plateOf(b.p)];
      // 大块的浮层（提示、卡片、通知）盖住底下的字，是应该的
      const layered = pa !== pb && ((wide(pa) && !pb?.contains(pa)) || (wide(pb) && !pa?.contains(pb))) && !(pa?.contains(b.p) || pb?.contains(a.p));
      if (!layered) over.set([name(a.p), name(b.p)].sort().join(' | '), `${a.text} / ${b.text}`);
    }
  });

  const cut = new Map();
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg, .sr-only') || !e.clientWidth || e.scrollWidth <= e.clientWidth + 1) continue;
    if (!/hidden|clip/.test(getComputedStyle(e).overflowX) || ![...e.childNodes].some(holdsText) || !visible(e)) continue;
    cut.set(name(e), `${e.textContent.trim().slice(0, 40)}（少 ${e.scrollWidth - e.clientWidth} 像素）`);
  }

  const outside = new Map();
  for (const e of document.querySelectorAll('.tb-group, .card, .col, .btn')) {
    const b = e.getBoundingClientRect();
    if (b.width && visible(e) && (b.right > innerWidth + 1 || b.left < -1)) outside.set(name(e), `${Math.round(b.left)}…${Math.round(b.right)}，窗口宽 ${innerWidth}`);
  }

  const small = new Map();
  for (const e of document.querySelectorAll('button, [role=button], input[type=range]')) {
    const b = e.getBoundingClientRect();
    if (b.width && b.bottom > 0 && b.top < innerHeight && (b.width < 22 || b.height < 18) && visible(e)) small.set(name(e), `${Math.round(b.width)}×${Math.round(b.height)}`);
  }
  return { over: [...over], cut: [...cut], outside: [...outside], small: [...small] };
}
