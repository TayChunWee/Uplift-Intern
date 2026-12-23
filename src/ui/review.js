// 议会审查（结局）弹层：正常结局是绩效评估表，提前失败是任务中止通知。
import { ENDING_BY_ID } from '../../data/endings.js';
import { ERAS } from '../../data/eras.js';
import { CONFIG } from '../../data/config.js';
import { STATS } from '../../data/stats.js';
import { zoneOf, canRollback, generationOf } from '../state.js';
import { gradeOf, breadthOf } from '../resolve.js';
import { ITEM_BY_ID } from '../../data/items.js';
import { INTERPS } from '../../data/interpretations.js';
import { COMBO_BY_ID } from '../../data/combos.js';
import { listSep, t, tx } from '../i18n.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { itemLine } from './lines.js';

/** 正常结局但没拿到 S：把挡住它的原因一条条列出来 */
function whyNotS(s) {
  if (s.failed || gradeOf(s) === 'S') return [];
  const why = [];
  const sent = s.era >= CONFIG.signalEra;
  if (!sent) why.push(t('review.why.era', { era: tx(ERAS[CONFIG.signalEra].name) }));
  if (sent && s.stats.aggression >= 70) why.push(t('review.why.aggression', { n: Math.round(s.stats.aggression) }));
  if (sent && s.stats.faith >= 75) why.push(t('review.why.faith', { n: Math.round(s.stats.faith) }));
  const unsafe = STATS.filter((d) => zoneOf(s.stats[d.id]) !== 'safe').map((d) => tx(d.name));
  if (sent && !why.length && unsafe.length) why.push(t('review.why.unsafe', { stats: unsafe.join(listSep()) }));
  const kinds = breadthOf(s);
  if (kinds < CONFIG.sBreadth) why.push(t('review.why.breadth', { n: kinds, need: CONFIG.sBreadth }));
  if (s.rollbackUsed) why.push(t('review.why.rollback'));
  return why;
}

/** 这一局最离谱的那次误解：超前得最多、又没被当成工具的那一件 */
function strangest(s) {
  let best = null;
  for (const e of s.log) {
    if (e.kind !== 'item' || e.interp === 'tool') continue;
    const gap = ITEM_BY_ID[e.itemId].tier - (e.era ?? 0);
    if (!best || gap > best.gap) best = { e, gap };
  }
  return best?.e ?? null;
}

/**
 * 结局前的一小段：发出信号 → 等回应 → 地面的回应。stage 0–4 决定显示到第几行，最后一步才出现按钮。
 * 没走到无线电时代（议会等不下去了）时，换一套开场的说法。
 */
export function renderSignal(el, s, { stage }) {
  const ending = ENDING_BY_ID[s.ending];
  const sent = s.era >= CONFIG.signalEra;
  el.classList.add('open');
  el.innerHTML = `
    <div class="signal-card stage-${stage}" role="dialog" aria-modal="true">
      <div class="signal-wave ${sent ? '' : 'flat'}"><i></i><i></i><i></i><i></i><i></i></div>
      <p class="signal-line l1">${esc(t(sent ? 'signal.sent' : 'signal.termLead'))}</p>
      <p class="signal-line l2">${esc(t(sent ? 'signal.wait' : 'signal.termWait'))}</p>
      <blockquote class="signal-reply l3">${esc(tx(ending.text))}</blockquote>
      <button class="btn primary l4" data-action="open-review">${esc(t('signal.toReview'))}</button>
    </div>`;
}

/** excuse：失败时实习生说的那句辩解 { en, zh }（语音念的是英文，这里是字幕） */
export function renderReview(el, s, { open, excuse = null }) {
  if (!open || s.phase !== 'review') {
    el.innerHTML = '';
    el.classList.remove('open');
    return;
  }
  const ending = ENDING_BY_ID[s.ending];
  const stats = STATS.map(
    (def) => `<dt>${esc(tx(def.name))}</dt><dd class="${zoneOf(s.stats[def.id])}">${Math.round(s.stats[def.id])}</dd>`
  ).join('');
  const rediscovered = s.artifacts.filter((a) => a.rediscovered).length;
  const why = whyNotS(s);
  const odd = strangest(s);
  const combos = s.combos.map((id) => tx(COMBO_BY_ID[id].name)).join(listSep());
  el.classList.add('open');
  el.innerHTML = `
    <div class="review-card ${s.failed ? 'fail' : ''}" role="dialog" aria-modal="true">
      <div class="review-head">
        <div>
          <div class="review-title">${esc(t(s.failed ? 'review.failTitle' : 'review.title'))}</div>
          <div class="review-sub">${esc(t(s.failed ? 'review.failSub' : 'review.subtitle'))}</div>
        </div>
        <div class="grade"><span>${esc(t('review.grade'))}</span><b>${esc(gradeOf(s))}</b></div>
      </div>
      <h1 class="ending-name">${esc(tx(ending.name))}</h1>
      <p class="ending-text">${esc(tx(ending.text))}</p>
      ${
        s.failed && excuse
          ? `<p class="excuse"><span>${esc(t('review.excuseBy'))}</span>${esc(t('review.quote', { text: tx(excuse) }))}${
              tx(excuse) !== excuse.en ? `<small>${esc(excuse.en)}</small>` : ''
            }</p>`
          : ''
      }
      ${s.failed ? '' : `<p class="vrell-says"><span>${esc(t('phone.name'))}</span>${esc(t(`review.vrell.${s.ending}`))}</p>`}
      ${why.length ? `<ul class="why-not">${why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      ${
        odd
          ? `<div class="strangest"><span class="strangest-ico">${icon('item', odd.itemId)}</span><div>
               <b>${esc(t('review.strangest', { item: ITEM_BY_ID[odd.itemId].name, as: tx(INTERPS[odd.interp].name) }))}</b>
               <p>${esc(itemLine(s, odd))}</p></div></div>`
          : ''
      }
      <dl class="kv review-kv">
        <dt>${esc(t(s.failed ? 'review.stoppedAt' : 'review.duration'))}</dt><dd>${esc(t(s.failed ? 'review.genAt' : 'review.genValue', { n: generationOf(s) }))}</dd>
        <dt>${esc(t('review.finalEra'))}</dt><dd>${esc(tx(ERAS[s.era].name))}</dd>
        ${stats}
        <dt>${esc(t('review.itemsDropped'))}</dt><dd>${s.artifacts.length}</dd>
        <dt>${esc(t('review.combos'))}</dt><dd>${s.combos.length ? `${s.combos.length}<small>${esc(combos)}</small>` : 0}</dd>
        <dt>${esc(t('review.breadth'))}</dt><dd>${esc(t('review.breadthValue', { n: breadthOf(s), need: CONFIG.sBreadth }))}</dd>
        <dt>${esc(t('review.rediscovered'))}</dt><dd>${rediscovered}</dd>
        <dt>${esc(t('review.seed'))}</dt><dd>${esc(s.seed)}</dd>
      </dl>
      ${s.rollbackUsed ? `<p class="review-note">${esc(t('review.rollbackUsed'))}</p>` : ''}
      <div class="review-actions">
        ${canRollback(s) ? `<button class="btn primary" data-action="rollback">${esc(t('review.rollback'))}</button>` : ''}
        <button class="btn ${canRollback(s) ? '' : 'primary'}" data-action="new-run">${esc(t('review.newRun'))}</button>
        <button class="btn" data-action="replay-seed">${esc(t('review.replay'))}</button>
        <button class="btn" data-action="close-review">${esc(t('review.close'))}</button>
      </div>
    </div>`;
}
