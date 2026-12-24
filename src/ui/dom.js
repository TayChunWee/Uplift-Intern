// 小工具
import { t, tx } from '../i18n.js';
import { STAT_BY_ID } from '../../data/stats.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 数值变化现在可能是小数（时间连续流动），显示时取整 */
export const fmtDelta = (n) => (n > 0 ? '+' : '−') + Math.round(Math.abs(n));

export const statLabel = (id) => (id === 'tech' ? t('stat.tech') : tx(STAT_BY_ID[id].name));

/** 数值变化写成一行字："满足 −2 · 好斗 +2"。地方窄、排不下小标签时用 */
export const deltaText = (deltas) => Object.entries(deltas ?? {}).filter(([, v]) => Math.round(Math.abs(v)) > 0).map(([k, v]) => `${statLabel(k)}\u00a0${fmtDelta(v)}`).join(' · ');

// 三条情绪数值太高太低都不好，所以涨跌不分好坏（中性色加箭头）；只有科技是越多越好
export const deltaClass = (stat, v) => (stat === 'tech' ? (v > 0 ? 'up' : 'down') : v > 0 ? 'rise' : 'fall');

/** 数值变化小标签：满足 +3  科技 +30 */
export function deltaChips(deltas) {
  if (!deltas) return '';
  return Object.entries(deltas)
    .filter(([, v]) => Math.round(Math.abs(v)) > 0)
    .map(([k, v]) => `<span class="chip ${deltaClass(k, v)}">${esc(statLabel(k))} ${fmtDelta(v)}</span>`)
    .join('');
}

/** 把带 data-i18n 的静态标签刷新成当前语言 */
export function applyStaticI18n(root) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-label]')) {
    const text = t(el.dataset.i18nLabel);
    el.setAttribute('aria-label', text);
    el.title = text;
  }
}

/** 把一段话拆成一句一个 <span class="sen">：中文界面里放不下就整句挪到下一行，不在"大部|分人"这种地方断开（样式在 .sen） */
export function sentences(text) {
  const parts = String(text).match(/[^。！？]+[。！？]+[”」』）]*|[^。！？]+$/g);
  return parts?.length > 1 ? parts.map((p) => `<span class="sen">${esc(p)}</span>`).join('') : esc(text);
}
