// 顶栏 + 底部数值条。
// render* 搭结构（只在开局、换语言、换时代这类时候调用）；refresh* 每帧只改会变的数字和宽度，
// 这样按钮不会在鼠标底下被重建。
import { CONFIG } from '../../data/config.js';
import { ERAS, MAX_ERA } from '../../data/eras.js';
import { STATS, ZONES } from '../../data/stats.js';
import { zoneOf, generationOf } from '../state.js';
import { crisisLeft } from '../resolve.js';
import { t, tx } from '../i18n.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

/** 只在内容变了的时候才写 DOM */
export function setText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}

/** 一排充能点：满的亮着，正在充的那一格按比例填充 */
export function fillPips(nodes, value) {
  nodes.forEach((pip, i) => {
    const fill = Math.max(0, Math.min(1, value - i));
    const key = fill >= 1 ? 'on' : fill > 0 ? Math.round(fill * 20) : 'off';
    if (pip._k === key) return;
    pip._k = key;
    pip.classList.toggle('on', fill >= 1);
    pip.style.setProperty('--fill', fill >= 1 ? 1 : fill.toFixed(2));
  });
}

const pipRow = (n, cls = '') => `<span class="pips charge ${cls}">${'<span class="pip"></span>'.repeat(n)}</span>`;

export function renderTopbar(el, s, { debug }) {
  const speeds = [0, 1, 2]
    .map(
      (v) =>
        `<button class="spd" data-action="speed" data-speed="${v}" title="${esc(v ? t('hud.speedTip', { n: v }) : t('hud.pauseTip'))}">${
          v ? `${v}×` : esc(t('hud.pause'))
        }</button>`
    )
    .join('');
  el.innerHTML = `
    <div class="brand">${esc(tx(CONFIG.title))}</div>
    <div class="tb-status">
      <span class="tb-pass" data-ref="era"></span>
      <span class="tb-years" data-ref="gen"></span>
    </div>
    <div class="tb-speed" role="group" aria-label="${esc(t('hud.speed'))}">${speeds}</div>
    <div class="tb-spacer"></div>
    <div class="tb-energy" title="${esc(t('hud.energyTip'))}">
      <span class="tb-label">${esc(t('hud.energy'))}</span>
      ${pipRow(CONFIG.energyMax)}
    </div>
    <div class="tb-seed"><span class="tb-label">${esc(t('hud.seed'))}</span>${esc(s.seed)}</div>
    ${debug ? `<button class="tb-debug" data-action="debug-toggle">${esc(t('hud.debug'))}</button>` : ''}
    <button class="btn small" data-action="toggle-sound" data-ref="sound" title="${esc(t('hud.soundTip'))}"></button>
    <button class="btn small" data-action="toggle-lang">${esc(t('hud.langSwitch'))}</button>
  `;
  el._refs = {
    era: el.querySelector('[data-ref="era"]'),
    gen: el.querySelector('[data-ref="gen"]'),
    pips: [...el.querySelectorAll('.tb-energy .pip')],
    speeds: [...el.querySelectorAll('.spd')],
    sound: el.querySelector('[data-ref="sound"]'),
  };
}

export function refreshTopbar(el, s, ui) {
  const r = el._refs;
  if (!r) return;
  setText(r.era, tx(ERAS[s.era].name));
  setText(r.gen, s.phase === 'play' ? t('hud.gen', { n: generationOf(s) }) : t('hud.review'));
  fillPips(r.pips, s.energy);
  for (const b of r.speeds) b.classList.toggle('on', Number(b.dataset.speed) === ui.speed);
  setText(r.sound, t(ui.muted ? 'hud.soundOff' : 'hud.soundOn'));
  r.sound.classList.toggle('muted', !!ui.muted);
}

export function renderStats(el, s) {
  const bars = STATS.map(
    (def) => `
      <div class="stat" data-stat="${def.id}">
        <div class="stat-head"><span class="stat-name">${esc(tx(def.name))}</span><span class="stat-alarm"></span><span class="stat-val"></span></div>
        <div class="stat-track">
          <span class="zone crisis" style="left:0;width:${ZONES.crisisLow}%"></span>
          <span class="zone warn" style="left:${ZONES.crisisLow}%;width:${ZONES.safeMin - ZONES.crisisLow}%"></span>
          <span class="zone safe" style="left:${ZONES.safeMin}%;width:${ZONES.safeMax - ZONES.safeMin}%"></span>
          <span class="zone warn" style="left:${ZONES.safeMax}%;width:${ZONES.crisisHigh - ZONES.safeMax}%"></span>
          <span class="zone crisis" style="left:${ZONES.crisisHigh}%;width:${100 - ZONES.crisisHigh}%"></span>
          <span class="stat-marker"></span>
        </div>
      </div>`
  ).join('');

  const tech = `
    <div class="stat tech" data-stat="tech">
      <div class="stat-head">
        <span class="stat-name">${esc(t('stat.tech'))}</span>
        <span class="stat-val"></span>
      </div>
      <div class="stat-track tech-track"><span class="tech-fill"></span></div>
    </div>`;

  // 时代进度：一格一个时代，走到最右边的天线就是终点
  const goal = ERAS[CONFIG.signalEra];
  const segs = Array.from({ length: CONFIG.signalEra }, (_, i) => `<span class="era-seg" title="${esc(tx(ERAS[i].name))}"><i></i></span>`).join('');
  const eraRow = `
    <div class="era-row" title="${esc(t('stat.goalTip', { era: goal.name }))}">
      <span class="era-track">${segs}</span>
      <span class="era-goal">${icon('misc', 'antenna')}<span>${esc(t('stat.goal', { era: goal.name }))}</span></span>
    </div>`;

  el.innerHTML = eraRow + bars + tech;
  el._era = [...el.querySelectorAll('.era-seg i')];
  el._refs = Object.fromEntries(
    [...el.querySelectorAll('.stat')].map((node) => [
      node.dataset.stat,
      {
        node,
        val: node.querySelector('.stat-val'),
        alarm: node.querySelector('.stat-alarm'),
        marker: node.querySelector('.stat-marker'),
        fill: node.querySelector('.tech-fill'),
      },
    ])
  );
}

export function refreshStats(el, s) {
  const refs = el._refs;
  if (!refs) return;
  for (const def of STATS) {
    const r = refs[def.id];
    const v = s.stats[def.id];
    const zone = zoneOf(v);
    if (r.node._zone !== zone) {
      r.node.classList.remove('safe', 'warn', 'crisis');
      r.node.classList.add(zone);
      r.node._zone = zone;
    }
    setText(r.val, String(Math.round(v)));
    const left = v.toFixed(1) + '%';
    if (r.marker._l !== left) {
      r.marker._l = left;
      r.marker.style.left = left;
    }
    const cl = s.phase === 'play' ? crisisLeft(s, def.id) : null;
    setText(r.alarm, cl == null ? '' : t('stat.crisis', { s: Math.ceil(cl) }));
  }
  el._era.forEach((node, i) => {
    const fill = i < s.era ? 1 : i === s.era ? Math.min(1, s.tech / CONFIG.techPerEra) : 0;
    const w = Math.round(fill * 100) + '%';
    if (node._w !== w) {
      node._w = w;
      node.style.width = w;
      node.parentNode.classList.toggle('done', fill >= 1);
      node.parentNode.classList.toggle('now', i === s.era);
    }
  });
  const r = refs.tech;
  const pct = Math.min(100, (s.tech / CONFIG.techPerEra) * 100);
  const nextEra = s.era < MAX_ERA ? tx(ERAS[s.era + 1].name) : '';
  setText(r.val, `${Math.floor(pct)}%${nextEra ? ` → ${nextEra}` : ''}`);
  const w = pct.toFixed(1) + '%';
  if (r.fill._w !== w) {
    r.fill._w = w;
    r.fill.style.width = w;
  }
}
