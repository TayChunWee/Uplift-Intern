// 地面日志：星球上发生的事一条条往下加（实时版里它代替了原来的"过境报告"）
import { CONFIG } from '../../data/config.js';
import { ERAS } from '../../data/eras.js';
import { ITEM_BY_ID } from '../../data/items.js';
import { INTERPS } from '../../data/interpretations.js';
import { MIRACLE_BY_ID } from '../../data/miracles.js';
import { COMBO_BY_ID } from '../../data/combos.js';
import { SAMPLE_BY_ID } from '../../data/samples.js';
import { t, tx } from '../i18n.js';
import { esc, deltaChips, statLabel } from './dom.js';
import { isPhoneEntry } from './phone.js';

function entryView(e, s) {
  switch (e.kind) {
    case 'intro':
      return { cls: 'vrell', text: t(e.key, { gens: Math.round((CONFIG.termCycles * CONFIG.cycle) / CONFIG.genSeconds) }) };
    case 'vrell':
    case 'warn':
    case 'final':
      return { cls: 'vrell', text: t(e.key) };
    case 'crisis':
      return { cls: 'vrell crisis', text: `${t(e.key)} ${t('vrell.lastChance', { seconds: e.seconds ?? CONFIG.crisisSeconds })}` };
    case 'calm':
      return { cls: 'sys', text: t('report.calm', { stat: statLabel(e.stat) }) };
    case 'fail':
      return { cls: 'vrell crisis', text: t(e.key) };
    case 'miracle': {
      const m = MIRACLE_BY_ID[e.id];
      return { cls: 'item miracle', head: esc(t('report.miracleHead', { name: m.name })), text: tx(m.line), quote: true, meta: deltaChips(e.deltas) };
    }
    case 'rediscover': {
      const item = ITEM_BY_ID[e.itemId];
      return {
        cls: 'item redis',
        head: esc(t('report.rediscoverHead', { item: item.name })),
        text: t(`report.rediscover.${e.from}`, { gens: e.gens, item: item.name }),
        quote: true,
        meta: deltaChips(e.deltas),
      };
    }
    case 'combo': {
      const c = COMBO_BY_ID[e.combo];
      return { cls: 'item combo', head: esc(t('report.comboHead', { name: c.name })), text: tx(c.text), quote: true, meta: deltaChips(e.deltas) };
    }
    case 'item': {
      const item = ITEM_BY_ID[e.itemId];
      const village = s.villages[e.village]?.name;
      return {
        cls: 'item',
        head: `${esc(t('report.itemHeadAt', { item: item.name, village }))} <span class="stamp ${e.interp}">${esc(tx(INTERPS[e.interp].name))}</span>`,
        text: tx(item.lines[e.interp]),
        quote: true,
        meta: deltaChips(e.deltas),
      };
    }
    case 'gather': {
      const k = SAMPLE_BY_ID[e.sample];
      return {
        cls: 'item gather',
        head: esc(t('report.gatherHead', { n: e.n, name: k.name })),
        text: t(`gather.line.${e.sample}`, { village: s.villages[e.village]?.name }),
        meta: deltaChips(e.deltas),
      };
    }
    case 'era':
      return { cls: 'era', text: t('report.eraUp', { era: ERAS[e.era].name }) };
    case 'village':
      return { cls: 'sys', text: t('report.village', { village: s.villages[e.village]?.name }) };
    default:
      return { cls: 'sys', text: e.key ? t(e.key, e.vars) : '' };
  }
}

function entryNode(e, s, fresh) {
  const v = entryView(e, s);
  const node = document.createElement('div');
  node.className = `entry shown done ${v.cls} ${fresh ? 'fresh' : ''}`;
  node.innerHTML = `
    <div class="entry-gen">${esc(t('feed.gen', { n: e.gen }))}</div>
    ${v.head ? `<div class="entry-head">${v.head}</div>` : ''}
    <div class="entry-text ${v.quote ? 'quote' : ''}">${esc(v.text)}</div>
    ${v.meta ? `<div class="entry-meta">${v.meta}</div>` : ''}`;
  return node;
}

/** 整个重画（开局、换语言、回退之后） */
export function renderFeed(el, s) {
  el.textContent = '';
  for (const e of s.log) if (!isPhoneEntry(e)) el.appendChild(entryNode(e, s, false)); // 上司的话在手机里
  el.scrollTop = el.scrollHeight;
}

/** 追加一条。玩家没有往上翻的时候，自动滚到最新 */
export function appendFeed(el, s, e) {
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  el.appendChild(entryNode(e, s, true));
  if (atBottom) el.scrollTop = el.scrollHeight;
}
