// ?debug=1 调试面板：看随机状态、直接改数值、快进、自动打
import { CONFIG } from '../../data/config.js';
import { ERAS, MAX_ERA } from '../../data/eras.js';
import { STATS } from '../../data/stats.js';
import { SAMPLE_IDS } from '../../data/samples.js';
import { t, tx } from '../i18n.js';
import { esc } from './dom.js';

export function renderDebug(el, s, { collapsed }) {
  const num = (name, value, min, max) =>
    `<input type="number" name="${name}" value="${value}" min="${min}" max="${max}" step="1">`;
  const eraOpts = ERAS.map(
    (e, i) => `<option value="${i}" ${s.era === i ? 'selected' : ''}>${i} · ${esc(tx(e.name))}</option>`
  ).join('');
  const stats = STATS.map(
    (def) => `<label>${esc(tx(def.name))}${num('stat:' + def.id, Math.round(s.stats[def.id]), 0, 100)}</label>`
  ).join('');

  el.className = `debug ${collapsed ? 'collapsed' : ''}`;
  if (collapsed) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `
    <button class="debug-head" data-action="debug-toggle">${esc(t('debug.title'))} ×</button>
    <form class="debug-body" data-form="debug">
      <div class="debug-row">
        <label>${esc(t('debug.era'))}<select name="era">${eraOpts}</select></label>
        <label>${esc(t('debug.tech'))}${num('tech', Math.floor(s.tech), 0, CONFIG.techPerEra)}</label>
      </div>
      <div class="debug-row">
        <label>${esc(t('debug.energy'))}${num('energy', Math.floor(s.energy), 0, CONFIG.energyMax)}</label>
        <label>${esc(t('debug.samples'))}${num('samples', 0, 0, 99)}</label>
      </div>
      <div class="debug-row three">${stats}</div>
      <button type="submit" class="btn small">${esc(t('debug.apply'))}</button>
      <hr>
      <div class="debug-row">
        <button type="button" class="btn small" data-action="debug-auto-step">${esc(t('debug.autoStep'))}</button>
        <button type="button" class="btn small" data-action="debug-auto-play">${esc(t('debug.autoPlay'))}</button>
      </div>
      <div class="debug-row">
        <input type="text" name="seed" value="${esc(s.seed)}" spellcheck="false">
        <button type="button" class="btn small" data-action="debug-restart">${esc(t('debug.restartSeed'))}</button>
      </div>
      <p class="dim">${esc(t('debug.rng'))}: ${s.rng.s} · tick ${s.tick} · max era ${MAX_ERA}</p>
      <p class="dim">${esc(t('debug.traits'))}: ${esc(s.villages.map((v) => `${tx(v.name)}=${v.body}`).join(' · '))}</p>
    </form>`;
}

/** 把表单里的值写回 state */
export function applyDebugForm(form, s) {
  const fd = new FormData(form);
  const n = (name, lo, hi, fallback) => {
    const v = parseInt(fd.get(name), 10);
    return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;
  };
  s.era = n('era', 0, MAX_ERA, s.era);
  s.tech = n('tech', 0, CONFIG.techPerEra, s.tech);
  s.energy = n('energy', 0, CONFIG.energyMax, s.energy);
  const add = n('samples', 0, 99, 0);
  for (const id of SAMPLE_IDS) s.samples[id] += add;
  for (const def of STATS) s.stats[def.id] = n('stat:' + def.id, 0, 100, s.stats[def.id]);
  // 如果已经在结局，改完数值后回去继续玩
  s.phase = 'play';
  s.ending = null;
  s.failed = false;
  s.crisis = {};
  s.zones = {};
}
