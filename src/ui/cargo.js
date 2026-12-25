// 右栏：投放仓（物品 / 神迹 / 工具）和样本仓。每个格子是一个图标加名字，详细信息在鼠标停上去时弹出的小提示里。
// renderCargo 搭结构；refreshCargo 每帧只改格子的状态（能不能用、冷却进度、样本数量），不重建按钮。
import { CONFIG } from '../../data/config.js';
// 第一局先收起超过当前时代这么多级的物品，免得一上来就是几十个按钮
const FIRST_GAME_AHEAD = 3;
import { ITEMS, ITEM_BY_ID } from '../../data/items.js';
import { MIRACLES, MIRACLE_BY_ID } from '../../data/miracles.js';
import { OBSERVE_COST } from '../../data/villages.js';
import { INTERPS, INTERP_IDS } from '../../data/interpretations.js';
import { SAMPLES, SAMPLE_BY_ID } from '../../data/samples.js';
import { REDISCOVERY } from '../../data/combos.js';
import { canDropItem, canCastMiracle, canUnlock, isUnlocked, recipeOf, cooldownLeft, canGather } from '../state.js';
import { crisisLeft } from '../resolve.js';
import { interpretProbabilities, obsoleteMult } from '../interpret.js';
import { t, tx } from '../i18n.js';
import { esc, deltaChips, deltaText, fmtDelta, statLabel } from './dom.js';
import { setText, fillPips } from './hud.js';
import { icon } from './icons.js';

const costPips = (n) => `<span class="cost">${'<span class="pip on"></span>'.repeat(n)}</span>`;

const needDots = (recipe) =>
  `<span class="needs">${Object.entries(recipe)
    .map(([k, n]) => `<span class="need ${k}">${n}</span>`)
    .join('')}</span>`;

/** 格子窄的时候，英文里的长单词要有地方断开（Smart-phone），不然只剩省略号。加的是看不见的断字符，放得下就不显示 */
const foldable = (name) => name.replace(/\b(Gun|Micro|Smart|Tele)(?=[a-z]{4})/, '$1\u00ad');

function probBars(s, item) {
  const p = interpretProbabilities(s, item, null);
  return `<div class="probs">${INTERP_IDS.map(
    (id) =>
      `<span class="prob ${id}"><span class="prob-name">${esc(tx(INTERPS[id].name))}</span><span class="prob-bar"><i style="width:${Math.round(
        p[id] * 100
      )}%"></i></span><b>${Math.round(p[id] * 100)}%</b></span>`
  ).join('')}</div>`;
}

/** ui.armed：已经点选、等着点星球的东西 { kind:'item'|'observe'|'gather', id } */
export function renderCargo(el, s, ui) {
  const items = ITEMS.map((item) => {
    const locked = !isUnlocked(s, item.id);
    return `
      <button class="tile icon-tile ${locked ? 'locked' : ''}" data-action="tile-item" data-drag="item"
        data-kind="item" data-id="${item.id}" aria-label="${esc(tx(item.name))}">
        <span class="cd"></span>
        <span class="tier">${esc(t('item.tier', { tier: item.tier }))}</span>
        <span class="tile-ico">${icon('item', item.id)}</span>
        <span class="tile-name">${esc(foldable(tx(item.name)))}</span>
        <span class="tile-meta">${locked ? needDots(recipeOf(item.id)) : costPips(item.cost)}</span>
      </button>`;
  }).join('');

  const miracles = MIRACLES.map(
    (m) => `
      <button class="tile mini miracle" data-action="tile-miracle" data-drag="miracle"
        data-kind="miracle" data-id="${m.id}">
        <span class="cd"></span>
        <span class="mini-ico">${icon('miracle', m.id)}</span>
        <span class="tile-name">${esc(tx(m.name))}</span>
        ${costPips(m.cost)}
      </button>`
  ).join('');

  const tools = `
    <button class="tile mini observe" data-action="tile-observe" data-drag="observe" data-kind="observe" data-id="observe">
      <span class="mini-ico">${icon('observe', 'observe')}</span>
      <span class="tile-name">${esc(t('observe.name'))}</span>
      ${costPips(OBSERVE_COST)}
    </button>
    <button class="tile mini gather" data-action="tile-gather" data-drag="gather" data-kind="gather" data-id="gather">
      <span class="mini-ico">${icon('gather', 'gather')}</span>
      <span class="tile-name">${esc(t('gather.name'))}</span>
      <span class="pips charge beam">${'<span class="pip"></span>'.repeat(CONFIG.beamMax)}</span>
    </button>`;

  const samples = SAMPLES.map(
    (k) => `<span class="sample ${k.id}" title="${esc(tx(k.name))}"><i></i>${esc(tx(k.short))} <b data-sample="${k.id}">0</b></span>`
  ).join('');

  // 解锁、换时代会重建整栏：记住物品列表滚到了哪里，不然刚解锁的那件就看不见了
  const scrolled = [el.querySelector('.card.cargo'), el.querySelector('.tiles.icons')].map((n) => n?.scrollTop ?? 0);

  // 神迹、工具和样本单独放一块，不跟着物品列表滚动：救急的时候要一眼找得到
  el.innerHTML = `
    <section class="card grow cargo">
      <h2>${esc(t('panel.cargo'))}<span class="h-hint">${esc(t('panel.cargoHint'))}</span></h2>
      <div class="tiles icons">${items}</div>
      <button class="more-items" data-action="show-all">${esc(t('panel.more'))}</button>
    </section>
    <section class="card kit">
      <h3>${esc(t('panel.miracles'))}</h3>
      <button class="miracle-fold" data-action="show-all">${esc(t('panel.miraclesLater'))}</button>
      <div class="tiles grid2 miracle-grid">${miracles}</div>
      <h3>${esc(t('panel.tools'))}</h3>
      <div class="tiles grid2">${tools}</div>
      <div class="sample-row" title="${esc(t('panel.samplesHint'))}"><span class="tb-label">${esc(t('panel.samples'))}</span>${samples}</div>
    </section>`;
  el._refs = {
    items: [...el.querySelectorAll('.tile[data-kind="item"]')],
    miracles: [...el.querySelectorAll('.tile[data-kind="miracle"]')],
    observe: el.querySelector('.tile.observe'),
    gather: el.querySelector('.tile.gather'),
    beam: [...el.querySelectorAll('.tile.gather .pip')],
    samples: [...el.querySelectorAll('[data-sample]')],
    kit: el.querySelector('.card.kit'),
    more: el.querySelector('.more-items'),
  };
  // 每一块（物品、神迹、工具）Tab 只停一次，停在上次到过的那格；块里用方向键挪（input.js 的 rove）
  for (const box of el.querySelectorAll('.tiles')) {
    const tiles = [...box.querySelectorAll('.tile')];
    const stop = (at) => tiles.forEach((b) => (b.tabIndex = b === at ? 0 : -1));
    stop(tiles[0]);
    box.addEventListener('focusin', (ev) => stop(ev.target));
  }
  refreshCargo(el, s, ui);
  [el.querySelector('.card.cargo'), el.querySelector('.tiles.icons')].forEach((n, i) => {
    if (n && scrolled[i]) n.scrollTop = scrolled[i];
  });
}

/** left：冷却还剩几秒（写在能量点的位置上）；poor：不在冷却，只是能量不够 */
function setTile(node, { off, armed = false, cd = 0, can = false, left = 0, poor = false }) {
  const secs = Math.ceil(left);
  const key = `${off ? 1 : 0}${armed ? 1 : 0}${can ? 1 : 0}${poor ? 1 : 0}${secs}|${cd.toFixed(2)}`;
  if (node._k === key) return;
  node._k = key;
  node.classList.toggle('off', off);
  node.classList.toggle('armed', armed);
  node.classList.toggle('can', can);
  node.setAttribute('aria-disabled', off ? 'true' : 'false');
  node.setAttribute('aria-pressed', armed ? 'true' : 'false');
  node.classList.toggle('poor', poor);
  node.classList.toggle('cooling', secs > 0);
  if (secs > 0) node.dataset.left = t('cd.left', { s: secs });
  node.querySelector('.cd')?.style.setProperty('--cd', cd.toFixed(2));
}

/** 现在用不了的话：是还在冷却还是能量不够，还要等几秒。两样都差时说等得更久的那个（以前只说冷却，等完了还是用不了）。能用返回空串 */
export function waitText(s, kind, id) {
  if (kind === 'gather') return s.beam < 1 ? t('toast.gatherNoBeam', { s: Math.ceil((1 - s.beam) * CONFIG.beamSeconds) }) : '';
  const cost = kind === 'item' ? ITEM_BY_ID[id].cost : kind === 'miracle' ? MIRACLE_BY_ID[id].cost : OBSERVE_COST;
  const cool = cooldownLeft(s, `${kind}:${id}`);
  const charge = Math.max(0, cost - s.energy) * CONFIG.energySeconds;
  const wait = Math.ceil(Math.max(cool, charge));
  return wait > 0 ? t(charge > cool ? 'toast.noEnergy' : 'toast.cooldown', { s: wait }) : '';
}

/** 倒计时里，会动到那条数值的按钮都描边、挂一个小标：绿的往回拉，红的帮倒忙（bad）。例如"好斗 −8"。都是提示里本来就写着的数字，危急的时候不用一个个去翻 */
function setAid(node, text, bad = false) {
  if ((node._aid ?? '') === text) return;
  node._aid = text;
  node.classList.toggle('aided', !!text);
  node.classList.toggle('worse', !!text && bad);
  let tag = node.querySelector('.aid');
  if (!text) return void tag?.remove();
  if (!tag) node.append((tag = Object.assign(document.createElement('span'), { className: 'aid' })));
  tag.textContent = text;
}

export function refreshCargo(el, s, ui) {
  const r = el._refs;
  if (!r) return;
  const playing = s.phase === 'play';
  const armed = ui.armed;
  const fold = ui.firstGame && !ui.showAll;
  let hidden = 0;
  for (const node of r.items) {
    const id = node.dataset.id;
    const later = fold && !isUnlocked(s, id) && ITEM_BY_ID[id].tier > s.era + FIRST_GAME_AHEAD;
    if (later) hidden++;
    node.classList.toggle('later', later);
    if (!isUnlocked(s, id)) {
      const can = canUnlock(s, id);
      setTile(node, { off: !can, can });
      continue;
    }
    setTile(node, {
      off: !canDropItem(s, id),
      armed: armed?.kind === 'item' && armed.id === id,
      cd: cooldownLeft(s, `item:${id}`) / CONFIG.itemCooldown,
      left: cooldownLeft(s, `item:${id}`),
      poor: playing && s.energy < ITEM_BY_ID[id].cost,
    });
  }
  // 倒计时最紧的那条数值；往哪边拉是救
  const urgent = playing ? Object.keys(s.crisis).sort((a, b) => crisisLeft(s, a) - crisisLeft(s, b))[0] : null;
  const pull = urgent ? (s.crisis[urgent].side === 'high' ? -1 : 1) : 0;
  const push = (effects) => (urgent ? (effects[urgent] ?? 0) * pull : 0); // 大于 0 = 往回拉
  for (const node of r.miracles) {
    const id = node.dataset.id;
    const cool = cooldownLeft(s, `miracle:${id}`);
    const fx = MIRACLE_BY_ID[id].effects;
    // 倒计时里能救场、只是能量不够的：写出还要等几秒。只挂个绿标、按下去又没反应，像是坏了
    const wait = push(fx) > 0 ? Math.max(0, MIRACLE_BY_ID[id].cost - s.energy) * CONFIG.energySeconds : 0;
    setTile(node, { off: !canCastMiracle(s, id), cd: cool / CONFIG.miracleCooldown, left: Math.max(cool, wait), poor: playing && s.energy < MIRACLE_BY_ID[id].cost });
    setAid(node, push(fx) ? `${statLabel(urgent)} ${fmtDelta(fx[urgent])}` : '', push(fx) < 0);
  }
  // 采集只有在村边、被人看见时才动数值，小标上要写明
  const best = SAMPLES.filter((k) => push(k.local) > 0).sort((a, b) => push(b.local) - push(a.local))[0];
  setAid(r.gather, best ? t('aid.gather', { what: best.short, n: fmtDelta(best.local[urgent]) }) : '');
  setTile(r.observe, { off: !playing || s.energy < OBSERVE_COST, armed: armed?.kind === 'observe' });
  setTile(r.gather, { off: !canGather(s), armed: armed?.kind === 'gather' });
  r.more.hidden = hidden === 0;
  r.kit.classList.toggle('folded', !!ui.firstGame && !ui.kitOpen);
  fillPips(r.beam, s.beam);
  for (const node of r.samples) setText(node, String(s.samples[node.dataset.sample]));
}

/**
 * 悬停提示：鼠标停在哪个格子上就讲哪个。尽量短：名字、一句说明、要紧的数字。
 * focus = { kind, id }；没有可讲的东西时返回 false（调用的人负责把提示藏起来）。
 */
export function renderTip(el, s, focus) {
  if (!el) return false;
  let html = '';
  const waiting = focus && s.phase === 'play' ? waitText(s, focus.kind, focus.id) : '';
  const wait = waiting && `<p class="tip-note">${esc(waiting)}</p>`;
  if (focus?.kind === 'item' && ITEM_BY_ID[focus.id]) {
    const item = ITEM_BY_ID[focus.id];
    const locked = !isUnlocked(s, item.id);
    const needs = locked
      ? `<p class="recipe">${esc(t('detail.recipe'))} ${Object.entries(recipeOf(item.id))
          .map(
            ([k, n]) =>
              `<span class="sample ${k} ${s.samples[k] >= n ? 'ok' : 'short'}"><i></i>${esc(tx(SAMPLE_BY_ID[k].short))} ${Math.min(
                s.samples[k],
                n
              )}/${n}</span>`
          )
          .join('')}</p>
         <p class="tip-note">${esc(t(canUnlock(s, item.id) ? 'detail.unlockReady' : 'detail.unlockHint'))}</p>`
      : '';
    html = `
      <div class="tip-head"><span class="tip-ico">${icon('item', item.id)}</span><b>${esc(tx(item.name))}</b>
        <span class="tier">${esc(t('item.tier', { tier: item.tier }))}</span>${costPips(item.cost)}</div>
      <p>${esc(tx(item.desc))}</p>
      ${needs}
      ${probBars(s, item)}
      ${item.tier - s.era >= REDISCOVERY.minGap ? `<p class="tip-note">${esc(t('detail.future'))}</p>` : ''}
      ${obsoleteMult(s, item) < 1 ? `<p class="tip-note warn">${esc(t('detail.obsolete', { pct: Math.round(obsoleteMult(s, item) * 100) }))}</p>` : ''}
      ${locked ? '' : wait}`;
  } else if (focus?.kind === 'miracle' && MIRACLE_BY_ID[focus.id]) {
    const m = MIRACLE_BY_ID[focus.id];
    html = `
      <div class="tip-head"><span class="tip-ico">${icon('miracle', m.id)}</span><b>${esc(tx(m.name))}</b>${costPips(m.cost)}</div>
      <p>${esc(tx(m.desc))}</p>
      <div>${deltaChips(m.effects)}</div>
      ${CONFIG.moods[m.id] ? `<p class="tip-note">${esc(t(`miracle.mood.${m.id}`, { s: CONFIG.moodSeconds }))}</p>` : ''}
      ${wait}`;
  } else if (focus?.kind === 'observe') {
    html = `
      <div class="tip-head"><span class="tip-ico">${icon('observe', 'observe')}</span><b>${esc(t('observe.name'))}</b>${costPips(OBSERVE_COST)}</div>
      <p>${esc(t('observe.desc'))}</p>${wait}`;
  } else if (focus?.kind === 'gather') {
    html = `
      <div class="tip-head"><span class="tip-ico">${icon('gather', 'gather')}</span><b>${esc(t('gather.name'))}</b></div>
      <p>${esc(t('gather.tip'))}</p>
      <div class="gather-table">${SAMPLES.map(
        (k) => `<div><span class="sample ${k.id}"><i></i>${esc(tx(k.short))}</span><b>${esc(deltaText(k.local))}</b></div>`
      ).join('')}</div>${wait}`;
  }
  if (!html) return false;
  if (el._html !== html) {
    el._html = html;
    el.innerHTML = html;
  }
  return true;
}
