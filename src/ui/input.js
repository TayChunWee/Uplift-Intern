// 一次点击、一次按键算不算数，键盘焦点停在哪儿。
// 画面自己换掉的那一刻最容易误触：连按空格的人想跳过故事，第二下却按在了刚开始的游戏上，时间就走了起来。
// 前三个不碰 DOM，tools/test.mjs 有测试。

/** 空格、回车、Esc：各种演出里都当“跳过、下一步”用 */
export const isGoOn = (ev) => ['Space', 'Enter', 'NumpadEnter', 'Escape'].includes(ev.code);

/**
 * 画面刚换过（arm）之后的一小会儿，blocks 返回 true：这一下还是冲着上一个画面来的，不算。
 * at 用事件自己的 timeStamp，不用现在的时间：机器慢的时候第二下排着队，轮到它已经过了半秒。
 * steady：连着按的键全都不算，停一停再按才算（按多快都漏不过去）。用在按错了会有后果的地方；
 * 故事、名单这种能跳过的画面不用它，不然一直按着想跳过的人反而跳不掉。
 * extra：按键再多挡这么久。steady 和 extra 都只管按键：鼠标要瞄准了按钮才点得中，过了 wait 就是认真的。
 */
export function makeGuard(wait = 450) {
  let until = -Infinity; // 鼠标挡到什么时候
  let keysUntil = -Infinity; // 按键挡到什么时候
  let keep = false;
  return {
    arm(steady = false, extra = 0, now = performance.now()) {
      until = now + wait;
      keysUntil = until + extra;
      keep = steady;
    },
    blocks(at, byKey = false) {
      if (at >= (byKey ? keysUntil : until)) return false;
      if (byKey && keep) keysUntil = Math.max(keysUntil, at + wait);
      return true;
    },
  };
}

/**
 * 拖着东西停在村名上，星球会转过去。d：这次拖拽 { turnTo, passing }；seen：鼠标底下是哪个村名（-1 没有）；moved：是不是鼠标自己挪的。
 * 返回玩家想去哪个村。鼠标没动、是星球转着转着把别的村名送到鼠标底下的不算，不然会一个村接一个村自己转下去；挪开再回来才算。
 */
export function wantedName(d, seen, moved) {
  if (!moved && seen !== d.turnTo) d.passing = seen;
  else if (seen !== d.passing) d.passing = -1;
  return seen === d.passing ? -1 : seen;
}

const MARKS = ['action', 'stat', 'kind', 'id', 'village', 'index', 'speed', 'lang', 'size', 'motion', 'on', 'vol'];

/** 键盘焦点在哪个按钮上，记成一个选择器：那一块界面重搭之后按它找回同一个按钮。不在这几块里返回空串 */
export function focusKey() {
  const el = document.activeElement;
  const box = el?.closest?.('#topbar, #dossier, #cargo, #stats, #menu');
  const own = box ? MARKS.filter((k) => el.dataset[k] != null) : [];
  return own.length ? `#${box.id} ${own.map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('')}` : '';
}

/**
 * 日志和线索板里的按钮会越来越多，Tab 在日志只停一次、在每个村名停一次；走进去之后用方向键一个一个挪（礼物也只能这样到）。
 * 焦点不在这两块里返回 false，方向键照旧转星球
 */
export function rove(code) {
  const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[code];
  const box = step && document.activeElement?.closest?.('#chronicle, #dossier');
  if (!box) return false;
  const all = [...box.querySelectorAll('button')].filter((b) => b.offsetParent);
  all[all.indexOf(document.activeElement) + step]?.focus();
  return true;
}

/** 焦点放回记下的那个按钮。按钮已经没了就算了 */
export const refocus = (key) => key && document.querySelector(key)?.focus({ preventScroll: true });
