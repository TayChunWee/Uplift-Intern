// 一次点击、一次按键算不算数，误关页面要不要先问，键盘焦点停在哪儿。
// 画面自己换掉的那一刻最容易误触：连按空格的人想跳过故事，第二下却按在了刚开始的游戏上，时间就走了起来。
// 前四个不碰 DOM，tools/test.mjs 有测试。
import { CONFIG } from '../../data/config.js';
import { canRollback } from '../state.js';

/** 空格、回车、Esc：各种演出里都当“跳过、下一步”用 */
export const isGoOn = (ev) => ['Space', 'Enter', 'NumpadEnter', 'Escape'].includes(ev.code);

/**
 * 画面刚换过（arm）之后的一小会儿，blocks 返回 true：这一下还是冲着上一个画面来的，不算。
 * at 用事件自己的 timeStamp，不用现在的时间：机器慢的时候第二下排着队，轮到它已经过了半秒。
 * steady：连着按的键全都不算，停一停再按才算（按多快都漏不过去）。用在按错了会有后果的地方；
 * 故事、名单这种能跳过的画面不用它，不然一直按着想跳过的人反而跳不掉。
 * extra：按键再多挡这么久。steady 和 extra 都只管按键：鼠标要瞄准了按钮才点得中，过了 wait 就是认真的。
 * 整个画面都能点的“跳过”除外：点哪儿都中，谈不上瞄准，也当成按键算（byKey = true）。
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

/**
 * 现在关掉页面，会不会丢掉一局（进度不存，关了就没了）：玩过一会儿，而且这一局还能接着玩。
 * 失败了但还能特批回退的也算；已经回到主页面（atTitle）的不算，从那里只能开新的一局。
 * 20 秒是游戏里的时间：2 倍速时真实只过 10 秒，暂停着的时间不算。
 */
export const losesRun = (state, atTitle) =>
  state.tick >= 20 * CONFIG.tps && (state.phase === 'play' || (canRollback(state) && !atTitle));

const MARKS = ['action', 'stat', 'kind', 'id', 'village', 'index', 'speed', 'lang', 'size', 'motion', 'on', 'vol'];

/** 键盘焦点在哪个按钮上，记成一个选择器：那一块界面重搭之后按它找回同一个按钮。不在这几块里返回空串 */
export function focusKey() {
  const el = document.activeElement;
  const box = el?.closest?.('#topbar, #dossier, #cargo, #stats, #menu');
  const own = box ? MARKS.filter((k) => el.dataset[k] != null) : [];
  return own.length ? `#${box.id} ${own.map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('')}` : '';
}

const shown = (box, sel) => [...box.querySelectorAll(sel)].filter((b) => b.offsetParent);

/** 投放仓里从格子 el 往一个方向挪：左右换格，上下换行；一块（物品、神迹、工具）到头了就进上一块或下一块 */
function nextTile(el, code, step) {
  const blocks = [...document.querySelectorAll('#cargo .tiles')].map((b) => shown(b, '.tile')).filter((b) => b.length);
  const at = blocks.findIndex((b) => b.includes(el));
  if (code === 'ArrowLeft' || code === 'ArrowRight') return blocks[at][blocks[at].indexOf(el) + step];
  const ahead = blocks[at].filter((b) => (b.offsetTop - el.offsetTop) * step > 0);
  const row = ahead.length ? ahead : blocks[at + step] ?? [];
  const top = Math[step > 0 ? 'min' : 'max'](...row.map((b) => b.offsetTop));
  const off = (b) => Math.abs(b.getBoundingClientRect().left - el.getBoundingClientRect().left);
  return row.filter((b) => b.offsetTop === top).sort((a, b) => off(a) - off(b))[0];
}

/**
 * 按钮多的地方 Tab 只停一次，走进去之后用方向键挪：日志一条条、每个村名后面的礼物一件件、投放仓按行列。
 * 不然五分钟后要按五十多下 Tab 才到投放仓，到“采集”还要再按三十下。
 * 手里已经拿着东西（holding）时投放仓不管方向键：那时是要转星球。用不上返回 false，方向键照旧转星球
 */
export function rove(code, holding) {
  const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[code];
  const el = document.activeElement;
  const box = step && el?.closest?.(holding ? '#chronicle, #dossier' : '#chronicle, #dossier, #cargo .tiles');
  if (!box) return false;
  const list = shown(box, 'button');
  (box.matches('.tiles') ? nextTile(el, code, step) : list[list.indexOf(el) + step])?.focus();
  return true;
}

/** 焦点放回记下的那个按钮。按钮已经没了就算了 */
export const refocus = (key) => key && document.querySelector(key)?.focus({ preventScroll: true });
