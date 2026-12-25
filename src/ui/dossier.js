// 报告栏底部的线索板：每个村落收到过哪些礼物、各被认成了什么，加上观察得到的文字线索。
// 每个村有自己的偏向，但界面上不说破（GDD §5.1）：把同一个村的礼物按解读的颜色排在一起，让玩家自己看出来。
import { ITEM_BY_ID } from '../../data/items.js';
import { INTERPS, INTERP_IDS } from '../../data/interpretations.js';
import { BODY_TYPES, MAX_SCANS } from '../../data/villages.js';
import { foundedVillages, giftCounts, envyOf } from '../state.js';
import { t, tx, listSep } from '../i18n.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { villageNote } from './lines.js';

/** 村落名牌上的小标签：没观察过是空的，观察过一次是"线索 1/2"，完全揭示后是人种名 */
export function villageTag(v) {
  if (v.scans >= MAX_SCANS) return tx(BODY_TYPES[v.body].name);
  if (v.scans > 0) return t('dossier.clueTag', { n: v.scans, total: MAX_SCANS });
  return '';
}

/** 一件礼物：物品图标，外圈的颜色是被认成了什么；后来才弄懂的右上角有个小圆点。still：只看不点（评估表附件里用） */
export function giftChip(a, index, still = false) {
  const item = tx(ITEM_BY_ID[a.itemId].name);
  const tip = esc(
    a.rediscovered
      ? t('dossier.giftLate', { item, from: tx(INTERPS[a.from].name) })
      : t('dossier.giftWas', { item, interp: tx(INTERPS[a.interp].name) })
  );
  const cls = `vgift ${a.interp}${a.rediscovered ? ' late' : ''}`;
  const pic = icon('item', a.itemId);
  if (still) return `<span class="${cls}" title="${tip}">${pic}</span>`;
  return `<button class="${cls}" tabindex="-1" data-action="gift-watch" data-index="${index}" title="${tip}" aria-label="${tip}">${pic}</button>`;
}

/** 收起来时的一排小圆点：颜色是被认成了什么，空心的是建得晚、先算上的那几件 */
function marks(mine, start) {
  const dots = [...Array(Math.max(0, start)).fill('start'), ...mine.map((g) => g.a.interp)];
  if (!dots.length) return '';
  const names = INTERP_IDS.map((id) => [id, mine.filter((g) => g.a.interp === id).length]).filter(([, n]) => n).map(([id, n]) => `${tx(INTERPS[id].name)} ${n}`);
  if (start > 0) names.push(t('dossier.start', { n: start }));
  return `<span class="vmarks" title="${esc(names.join(listSep()))}">${dots.map((d) => `<i class="${d}"></i>`).join('')}</span>`;
}

/**
 * openId：最近观察或点过名字的村。六个村的线索文字全摊开会把上面的日志挤得只剩三四条，
 * 所以放不下时只留这一个村的，别的村把鼠标停在标签上看（样式里的 .tight）。
 * 还放不下（五六个村、十几件礼物）就再收一级（.packed）：别的村缩成一行，礼物变成一排小圆点。
 * 要轮着给，就得一眼看到每个村收了几件；点村名展开那个村的图标。
 */
export function renderDossier(el, s, openId = -1) {
  const counts = giftCounts(s);
  const given = s.artifacts.map((a, index) => ({ a, index }));
  const villages = foundedVillages(s)
    .map((v) => {
      const note = v.scans > 0 ? villageNote(s, v, v.scans >= MAX_SCANS ? 'reveal' : 'clue') : '';
      const tag = villageTag(v);
      // 收到过几件礼物；已经比别的村多太多（再给就有人不满）的标黄
      const lead = envyOf(s, v.id) > 0;
      const count = `<span class="vgifts${lead ? ' lead' : ''}" title="${esc(t(lead ? 'dossier.giftsLead' : 'dossier.giftsTip'))}">${esc(t('dossier.gifts', { n: counts[v.id] ?? 0 }))}</span>`;
      const mine = given.filter((g) => g.a.village === v.id);
      // 建得晚的村从别人最少的那个数算起（见 giftCounts）：多出来的几件要写明，不然"礼物 4"旁边只有一个图标，看着像数错了
      const start = (counts[v.id] ?? 0) - mine.length;
      const late = start > 0 ? `<span class="vstart" title="${esc(t('dossier.startTip', { n: start }))}">${esc(t('dossier.start', { n: start }))}</span>` : '';
      const gifts = late + mine.map((g) => giftChip(g.a, g.index)).join('');
      return `<li${v.id === openId ? ' class="open"' : ''}>
        <div class="vhead"><button class="vname" data-action="village-visit" data-village="${v.id}" title="${esc(t('dossier.visit'))}">${esc(tx(v.name))}</button>${
          tag ? `<span class="vtag" title="${esc(note)}">${esc(tag)}</span>` : ''
        }${marks(mine, start)}${count}</div>
        ${gifts ? `<div class="vgift-row">${gifts}</div>` : ''}${note ? `<p>${esc(note)}</p>` : ''}</li>`;
    })
    .join('');
  const legend = INTERP_IDS.map((id) => `<span class="${id}"><i></i>${esc(tx(INTERPS[id].name))}</span>`).join('');
  // 空心圆点是什么：只在收成圆点、又真有晚建的村时才写（.packed）
  const late = foundedVillages(s).some((v) => (counts[v.id] ?? 0) > given.filter((g) => g.a.village === v.id).length);
  const lateKey = late ? `<span class="start"><i></i>${esc(t('dossier.startKey'))}</span>` : '';
  const top = el.scrollTop; // 重画不要跳回最上面
  el.innerHTML = `
    <h3>${esc(t('dossier.villages'))}<span class="vlegend">${legend}${lateKey}</span></h3>
    <ul class="vlist">${villages}</ul>`;
  el.classList.remove('tight', 'packed');
  for (const step of ['tight', 'packed']) if (el.scrollHeight > el.clientHeight + 2) el.classList.add(step);
  el.scrollTop = top;
}
