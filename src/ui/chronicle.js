// 地面日志：星球上发生的事一条条往下加（实时版里它代替了原来的"过境报告"）。
// 上司的话不在这里，在手机里（phone.js）。
// 2026-12-12 起每条压成一行：图标、是什么、解读的印章、数值变化；居民说的那句话点一下才展开
// （它在星球旁已经弹出过一次，不再重复写）。连续的几次采集合成一行。
import { ERAS } from '../../data/eras.js';
import { ITEM_BY_ID } from '../../data/items.js';
import { INTERPS } from '../../data/interpretations.js';
import { MIRACLE_BY_ID } from '../../data/miracles.js';
import { COMBO_BY_ID } from '../../data/combos.js';
import { SAMPLE_BY_ID } from '../../data/samples.js';
import { listSep, t, tx } from '../i18n.js';
import { esc, deltaChips, deltaText } from './dom.js';
import { icon } from './icons.js';
import { isPhoneEntry } from './phone.js';
import { itemLine, miracleLine, rediscoverLine, whyLine } from './lines.js';

/**
 * 一条日志怎么显示。
 * row：那一行的内容（已经是 HTML）；ico：行首的图标；text：点开才看到的那句话；note：跟在后面的小字；meta：数值变化的小标签。
 * 没有 row 的是一句系统提示（新时代、新村落），直接显示 text。
 */
function entryView(e, s) {
  switch (e.kind) {
    case 'miracle': {
      const m = MIRACLE_BY_ID[e.id];
      return { cls: 'miracle', ico: icon('miracle', e.id), row: esc(t('report.miracleHead', { name: m.name })), text: miracleLine(e), meta: deltaChips(e.deltas) };
    }
    case 'rediscover': {
      const item = ITEM_BY_ID[e.itemId];
      return {
        cls: 'redis',
        ico: icon('item', e.itemId),
        row: esc(t('report.rediscoverHead', { item: item.name })),
        text: rediscoverLine(e),
        meta: deltaChips(e.deltas),
      };
    }
    case 'combo': {
      const c = COMBO_BY_ID[e.combo];
      return { cls: 'combo', ico: '<i class="entry-dot"></i>', row: esc(t('report.comboHead', { name: c.name })), text: tx(c.text), meta: deltaChips(e.deltas) };
    }
    case 'item': {
      const item = ITEM_BY_ID[e.itemId];
      const village = s.villages[e.village]?.name;
      return {
        cls: 'item',
        ico: icon('item', e.itemId),
        row: `<span class="entry-what">${esc(t('report.itemRow', { item: item.name, village }))}</span><span class="stamp ${e.interp}">${esc(tx(INTERPS[e.interp].name))}</span>`,
        text: itemLine(s, e),
        note: whyLine(s, e),
        meta: deltaChips(e.deltas),
      };
    }
    case 'envy':
      return {
        cls: 'envy',
        ico: '<i class="entry-dot envy"></i>',
        row: esc(t('report.envyRow')),
        text: t('report.envyLine', { village: s.villages[e.village]?.name }),
        meta: deltaChips(e.deltas),
      };
    case 'weary':
      return { cls: 'sys', text: t('report.weary', { village: s.villages[e.village]?.name }) };
    case 'era':
      return { cls: 'era', text: t('report.eraUp', { era: ERAS[e.era].name }) };
    case 'village':
      return { cls: 'sys', text: t('report.village', { village: s.villages[e.village]?.name }) };
    default:
      return { cls: 'sys', text: e.key ? t(e.key, e.vars) : '' };
  }
}

/** 连续的几次采集合成一行：各种样本一共采了多少、数值一共变了多少；点开看最后一次的那句话 */
function gatherView(g, s) {
  const sep = listSep();
  const list = Object.entries(g.counts)
    .map(([k, n]) => `${tx(SAMPLE_BY_ID[k].short)} ×${n}`)
    .join(sep);
  return {
    cls: 'gather',
    ico: icon('gather', 'gather'),
    row: esc(t('report.gatherRow', { list })),
    text: t(`gather.line.${g.last.sample}`, { village: s.villages[g.last.village]?.name }),
    meta: deltaChips(g.deltas),
  };
}

function fill(node, v, gen, fresh) {
  const open = node.classList.contains('open');
  node.className = `entry shown done ${v.cls}${v.row ? ' compact' : ''}${fresh ? ' fresh' : ''}${open ? ' open' : ''}`;
  const genTag = `<span class="entry-gen">${esc(t('feed.gen', { n: gen }))}</span>`;
  node.innerHTML = v.row
    ? `<button class="entry-row" tabindex="-1" data-action="feed-toggle" aria-expanded="${open}" title="${esc(t('feed.expand'))}">
         <span class="entry-ico">${v.ico}</span><span class="entry-line">${v.row}</span>
       </button>
       <div class="entry-meta">${v.meta ?? ''}${genTag}</div>
       <div class="entry-text quote">${esc(v.text)}${v.note ? `<small>${esc(v.note)}</small>` : ''}</div>`
    : `<div class="entry-text">${esc(v.text)}</div>`;
}

function add(el, s, e, fresh) {
  if (isPhoneEntry(e)) return; // 上司的话在手机里
  if (e.kind === 'gather') {
    const lastNode = el.lastElementChild;
    let node = lastNode?._gather ? lastNode : null;
    if (!node) {
      node = document.createElement('div');
      node._gather = { counts: {}, deltas: {}, last: e, gen: e.gen };
      el.appendChild(node);
    }
    const g = node._gather;
    g.counts[e.sample] = (g.counts[e.sample] ?? 0) + e.n;
    for (const [k, v] of Object.entries(e.deltas ?? {})) g.deltas[k] = (g.deltas[k] ?? 0) + v;
    g.last = e;
    fill(node, gatherView(g, s), g.gen, fresh);
    return;
  }
  if (e.kind === 'envy') {
    // 别的村不高兴是上一件礼物惹的：写在那件礼物下面，不另占一条（总投一个村时，以前半个日志都是它）
    for (let n = el.lastElementChild, k = 0; n && k < 3; n = n.previousElementSibling, k++) {
      if (n._drop !== e.tick) continue;
      n.classList.add('shared'); // 第几代挪到最后一行的行尾，少占一行
      n.querySelector('.entry-text').insertAdjacentHTML('beforebegin', `<div class="entry-envy">${esc(t('feed.others', { moved: deltaText(e.deltas) }))}</div>`);
      n.querySelector('.entry-text').insertAdjacentHTML('beforeend', `<small>${esc(t('report.envyLine', { village: s.villages[e.village]?.name }))}</small>`);
      return;
    }
  }
  const node = document.createElement('div');
  if (e.kind === 'item') node._drop = e.tick;
  fill(node, entryView(e, s), e.gen, fresh);
  el.appendChild(node);
}

/**
 * 行尾的"第 N 代"要是放不下、得自己多占一行，就先收起来，点开那条才显示：日志本来就矮，一行都省。
 * 直接比收起来前后的高度，不管是哪种条目、哪种语言。先全部量完再改，免得来回重排
 */
function tuckGen(nodes) {
  const list = nodes.filter((n) => n.classList.contains('compact') && !n.classList.contains('open'));
  list.forEach((n) => n.classList.remove('tucked'));
  const before = list.map((n) => n.offsetHeight);
  list.forEach((n) => n.classList.add('tucked'));
  const saved = list.map((n, i) => n.offsetHeight < before[i]);
  list.forEach((n, i) => n.classList.toggle('tucked', saved[i]));
}

/** 用 Tab 走到日志只停在最新一条，再用上下键一条条往回看（input.js 的 rove）。以前每条都停，五分钟后要按五十多下 Tab 才到得了投放仓 */
function tabStop(el) {
  el.querySelector('.entry-row[tabindex="0"]')?.setAttribute('tabindex', '-1');
  [...el.querySelectorAll('.entry-row')].at(-1)?.setAttribute('tabindex', '0');
}

/** 整个重画（开局、换语言、回退之后） */
export function renderFeed(el, s) {
  el.textContent = '';
  for (const e of s.log) add(el, s, e, false);
  tuckGen([...el.children]);
  tabStop(el);
  el.scrollTop = el.scrollHeight;
  el._follow = true;
}

const NEAR = 80; // 离最底下这么近就算"停在最新一条"

/**
 * 日志一直跟着最新一条，除非玩家自己往上翻。只有滚动这个动作会改变"跟不跟"：
 * 窗口变大变小、下面的村落栏变高，都会让离底部的距离突然变大，不能当成玩家往上翻了
 * （以前是现算距离，窗口一变日志就停在半路，后面的新条目全看不到）。
 */
export function followFeed(el) {
  el._follow = true;
  el.addEventListener('scroll', () => (el._follow = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR), { passive: true });
  let width = 0;
  new ResizeObserver(() => {
    if (el.clientWidth !== width) {
      width = el.clientWidth;
      tuckGen([...el.children]);
    }
    if (el._follow) el.scrollTop = el.scrollHeight;
  }).observe(el);
}

/** 追加一条。玩家没有往上翻的时候，自动滚到最新 */
export function appendFeed(el, s, e) {
  add(el, s, e, true);
  tabStop(el);
  tuckGen([...el.children].slice(-3)); // 别的村不高兴是补写在前一两条礼物下面的，一起重量
  if (el._follow) el.scrollTop = el.scrollHeight;
}
