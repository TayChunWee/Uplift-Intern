// 报告栏底部：村落档案（观察得到的线索）和地面上的文物
import { ITEM_BY_ID } from '../../data/items.js';
import { INTERPS } from '../../data/interpretations.js';
import { BODY_TYPES, MAX_SCANS } from '../../data/villages.js';
import { foundedVillages, giftCounts, envyOf } from '../state.js';
import { t, tx } from '../i18n.js';
import { esc } from './dom.js';

/** 村落名牌上的小标签：没观察过是空的，观察过一次是"线索 1/2"，完全揭示后是人种名 */
export function villageTag(v) {
  if (v.scans >= MAX_SCANS) return tx(BODY_TYPES[v.body].name);
  if (v.scans > 0) return t('dossier.clueTag', { n: v.scans, total: MAX_SCANS });
  return '';
}

export function renderDossier(el, s) {
  const gifts = giftCounts(s);
  const villages = foundedVillages(s)
    .map((v) => {
      const body = BODY_TYPES[v.body];
      const note = v.scans >= MAX_SCANS ? tx(body.reveal) : v.scans > 0 ? tx(body.clue) : t('dossier.unknown');
      const tag = villageTag(v);
      // 收到过几件礼物；已经比别的村多太多（再给就有人不满）的标黄
      const lead = envyOf(s, v.id) > 0;
      const count = `<span class="vgifts${lead ? ' lead' : ''}" title="${esc(t(lead ? 'dossier.giftsLead' : 'dossier.giftsTip'))}">${esc(t('dossier.gifts', { n: gifts[v.id] ?? 0 }))}</span>`;
      return `<li class="${v.scans ? 'seen' : ''}"><b>${esc(tx(v.name))}</b>${tag ? `<span class="vtag">${esc(tag)}</span>` : ''}${count}
        <p>${esc(note)}</p></li>`;
    })
    .join('');

  const chips = s.artifacts.length
    ? s.artifacts
        .map(
          (a) =>
            `<span class="artifact ${a.interp}" title="${esc(tx(s.villages[a.village ?? 0].name))}"><i></i>${esc(
              tx(ITEM_BY_ID[a.itemId].name)
            )} · ${esc(tx(INTERPS[a.interp].name))}${a.rediscovered ? ' ★' : ''}</span>`
        )
        .join('')
    : `<span class="dim">${esc(t('dossier.noArtifacts'))}</span>`;

  el.innerHTML = `
    <h3>${esc(t('dossier.villages'))}</h3>
    <ul class="vlist">${villages}</ul>
    <h3>${esc(t('dossier.artifacts'))}</h3>
    <div class="artifact-list">${chips}</div>`;
}
