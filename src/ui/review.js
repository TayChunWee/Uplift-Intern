// 议会审查（结局）弹层：正常结局是绩效评估表，提前失败是任务中止通知。
import { ENDING_BY_ID } from '../../data/endings.js';
import { ERAS } from '../../data/eras.js';
import { CONFIG } from '../../data/config.js';
import { STATS } from '../../data/stats.js';
import { zoneOf, shownStat, canRollback, rollbackPoint, generationOf, foundedVillages } from '../state.js';
import { gradeOf, breadthOf } from '../resolve.js';
import { incidentOf, ledgerOf, closestCall } from '../incident.js';
import { rescueOf, lessonOf } from '../hindsight.js';
import { ITEM_BY_ID } from '../../data/items.js';
import { INTERPS, INTERP_IDS, STAT_WEIGHT_MODS } from '../../data/interpretations.js';
import { EPILOGUES } from '../../data/epilogues.js';
import { MAX_SCANS } from '../../data/villages.js';
import { MIRACLE_BY_ID } from '../../data/miracles.js';
import { SAMPLE_BY_ID } from '../../data/samples.js';
import { COMBO_BY_ID } from '../../data/combos.js';
import { listSep, t, tx } from '../i18n.js';
import { esc, sentences } from './dom.js';
import { icon } from './icons.js';
import { itemLine, villageNote } from './lines.js';
import { giftChip } from './dossier.js';

/** 正常结局但没拿到 S：把挡住它的原因一条条列出来 */
function whyNotS(s) {
  if (s.failed || gradeOf(s) === 'S') return [];
  const why = [];
  const sent = s.era >= CONFIG.signalEra;
  if (!sent) why.push(t('review.why.era', { era: tx(ERAS[CONFIG.signalEra].name) }));
  if (sent && s.stats.aggression >= 70) why.push(t('review.why.aggression', { n: shownStat(s.stats.aggression) }));
  if (sent && s.stats.faith >= 75) why.push(t('review.why.faith', { n: shownStat(s.stats.faith) }));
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

// ───── 事故曲线（只在提前失败时有）─────
const CURVE_W = 480;
const CURVE_H = 92; // 曲线区的高度，底下还有一行时代的名字
const curveX = (tick, end) => 5 + (tick / end) * (CURVE_W - 16);

/** 把数值往坏处推的一类原因叫什么 */
function causeName(c, up) {
  const n = c.n;
  if (c.kind === 'item') return t('review.by.item', { as: INTERPS[c.id].name, n });
  if (c.kind === 'miracle') return t('review.by.miracle', { name: MIRACLE_BY_ID[c.id].name, n });
  if (c.kind === 'gather') return t('review.by.gather', { what: SAMPLE_BY_ID[c.id].short, n });
  if (c.kind === 'drift') return t(up > 0 ? 'review.by.driftUp' : 'review.by.driftDown');
  return t(`review.by.${c.kind}`, { n });
}

/**
 * 事故曲线：害这一局中止的那条数值从头到尾怎么走的，离开安全区之后是红色；
 * 圆点是把它往坏处推的那几下，颜色对应底下列出的最主要的三类原因。
 */
function incidentView(s, r) {
  const book = ledgerOf(r);
  const top = book.top.map((x) => x.c);
  // 纵轴只取用得到的那一段：冲过头的从最低点画到 100，掉到底的从 0 画到最高点
  const values = r.points.map((p) => p[1]);
  const lo = r.up > 0 ? Math.max(0, Math.min(60, ...values) - 8) : 0;
  const hi = r.up > 0 ? 100 : Math.min(100, Math.max(40, ...values) + 8);
  const curveY = (v) => 5 + ((hi - v) / (hi - lo)) * (CURVE_H - 10);
  const X = (tick) => curveX(tick, s.tick).toFixed(1);
  const Y = (v) => curveY(v).toFixed(1);
  const path = (cls, pts) => (pts.length > 1 ? `<path class="${cls}" pathLength="1" d="M${pts.map(([tick, v]) => `${X(tick)} ${Y(v)}`).join('L')}"/>` : '');
  const band = (cls, a, b) => `<rect class="${cls}" x="0" width="${CURVE_W}" y="${Y(b)}" height="${(curveY(a) - curveY(b)).toFixed(1)}"/>`;
  const bands = r.up > 0 ? band('warn', 80, 90) + band('crisis', 90, 100) : band('warn', 10, 20) + band('crisis', 0, 10);

  // 纵轴只写几个要紧的数：黄区、红区从几点开始
  // 过了 70 礼物就更容易被认成那一种，右边的建议说的就是这条线：也画出来
  const tilt = r.up > 0 && STAT_WEIGHT_MODS.find((m) => m.stat === r.stat);
  const at70 = tilt ? tilt.min - 1 : 0;
  const line = tilt ? `<path class="tilt" d="M0 ${Y(at70)}H${CURVE_W}"/>` : '';
  const ticks = (r.up > 0 ? [80, 90, ...(tilt ? [at70] : [])] : [10, 20]).map((v) => `<text class="tick" x="3" y="${(curveY(v) + (r.up > 0 ? -2 : 9)).toFixed(1)}">${v}</text>`).join('');

  // 时代：竖着的虚线隔开，写得下名字的才写
  const eras = [{ tick: 0, era: 0 }, ...s.log.filter((e) => e.kind === 'era')];
  const ages = eras
    .map((e, i) => {
      const x = curveX(e.tick, s.tick);
      const room = curveX(eras[i + 1]?.tick ?? s.tick, s.tick) - x;
      const name = tx(ERAS[e.era].name);
      const wide = [...name].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e7f ? 11 : 6), 6);
      return `${i ? `<path class="age" d="M${x.toFixed(1)} 5V${CURVE_H - 5}"/>` : ''}${wide <= room ? `<text x="${(x + 3).toFixed(1)}" y="${CURVE_H + 8}">${esc(name)}</text>` : ''}`;
    })
    .join('');

  // 圆点贴在推完之后的那个高度上；同一刻有两下（投偏心的礼物：礼物一下、别的村不满一下）就错开一点
  let last = null;
  const dots = r.marks
    .filter(([, c]) => top.includes(c))
    .map(([tick, c]) => {
      const v = r.points.find((p) => p[0] > tick)?.[1] ?? r.points[r.points.length - 1][1];
      const x = curveX(tick, s.tick) + (last === tick ? 5 : 0);
      last = tick;
      return `<circle class="by ${c.kind} ${c.id ?? ''}" style="--at:${(tick / s.tick).toFixed(3)}" cx="${x.toFixed(1)}" cy="${Y(v)}" r="3.8"/>`;
    })
    .join('');

  const title = t('review.incident', { stat: STATS.find((d) => d.id === r.stat).name, n: generationOf({ tick: r.leftAt }) });
  const [endX, endY] = [curveX(s.tick, s.tick), curveY(r.points[r.points.length - 1][1])];
  const amount = (n) => `<b>${n * r.up > 0 ? '+' : '−'}${Math.abs(n)}</b>`;
  // 列不下的合成"其他"，往回拉的也写出来：不然几项加起来超过 100，看着像算错了
  const causes =
    book.top.map(({ c, n }) => `<li class="by ${c.kind} ${c.id ?? ''}"><i></i>${esc(causeName(c, r.up))} ${amount(n)}</li>`).join('') +
    (book.rest ? `<li class="plain">${esc(t('review.by.rest'))} ${amount(book.rest)}</li>` : '') +
    (book.back ? `<li class="plain">${esc(t('review.by.eased'))} ${amount(-book.back)}</li>` : '');
  return `<div class="incident" style="--left:${(r.leftAt / s.tick).toFixed(3)}"><b>${esc(title)}</b>
      <svg viewBox="0 0 ${CURVE_W} ${CURVE_H + 12}" role="img" aria-label="${esc(title)}">${bands}${line}${ticks}${ages}
        ${path('line', r.points.filter((p) => p[0] <= r.leftAt))}${path('line out', r.points.filter((p) => p[0] >= r.leftAt))}${dots}
        <path class="end" d="M${endX - 5} ${endY - 5}l10 10m0 -10l-10 10"/></svg>
      <ul>${r.from > 0 ? `<li class="since">${esc(t('review.since', { n: generationOf({ tick: r.from }), v: book.start }))}</li>` : ''}${causes}</ul></div>`;
}

// ───── 走完的一局（评估表）─────
const SPARK_W = 150;
const SPARK_H = 40;

/** 三条数值各是怎么走过来的：名字、最后的值，底下一条小曲线。上下两头的色带是黄区和红区，虚线隔开时代 */
function statsView(s, curve) {
  const X = (tick) => (2 + (tick / s.tick) * (SPARK_W - 7)).toFixed(1);
  const Y = (v) => (((100 - v) / 100) * SPARK_H).toFixed(1);
  const band = (cls, a, b) => `<rect class="${cls}" width="${SPARK_W}" y="${Y(b)}" height="${(((b - a) / 100) * SPARK_H).toFixed(1)}"/>`;
  const bands = band('crisis', 90, 100) + band('warn', 80, 90) + band('warn', 10, 20) + band('crisis', 0, 10);
  const ages = s.log.filter((e) => e.kind === 'era').map((e) => `<path class="age" d="M${X(e.tick)} 0V${SPARK_H}"/>`).join('');
  return STATS.map((def, i) => {
    const now = s.stats[def.id];
    const pts = [...(curve ?? []).filter((h) => h[0] < s.tick).map((h) => [h[0], h[i + 1]]), [s.tick, now]];
    const line = pts.length > 2
      ? `<svg viewBox="0 0 ${SPARK_W} ${SPARK_H}" aria-hidden="true">${bands}${ages}<path class="line" pathLength="1" d="M${pts.map(([tick, v]) => `${X(tick)} ${Y(v)}`).join('L')}"/><circle cx="${X(s.tick)}" cy="${Y(now)}" r="3"/></svg>`
      : '';
    return `<span class="${zoneOf(now)}">${esc(tx(def.name))} <b>${shownStat(now)}</b>${line}</span>`;
  }).join('');
}

/** 最险的一次；从没进过红区也值得说一声 */
function closestView(s) {
  const c = closestCall(s);
  const text = c
    ? t('review.closest', { n: generationOf({ tick: c.tick }), stat: STATS.find((d) => d.id === c.stat).name, s: c.left })
    : t('review.neverRed');
  return `<p class="closest${c ? '' : ' never'}">${esc(text)}</p>`;
}

/** 救法里的一步怎么说 */
function stepName(p) {
  if (p.kind === 'miracle') return t('review.rescue.miracle', { name: MIRACLE_BY_ID[p.id].name });
  return t(`review.rescue.${p.id}`) + (p.n > 1 ? ` ×${p.n}` : '');
}

/**
 * 怎么改进，两句话：左边是进红区之后当时还能怎么救（推演过的，见 hindsight.js），右边是针对最主要的原因，下次注意什么。
 * brink：进红区那一刻的状态；没有的话（调试改过数值、回退之后）只写右边那句
 */
function hindsightView(s, r, brink) {
  const { stat, side } = ENDING_BY_ID[s.ending];
  const json = brink?.[stat];
  let left = '';
  if (json) {
    const then = JSON.parse(json);
    const at = { n: generationOf(then), v: shownStat(then.stats[stat]) };
    const way = rescueOf(json, stat, side);
    const ico = way ? icon(way.plan[0].kind, way.plan[0].kind === 'miracle' ? way.plan[0].id : 'gather') : '';
    left = way
      ? `<div class="rescue"><span class="hs-ico">${ico}</span><div><b>${esc(t('review.rescue.title'))}</b><p>${esc(
          t(way.after <= 2 ? 'review.rescue.now' : 'review.rescue.text', { ...at, plan: way.plan.map(stepName).join(t('review.rescue.then')), s: way.after })
        )}</p></div></div>`
      : `<div><div><b>${esc(t('review.rescue.lateTitle'))}</b><p>${esc(t('review.rescue.late'))}</p></div></div>`;
  }
  return `<div class="hindsight">${left}<div><div><b>${esc(t('review.next'))}</b><p>${esc(t(`review.next.${lessonOf(s.ending, r.causes)}`))}</p></div></div></div>`;
}

/** 和上一局比：走得更远、差不多、还是更早停下。没有上一局就是空的 */
function versus(s, last) {
  if (!last) return '';
  // 这一局走完了：只有上次是中途停下的才值得比
  if (!s.failed) return last.failed && s.era >= CONFIG.signalEra ? `<p class="versus farther">${esc(t('review.versus.done', { era: ERAS[last.era].name }))}</p>` : '';
  const now = generationOf(s);
  const id = s.era !== last.era ? (s.era > last.era ? 'farther' : 'earlier') : Math.abs(now - last.gens) < 3 ? 'same' : now > last.gens ? 'longer' : 'shorter';
  return `<p class="versus ${id}">${esc(t(`review.versus.${id}`, { era: ERAS[last.era].name, n: Math.abs(now - last.gens) }))}</p>`;
}

/** 这个村最常把礼物认成什么；次数一样多就看最近的一件。一件都没收到过是 none */
function habitOf(s, village) {
  const mine = s.artifacts.filter((a) => a.village === village);
  if (!mine.length) return 'none';
  const count = (id) => mine.filter((a) => a.interp === id).length;
  const top = Math.max(...INTERP_IDS.map(count));
  return [...mine].reverse().find((a) => count(a.interp) === top).interp;
}

/** 评估表的附件：各村收过什么、是什么脾气（先涂黑，点一下揭开；完全观察过的本来就知道）、后来怎么样了 */
function villageSheet(s, uncovered) {
  // 同一种去向有几句可选，从哪一句开始看种子，同一局里不重样
  const start = [...s.seed].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const used = {};
  const rows = foundedVillages(s).map((v, i) => {
    const habit = habitOf(s, v.id);
    const lines = EPILOGUES[habit];
    const line = lines[(start + (used[habit] = (used[habit] ?? -1) + 1)) % lines.length];
    // 排不下的写成"+6"，不然看着像少了几件
    const got = s.artifacts.filter((a) => a.village === v.id);
    const over = got.length > 11 ? got.length - 10 : 0;
    const chips = (over ? `<span class="vmore">+${over}</span>` : '') + got.slice(over).map((a) => giftChip(a, 0, true)).join('');
    const known = v.scans >= MAX_SCANS || uncovered?.has(v.id);
    return `<li><div class="vhead"><b>${esc(tx(v.name))}</b><span class="vgift-row">${chips}</span></div>
      <button class="redact${known ? ' open' : ''}" data-action="unredact" data-village="${v.id}" style="--bar: ${[62, 48, 70, 55, 66, 50][i % 6]}%"${known ? ' disabled' : ` title="${esc(t('review.uncover'))}" aria-label="${esc(t('review.uncover'))}"`}><span>${esc(villageNote(s, v, 'reveal'))}</span></button>
      <p>${esc(tx(line))}</p></li>`;
  });
  return `<div class="review-sheet"><div class="review-title">${esc(t('review.sheet'))}</div>
    <div class="review-sub">${esc(t('review.sheetSub'))}</div><ul>${rows.join('')}</ul></div>`;
}

/**
 * 结局前的一小段：发出信号 → 等回应 → 地面的回应。stage 0–4 决定显示到第几行，最后一步才出现按钮。
 * 没走到无线电时代（议会等不下去了）时，换一套开场的说法。
 */
export function renderSignal(el, s, { stage }) {
  const ending = ENDING_BY_ID[s.ending];
  const sent = s.era >= CONFIG.signalEra;
  el.className = 'overlay open low';
  el.innerHTML = `
    <div class="signal-card stage-${stage}" role="dialog" aria-modal="true"${stage < 4 ? ' data-action="skip-signal"' : ''}>
      <div class="signal-wave ${sent ? '' : 'flat'}"><i></i><i></i><i></i><i></i><i></i></div>
      <p class="signal-line l1">${esc(t(sent ? 'signal.sent' : 'signal.termLead'))}</p>
      <p class="signal-line l2">${esc(t(sent ? 'signal.wait' : 'signal.termWait'))}</p>
      <blockquote class="signal-reply l3">${sentences(tx(ending.text))}</blockquote>
      <button class="btn primary l4" data-action="open-review">${esc(t('signal.toReview'))}</button>
    </div>`;
}

/** 提前失败：星球上正演着他们怎么了，底下是结局的名字和那段话。点一下（或按空格）落下任务中止通知 */
export function renderDownfall(el, s) {
  const ending = ENDING_BY_ID[s.ending];
  el.className = 'overlay open low';
  el.innerHTML = `
    <div class="downfall" data-action="skip-downfall">
      <div role="status"><b>${esc(tx(ending.name))}</b><span>${sentences(tx(ending.text))}</span><small>${esc(t('review.goOn'))}</small></div>
    </div>`;
}

/** excuse：失败时实习生说的那句辩解 { en, zh }（语音念的是英文，这里是字幕）。uncovered：附件里已经揭开的村。curve：每秒记一次的数值（incident.js）；brink：进红区那一刻的状态（hindsight.js）；last：上一局 { era, gens }，没有就是第一局 */
export function renderReview(el, s, { open, excuse = null, uncovered = null, curve = null, brink = null, last = null }) {
  if (!open || s.phase !== 'review') {
    el.innerHTML = '';
    el.className = 'overlay';
    return;
  }
  const ending = ENDING_BY_ID[s.ending];
  const rediscovered = s.artifacts.filter((a) => a.rediscovered).length;
  const why = whyNotS(s);
  const odd = strangest(s);
  const combos = s.combos.map((id) => tx(COMBO_BY_ID[id].name)).join(listSep());
  const what = curve && incidentOf(s, curve);
  const incident = what ? incidentView(s, what) + hindsightView(s, what, brink) : '';
  el.className = 'overlay open';
  el.innerHTML = `
    <div class="review-desk"><div class="review-card${s.failed ? ' fail' : ''}${incident ? ' told' : ''}" role="dialog" aria-modal="true" tabindex="-1">
      <div class="review-head">
        <div>
          <div class="review-title">${esc(t(s.failed ? 'review.failTitle' : 'review.title'))}</div>
          <div class="review-sub">${esc(t(s.failed ? 'review.failSub' : 'review.subtitle'))}</div>
        </div>
        <div class="grade"><span>${esc(t('review.grade'))}</span><b>${esc(gradeOf(s))}</b></div>
      </div>
      <h1 class="ending-name">${esc(tx(ending.name))}</h1>
      <p class="ending-text">${sentences(tx(ending.text))}</p>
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
      ${incident || `<div class="review-stats">${statsView(s, curve)}</div>`}
      ${s.failed ? '' : closestView(s)}
      <p class="review-facts">${[
        s.failed ? t('review.stopped', { n: generationOf(s) }) : t('review.genValue', { n: generationOf(s) }),
        tx(ERAS[s.era].name),
        t('review.gifts', { n: s.artifacts.length, k: breadthOf(s) }),
        combos && t('review.combosWere', { list: combos }),
        rediscovered && t('review.by.rediscover', { n: rediscovered }),
        !s.failed && `${t('review.seed')} ${s.seed}`, // 失败通知里地方紧，种子写在"再去同一颗星球"的悬停说明里（顶栏也有）
      ]
        .filter(Boolean)
        .map((f) => `<span>${esc(f)}</span>`)
        .join('')}</p>
      ${versus(s, last)}
      ${s.rollbackUsed ? `<p class="review-note">${esc(t('review.rollbackUsed'))}</p>` : ''}
      <div class="review-actions">
        ${canRollback(s) ? `<button class="btn primary" data-action="rollback" title="${esc(t('review.rollbackTip'))}">${esc(t('review.rollback', { n: generationOf(JSON.parse(rollbackPoint(s))) }))}</button>` : ''}
        <button class="btn ${canRollback(s) ? '' : 'primary'}" data-action="new-run">${esc(t('review.newRun'))}</button>
        <button class="btn" data-action="replay-seed" title="${esc(`${t('review.seed')} ${s.seed}`)}">${esc(t('review.replay'))}</button>
        <button class="btn" data-action="close-review">${esc(t('review.close'))}</button>
      </div>
    </div>${villageSheet(s, uncovered)}</div>`;
  // 键盘：焦点放到这张纸上，按 Tab 就到第一个按钮。不直接放在按钮上：玩家多半还在连按空格跳过演出
  el.querySelector('.review-card').focus({ preventScroll: true });
}
