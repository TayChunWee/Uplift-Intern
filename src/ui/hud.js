// 顶栏 + 底部数值条。
// render* 搭结构（只在开局、换语言、换时代这类时候调用）；refresh* 每帧只改会变的数字和宽度，
// 这样按钮不会在鼠标底下被重建。
import { CONFIG } from '../../data/config.js';
import { ERAS, MAX_ERA } from '../../data/eras.js';
import { STATS, ZONES } from '../../data/stats.js';
import { zoneOf, shownStat, generationOf, TERM_GENS } from '../state.js';
import { crisisLeft, computeDrift } from '../resolve.js';
import { FAIL_ENDINGS } from '../../data/endings.js';
import { MIRACLES } from '../../data/miracles.js';
import { SAMPLES } from '../../data/samples.js';
import { INTERPS, STAT_WEIGHT_MODS } from '../../data/interpretations.js';
import { t, tx, listSep } from '../i18n.js';
import { recentPushes } from '../incident.js';
import { esc, fmtDelta, deltaClass } from './dom.js';
import { pushName } from './lines.js';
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
    <div class="tb-group">
      <div class="brand">${esc(tx(CONFIG.title))}</div>
      <div class="tb-status">
        <span class="tb-pass" data-ref="pass"><i data-ref="tier"></i><span data-ref="era"></span></span>
        <button class="tb-years" data-ref="gen" data-action="open-result" disabled></button>
      </div>
      <div class="tb-speed" role="group" aria-label="${esc(t('hud.speed'))}">${speeds}</div>
    </div>
    <div class="tb-spacer"></div>
    <div class="tb-group">
      <div class="tb-energy" title="${esc(t('hud.energyTip'))}">
        <span class="tb-label">${esc(t('hud.energy'))}</span>
        ${pipRow(CONFIG.energyMax)}
      </div>
      <div class="tb-seed" title="${esc(s.seed)}"><span class="tb-label">${esc(t('hud.seed'))}</span><span class="tb-seed-val">${esc(s.seed)}</span></div>
      ${debug ? `<button class="tb-debug" data-action="debug-toggle">${esc(t('hud.debug'))}</button>` : ''}
      <button class="btn small tb-settings" data-action="open-settings" title="${esc(t('hud.settingsTip'))}">${icon('misc', 'gear')}<span>${esc(t('hud.settings'))}</span></button>
    </div>
  `;
  el._refs = {
    pass: el.querySelector('[data-ref="pass"]'),
    tier: el.querySelector('[data-ref="tier"]'),
    era: el.querySelector('[data-ref="era"]'),
    gen: el.querySelector('[data-ref="gen"]'),
    pips: [...el.querySelectorAll('.tb-energy .pip')],
    speeds: [...el.querySelectorAll('.spd')],
  };
}

export function refreshTopbar(el, s, ui) {
  const r = el._refs;
  if (!r) return;
  const era = ui.eraHeld ?? s.era; // 换时代的演出还在排队时，先不换名字
  setText(r.era, tx(ERAS[era].name));
  // 和货物角上的 T、揭晓卡片里的"他们在 T4"是同一套编号：不写在时代旁边，玩家对不上号
  if (r.tier.textContent !== `T${era}`) {
    r.tier.textContent = `T${era}`;
    r.pass.title = t('hud.tierTip', { era });
  }
  setText(r.gen, s.phase === 'play' ? t('hud.gen', { n: Math.min(TERM_GENS, generationOf(s)), max: TERM_GENS }) : t('hud.review'));
  if (r.gen._tip !== s.phase) r.gen.title = (r.gen._tip = s.phase) === 'play' ? t('hud.genTip', { max: TERM_GENS }) : '';
  // 一局结束后这里变成按钮：再打开评估表
  if (r.gen.disabled !== (s.phase === 'play')) r.gen.disabled = s.phase === 'play';
  fillPips(r.pips, s.energy);
  for (const b of r.speeds) {
    const on = Number(b.dataset.speed) === ui.speed;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

/** 这条数值高到多少以后，礼物会更容易被当成哪一种（规则见 interpret.js）。这条线比黄区早，不画出来玩家看不见 */
const TILT = Object.fromEntries(STAT_WEIGHT_MODS.map((m) => [m.stat, m]));

/** 刚越过那条线：在数值条上方弹一句话，把名字旁那个小标是什么意思说出来 */
function sayTilt(node, stat) {
  node._tiltAt = performance.now();
  node.parentNode.querySelectorAll('.tilt-pop').forEach((n) => n.remove()); // 一次只说一条，不叠着
  const pop = document.createElement('span');
  pop.className = `tilt-pop ${TILT[stat].interp}`;
  pop.textContent = t('stat.tilt', { stat: STATS.find((d) => d.id === stat).name, n: TILT[stat].min - 1, as: INTERPS[TILT[stat].interp].name });
  node.append(pop);
  setTimeout(() => pop.remove(), 6000);
}

/** 哪些事能把这条数值往一个方向推，从最有力的排起。都是效果确定的事：神迹和在村边采集 */
function helpers(stat, sign) {
  return [
    ...MIRACLES.map((m) => ({ name: tx(m.name), d: m.effects[stat] ?? 0 })),
    ...SAMPLES.map((k) => ({ name: t(`review.rescue.${k.id}`), d: k.local[stat] ?? 0 })),
  ]
    .filter((x) => x.d * sign > 0)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
    .map((x) => `${x.name} ${fmtDelta(x.d)}`);
}

export function renderStats(el, s) {
  // 两头各会出什么事：用对应的失败结局的名字（有的结局要到某个时代之后才会出现）
  const endName = (id, side) => {
    const mine = FAIL_ENDINGS.filter((e) => e.stat === id && e.side === side);
    const e = mine.find((x) => x.minEra == null || s.era >= x.minEra) ?? mine[0];
    return e ? tx(e.name) : '';
  };
  const tip = (def) => `
        <div class="stat-tip" role="tooltip">
          <b>${esc(tx(def.name))}</b>
          <p>${esc(t(`stat.what.${def.id}`))}</p>
          <p>${esc(t(`stat.drift.${def.id}`, { era: ERAS[def.drift?.minEra ?? 0].name }))} <span class="st-now"></span></p>
          ${TILT[def.id] ? `<p class="st-tilt ${TILT[def.id].interp}">${esc(t('stat.tilt', { stat: def.name, n: TILT[def.id].min - 1, as: INTERPS[TILT[def.id].interp].name }))}</p>` : ''}
          <ul class="st-recent"></ul>
          <p class="st-help"></p>
          <p class="st-ends">${esc(t('stat.ends', { low: endName(def.id, 'low'), high: endName(def.id, 'high') }))}</p>
          <p class="st-rule">${esc(t('stat.rule', { seconds: CONFIG.crisisSeconds }))}</p>
        </div>`;
  const bars = STATS.map(
    (def) => `
      <div class="stat" data-stat="${def.id}" tabindex="0" role="meter" aria-label="${esc(tx(def.name))}" aria-valuemin="0" aria-valuemax="100">
        <div class="stat-head"><span class="stat-name">${esc(tx(def.name))}${TILT[def.id] ? `<i class="stat-tilt ${TILT[def.id].interp}" aria-hidden="true">↑</i>` : ''}</span><span class="stat-alarm"></span><span class="stat-val"></span></div>
        <div class="stat-track">
          <span class="zone crisis" style="left:0;width:${ZONES.crisisLow}%"></span>
          <span class="zone warn" style="left:${ZONES.crisisLow}%;width:${ZONES.safeMin - ZONES.crisisLow}%"></span>
          <span class="zone safe" style="left:${ZONES.safeMin}%;width:${ZONES.safeMax - ZONES.safeMin}%"></span>
          <span class="zone warn" style="left:${ZONES.safeMax}%;width:${ZONES.crisisHigh - ZONES.safeMax}%"></span>
          <span class="zone crisis" style="left:${ZONES.crisisHigh}%;width:${100 - ZONES.crisisHigh}%"></span>
          ${TILT[def.id] ? `<span class="tilt-mark ${TILT[def.id].interp}" style="left:${TILT[def.id].min - 1}%"></span>` : ''}
          <span class="stat-ghost"></span>
          <span class="stat-trend"><i></i><i></i></span>
          <span class="stat-marker"></span>
        </div>${tip(def)}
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
  el._log = null;
  el._era = [...el.querySelectorAll('.era-seg i')];
  el._refs = Object.fromEntries(
    [...el.querySelectorAll('.stat')].map((node) => [
      node.dataset.stat,
      {
        node,
        val: node.querySelector('.stat-val'),
        alarm: node.querySelector('.stat-alarm'),
        marker: node.querySelector('.stat-marker'),
        trend: node.querySelector('.stat-trend'),
        ghost: node.querySelector('.stat-ghost'),
        now: node.querySelector('.st-now'),
        recent: node.querySelector('.st-recent'),
        help: node.querySelector('.st-help'),
        fill: node.querySelector('.tech-fill'),
      },
    ])
  );
}

/**
 * 某件事（投放、神迹、采集、组合、重新发现）改了数值时，在那条数值上跳一个"+3"这样的小数字。
 * 被动漂移是连续的，不跳。同一条上同时有几个就错开一点时间。
 */
export function popStats(el, deltas) {
  const refs = el._refs;
  if (!refs || !deltas) return;
  for (const [k, v] of Object.entries(deltas)) {
    const r = refs[k];
    if (!r || Math.round(Math.abs(v)) < 1) continue;
    const at = parseFloat(k === 'tech' ? r.fill.style.width : r.marker.style.left);
    const pop = document.createElement('span');
    pop.className = `stat-pop ${deltaClass(k, v)}`;
    pop.textContent = fmtDelta(v);
    pop.style.left = `${Math.max(7, Math.min(93, Number.isFinite(at) ? at : 50))}%`;
    // 同一条上还有别的没散（投礼物时自己村 +3、别的村 −3 会一起来）：往中间那一侧错开一格，两个都读得出来
    const busy = r.node.querySelectorAll('.stat-pop').length;
    const wait = busy * 0.22;
    pop.style.animationDelay = `${wait}s`;
    pop.style.setProperty('--n', busy % 3);
    pop.style.setProperty('--dir', at > 50 ? -1 : 1);
    r.node.appendChild(pop);
    setTimeout(() => pop.remove(), (wait + 1.7) * 1000);
  }
}

/** preview：玩家正要做的那件事会推动哪几条数值（见 app.js 的 previewNow），在条上先画出会到哪里 */
export function refreshStats(el, s, preview = null) {
  const refs = el._refs;
  if (!refs) return;
  // 悬停说明里"最近是哪几件事推动了它"：有新日志时才重写
  const log = `${s.log.length}/${s.log[s.log.length - 1]?.seq}`;
  if (el._log !== log) {
    el._log = log;
    for (const def of STATS) {
      refs[def.id].recent.innerHTML = recentPushes(s, def.id).map(({ e, d }) => `<li><span>${esc(pushName(e))}</span><b>${fmtDelta(d)}</b></li>`).join('');
    }
  }
  // 趋势：这条数值没人管的时候自己正在往哪边走（每个周期变多少，规则见 resolve.js 的 computeDrift）
  const drift = s.phase === 'play' ? computeDrift(s) : {};
  for (const def of STATS) {
    const r = refs[def.id];
    const v = s.stats[def.id];
    const zone = zoneOf(v);
    const d = drift[def.id] ?? 0;
    const dir = Math.abs(d) < 0.5 ? 0 : Math.sign(d);
    const fast = Math.abs(d) >= 6;
    const outward = dir !== 0 && Math.sign(v - 50) === dir && Math.abs(v - 50) > 15; // 正在往危险的那一头走
    const trendKey = `${dir}|${fast}|${outward}`;
    if (r.trend._k !== trendKey) {
      r.trend._k = trendKey;
      r.trend.className = `stat-trend${dir > 0 ? ' up' : dir < 0 ? ' down' : ''}${fast ? ' fast' : ''}${outward ? ' out' : ''}`;
      setText(r.now, t(dir > 0 ? 'stat.now.up' : dir < 0 ? 'stat.now.down' : 'stat.now.steady'));
    }
    const tilted = !!TILT[def.id] && v >= TILT[def.id].min;
    if (r.node._tilted !== tilted) {
      r.node._tilted = tilted;
      r.node.classList.toggle('tilted', tilted);
      if (!tilted) r.node.querySelector('.tilt-pop')?.remove(); // 已经退回线内，不再说"过了 70"
      if (tilted && r.node._seen && performance.now() - (r.node._tiltAt ?? -1e9) > 45000) sayTilt(r.node, def.id);
    }
    r.node._seen = true; // 刚搭好界面（换语言、回退）时本来就在线上，不算"刚刚越过"
    const side = v >= 50 ? 'down' : 'up';
    if (r.help && r.help._k !== side) {
      r.help._k = side;
      setText(r.help, t(`stat.help.${side}`, { list: helpers(def.id, side === 'up' ? 1 : -1).join(listSep()) }));
    }
    if (r.node._zone !== zone) {
      r.node.classList.remove('safe', 'warn', 'crisis');
      r.node.classList.add(zone);
      r.node._zone = zone;
    }
    const shown = String(shownStat(v));
    if (r.node.getAttribute('aria-valuenow') !== shown) r.node.setAttribute('aria-valuenow', shown);
    const push = preview?.[def.id] ?? 0;
    const to = Math.max(0, Math.min(100, v + push));
    setText(r.val, push ? `${shown} → ${shownStat(to)}` : shown);
    const ghost = push ? `${Math.min(v, to).toFixed(1)}|${Math.abs(to - v).toFixed(1)}|${zoneOf(to)}` : '';
    if (r.ghost._k !== ghost) {
      r.ghost._k = ghost;
      r.ghost.className = `stat-ghost${push ? ` on ${push > 0 ? 'up' : 'down'} ${zoneOf(to)}` : ''}`;
      r.ghost.style.left = `${Math.min(v, to)}%`;
      r.ghost.style.width = `${Math.abs(to - v)}%`;
    }
    const left = v.toFixed(1) + '%';
    if (r.marker._l !== left) {
      r.marker._l = left;
      r.marker.style.left = left;
      r.trend.style.left = left;
    }
    const cl = s.phase === 'play' ? crisisLeft(s, def.id) : null;
    setText(r.alarm, cl == null ? '' : t('stat.crisis', { s: Math.ceil(cl) }));
    if (cl != null) r.alarm.dataset.short = t('cd.left', { s: Math.ceil(cl) }); // 窄窗口里只写秒数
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
  // 信号已经发出去了，后面没有可以走的时代，不再写"0% → 太空时代"
  const sent = s.phase !== 'play' && s.era >= CONFIG.signalEra;
  setText(r.val, sent ? t('stat.sent') : `${Math.floor(pct)}%${nextEra ? ` → ${nextEra}` : ''}`);
  const short = sent || !nextEra ? r.val.textContent : `${Math.floor(pct)}% → T${s.era + 1}`; // 最窄的窗口里时代名放不下，写编号（和顶栏、货物上的是同一套）
  if (r.val.dataset.short !== short) r.val.dataset.short = short;
  const w = pct.toFixed(1) + '%';
  if (r.fill._w !== w) {
    r.fill._w = w;
    r.fill.style.width = w;
  }
}
