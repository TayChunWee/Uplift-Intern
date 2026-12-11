// 议会审查（结局）弹层：正常结局是绩效评估表，提前失败是任务中止通知。
import { ENDING_BY_ID } from '../../data/endings.js';
import { ERAS } from '../../data/eras.js';
import { CONFIG } from '../../data/config.js';
import { STATS } from '../../data/stats.js';
import { zoneOf, canRollback, generationOf } from '../state.js';
import { gradeOf } from '../resolve.js';
import { t, tx } from '../i18n.js';
import { esc } from './dom.js';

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
          ? `<p class="excuse"><span>${esc(t('review.excuseBy'))}</span>“${esc(tx(excuse))}”${
              tx(excuse) !== excuse.en ? `<small>${esc(excuse.en)}</small>` : ''
            }</p>`
          : ''
      }
      <dl class="kv review-kv">
        <dt>${esc(t(s.failed ? 'review.stoppedAt' : 'review.duration'))}</dt><dd>${esc(t(s.failed ? 'review.genAt' : 'review.genValue', { n: generationOf(s) }))}</dd>
        <dt>${esc(t('review.finalEra'))}</dt><dd>${esc(tx(ERAS[s.era].name))}</dd>
        ${stats}
        <dt>${esc(t('review.itemsDropped'))}</dt><dd>${s.artifacts.length}</dd>
        <dt>${esc(t('review.combos'))}</dt><dd>${s.combos.length}</dd>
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
