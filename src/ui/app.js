// 界面总控：搭布局、推进时间、分发点击和拖拽、调用各部分重绘。星球是主角，其他都是浮在四周的小块。
// 实时玩法：每一帧把真实时间换成引擎的步数（stepGame），再照着 state.log 里新出现的条目更新日志和星球。
import { icon } from './icons.js';
import {
  createGame, dropItem, canDropItem, castMiracle, canCastMiracle, observeVillage, isVillageFounded, rollback,
  gather, canGather, unlockItem, canUnlock, isUnlocked, missingFor, suggestUnlock, cooldownLeft, zoneOf, envyOf, wasLeftOut, envyCost,
  foundedVillages, isVillageRevealed, generationOf,
} from '../state.js';
import { interpretProbabilities } from '../interpret.js';
import { envyAfter, itemLine, rediscoverLine, villageNote, whyLine } from './lines.js';
import { showcaseOf } from './showcase.js';
import { stepGame, crisisLeft } from '../resolve.js';
import { record, dueToRecord, incidentOf, pushedBy } from '../incident.js';
import { freeze, lessonOf } from '../hindsight.js';
import { autoRun, makeStrategyRng } from '../autoplay.js';
import { randomSeedString } from '../rng.js';
import { CONFIG } from '../../data/config.js';
import { ERAS } from '../../data/eras.js';
import { ITEM_BY_ID } from '../../data/items.js';
import { MIRACLES, MIRACLE_BY_ID } from '../../data/miracles.js';
import { INTERPS, INTERP_IDS } from '../../data/interpretations.js';
import { COMBO_BY_ID } from '../../data/combos.js';
import { MAX_SCANS } from '../../data/villages.js';
import { SAMPLE_BY_ID, GATHER, STARTING_ITEMS } from '../../data/samples.js';
import { getLang, setLang, listSep, t, tx } from '../i18n.js';
import { applyStaticI18n, statLabel, deltaText, deltaChips, sentences } from './dom.js';
import { renderTopbar, refreshTopbar, renderStats, refreshStats, popStats } from './hud.js';
import { renderFeed, appendFeed, followFeed } from './chronicle.js';
import { renderCargo, refreshCargo, renderTip, waitText } from './cargo.js';
import { renderDossier, villageTag } from './dossier.js';
import { renderReview, renderSignal, renderDownfall } from './review.js';
import { EXCUSES } from '../../data/excuses.js';
import { renderDebug, applyDebugForm } from './debug.js';
import { renderMenu, showVolume } from './menu.js';
import { storyPlan, updateStory, holdStory, storyReady } from './story.js';
import { CREDITS_SECONDS, updateCredits } from './credits.js';
import { isPhoneEntry, partsOf, partText, heedParts, warnByKey, renderPhoneBar, renderPhone } from './phone.js';
import { cardSecs, readSecs, toastSecs } from './reading.js';
import { newBoss, bossNote } from './boss.js';
import { newLull, noteLull, festivalsDue, heldFestival } from './lull.js';
import { createPlanet } from './planet/index.js';
import { isPinch, wheelZoom } from './planet/scale.js';
import { createAudio } from './audio.js';
import { applyMotion, calm, calmBySystem, setMotion } from './motion.js';
import { makePace, slowDown } from './pace.js';
import { focusKey, isGoOn, losesRun, makeGuard, refocus, rove, wantedName } from './input.js';
import { applyUiScale, setUiSize, uiScale, uiSize, uiSizeMatters } from './uiscale.js';

const COACH_KEY = 'upliftIntern.coachDone';
const STORY_KEY = 'upliftIntern.storySeen'; // 开场故事看过了（第一次点"开始任务"时自动播一遍）
const CREDITS_KEY = 'upliftIntern.creditsSeen'; // 制作名单看过了（第一次通关成功时自动播一遍）
// "看过了"的标记。有的浏览器（或嵌在别的页面里时）不让存东西：这次打开期间先记在内存里，
// 不然每开一局都会被当成第一次玩，故事和引导又从头来一遍
const seenHere = new Set();
const wasSeen = (key) => {
  if (seenHere.has(key)) return true;
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};
const markSeen = (key) => {
  seenHere.add(key);
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* 不让存就算了 */
  }
};
const GOT_TIME = 1700; // 点到样本后，“采到了什么”在鼠标旁边留这么久（毫秒），飞船这时正在把东西吸上去
const CRISIS_LINGER = 4; // 危机解除后，危机的曲子再放这么久才换回平时的（秒），免得来回跳
// 新手引导的步骤：投下第一件东西 → 看它被当成什么 → 采集 → 解锁 → 看住数值
const COACH = ['drop', 'reveal', 'gather', 'unlock', 'stats'];

const LAYOUT = `
  <canvas id="sky" class="sky-canvas"></canvas>
  <canvas id="planet" class="planet-canvas" role="img" data-i18n-label="stage.canvasLabel"></canvas>
  <div id="vlabels" class="vlabels"></div>
  <div class="console">
    <header class="topbar" id="topbar"></header>
    <main class="grid">
      <section class="col left card">
        <button class="phone-bar" id="phonebar" data-action="phone-toggle"></button>
        <h2 data-i18n="feed.title"></h2>
        <div id="chronicle" class="chronicle"></div>
        <div id="dossier" class="dossier"></div>
        <div class="phone" id="phone"></div>
      </section>
      <section class="col center">
        <div class="stage" id="stage">
          <div class="toast" id="toast" role="status" aria-live="polite"></div>
          <div class="sr-only" id="live" aria-live="assertive"></div>
          <div class="year-label" id="yearlabel"></div>
          <div class="pause-badge" id="pausebadge" data-i18n="stage.paused"></div>
          <div class="coach" id="coach"></div>
          <div class="quote-pop" id="quote"><div class="quote-body" aria-live="polite"></div><button class="card-close" data-action="card-close" data-i18n-label="stage.cardClose">×</button></div>
          <div class="stage-tools">
            <span class="stage-hint" id="stagehint"></span>
            <button class="btn round" data-action="zoom-out" data-i18n-label="stage.zoomOut">−</button>
            <button class="btn round" data-action="zoom-in" data-i18n-label="stage.zoomIn">+</button>
          </div>
        </div>
        <footer class="statsbar card" id="stats"></footer>
      </section>
      <aside class="col right" id="cargo"></aside>
    </main>
    <div class="overlay" id="overlay"></div>
    <div class="menu" id="menu"></div>
    <div id="debug"></div>
    <div class="tip" id="tip"></div>
  </div>`;

/** 跟着鼠标走的小牌子放在 (x, y) 上头。鼠标坐标是屏幕像素，牌子放大过，写进去之前要除回来 */
const atMouse = (x, y) => `translate(${x / uiScale()}px, ${y / uiScale()}px) translate(-50%, -160%)`;

export function mountUI(root, { seed, debug }) {
  applyUiScale();
  applyMotion();
  root.innerHTML = LAYOUT;
  const $ = (id) => root.querySelector('#' + id);
  const els = {
    canvas: $('planet'),
    topbar: $('topbar'),
    dossier: $('dossier'),
    chronicle: $('chronicle'),
    phonebar: $('phonebar'),
    phone: $('phone'),
    cargo: $('cargo'),
    stats: $('stats'),
    overlay: $('overlay'),
    menu: $('menu'),
    debug: $('debug'),
    hint: $('stagehint'),
    toast: $('toast'),
    pause: $('pausebadge'),
    coach: $('coach'),
    quote: $('quote'),
    tip: $('tip'),
  };
  followFeed(els.chronicle);

  let state;
  let strategyRng;
  let reviewOpen = false;
  const fresh = makeGuard(); // 画面刚换过（故事、开局、回应、通知、评估表……）：紧跟着的几下点击和按键不算
  const openers = []; // 设置和确认框各是从哪个按钮打开的（只记用键盘的）：关掉之后焦点放回去，不用从头按 Tab
  let debugCollapsed = true; // 默认收起，免得挡住界面
  // armed：点选后等着点星球的东西；detail：说明卡正在讲的东西；speed：0 = 暂停，1、2 = 倍速
  const audio = createAudio();
  // menu：null = 在游戏里；'title' = 主页面；'settings' = 设置面板。menuFrom：设置是从主页面还是从游戏里打开的
  const ui = { armed: null, detail: null, speed: 1, resume: 1, muted: audio.isMuted(), menu: 'title', menuFrom: 'title' };
  ui.curve = []; // 三条数值每秒记一次，提前失败时用来画事故曲线（incident.js）。回退后自动截掉后面的
  ui.heed = null; // 上次出事的那条数值和该注意什么（lessonLearned），只在内存里
  ui.last = null; // 上一局怎么结束的（只记到关掉页面为止，不存到设备上）：开场白和评估表会提到它
  ui.brink = {}; // 三条数值各自最近一次进红区时的完整状态，失败时用来推演当时还来不来得及（hindsight.js）
  ui.uncovered = new Set(); // 评估表附件里已经揭开的是哪几个村（换语言、合上再打开都还是揭开的）
  ui.lastSeen = -1; // 最近观察或点过名字的村（线索板放不下时只展开它的线索）
  let started = false; // 玩家有没有从主页面进过游戏
  // 手机：parts = 已经收到的消息；queue = 还在路上的（一条条隔一会儿出现）；auto = 是开局自动弹出来的；shown = 最新一条已经亮了几秒
  const phone = { open: false, auto: false, parts: [], queue: [], clock: 0, shown: 99, dots: false, unread: 0, alert: false, stat: null, secs: -1, at: -1e9 };
  const HURRY = 15; // 危机倒计时剩这么多秒时再响一次，画面边缘泛红
  let hurried = {}; // 哪几条数值这一次危机已经响过一次「快没时间了」的提醒
  let arriving = 0; // 开新局的入场动画还剩多久（秒）；这期间游戏时间不走
  let crisisHold = 0; // 危机的曲子还要放多久（秒）
  const ARRIVE_TIME = 2.6;
  let coach = -1; // 新手引导讲到第几步；-1 = 不显示
  let coachClock = 0; // 当前这一步已经显示了多久（秒）
  let tipTile = null; // 悬停提示正挂在哪个格子上
  let card = null; // 舞台底部那张卡片 { left: 还留几秒, age: 已经亮了几秒 }；没亮着是 null
  let cardFade = null;
  let lastVillage = -1; // 最近一件礼物是哪个村认下的：换时代的光从那儿扫出来
  const stageQueue = []; // 排着队等上舞台的演出 { kind: 'era' | 'card', run }
  let stageHold = 0; // 舞台还要被现在这一件占多久（秒）
  let refused = null; // 按在一个现在用不了的格子上：真的往外拖了才说明原因
  let endTimers = []; // 结局演出用的定时器
  let signalStage = -1; // 信号回应演到第几步；-1 = 没在演
  let downfallAt = 0; // 失败演出是什么时候开始的（毫秒）；0 = 没在演
  let excuse = null; // 这次失败说的那句辩解
  let fails = 0; // 这次打开页面以来失败了几次（决定说哪一句）
  let drag = null; // 正在进行的拖拽
  let suppressClick = false;
  let kbdAt = null; // 不用鼠标时，现在选中的是哪里 { village, p, kind, thing }；kind、thing（那棵树、那只动物）只有采集用
  let kbdOrder = null; // 按 Tab 时各村的先后
  let tabbing = false; // 最近一次是按的 Tab 还是鼠标
  let byKeys = false; // 小牌子现在贴着键盘选中的地方，还是跟着鼠标
  let bump = null; // 键盘接手之后，鼠标第一次动的时候在哪
  let mutedTile = null; // 刚点过的神迹格子：鼠标不移开就不再弹提示挡着画面
  let tickErrors = 0;
  let toastTimer = null;
  let seen = 0; // state.log 里已经显示到第几条
  let lull = newLull(); // 多久没有新鲜事了（lull.js），决定村里什么时候过节
  let acc = 0; // 还没凑够一步的时间
  let lastNow = performance.now();
  let detailClock = 0;

  const planet = createPlanet(
    { canvas: els.canvas, sky: $('sky'), stage: $('stage'), yearEl: $('yearlabel'), labelsEl: $('vlabels') },
    {
      // 点村名牌转过去：菜单开着、手里拿着物品时不算（那时点一下是在投放）；拿着采集时只有画面边上的那些算
      canJump: () => !ui.menu && ui.armed?.kind !== 'item' && (ui.armed?.kind === 'gather' ? 'far' : true),
      // 手里拿着"观察"时点村名 = 观察那个村。返回 true = 这一下已经用掉了，不用再转过去
      onLabel: (i) => {
        if (ui.armed?.kind !== 'observe' || state.phase !== 'play') return false;
        useOn(ui.armed, i, null, false);
        return true;
      },
      onPick: (hit) => {
        if (ui.menu || !ui.armed || !hit || state.phase !== 'play') return;
        if (ui.armed.kind === 'gather') {
          if (!gotTwice(hit.p)) gatherAt(hit.p, true);
        } else if (ui.armed.kind === 'item' && !hit.ok) refuseDrop(hit.why);
        else if (hit.village < 0) toast(t('toast.tooFar'));
        else useOn(ui.armed, hit.village, hit.p, false);
      },
    }
  );

  // 第一局不把所有东西一次摆出来：高级物品先收着、神迹区先收起、后几条简报晚一点发
  const INTRO_FIRST = new Set([1, 2, 4, 5]);
  const introIndex = (key) => Number(/^phone\.intro\.(\d+)$/.exec(key)?.[1] ?? 0);

  /** 开着菜单或结局弹层时，底下的界面不能被键盘和鼠标碰到 */
  function syncModal() {
    const menu = !!ui.menu;
    const covered = menu || els.overlay.classList.contains('open');
    for (const node of [els.topbar, root.querySelector('.grid')]) if (node.inert !== covered) node.inert = covered;
    if (els.overlay.inert !== menu) els.overlay.inert = menu;
    // 结局正演着：四周的界面都收起来，只留星球和底下的字
    root.classList.toggle('showing', !menu && !reviewOpen && (downfallAt > 0 || signalStage >= 0));
  }

  /** 搭结构。只在开局、换语言、换时代、解锁、结局这类时候调用；平时每帧走 refresh() */
  function render() {
    const at = focusKey(); // 下面几块整个重搭，焦点会丢：用键盘解锁一件物品，再按一下回车想拿起来，以前什么都不会发生
    renderTopbar(els.topbar, state, { debug });
    renderDossier(els.dossier, state, ui.lastSeen);
    renderCargo(els.cargo, state, ui);
    renderStats(els.stats, state);
    if (signalStage >= 0 && state.phase === 'review' && !reviewOpen) renderSignal(els.overlay, state, { stage: signalStage });
    else if (downfallAt && state.phase === 'review') renderDownfall(els.overlay, state);
    else renderReview(els.overlay, state, { open: reviewOpen, excuse, uncovered: ui.uncovered, curve: ui.curve, brink: ui.brink, last: ui.last });
    if (debug) renderDebug(els.debug, state, { collapsed: debugCollapsed });
    planet.setLabels(state.villages.map((v, i) => (isVillageFounded(state, i) ? { text: tx(v.name), tag: villageTag(v) } : null)));
    document.title = root.querySelector('.brand')?.textContent || document.title;
    els.chronicle.dataset.empty = t('feed.empty');
    drawPhone();
    renderCoach();
    refresh();
    updateTip();
    if (document.activeElement === document.body) refocus(at); // 通知弹出来时焦点已经归它了，不要抢
  }

  /** 左栏的线索板单独重画（揭晓、观察之后）：键盘焦点留在原来的村名上 */
  function redrawDossier() {
    const at = focusKey();
    renderDossier(els.dossier, state, ui.lastSeen);
    if (document.activeElement === document.body) refocus(at);
  }

  /** 每帧：只更新会变的数字、进度和格子状态 */
  function refresh() {
    syncModal();
    if (kbdAt && (!ui.armed || drag?.started)) kbdPick(null);
    // 有数值离开安全区，说明该让玩家看到神迹了
    if (ui.firstGame && !ui.kitOpen && (state.era > 0 || Object.values(state.stats).some((v) => zoneOf(v) !== 'safe'))) ui.kitOpen = true;
    refreshTopbar(els.topbar, state, ui);
    refreshStats(els.stats, state, previewNow());
    refreshCargo(els.cargo, state, ui);
    renderHint();
    els.pause.classList.toggle('on', ui.speed === 0 && state.phase === 'play');
    // 手里拿着物品（正在拖，或点选后等着点星球）：星球上标出哪里能投、哪里不能投
    planet.setZones(state.phase === 'play' && ((drag?.started && drag.kind === 'item') || ui.armed?.kind === 'item'));
    // 背景声跟着时代和数值走：有数值离开安全区就多一层不安
    let tension = 0;
    if (state.phase === 'play') {
      for (const v of Object.values(state.stats)) {
        const z = zoneOf(v);
        tension = Math.max(tension, z === 'crisis' ? 1 : z === 'warn' ? 0.35 : 0);
      }
    }
    audio.setMood(state.era, tension);
    // 危机：找出最快要到点的那一条。手机的通知条变红并显示它还剩几秒；剩 15 秒时再响一次，画面边缘泛红
    let worst = null;
    if (state.phase === 'play') {
      for (const id of Object.keys(state.crisis)) {
        const left = crisisLeft(state, id);
        if (left != null && (!worst || left < worst.left)) worst = { stat: id, left };
      }
    }
    for (const id of Object.keys(hurried)) if (!state.crisis[id] || state.phase !== 'play') delete hurried[id];
    const danger = !!worst && worst.left <= HURRY;
    if (danger && !hurried[worst.stat]) {
      hurried[worst.stat] = true;
      audio.play('crisis');
    }
    root.classList.toggle('danger', danger);
    const secs = worst ? Math.ceil(worst.left) : -1;
    if (!!worst !== phone.alert || secs !== phone.secs || (worst?.stat ?? null) !== phone.stat) {
      phone.alert = !!worst;
      phone.secs = secs;
      phone.stat = worst?.stat ?? null;
      drawPhoneBar();
    }
  }

  // ───── 手机：上司的消息 ─────
  const phoneTyping = () => phone.queue.length > 0 && !ui.menu && arriving <= 0;

  const TYPING = 0.8; // 通知条上的三个点至少亮这么久（秒），再换成下一句
  /** 通知条上只看得见最新一条：手机收着时，先留够读完它的时间，再轮到下一条。返回还要留几秒 */
  function barHold() {
    const last = phone.parts[phone.parts.length - 1];
    return last && !phone.open && !phone.alert ? readSecs(partText(last)) - phone.shown : 0;
  }

  function drawPhoneBar() {
    const last = phone.parts[phone.parts.length - 1];
    // 倒计时里只有说这条数值的话才先让人看几秒，别的话（比如信仰变黄）留在手机里，通知条一直是倒计时
    const now = last?.about === phone.stat && performance.now() - phone.at < (last.key?.startsWith('phone.help') ? 10000 : 4500);
    renderPhoneBar(els.phonebar, {
      last,
      unread: phone.unread,
      typing: phoneTyping() && barHold() <= 0,
      alert: phone.alert,
      alertText: phone.alert && !now ? t('phone.alert', { stat: statLabel(phone.stat), s: phone.secs }) : '',
      open: phone.open,
    });
  }

  function drawPhone() {
    drawPhoneBar();
    renderPhone(els.phone, { open: phone.open, parts: phone.parts, typing: phoneTyping() });
  }

  /** 一条日志在手机上变成哪几条消息：本来就进手机的，加上上司对这件事的短评（boss.js） */
  function phoneParts(e) {
    const note = bossNote(e, phone.boss);
    // 同一条警告、同一种危机，这一局里第几次了
    const nth = e.kind === 'warn' || e.kind === 'crisis' ? (phone.told[e.kind + e.key] = (phone.told[e.kind + e.key] ?? -1) + 1) : 0;
    const pull = e.side === 'high' ? -1 : 1;
    const canPull = MIRACLES.some((m) => (m.effects[e.stat] ?? 0) * pull > 0 && canCastMiracle(state, m.id));
    const help = e.kind === 'crisis' && ui.firstGame && !phone.told.help && (canPull ? 'now' : 'wait');
    if (help) phone.told.help = true;
    let by = e.kind === 'warn' ? warnByKey(e, pushedBy(state, ui.curve, e.stat, e.side, e.tick)[0]?.kind) : null;
    if (by && phone.told[by]) by = null; // 同一个原因一局只说一次
    if (by) phone.told[by] = 1;
    const parts = partsOf(e, { nth, help, by, again: !ui.firstGame, seed: state.seed, after: ui.last?.seed === state.seed ? 'same' : ui.last?.ending });
    const heed = phone.told.heed ? [] : heedParts(e, ui.heed);
    if (heed.length) phone.told.heed = true; // 一局只提一次
    return [...parts, ...heed, ...(note ? [{ gen: e.gen, cls: 'vrell', ...note, vars: { ...note.vars, village: state.villages[e.village]?.name }, wait: 2.6, ping: true }] : [])];
  }

  /** 照着 state.log 重建手机里的消息。instant：全部直接显示（回退、调试之后）；否则排队一条条来（开局） */
  function phoneLoad(instant) {
    phone.boss = newBoss();
    phone.told = {};
    phone.later = [];
    phone.parts = [];
    phone.queue = [];
    phone.shown = 99;
    phone.unread = 0;
    phone.open = false;
    phone.auto = false;
    for (const e of state.log) {
      for (const part of phoneParts(e)) {
        const n = introIndex(part.key);
        if (!instant && ui.firstGame && n && !INTRO_FIRST.has(n)) phone.later.push(part);
        else (instant ? phone.parts : phone.queue).push(part);
      }
    }
    phone.clock = phone.queue[0]?.wait ?? 0;
    drawPhone();
  }

  function phoneQueue(parts) {
    if (!parts.length) return;
    if (!phone.queue.length) phone.clock = parts[0].wait;
    phone.queue.push(...parts);
  }

  /**
   * 刚发生的事排在哪：危机马上说，前面还没说完的闲话一次放进手机里；警告插到最前面；
   * 别的（比如对刚才那件礼物的点评）插在开局简报前面，简报晚一点说也对，点评过一会儿就对不上了
   */
  function phoneEnqueue(e) {
    const parts = phoneParts(e);
    if (!parts.length) return;
    if (e.kind === 'crisis') {
      phone.parts.push(...phone.queue);
      if (!phone.open) phone.unread += phone.queue.length;
      phone.queue = [];
    }
    const brief = phone.queue.findIndex((p) => introIndex(p.key) > 0);
    const at = e.kind === 'warn' ? 0 : brief < 0 ? phone.queue.length : brief;
    if (at === 0) phone.clock = parts[0].wait;
    phone.queue.splice(at, 0, ...parts);
  }

  /** 每帧：到时间了就让下一条消息出现。主页面开着、入场动画还没完的时候先不发 */
  function phoneTick(dt) {
    if (ui.menu || arriving > 0) return;
    phone.shown += dt;
    if (!phone.queue.length) return;
    phone.clock -= dt;
    const hold = barHold();
    if (phone.dots !== hold <= 0) {
      phone.dots = hold <= 0;
      drawPhoneBar();
    }
    // 不用等前一条读完的：手机开着（每一条都留在上面）、倒计时里、警告这类马上要说的（wait 是 0）
    const now = phone.open || phone.alert || !phone.queue[0].wait;
    if (phone.clock > 0 || (!now && hold > -TYPING)) return;
    const part = phone.queue.shift();
    part.gen = Math.max(part.gen, phone.parts[phone.parts.length - 1]?.gen ?? 0); // 被警告插了队的闲话：代数不倒着写
    phone.shown = 0;
    for (const old of phone.parts) old.fresh = false;
    part.fresh = true;
    phone.parts.push(part);
    phone.at = performance.now();
    if (!phone.open) phone.unread++;
    if (part.ping) audio.play('msg');
    phone.clock = phone.queue[0]?.wait ?? 0;
    drawPhone();
  }

  function setPhone(open, auto = false) {
    phone.open = open;
    phone.auto = open && auto;
    if (open) phone.unread = 0;
    for (const old of phone.parts) old.fresh = false;
    drawPhone();
  }

  // ───── 开新局的入场动画：星球从远处飞近，界面从四边滑进来。只是演出，这期间游戏时间不走 ─────
  function beginArrival() {
    fresh.arm(true); // 连按空格跳过故事的人：后面几下不要按在刚开始的游戏上
    if (calm()) return endArrival();
    arriving = ARRIVE_TIME;
    root.classList.add('arriving');
    planet.arrive(t('stage.arrive'));
    audio.play('arrive');
    drawPhone();
  }

  function endArrival() {
    arriving = 0;
    root.classList.remove('arriving');
    // 第一次玩：手机自己弹出来，简报一条条发过来；以后的局只在通知条上提示有新消息
    if (coach === 0 && phone.queue.length) setPhone(true, true);
    else drawPhone();
  }

  // ───── 新手引导：第一局一步一步提示。只是界面上的提示，不影响结算 ─────
  const coachSeen = () => wasSeen(COACH_KEY);

  function renderCoach() {
    const step = state.phase === 'play' ? COACH[coach] : undefined;
    els.coach.classList.toggle('on', !!step);
    // 投放仓和数值条按这个标记给对应的格子加一圈提示
    els.cargo.dataset.coach = step ?? '';
    els.stats.dataset.coach = step ?? '';
    if (!step) return;
    els.coach.innerHTML = `<span class="coach-step">${coach + 1}/${COACH.length}</span><span class="coach-text"></span><button class="coach-skip" data-action="coach-skip"></button>`;
    // 第一步说"时间还停着"：玩家自己按了空格、或者先去采集了，时间已经在走，就换一句
    const key = step === 'drop' && ui.speed > 0 ? 'dropGo' : step;
    els.coach.querySelector('.coach-text').textContent = t(`coach.${key}`, { item: ITEM_BY_ID.ember.name });
    els.coach.querySelector('.coach-skip').textContent = t('coach.skip');
  }

  function coachSet(i) {
    coach = i;
    coachClock = 0;
    // 讲到采集那一步（或整个跳过）时，把留下的几条简报发出去
    if (i >= COACH.indexOf('gather') && phone.later?.length) {
      phoneQueue(phone.later.splice(0));
    }
    if (coach >= COACH.length) {
      coach = -1;
      markSeen(COACH_KEY);
    }
    renderCoach();
  }

  const coachDone = (step) => {
    if (COACH[coach] === step) coachSet(coach + 1);
  };

  /** 有些步骤玩家可能已经自己做过了，有些只需要看一会儿 */
  function coachCheck(dt) {
    const step = COACH[coach];
    if (!step) return;
    if (!card) coachClock += dt; // 卡片在的时候引导让开了，看不见：这段时间不能算"已经看过一会儿"
    if (step === 'gather' && Object.values(state.samples).some((n) => n > 0)) coachDone('gather');
    else if (step === 'unlock' && (state.unlocked.length > STARTING_ITEMS.length || coachClock > 90)) coachDone('unlock');
    else if (step === 'stats' && coachClock > 10) coachDone('stats'); // 只算没被卡片挡住的时间，10 秒够读完；再久就是挡路
  }

  /** 采集的标签：第一行拿到什么，第二行有没有人看见、看见了会怎样 */
  function gatherLabel(probe) {
    const seen = probe.village >= 0;
    const sample = SAMPLE_BY_ID[probe.kind];
    const got = t('toast.gather', { n: seen ? GATHER.villageYield : GATHER.wildYield, name: sample.name });
    return `${got}\n${seen ? t('gather.seen', { village: state.villages[probe.village].name, moved: deltaText(sample.local) }) : t('gather.unseen')}`;
  }

  /** 这一下要是做了，会把哪几条数值推到哪里：只预告结果确定的部分（神迹、采集、偏心惹的不满）。礼物会被看成什么没人知道，不预告 */
  function previewNow() {
    if (state.phase !== 'play' || ui.menu) return null;
    if (drag?.started) return drag.kind === 'miracle' ? MIRACLE_BY_ID[drag.id].effects : drag.local;
    if (ui.armed && aim.local) return aim.local;
    return ui.detail?.kind === 'miracle' ? MIRACLE_BY_ID[ui.detail.id].effects : null;
  }

  /** 这里不能投：写在鼠标旁边，下面一行是原因，不用松了手、点了一下才知道 */
  const badSpot = (why) => `${t('drop.no')}\n${t(`drop.why.${why}`)}`;

  /** 拿着“观察”停在一个村子上：哪个村、已经看出多少 */
  function observeLabel(village) {
    const v = state.villages[village];
    const note = v.scans >= MAX_SCANS ? t('observe.known') : villageTag(v);
    return tx(v.name) + (note ? `\n${note}` : '');
  }

  /** 鼠标旁边的小牌子写什么。no = true 时前面加禁止标志 */
  function fillTag(g, label, no) {
    const key = (no ? '!' : '') + label;
    if (g._key === key) return;
    g._key = key;
    g.replaceChildren();
    if (no) g.insertAdjacentHTML('afterbegin', icon('misc', 'forbid'));
    g.append(label);
  }

  /** 已经观察清楚的村子：这件东西在那里会被看成什么的概率。没摸清的村返回空串 */
  function villageOdds(itemId, village) {
    if (village < 0 || !isVillageRevealed(state, village)) return '';
    const p = interpretProbabilities(state, ITEM_BY_ID[itemId], village);
    return INTERP_IDS.map((id) => `${tx(INTERPS[id].name)} ${Math.round(p[id] * 100)}%`).join(' · ');
  }

  // "先点物品、再点村落"的投法：鼠标停在已经领先太多的村落上时，鼠标旁边出现和拖拽时一样的橙色提醒
  // 点选"采集"时：鼠标指着的那样东西能拿几份、有没有人看见、看见了哪条数值会动
  let armTip = null;
  let aim = { x: -1, y: -1, local: null }; // 鼠标最后在哪、那里采一下会推动哪几条数值（没人看见就是 null）
  let got = null; // 刚点到的样本 { x, y, until, text }
  /** 刚采到东西、鼠标还没挪开：这一会儿气泡里写的是采到了什么，不是下一下会采到什么 */
  const justGot = (x, y) => ui.armed?.kind === 'gather' && !!got && performance.now() < got.until && Math.hypot(x - got.x, y - got.y) < 14;
  /** 双击一棵树：第二下不算，免得一下用掉两次。慢一点也一样：树已经采走了，再点一下只会冒一句"这里没有可采的" */
  const gotTwice = (p) => justGot(aim.x, aim.y) && (performance.now() < got.until - GOT_TIME + 450 || !planet.probe(p));

  function armedHover(x, y) {
    const a = ui.armed;
    const done = justGot(x, y);
    let warn = false;
    let no = false;
    let odds = '';
    let label = done ? got.text : '';
    aim = { x, y, local: null };
    const hit = !done && a && !drag && !ui.menu && state.phase === 'play' && document.elementFromPoint(x, y) === els.canvas ? planet.pick(x, y) : null;
    if (hit && a.kind === 'gather' && canGather(state)) {
      const probe = planet.probe(hit.p);
      if (probe) {
        label = gatherLabel(probe);
        aim.local = probe.village >= 0 ? SAMPLE_BY_ID[probe.kind].local : null;
      }
    } else if (hit && a.kind === 'item') {
      const envy = hit.ok ? envyOf(state, hit.village) : 0;
      warn = envy > 0;
      no = !hit.ok;
      if (warn) aim.local = envyCost(envy);
      if (no) label = badSpot(hit.why);
      else odds = villageOdds(a.id, hit.village);
    } else if (hit && a.kind === 'observe' && hit.village >= 0) {
      label = observeLabel(hit.village);
      warn = state.villages[hit.village].scans >= MAX_SCANS;
    }
    document.body.classList.toggle('aim-no', no);
    if (!warn && !odds && !label) {
      armTip?.remove();
      armTip = null;
      return;
    }
    if (!armTip) {
      armTip = document.createElement('div');
      document.body.appendChild(armTip);
    }
    armTip.className = `drag-ghost${no ? ' no' : warn ? ' warn' : done ? ' got' : ''}`;
    const name = label || (warn ? t('drop.envy', { name: ITEM_BY_ID[a.id].name }) : tx(ITEM_BY_ID[a.id].name));
    fillTag(armTip, odds ? `${name}\n${odds}` : name, no);
    armTip.style.transform = atMouse(x, y);
  }

  const IDLE_WAIT = 2500; // 没东西可投持续这么久才开口（毫秒），免得一闪一闪
  let idleSince = 0;
  let nudged = null; // 正在轻轻发亮的那个格子

  /** 好一阵没有新鲜事时，让一个村拿玩家送的礼物过个节（只有画面；什么时候办见 lull.js） */
  function feast() {
    // 手里拿着东西、卡片开着、引导没走完时不打扰
    if (state.phase !== 'play' || ui.menu || ui.speed === 0 || arriving > 0 || COACH[coach] || ui.armed || drag || card || stageQueue.length) return;
    const due = festivalsDue(lull, state, planet.inFront());
    if (!due.length) return;
    const held = due.find((h) => planet.festival(h.village, h.kind, h.itemId, t(`stage.fest.${h.kind}`, { item: ITEM_BY_ID[h.itemId].name })));
    heldFestival(lull, state, held ?? null);
  }

  /**
   * 等冷却的空当：手上没有能投的东西时，说清现在能做什么。样本够了就去解锁，不够就去采（挑哪一件见 suggestUnlock）。
   * 只是提示行换一句话、对应的格子轻轻发亮，不改规则。有引导、有倒计时、手上拿着东西时都不说。
   */
  function idleTip() {
    const busy = state.phase !== 'play' || ui.menu || ui.speed === 0 || COACH[coach] || ui.armed || drag || Object.keys(state.crisis).length;
    if (busy || state.unlocked.some((id) => canDropItem(state, id))) return void (idleSince = 0);
    idleSince ||= performance.now();
    if (performance.now() - idleSince < IDLE_WAIT) return null;
    const next = suggestUnlock(state);
    if (!next) return null;
    if (canUnlock(state, next.id)) return { text: t('stage.idleUnlock', { name: next.name }), tile: `.tile[data-kind="item"][data-id="${next.id}"]` };
    if (!canGather(state)) return null;
    const need = Object.entries(missingFor(state, next.id)).map(([k, n]) => t('stage.idleNeed', { n, what: SAMPLE_BY_ID[k].short })).join(listSep());
    return { text: t('stage.idleGather', { need, name: next.name }), tile: '[data-action="tile-gather"]' };
  }

  function nudge(sel) {
    if (nudged?.sel === sel && (!sel || nudged.el?.isConnected)) return;
    nudged?.el?.classList.remove('nudge');
    nudged = { sel, el: sel ? els.cargo.querySelector(sel) ?? root.querySelector(sel) : null };
    nudged.el?.classList.add('nudge');
  }

  /** 有村子在过节时，提示行说是谁、拿什么在过，点哪儿能看 */
  function festTip() {
    const f = !ui.menu && state.phase === 'play' && planet.feasting();
    return f ? { text: t(`stage.festHint.${f.kind}`, { village: state.villages[f.village].name, item: ITEM_BY_ID[f.itemId].name }), tile: '' } : null;
  }

  function renderHint() {
    const a = ui.armed;
    const idle = idleTip() ?? festTip();
    nudge(idle?.tile ?? '');
    if (armTip && !a && !justGot(aim.x, aim.y)) armedHover(-1, -1); // 已经不在点选状态了：收起提醒
    const carrying = !!drag?.started && drag.kind !== 'miracle';
    const text = carrying
      ? t('stage.dragTurn')
      : (a && kbdHint()) ||
        (a?.kind === 'item'
          ? t('stage.armed', { name: ITEM_BY_ID[a.id].name })
          : a?.kind === 'observe'
            ? t('stage.armedObserve')
            : a?.kind === 'gather'
              ? t('stage.armedGather')
              : idle?.text ?? t('stage.dragHint'));
    if (els.hint.textContent !== text) els.hint.textContent = text;
    els.hint.classList.toggle('armed', !!a || carrying);
    els.hint.classList.toggle('idle', !!idle);
    els.quote.classList.toggle('through', !!card && overCard(drag?.started ? drag : a && aim));
  }

  /** 用键盘选着地方时，提示行说选中了什么、按哪个键 */
  const kbdHint = () => kbdAt && (kbdAt.kind ? t('stage.kbdGather', { name: SAMPLE_BY_ID[kbdAt.kind].name }) : t('stage.kbdPick', { village: state.villages[kbdAt.village].name }));

  /** 手里拿着东西、鼠标挪到了卡片那一块：卡片变淡，看得见底下的地面，挪开又变回来 */
  function overCard(at) {
    if (!at) return false;
    const box = els.quote.getBoundingClientRect();
    return at.x > box.left - 12 && at.x < box.right + 12 && at.y > box.top - 12 && at.y < box.bottom + 12;
  }

  function toast(text, secs = toastSecs(text)) {
    if (!text) return;
    clearTimeout(toastTimer);
    els.toast.textContent = text;
    els.toast.classList.add('on');
    toastTimer = setTimeout(toastOff, secs * 1000);
  }

  /** 收起提示条。投成了、采到了、换了一局：上一条"这里不能投"已经过时，不要接着挂在那儿 */
  function toastOff() {
    clearTimeout(toastTimer);
    els.toast.classList.remove('on');
  }

  function setSpeed(v) {
    ui.speed = v;
    if (v > 0) ui.resume = v;
    syncPlanetSpeed();
    if (COACH[coach] === 'drop') renderCoach();
  }

  // ───── 主页面和设置 ─────
  const inTitle = () => ui.menu === 'title' || (!!ui.menu && ui.menuFrom === 'title');

  /** 星球画面的快慢：刚打开的主页面上居民照常活动；游戏中途打开菜单，画面跟着停住 */
  function syncPlanetSpeed() {
    planet.setSpeed(state.phase !== 'play' ? 1 : ui.menu ? (inTitle() && !started ? 1 : 0) : ui.speed);
  }

  let menuDrawn = null; // 上一次画的是哪一页
  /** 菜单开着的时候游戏的时间不走（见 tick） */
  function drawMenu() {
    const at = menuDrawn === ui.menu ? focusKey() : '';
    menuDrawn = ui.menu;
    root.classList.toggle('in-title', inTitle());
    root.classList.toggle('in-menu', !!ui.menu);
    renderMenu(els.menu, {
      screen: ui.menu,
      from: ui.menuFrom,
      confirm: ui.confirm,
      running: started && state.phase === 'play',
      lang: getLang(),
      muted: audio.isMuted(),
      volumes: audio.volumes(),
      uiSize: uiSizeMatters() ? uiSize() : null,
      calm: calm(),
      calmBySystem: calmBySystem(),
    });
    planet.setAttract(inTitle());
    syncPlanetSpeed();
    drawPhone();
    syncModal();
    // 设置和确认框：刚打开时键盘焦点挪进弹层；在同一页里换了个选项就留在那个选项上。
    // 以前每选一项焦点都跳到“返回”，再按一下回车就把设置关了
    if (at) refocus(at);
    else if (ui.menu === 'settings' || ui.menu === 'confirm') els.menu.querySelector('.btn.primary')?.focus({ preventScroll: true });
  }

  const noteOpener = () => openers.push(document.activeElement?.matches?.(':focus-visible') ? focusKey() : '');

  function openMenu(screen) {
    endDrag(false);
    if (screen === 'title') stopEnding(); // 回主页面：没演完的结局和那句辩解不要在背后继续
    hideTip();
    ui.armed = null;
    if (screen === 'settings') ui.menuFrom = ui.menu === 'title' ? 'title' : 'game';
    else ui.menuFrom = 'title';
    ui.menu = screen;
    if (screen === 'title') openers.length = 0;
    drawMenu();
  }

  /** 从主页面进游戏。fresh：丢掉手上的一局重开。新的一局（包括第一次进）有入场动画，"继续"没有 */
  function enterGame(fresh, quick = false) {
    const isNew = fresh || !started || state.phase !== 'play';
    if (fresh || state.phase !== 'play') newGame(randomSeedString());
    else if (!started) planet.setGame(state); // 主页面上借来的时代和礼物（showcase.js）收掉，从头长起
    started = true;
    ui.menu = null;
    openers.length = 0;
    drawMenu();
    audio.play('tick');
    if (isNew && !quick) beginArrival();
    else if (isNew) endArrival();
  }

  // ───── 切到别的应用 ─────
  let away = false;
  function setAway(on) {
    if (on === away) return;
    away = on;
    slowDown(on);
    audio.setAway(on);
    if (ui.menu === 'story') holdStory(els.menu, on);
  }

  // ───── 开场故事 ─────
  // 一条时间线：time 是片子播到第几秒（每一帧往前走，见 tick）。
  // then：播完之后去哪儿，'game' = 开始第一局，'title' = 回主页面（从主页面点"开场故事"重看）
  const story = { time: 0, then: 'game' };
  const storySeen = () => wasSeen(STORY_KEY);

  function startStory(then) {
    story.time = 0;
    story.waited = 0;
    story.then = then;
    ui.menuFrom = 'title';
    ui.menu = 'story';
    fresh.arm(); // 双击“开始任务”（或连按两下回车）：第二下不要把故事整段跳过
    drawMenu();
    audio.duck(true); // 旁白底下的配乐压低一点
    updateStory(els.menu, 0, audio);
    audio.play('tick');
  }

  /** 播完了，或者玩家跳过（跳过就是整段跳过：作者 2026-12-13 要求"不要分段跳"） */
  function storyEnd() {
    if (ui.menu !== 'story') return;
    audio.stopNarration();
    audio.duck(false);
    markSeen(STORY_KEY);
    if (story.then === 'game') enterGame(false);
    else openMenu('title');
  }

  // ───── 制作名单 ─────
  // 第一次通关成功（没有被中止）时，在评估表之前自动播一遍（作者 2026-12-13："就一次"）；主页面上可以重看。
  // then：播完之后去哪儿，'review' = 打开评估表，'title' = 回主页面
  const credits = { time: 0, then: 'review' };
  const creditsSeen = () => wasSeen(CREDITS_KEY);

  function startCredits(then) {
    credits.time = 0;
    credits.then = then;
    ui.menuFrom = then === 'title' ? 'title' : 'game';
    ui.menu = 'credits';
    fresh.arm();
    drawMenu();
    updateCredits(els.menu, 0);
  }

  /** 播完了，或者玩家跳过（空格、回车、Esc、右上角的"跳过"） */
  function creditsEnd() {
    if (ui.menu !== 'credits') return;
    markSeen(CREDITS_KEY);
    if (credits.then === 'title') {
      openMenu('title');
      return;
    }
    ui.menu = null;
    drawMenu();
    showReview();
  }

  // ───── 配乐：哪个场景放哪一首（作者 2026-12-13 选定，曲子见 data/credits.js） ─────
  function musicFor() {
    if (ui.menu === 'story') return 'story';
    if (ui.menu === 'credits') return 'credits';
    if (inTitle()) return 'title';
    if (state.phase !== 'play') {
      if (signalStage >= 0 && !reviewOpen) return null; // 等地面回应的那几秒：安静
      return state.failed ? 'lose' : 'win';
    }
    return crisisHold > 0 ? 'crisis' : 'calm';
  }

  /** 弹确认框：kind = 'toTitle' / 'newRun' */
  function askConfirm(kind) {
    noteOpener();
    fresh.arm();
    ui.confirm = kind;
    ui.menuFrom = ui.menu === 'title' ? 'title' : 'game';
    ui.menu = 'confirm';
    drawMenu();
    audio.play('tick');
  }

  /** 暂停的时候一动手，时间就继续走 */
  function wake() {
    if (ui.speed === 0) setSpeed(ui.resume);
  }

  /** 这一局是怎么出的事、该注意什么：下一局（或回退之后）同一条数值再变黄时，上司会提起 */
  function lessonLearned(from) {
    const r = state.failed && incidentOf(state, ui.curve);
    return r ? { stat: r.stat, side: r.up > 0 ? 'high' : 'low', lesson: lessonOf(state.ending, r.causes), from } : null;
  }

  function newGame(newSeed) {
    if (state?.phase === 'review') ui.heed = lessonLearned(0);
    if (state?.phase === 'review') ui.last = { ending: state.ending, failed: state.failed, era: state.era, gens: generationOf(state), seed: state.seed };
    state = createGame(newSeed);
    ui.curve.length = 0;
    ui.brink = {};
    record(ui.curve, state);
    strategyRng = makeStrategyRng(state);
    reviewOpen = false;
    ui.armed = null;
    ui.firstGame = !coachSeen() && !ui.last; // 第一局没走完引导就失败了：第二局不再从头念一遍规矩
    ui.showAll = false;
    ui.kitOpen = false;
    kbdPick(null);
    hideTip();
    stopEnding();
    crisisHold = 0;
    audio.rewindMusic();
    acc = 0;
    toastOff();
    stageClear();
    ui.lastSeen = -1;
    lastVillage = -1;
    ui.uncovered.clear();
    root.classList.add('settling'); // 鼠标还停在刚才那个按钮的位置：真的挪动之前，不弹数值条的说明
    els.cargo.querySelectorAll('.card.cargo, .tiles.icons').forEach((n) => (n.scrollTop = 0)); // 上一局翻到了后面的物品：新一局从头看起，不然一眼全是锁着的
    planet.setGame(state);
    setSpeed(1);
    // 第一次玩：时间先停着，等玩家投下第一件东西再走。上一局没讲完的，从没讲到的那一步接着讲
    coach = coachSeen() ? -1 : ui.last && coach > COACH.indexOf('reveal') ? coach : 0;
    coachClock = 0;
    if (coach === 0) setSpeed(0);
    if (debug) {
      // 方便在控制台里查看和快进
      window.game = state;
      window.planet = planet;
      window.ui = { run, tick, state: () => state, view: () => ui, audio, coach: () => COACH[coach] ?? null, menu: () => ui.menu, start: () => enterGame(false, true), phone: () => phone, arriving: () => arriving, story: () => ({ ...story, plan: storyPlan() }), credits: () => ({ ...credits, total: CREDITS_SECONDS }), music: () => musicFor() };
    }
    // 把种子写进地址栏，方便复现和分享。托管在网页（沙盒框架）里时可能不允许改地址，失败就算了
    try {
      const url = new URL(location.href);
      url.searchParams.set('seed', state.seed);
      history.replaceState(null, '', url);
    } catch {
      /* 忽略 */
    }
    applyStaticI18n(root);
    renderFeed(els.chronicle, state);
    seen = state.log.length;
    lull = newLull(state.log, state.tick);
    phoneLoad(false);
    render();
  }

  /** 整个界面和星球对齐到当前状态（回退、调试改数值、自动对局之后） */
  function resync(rewound = false) {
    if (rewound) ui.brink = {}; // 倒回去了：记下的那几刻已经不算数
    if (debug) window.game = state;
    stopEnding();
    stageClear();
    ui.uncovered.clear();
    root.classList.add('settling'); // 同 newGame：按钮底下正好是数值条
    planet.clearPending();
    planet.sync(state);
    renderFeed(els.chronicle, state);
    seen = state.log.length;
    lull = newLull(state.log, state.tick);
    phoneLoad(true);
    if (state.phase !== 'play') reviewOpen = true;
    setSpeed(ui.speed);
    render();
    els.chronicle.scrollTop = els.chronicle.scrollHeight;
  }

  // ───── 时间 ─────
  /** 有数值刚进红区（就在最近这几步里）：把这一刻记下来 */
  function noteBrink(steps = 1) {
    for (const id of Object.keys(state.crisis)) if (state.tick - state.crisis[id].since < steps) ui.brink[id] = freeze(state);
  }

  /** 把引擎往前推 n 步，然后照着新出现的日志条目更新界面 */
  function advance(n) {
    while (n-- > 0 && state.phase === 'play') {
      stepGame(state);
      noteBrink();
      if (dueToRecord(ui.curve, state)) record(ui.curve, state);
    }
    flushLog();
  }

  function flushLog() {
    let structural = false;
    let dossier = false;
    let ended = null;
    for (; seen < state.log.length; seen++) {
      const e = state.log[seen];
      // 上司的话进手机，星球上的事进地面日志
      phoneEnqueue(e); // 不进手机的条目在这里什么也不做
      noteLull(lull, e);
      if (!isPhoneEntry(e)) appendFeed(els.chronicle, state, e);
      if (e.deltas) popStats(els.stats, e.deltas);
      switch (e.kind) {
        case 'item':
          planet.reveal(e.dropId, e.index, e.itemId, e.interp, e.village, tx(INTERPS[e.interp].name));
          audio.play(e.interp);
          showQuote(e);
          if (wasLeftOut(state, e.village)) planet.ourTurn(e.village, t('stage.ourTurn'));
          dossier = true;
          break;
        case 'rediscover':
          stagePush('card', () => rediscoverCard(e));
          dossier = true;
          break;
        case 'era':
          ui.eraHeld ??= e.era - 1; // 顶栏先别换时代的名字，等光波扫过去的时候一起换
          stagePush('era', eraShow);
          break;
        case 'combo':
          stagePush('card', comboCard(e, state.artifacts.length - 1)); // 现在就记下是哪件礼物凑成的，排队时可能又投了别的
          break;
        case 'envy':
          planet.envy(e.village, t('stage.envy'));
          break;
        case 'warn':
          audio.play('warn');
          break;
        case 'calm':
          audio.play('calm');
          planet.relief(t('stage.relief'));
          break;
        case 'crisis':
          // 文字在手机和通知条上，数值条上有倒计时；这里只响一声（以前舞台顶上还弹一条，会和居民台词叠在一起）
          audio.play('crisis');
          say(t('phone.alert', { stat: statLabel(e.stat), s: e.seconds ?? CONFIG.crisisSeconds }));
          break;
        case 'fail':
        case 'final':
          ended = e.kind;
          ui.armed = null;
          stageClear();
          audio.play(e.kind);
          planet.sync(state);
          planet.setSpeed(1);
          planet.finale(state.ending);
          structural = true;
          break;
      }
    }
    if (ended) endRun(ended);
    if (structural) render();
    else if (dossier) redrawDossier();
  }

  // ───── 舞台底部的卡片：左边是地面镜头（planet/pip.js 画在里面），右边是一句话 ─────
  /**
   * kind：'item' 揭晓 / 'combo' 组合 / 'redis' 重新发现，决定边框颜色。stamp：{ text, cls }，像盖章一样砸下来。
   * deltas：这一下让哪些数值变了多少；why：为什么会这样；others：{ text, deltas }，别的村因此不高兴，又变了多少。
   * 都写在卡片最下面，让人把"投了什么"和"变了什么"连起来
   */
  function showCard({ kind, head, text, stamp = null, deltas = null, why = '', others = null }) {
    if (card) coachDone('reveal'); // 上一张已经给人看过了
    clearTimeout(cardFade);
    const body = els.quote.querySelector('.quote-body');
    body.innerHTML = `<div class="quote-head"><span></span>${stamp ? `<b class="stamp big ${stamp.cls}"></b>` : ''}</div><p></p>${deltas || why ? `<div class="quote-foot">${deltaChips(deltas)}<small></small></div>` : ''}${others ? `<div class="quote-foot others"><b></b>${deltaChips(others.deltas)}</div>` : ''}`;
    body.querySelector('.quote-head span').textContent = head;
    if (stamp) body.querySelector('.stamp').textContent = stamp.text;
    body.querySelector('p').innerHTML = sentences(text);
    if (why) body.querySelector('small').textContent = why;
    if (others) body.querySelector('.others b').textContent = others.text;
    els.quote.className = `quote-pop ${kind} on`;
    root.classList.add('carding'); // 引导的气泡先让开
    root.style.setProperty('--card-top', `${els.quote.offsetTop}px`); // 时代的大字停在卡片上头，卡片多高都不压住
    const secs = cardSecs(head, text, why + (others?.text ?? ''));
    card = { left: secs.all + (ui.firstGame ? 1.5 : 0), age: 0, line: secs.line }; // 第一局多留一会儿：地面镜头、台词、数值都是头一回见
    root.classList.toggle('cramped', crampedCard()); // 大字正演着，来了一张高卡片：上头没地方了，大字让开，不然会顶到顶栏上
  }

  function closeCard() {
    if (!card) return;
    card = null;
    els.quote.classList.remove('on');
    root.classList.remove('carding');
    cardFade = setTimeout(() => planet.closeCam(), 320); // 等淡出完再收镜头，免得文字跳一下
    coachDone('reveal');
  }

  /** 物品被认定的那一刻：居民说的那句话 */
  function showQuote(e) {
    lastVillage = e.village;
    const envy = envyAfter(state, e);
    showCard({
      kind: 'item',
      head: t('report.itemHeadAt', { item: ITEM_BY_ID[e.itemId].name, village: state.villages[e.village]?.name }),
      stamp: { text: tx(INTERPS[e.interp].name), cls: e.interp },
      text: itemLine(state, e),
      deltas: e.deltas,
      why: whyLine(state, e),
      others: envy && { text: t('report.envyLead', { village: state.villages[e.village]?.name, n: envy.lead }), deltas: envy.deltas },
    });
  }

  /** 重新发现：地面镜头对准那件旧东西 */
  function rediscoverCard(e) {
    planet.sync(state);
    let index = state.artifacts.length - 1;
    while (index > 0 && !(state.artifacts[index].itemId === e.itemId && state.artifacts[index].rediscovered)) index--;
    planet.peekGift(index);
    audio.play('sparkle');
    showCard({ kind: 'redis', head: t('report.rediscoverHead', { item: ITEM_BY_ID[e.itemId].name }), text: rediscoverLine(e), deltas: e.deltas });
    return 1;
  }

  /** 组合是哪几件凑出来的："凑齐了：火种 + 陶罐（工具）" */
  function comboFrom(id) {
    const w = COMBO_BY_ID[id].when;
    const list = w.items.map((x) => tx(ITEM_BY_ID[x].name));
    if (w.minInterpCount) list.push(`${tx(INTERPS[w.minInterpCount.interp].name)} ×${w.minInterpCount.n}`);
    const text = list.join(' + ');
    return t('why.combo', { list: w.allInterp ? t('why.comboAs', { list: text, as: INTERPS[w.allInterp].name }) : text });
  }

  const comboCard = (e, index) => () => {
    planet.peekGift(index);
    audio.play('sparkle');
    showCard({ kind: 'combo', head: t('report.comboHead', { name: COMBO_BY_ID[e.combo].name }), text: tx(COMBO_BY_ID[e.combo].text), deltas: e.deltas, why: comboFrom(e.combo) });
    return 1;
  };

  /** 换时代：星球上扫过一圈光，房子换新的；顶栏和投放仓跟着换 */
  /** 只给读屏软件听的一句：换时代、进危机这两件事画面上很显眼，但没有别的文字会被念出来 */
  function say(text) {
    root.querySelector('#live').textContent = text;
  }

  function eraShow() {
    ui.eraHeld = null;
    planet.eraUp(state, tx(ERAS[state.era].name), state.era < CONFIG.signalEra ? t(`stage.era.${state.era}`) : '', lastVillage);
    audio.play('era');
    say(tx(ERAS[state.era].name));
    render();
    return 2.6;
  }

  // ───── 舞台排队 ─────
  // 一件礼物常常同时带出揭晓、换时代、组合和重新发现。揭晓当场就演，其余的排在后面一件一件来，
  // 免得挤在同一秒，一件也没看清。只推迟舞台上的部分：规则、日志、数值和手机都不等。
  const CARD_WAIT = 15; // 被倒计时挡住的卡片最多等几秒
  function stagePush(kind, run) {
    // 换时代只排一次（演的时候看的是最新的时代）；卡片最多排三张，多了丢掉最早的，日志里都还在
    if (kind === 'era' && stageQueue.some((q) => q.kind === 'era')) return;
    if (kind === 'era') stageQueue.unshift({ kind, run }); // 换时代最要紧，插到最前面
    else stageQueue.push({ kind, run });
    const cards = stageQueue.filter((q) => q.kind === 'card');
    if (cards.length > 3) stageQueue.splice(stageQueue.indexOf(cards[0]), 1);
  }

  /** 窄窗口里卡片很高，上头放不下大字：要先收掉卡片，再演大字 */
  const crampedCard = () => !!card && els.quote.offsetTop < 170;

  function stageTick(dt) {
    // 暂停时舞台也停住，正好慢慢看（一局结束之后没有暂停这回事）
    if (ui.menu || arriving > 0 || (state.phase === 'play' && ui.speed === 0)) return;
    if (card) {
      card.age += dt;
      card.left -= dt;
      if (card.left <= 0) closeCard();
    }
    stageHold -= dt;
    // 倒计时里不插播组合和重新发现：要盯着数值条救场。等太久就不演了，日志里都有
    const urgent = Object.keys(state.crisis).length > 0;
    if (urgent) for (const q of stageQueue) if (q.kind === 'card') q.held = (q.held ?? 0) + dt;
    while (stageQueue[0]?.held > CARD_WAIT) stageQueue.shift();
    const next = stageQueue[0];
    if (!next || stageHold > 0) return;
    if (state.phase !== 'play' || (urgent && next.kind === 'card')) return;
    // 刚揭晓的那张卡片，至少等那句台词读得完。换时代要收掉卡片再演：大字、光波、新房子都在舞台中间，和卡片挤在一起两边都看不清
    // 换时代是大事，日志里又已经写了，最多等 5.5 秒
    if (card && card.age < (next.kind === 'era' ? Math.min(card.line, 5.5) : card.line)) return;
    if (next.kind === 'era') closeCard();
    stageQueue.shift();
    stageHold = next.run();
  }

  function stageClear() {
    stageQueue.length = 0;
    stageHold = 0;
    ui.eraHeld = null;
    closeCard();
  }

  // ───── 结局 ─────
  function stopEnding() {
    endTimers.forEach(clearTimeout);
    endTimers = [];
    signalStage = -1;
    downfallAt = 0;
    audio.hush();
  }

  /**
   * 一局结束。失败：先让玩家在星球上看见他们怎么了（planet/downfall.js），几秒后落下任务中止通知，
   * 实习生用英文说一句辩解。
   * 发出信号（或议会等不下去了）：先演一小段"他们怎么回应"，再出评估表。
   */
  function endRun(kind) {
    stopEnding();
    hideTip();
    endDrag(false);
    steerStop(); // 正按着方向键的话先松开：镜头要转去看出事的那个村。想自己看，再按一下就行
    fresh.arm(true, 550); // 结束总在忙着的时候来：正连着点树采集、正想暂停的人，手上这几下不要把结局的演出跳过去
    if (kind === 'fail') {
      excuse = EXCUSES[fails++ % EXCUSES.length];
      const line = excuse.en;
      endTimers.push(setTimeout(() => audio.speak(line), 1300)); // 等失败的音效先落下
      reviewOpen = !planet.showTime(); // 减少动态效果时演的是定格的最后一幕（planet.finale），一样留几秒再出通知
      if (!reviewOpen) downfallAt = performance.now(); // 演完由 tick 收尾
      return;
    }
    reviewOpen = false;
    signalStage = 0;
    const step = (n, ms) =>
      endTimers.push(
        setTimeout(() => {
          signalStage = n;
          renderSignal(els.overlay, state, { stage: n });
          if (n === 3) audio.play('sparkle');
          if (n === 4) fresh.arm(true, 450); // 这几句是一整局等来的，按键多护一会儿
        }, ms)
      );
    step(1, 300);
    step(2, 2300);
    step(3, 4300);
    step(4, 5800);
  }

  /** 失败的演出看完了（或玩家不想等了）：落下任务中止通知。星球上的那一幕留在后面，合上通知还能看 */
  function endDownfall() {
    if (!downfallAt) return;
    downfallAt = 0;
    reviewOpen = true;
    fresh.arm(true);
    render();
  }

  /** 摆出任务中止通知或评估表 */
  function showReview() {
    reviewOpen = true;
    fresh.arm(true);
    renderReview(els.overlay, state, { open: true, excuse, uncovered: ui.uncovered, curve: ui.curve, brink: ui.brink, last: ui.last });
  }

  /** 等回应的那几秒不想等：直接跳到回应 */
  function skipSignal() {
    if (signalStage < 0 || signalStage >= 4 || reviewOpen) return;
    endTimers.forEach(clearTimeout);
    endTimers = [];
    signalStage = 4;
    fresh.arm(true, 450);
    renderSignal(els.overlay, state, { stage: 4 });
    audio.play('sparkle');
  }

  // ───── 悬停提示：鼠标停在哪个格子上，就在格子旁边讲哪个 ─────
  function updateTip() {
    if (!ui.detail || !renderTip(els.tip, state, ui.detail)) {
      els.tip.classList.remove('on');
      return;
    }
    els.tip.classList.add('on');
    if (!tipTile?.isConnected) tipTile = root.querySelector(`.tile[data-kind="${ui.detail.kind}"][data-id="${ui.detail.id}"]`);
    if (!tipTile) return;
    const r = tipTile.getBoundingClientRect();
    const u = uiScale(); // 下面都按屏幕像素算，最后写进样式时再除回去
    const w = els.tip.offsetWidth * u;
    const h = els.tip.offsetHeight * u;
    // 投放仓在右边：说明放到整块面板的左边，不盖住旁边的格子（窄窗口里以前会盖住半边神迹）
    let x = (tipTile.closest('.card') ?? tipTile).getBoundingClientRect().left - w - 10 * u;
    if (x < 8) x = Math.min(window.innerWidth - w - 8, r.right + 10);
    // 停在神迹上时数值条正在预告会推到哪里：说明让到数值条上面，不能盖住它
    const bars = els.stats.getBoundingClientRect();
    const floor = x < bars.right ? bars.top : window.innerHeight;
    const y = Math.max(8, Math.min(floor - h - 8, r.top - 4));
    els.tip.style.transform = `translate(${Math.round(x) / u}px, ${Math.round(y) / u}px)`;
  }

  function hideTip() {
    ui.detail = null;
    tipTile = null;
    els.tip.classList.remove('on');
  }

  /** 一帧：按真实时间和倍速推进游戏，再刷新界面 */
  function tick(now) {
    const dt = Math.max(0, Math.min(0.25, (now - lastNow) / 1000));
    lastNow = now;
    if (arriving > 0) {
      arriving -= dt;
      if (arriving <= 0) endArrival();
    }
    phoneTick(dt);
    // 开场故事：一条时间线往前走，播完自己结束
    if (ui.menu === 'story' && !away) {
      // 网慢时先等第一段画面能播，最多等 3 秒，免得字幕和旁白自己先走了
      if (story.time === 0 && story.waited < 3 && !storyReady(els.menu)) story.waited += dt;
      else story.time += dt;
      if (story.time >= storyPlan().total) storyEnd();
      else updateStory(els.menu, story.time, audio);
    }
    if (ui.menu === 'credits' && !away) {
      credits.time += dt;
      if (credits.time >= CREDITS_SECONDS) creditsEnd();
      else updateCredits(els.menu, credits.time);
    }
    planet.setCovered(ui.menu === 'story' || (ui.menu === 'credits' && credits.time > 1.6)); // 名单的黑幕要 1.4 秒才全黑
    if (state.phase === 'play' && ui.speed > 0 && !ui.menu && arriving <= 0) {
      acc += dt * ui.speed * CONFIG.tps;
      const n = Math.floor(acc);
      acc -= n;
      advance(n);
    }
    stageTick(dt);
    if (ui.menu || reviewOpen) steerStop();
    // 鼠标没动，指着的地方也会变：滚轮缩放、松手后的惯性、转去别的村、新房子盖在了那儿。所以手里有东西时每帧重新看
    if (drag?.started) moveDrag(drag.x, drag.y, false);
    else if (ui.armed) armedHover(...(byKeys && kbdAt ? (kbdAt.p && planet.screenOf(kbdAt.p)) || [-1, -1] : [aim.x, aim.y])); // 键盘选着的话，就当鼠标指着那儿
    if (downfallAt && (planet.showDone() || now - downfallAt > 25000)) endDownfall();
    refresh();
    // 配乐：有数值进了危机倒计时就换危机的曲子（phone.alert 是 refresh 刚算出来的）
    crisisHold = phone.alert && state.phase === 'play' ? CRISIS_LINGER : Math.max(0, crisisHold - dt);
    audio.setTrack(musicFor());
    detailClock += dt;
    if (detailClock > 0.5) {
      detailClock = 0;
      if (kbdAt) kbdFollow();
      keepFocus();
      coachCheck(0.5);
      feast();
      updateTip(); // 概率、样本数量和冷却会随时间变
    }
  }

  const due = makePace();
  function frame(now) {
    // 先排下一帧：tick 里哪怕出了错，游戏也不能从此停住
    requestAnimationFrame(frame);
    if (!due(now)) return;
    try {
      tick(now);
    } catch (err) {
      console.error(err);
      if (tickErrors++ === 0) toast(t('toast.error'), 9);
    }
  }

  /** 调试用：不等画面刷新，直接把游戏往前推若干秒。排着队的舞台演出直接跳过，画面对齐到现在的状态；stage = true 时照常排队 */
  /** 调试：让会看数值的机器人打 seconds 秒，一秒一秒地走，好把曲线也记下来 */
  function autoWatch(seconds) {
    for (; seconds > 0 && state.phase === 'play'; seconds--) {
      autoRun(state, strategyRng, 1, 'careful');
      noteBrink(CONFIG.tps);
      record(ui.curve, state);
    }
  }

  function run(seconds, stage = false) {
    advance(Math.round(seconds * CONFIG.tps));
    if (!stage && stageQueue.length) {
      stageQueue.length = 0;
      ui.eraHeld = null;
      planet.sync(state);
      render();
    }
    refresh();
    updateTip();
    return state;
  }

  // ───── 玩家的动作 ─────
  /** 把点选或拖拽着的东西用在某个村落上：物品 = 落到 p，一两秒后居民认定它是什么；观察 = 立刻得到线索 */
  function useOn(tool, village, p, quick) {
    if (state.phase !== 'play') return;
    if (tool.kind === 'item') {
      const dropId = dropItem(state, tool.id, village);
      if (dropId) {
        wake();
        toastOff();
        planet.dropItem(dropId, tool.id, village, p, quick);
        audio.play('drop');
        coachDone('drop');
        phone.queue = phone.queue.filter((p) => p.key !== 'phone.intro.4'); // 已经会投了，不用再教"把东西拖过去"
        if (phone.auto) setPhone(false); // 开局自己弹出来的手机：一动手干活就收起来
      }
    } else if (tool.kind === 'observe') {
      const res = observeVillage(state, village);
      if (res) {
        const v = state.villages[village];
        ui.lastSeen = village;
        planet.scan(village);
        audio.play('observe');
        toast(t('toast.observe', { village: v.name, text: villageNote(state, v, res.revealed ? 'reveal' : 'clue') }), 9); // 花了能量换来的，多留一会儿
        redrawDossier();
        planet.setLabels(state.villages.map((x, i) => (isVillageFounded(state, i) ? { text: tx(x.name), tag: villageTag(x) } : null)));
      } else {
        // 说清楚是哪一种：已经摸清了（顺便把知道的再说一遍，工具留在手里好点别的村），还是能量不够、要等几秒
        const v = state.villages[village];
        const known = v.scans >= MAX_SCANS;
        toast(known ? t('toast.observeKnown', { village: v.name, text: villageNote(state, v, 'reveal') }) : waitText(state, 'observe', 'observe'));
        audio.play('refuse');
        if (known) return refresh();
      }
    }
    ui.armed = null;
    refresh();
  }

  /** 施放神迹：星球上立刻开始演出（p 是拖到的位置，没有就演在画面正中），约一秒后生效 */
  function cast(id, p = null) {
    if (state.phase !== 'play') return;
    if (castMiracle(state, id)) {
      wake();
      toastOff();
      planet.castMiracle(id, t('stage.miracle', { name: MIRACLE_BY_ID[id].name }), p);
      audio.play('miracle');
      if (card && (crampedCard() || card.age > 2.5)) closeCard(); // 别让上一件礼物的卡片和神迹抢着说话，分不清数值是谁动的
      coachDone('stats');
    } else {
      toast(waitText(state, 'miracle', id));
      audio.play('refuse');
    }
    ui.armed = null;
    refresh();
  }

  /** 在 p 这个地方采集：采到什么由那里有什么决定。采集工具用完不收起，可以接着采 */
  /** onClick：拿着采集点的（不是拖过去、也不是按回车），采到什么就写在鼠标那儿 */
  function gatherAt(p, onClick = false) {
    if (state.phase !== 'play') return;
    if (!canGather(state)) {
      toast(waitText(state, 'gather'));
      audio.play('refuse');
      return;
    }
    const probe = planet.probe(p);
    if (!probe) {
      toast(t('toast.gatherNone'));
      audio.play('refuse');
      return;
    }
    const res = gather(state, probe.kind, probe.village);
    if (!res) return;
    wake();
    toastOff();
    planet.gather(probe);
    audio.play('gather', res.kind);
    coachDone('gather');
    const text = t('toast.gather', { n: res.n, name: SAMPLE_BY_ID[res.kind].name });
    if (onClick) {
      // 先停一会儿再预告下一下。那棵树一没，旁边正好有只狼的话，马上改写成"动物样本 +2"，看着就像点树点出了动物
      got = { x: aim.x, y: aim.y, until: performance.now() + GOT_TIME, text };
      armedHover(aim.x, aim.y);
    } else toast(text);
    flushLog();
    refresh();
  }

  /** 还差哪些样本才能解锁 */
  function needText(id) {
    const need = Object.entries(missingFor(state, id))
      .map(([k, n]) => `${tx(SAMPLE_BY_ID[k].short)} ×${n}`)
      .join(listSep());
    return t('toast.unlockNo', { need });
  }

  const actions = {
    // 第一次开始任务：先播开场故事
    'menu-start': () => (storySeen() ? enterGame(false) : startStory('game')),
    'menu-story': () => startStory('title'),
    'story-skip': () => storyEnd(),
    'menu-credits': () => {
      startCredits('title');
      audio.play('tick');
    },
    'credits-skip': () => creditsEnd(),
    'menu-continue': () => enterGame(false),
    'menu-new': () => askConfirm('newRun'), // 手上还有一局：先问一句
    'open-settings': () => {
      noteOpener();
      openMenu('settings');
      audio.play('tick');
    },
    'close-settings': () => {
      ui.menu = ui.menuFrom === 'title' ? 'title' : null;
      drawMenu();
      refocus(openers.pop());
      audio.play('tick');
    },
    // 游戏中回主页面：先说清楚这一局会不会保存
    'to-title': () => {
      if (state.phase === 'play') askConfirm('toTitle');
      else openMenu('title');
    },
    'confirm-yes': () => {
      const kind = ui.confirm;
      ui.confirm = null;
      if (kind === 'newRun') enterGame(true);
      else openMenu('title');
    },
    'confirm-no': () => {
      const back = ui.confirm === 'newRun' ? 'title' : 'settings';
      ui.confirm = null;
      ui.menu = back;
      drawMenu();
      refocus(openers.pop());
      audio.play('tick');
    },
    // 地面日志里的一行：点一下展开或收起居民说的那句话
    'feed-toggle': (el) => {
      const open = el.closest('.entry').classList.toggle('open');
      el.setAttribute('aria-expanded', String(open));
    },
    'phone-toggle': () => {
      setPhone(!phone.open);
      audio.play('tick');
    },
    'set-lang': (el) => {
      if (el.dataset.lang === getLang()) return;
      setLang(el.dataset.lang);
      closeCard(); // 卡片上的字是原来那种语言的
      applyStaticI18n(root);
      renderFeed(els.chronicle, state);
      render();
      drawMenu();
    },
    'set-size': (el) => {
      setUiSize(el.dataset.size);
      renderDossier(els.dossier, state, ui.lastSeen); // 左栏能放下几个村变了，重排一次
      drawMenu();
      audio.play('tick');
    },
    'set-motion': (el) => {
      setMotion(el.dataset.motion);
      drawMenu();
      audio.play('tick');
    },
    'set-sound': (el) => {
      audio.setMuted(el.dataset.on !== '1');
      ui.muted = audio.isMuted();
      drawMenu();
      audio.play('tick');
    },
    speed: (el) => {
      setSpeed(Number(el.dataset.speed));
      audio.play('tick');
    },
    'coach-skip': () => coachSet(COACH.length),
    'card-close': () => closeCard(),
    'skip-downfall': endDownfall,
    'skip-signal': skipSignal,
    // 点物品：没解锁的，样本够就解锁；解锁了的，点选它，再点星球就投下去
    'tile-item': (el) => {
      const id = el.dataset.id;
      if (!isUnlocked(state, id)) {
        if (canUnlock(state, id)) {
          unlockItem(state, id);
          toast(t('toast.unlock', { name: ITEM_BY_ID[id].name }));
          audio.play('unlock');
          coachDone('unlock');
          ui.detail = { kind: 'item', id };
          render();
        } else {
          toast(needText(id));
          audio.play('refuse');
        }
        return;
      }
      if (ui.armed?.kind === 'item' && ui.armed.id === id) ui.armed = null;
      else if (canDropItem(state, id)) {
        kbdPick(null); // 要重新按 Tab 选村。以前还记着上次那个村，刚拿起来又按了一下回车，礼物直接就投过去了
        ui.armed = { kind: 'item', id };
        audio.play('tick');
      } else if (state.phase === 'play') {
        toast(waitText(state, 'item', id));
        audio.play('refuse');
      }
      refresh();
    },
    'show-all': () => {
      ui.showAll = true;
      ui.kitOpen = true;
      render();
      audio.play('tick');
    },
    'tile-observe': (el) => {
      if (state.phase !== 'play') return;
      kbdPick(null);
      ui.armed = ui.armed?.kind === 'observe' ? null : { kind: 'observe', id: 'observe' };
      audio.play('tick');
      mutedTile = el; // 点过就不用再看说明：鼠标停在原处也别挡着画面
      hideTip();
      refresh();
    },
    'tile-gather': (el) => {
      if (state.phase !== 'play') return;
      kbdPick(null);
      ui.armed = ui.armed?.kind === 'gather' ? null : { kind: 'gather', id: 'gather' };
      audio.play('tick');
      mutedTile = el; // 点过就不用再看说明：鼠标停在原处也别挡着画面
      hideTip();
      refresh();
    },
    'tile-miracle': (el) => {
      cast(el.dataset.id);
      mutedTile = el;
      hideTip();
    },
    'village-visit': (el) => {
      ui.lastSeen = Number(el.dataset.village);
      planet.visit(ui.lastSeen);
      audio.play('tick');
      redrawDossier();
    },
    // 线索板里的一件礼物：用地面镜头去看它现在的样子；太早的已经不在地上了，就转到那个村
    'gift-watch': (el) => {
      const index = Number(el.dataset.index);
      const a = state.artifacts[index];
      const e = state.log.find((x) => x.kind === 'item' && x.index === index);
      if (planet.watchGift(index)) {
        if (e) showQuote(e); // 当时他们是怎么说的
      } else {
        planet.focus(a.village);
        toast(t('dossier.giftGone', { item: tx(ITEM_BY_ID[a.itemId].name) }));
      }
      audio.play('tick');
    },
    'zoom-in': () => planet.zoomBy(1.35),
    'zoom-out': () => planet.zoomBy(1 / 1.35),
    // 评估表附件里涂黑的一行：揭开就不再盖回去
    unredact: (el) => {
      ui.uncovered.add(Number(el.dataset.village));
      el.classList.add('open');
      el.disabled = true;
      audio.play('tick');
    },
    'close-review': () => {
      reviewOpen = false;
      renderReview(els.overlay, state, { open: false });
    },
    // 信号回应演完，翻到评估表
    'open-review': () => {
      stopEnding();
      audio.play('tick');
      // 第一次通关成功：先滚一遍制作名单，再出评估表
      if (!state.failed && !creditsSeen()) {
        renderReview(els.overlay, state, { open: false });
        startCredits('review');
        return;
      }
      showReview();
    },
    rollback: () => {
      const heed = lessonLearned(0); // 倒回去之前先记下是怎么出的事
      if (!rollback(state)) return;
      ui.heed = heed && { ...heed, from: state.tick };
      reviewOpen = false;
      resync(true);
      // 回退批复是一条新消息：让手机响一声、记一条未读
      phone.unread = 1;
      audio.play('msg');
      drawPhone();
    },
    'open-result': () => {
      if (state.phase === 'play' || signalStage >= 0 || downfallAt) return; // 还没演完
      showReview();
    },
    'new-run': () => {
      newGame(randomSeedString());
      beginArrival();
    },
    'replay-seed': () => {
      newGame(state.seed);
      beginArrival();
    },
    'debug-toggle': () => {
      debugCollapsed = !debugCollapsed;
      renderDebug(els.debug, state, { collapsed: debugCollapsed });
    },
    'debug-auto-step': () => {
      autoWatch(CONFIG.cycle);
      resync();
    },
    'debug-auto-play': () => {
      autoWatch(CONFIG.termCycles * CONFIG.cycle + 10);
      resync();
    },
    'debug-restart': () => {
      const input = els.debug.querySelector('input[name="seed"]');
      newGame(input.value.trim() || randomSeedString());
    },
  };

  // 浏览器要有一次点击或按键之后才允许出声
  window.addEventListener('pointerdown', audio.unlock, true);
  window.addEventListener('keydown', audio.unlock, true);
  // 入场动画放到一半时点一下或按任意键：直接跳过
  const skipArrival = (ev) => {
    if (!(arriving > 0)) return;
    if (arriving < ARRIVE_TIME - 0.3) endArrival();
    // 空格、回车、Esc 到这里就用完了。以前跳过动画的那一下空格顺便把游戏暂停了，Esc 顺便弹出了设置（第一局是把刚打开的简报关掉）
    if (ev.type !== 'keydown' || !isGoOn(ev)) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    fresh.arm(true);
  };
  window.addEventListener('pointerdown', skipArrival, true);
  window.addEventListener('keydown', skipArrival, true);

  root.addEventListener('click', (ev) => {
    if (suppressClick || drag?.started) return; // 刚结束一次拖拽，或者正拖着东西时碰到了回车：这次点击不算
    const el = ev.target.closest('[data-action]');
    if (!el || !root.contains(el) || el.disabled) return;
    // 连点两下跳过演出：第二下会正好落在刚弹出来的通知上，点中"再来一局"的话，一眼都没看到是怎么失败的
    if (els.overlay.contains(el) && fresh.blocks(ev.timeStamp, el.dataset.action.startsWith('skip-'))) return;
    // 格子长得像桌面图标，很多人习惯双击。第二下不算，不然刚选上又马上收起来，看着像点了没反应；神迹放完还会紧跟一句"还没好"。
    // 菜单里也一样；画面已经换过了的话哪儿都不算：故事的“跳过”和游戏里的齿轮在同一个角上，双击跳过会把设置点开
    if (ev.detail > 1 && (/^(tile-|feed-toggle)/.test(el.dataset.action) || els.menu.contains(el) || fresh.blocks(ev.timeStamp))) return;
    actions[el.dataset.action]?.(el, ev);
  });

  // 触摸板捏合只缩放星球，指针停在哪儿都一样。不拦的话，停在侧栏上捏一下，浏览器会把整张网页放大，
  // 顶栏和物品栏跑出屏幕，回到星球上再捏也缩不回来。真按着 Ctrl 滚鼠标是玩家自己要放大网页，不拦
  const pinchBy = (k) => {
    if (!ui.menu && !reviewOpen) planet.zoomBy(k);
  };
  window.addEventListener('wheel', (ev) => {
    if (ev.defaultPrevented) return; // 指针在星球上时，画布自己已经处理了
    const pinch = isPinch(ev);
    if (!pinch && !ev.target.closest?.('#stage')) return; // 普通的滚轮：卡片、按钮浮在星球上面，停在那儿也照样缩放；侧栏是滚自己的
    ev.preventDefault();
    pinchBy(wheelZoom(ev.deltaY, pinch));
  }, { passive: false });
  // Safari 的捏合不走滚轮，另有一套事件：scale 是从手指放上去起一共张开了几倍。触摸屏上这套事件也会来，但那边画布已经按两根手指算过了
  let spread = 1;
  window.addEventListener('gesturestart', (ev) => {
    ev.preventDefault();
    spread = 1;
  });
  window.addEventListener('gesturechange', (ev) => {
    ev.preventDefault();
    if (!navigator.maxTouchPoints && ev.scale > 0) pinchBy(ev.scale / spread);
    spread = ev.scale || spread;
  });

  // 方向键或 WASD：想看哪边就按着哪边，星球转过去；加减号：拉近拉远。
  // 鼠标拖着东西时腾不出手转星球，这时最用得上：左手转，右手接着往下投
  const STEER = {
    ArrowRight: [1, 0, 0], KeyD: [1, 0, 0], ArrowLeft: [-1, 0, 0], KeyA: [-1, 0, 0],
    ArrowUp: [0, 1, 0], KeyW: [0, 1, 0], ArrowDown: [0, -1, 0], KeyS: [0, -1, 0],
  };
  // 加减号认打出来的字，不认键的位置：日文键盘的加号是 Shift 加分号，德文键盘的加号、减号也在别处
  const STEER_ZOOM = { '+': [0, 0, 1], '=': [0, 0, 1], '-': [0, 0, -1], _: [0, 0, -1] };
  const steering = new Map(); // 正按着的键 → 往哪边
  /** 手里拿着东西、鼠标又在星球上：按加减号就以鼠标为中心缩放（和滚轮一样），瞄着的那块地不会跑掉 */
  const heldAt = () => {
    const at = drag?.started ? drag : ui.armed ? aim : null;
    return at && document.elementFromPoint(at.x, at.y) === els.canvas ? [at.x, at.y] : null;
  };
  const steer = () => planet.steer([0, 1, 2].map((k) => Math.sign([...steering.values()].reduce((n, way) => n + way[k], 0))), heldAt);
  function steerStop() {
    if (!steering.size) return;
    steering.clear();
    steer();
  }
  window.addEventListener('keyup', (ev) => {
    if (ev.key === 'Meta') steerStop(); // 苹果电脑上按着 Command 时，别的键松开没有通知
    else if (steering.delete(ev.code)) steer();
  });
  window.addEventListener('blur', steerStop);

  // 快捷键切换时间流速：空格 = 暂停 / 继续，1 = 正常速度，2 = 两倍速
  window.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (tabbing && rove(ev.code, !!ui.armed)) return ev.preventDefault();
    if (ev.repeat) {
      // 按住不放时浏览器会连着发重复的按键。这些也要拦，不然星球在转，投放仓和日志也跟着一路滚到底。
      // 按住的回车会被当成一下接一下的点击：按钮上按久一点，确认框刚弹出来就被点掉，格子一秒里收放十几次
      if (steering.has(ev.code) || /Enter$/.test(ev.code) || (ev.code === 'Space' && !ui.menu && state.phase === 'play')) ev.preventDefault();
      return;
    }
    const goOn = isGoOn(ev);
    // 画面刚换过，这一下还是冲着上一个画面来的。设置开着时的 Esc 除外：那就是要关掉它
    if (goOn && !(ev.code === 'Escape' && ui.menu === 'settings') && fresh.blocks(ev.timeStamp, true)) {
      ev.preventDefault();
      return;
    }
    // 结局的演出：空格、回车、Esc 直接跳到下一步。回应出来之后空格、回车接着往下走，不用再去找鼠标
    if (goOn && !ui.menu && (downfallAt || (signalStage >= 0 && !reviewOpen && (signalStage < 4 || ev.code !== 'Escape')))) {
      ev.preventDefault();
      if (downfallAt) endDownfall();
      else if (signalStage < 4) skipSignal();
      else actions['open-review']();
      return;
    }
    // Esc：游戏里打开设置；设置开着就关掉
    if (ev.code === 'Escape') {
      if (ui.menu === 'story') storyEnd();
      else if (ui.menu === 'credits') creditsEnd();
      else if (ui.menu === 'confirm') actions['confirm-no']();
      else if (ui.menu === 'settings') actions['close-settings']();
      else if (!ui.menu && letGo()) return;
      else if (!ui.menu && phone.open) setPhone(false);
      else if (!ui.menu) actions['open-settings']();
      return;
    }
    // 开场故事：空格、回车 = 整段跳过（和 Esc、右上角的"跳过"一样）
    if (ui.menu === 'story') {
      if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'NumpadEnter') {
        ev.preventDefault();
        if (document.activeElement?.closest?.('button')) document.activeElement.blur();
        storyEnd();
      }
      return;
    }
    // 制作名单：空格、回车 = 跳过
    if (ui.menu === 'credits') {
      if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'NumpadEnter') {
        ev.preventDefault();
        if (document.activeElement?.closest?.('button')) document.activeElement.blur();
        creditsEnd();
      }
      return;
    }
    if (ui.menu) return;
    if (ev.target.closest?.('input, select, textarea')) return;
    const way = STEER[ev.code] ?? STEER_ZOOM[ev.key];
    if (way && !reviewOpen) {
      ev.preventDefault(); // 方向键不要顺便去滚日志和投放仓
      steering.set(ev.code, way);
      steer();
      return;
    }
    if (ui.armed && state.phase === 'play' && keyboardUse(ev)) return;
    // M：打开或收起手机
    if (ev.code === 'KeyM') {
      actions['phone-toggle']();
      return;
    }
    if (state.phase !== 'play') return;
    let v = -1;
    if (ev.code === 'Space') v = ui.speed === 0 ? ui.resume : 0;
    else if (ev.code === 'Digit1' || ev.code === 'Numpad1') v = 1;
    else if (ev.code === 'Digit2' || ev.code === 'Numpad2') v = 2;
    if (v < 0) return;
    ev.preventDefault(); // 焦点停在某个按钮上时，空格不要顺便把那个按钮再点一次（松开时还有一道，见下面）
    // 鼠标点过的按钮顺手放掉，免得它冒出一圈焦点框；用键盘的人要留着，以前按一下暂停就不知道自己走到哪了
    if (!tabbing && document.activeElement?.closest?.('button')) document.activeElement.blur();
    setSpeed(v);
  });
  // 浏览器是松开空格时才点按钮的。按下那一刻已经当快捷键用掉、或者当成跳过的，松开时就不要再点
  let spaceUsed = false;
  window.addEventListener('keydown', (ev) => ev.code === 'Space' && !ev.repeat && (spaceUsed = ev.defaultPrevented));
  window.addEventListener('keyup', (ev) => ev.code === 'Space' && spaceUsed && ev.preventDefault());

  /** 用键盘玩的人焦点落空时（开局、回退、按钮跟着卡片一起收走了）放回投放仓，不用从顶栏再一路按过来。收起评估表之后放在能再打开它的按钮上 */
  function keepFocus() {
    if (!tabbing || ui.menu || reviewOpen || downfallAt || signalStage >= 0 || arriving > 0 || document.activeElement !== document.body || !document.hasFocus()) return;
    const home = state.phase !== 'play' ? '#topbar .tb-years' : COACH[coach] === 'drop' ? '#cargo .tile[data-id="ember"]' : '#cargo .tile[tabindex="0"]';
    root.querySelector(home)?.focus({ preventScroll: true });
  }

  /** 键盘选中的地方：在星球上画出圈来，物品悬在上头，和拖着的时候一样。at = null 收起 */
  function kbdPick(at) {
    if (!at) kbdOrder = null;
    if (!at && !kbdAt) return;
    kbdAt = at;
    if (!at && byKeys) aim = { x: -1, y: -1, local: null };
    byKeys &&= !!at;
    const p = at && ui.armed.kind !== 'observe' ? at.p : null;
    planet.setHover(at && (p || at.village >= 0) ? { village: at.village, p, itemId: p && ui.armed.kind === 'item' ? ui.armed.id : null } : null);
  }

  /**
   * 键盘能停在哪些地方。物品和观察：每个村一处。采集：每个村附近的植物、动物、矿物各一样，头一个村后面再加上村外野地里的（没人看见）。
   * 以前采集也停在“能投放的空地”上，那种地方本来就没有树和石头：十次有九次回答“没什么可采的”，只用键盘的人什么都解锁不了
   */
  function kbdStops() {
    // 正对着镜头的村排在前头。选的时候星球会跟着转，所以先后只在刚开始选、或者又多了一个村的时候排
    const front = planet.inFront();
    if (kbdOrder?.length !== front.length) kbdOrder = front;
    if (ui.armed.kind !== 'gather') return kbdOrder.map((village) => ({ village, p: planet.spotNear(village) }));
    return kbdOrder.flatMap((v, i) => [...planet.samplesAt(v), ...(i ? [] : planet.samplesAt(-1, v))]);
  }

  /** 选中的地方会变：动物走开了、树采走了、空地上盖了房子。圈跟着它；采走了就换旁边同一种的，一样都没有了就先不画圈 */
  function kbdFollow() {
    const { village, kind, thing, p } = kbdAt;
    const next = !kind
      ? { village, p: planet.spotNear(village, p) }
      : thing && !thing.gone
        ? { ...kbdAt, p: thing.p }
        : planet.samplesAt(village, village < 0 ? kbdOrder[0] : village).find((s) => s.kind === kind) ?? { village, kind };
    if (next.p !== p) kbdPick(next);
  }

  /**
   * 不用鼠标：选中物品（或观察、采集）之后，按 Tab 换地方，回车就用在那儿。返回 true = 这次按键已经用掉了
   */
  function keyboardUse(ev) {
    const { kind } = ui.armed;
    const tab = ev.code === 'Tab';
    if (!tab && !(kbdAt && /Enter$/.test(ev.code))) return false;
    ev.preventDefault(); // 焦点还在格子上时，回车不要顺便把格子再点一次
    if (tab) {
      const stops = kbdStops();
      const n = stops.length;
      const i = kbdAt ? stops.findIndex((s) => s.village === kbdAt.village && s.kind === kbdAt.kind) : -1;
      const next = stops[i < 0 ? (ev.shiftKey ? n - 1 : 0) : (i + (ev.shiftKey ? n - 1 : 1)) % n];
      if (!next) return true;
      hideTip(); // 开始选地方了，说明卡别挡着星球
      toastOff();
      byKeys = true;
      bump = null;
      kbdPick(next);
      if (kind === 'gather') planet.focusOn(next.p);
      else planet.focus(next.village);
      root.querySelector('#live').textContent = kbdHint(); // 给读屏软件
      return true;
    }
    kbdFollow();
    if (kind === 'observe') useOn(ui.armed, kbdAt.village, null, false);
    else if (!kbdAt.p) {
      toast(t(kind === 'gather' ? 'toast.gatherNone' : 'toast.blocked'));
      audio.play('refuse');
    } else if (kind === 'gather') {
      gatherAt(kbdAt.p);
      if (kbdAt) kbdFollow(); // 那一样采走了：接着选旁边同一种的，连按回车就能连着采
      if (kbdAt?.p) planet.focusOn(kbdAt.p);
    } else useOn(ui.armed, kbdAt.village, kbdAt.p, false);
    return true;
  }

  // 设置里的音量条：拖的时候立刻生效，松手时响一声让玩家听听大小
  root.addEventListener('input', (ev) => {
    const el = ev.target.closest?.('[data-vol]');
    if (!el) return;
    const v = Number(el.value) / 100;
    audio.setVolume(el.dataset.vol, v);
    showVolume(els.menu, el.dataset.vol, v);
  });
  root.addEventListener('change', (ev) => {
    const el = ev.target.closest?.('[data-vol]');
    if (!el) return;
    if (el.dataset.vol === 'voice') audio.speak('Testing, one, two.');
    else if (el.dataset.vol !== 'music') audio.play('sparkle');
  });

  // 鼠标停在投放仓的格子上：说明卡讲这个东西
  root.addEventListener('pointerover', (ev) => {
    const tile = ev.target.closest('.tile[data-kind]');
    if (!tile || drag?.started || tipTile === tile || tile === mutedTile) return;
    tipTile = tile;
    ui.detail = { kind: tile.dataset.kind, id: tile.dataset.id };
    updateTip();
  });
  root.addEventListener('pointerout', (ev) => {
    const tile = ev.target.closest('.tile[data-kind]');
    if (!tile || tile.contains(ev.relatedTarget)) return;
    mutedTile = null;
    hideTip();
  });

  // 用 Tab 选到投放仓的格子：和鼠标停在上面一样出说明卡，神迹也照样在数值条上预告（以前只有鼠标看得到）
  window.addEventListener('keydown', (ev) => ev.code === 'Tab' && (tabbing = true), true);
  window.addEventListener('pointerdown', () => (tabbing = false), true);
  root.addEventListener('focusin', (ev) => {
    const tile = ev.target.closest('.tile[data-kind]');
    if (!tile || !tabbing || drag?.started) return;
    tipTile = tile;
    ui.detail = { kind: tile.dataset.kind, id: tile.dataset.id };
    updateTip();
  });
  root.addEventListener('focusout', (ev) => {
    if (tabbing && ev.target === tipTile) hideTip();
  });

  // ───── 拖拽：把物品、神迹、"观察"或"采集"从投放仓拖到星球上，松手即生效 ─────
  const dragName = (d) =>
    d.kind === 'item'
      ? tx(ITEM_BY_ID[d.id].name)
      : d.kind === 'miracle'
        ? tx(MIRACLE_BY_ID[d.id].name)
        : d.kind === 'gather'
          ? t('gather.name')
          : t('observe.name');

  /** 想拖一个现在用不了的格子：格子抖一下，说清楚为什么（以前什么反应都没有） */
  function refuseDrag() {
    const { tile, kind, id } = refused;
    refused.told = true;
    let text;
    if (kind === 'item' && !isUnlocked(state, id)) text = canUnlock(state, id) ? t('detail.unlockReady') : needText(id);
    else text = waitText(state, kind, id);
    toast(text);
    audio.play('refuse');
    const poor = kind !== 'gather' && isUnlocked(state, id) !== false && cooldownLeft(state, `${kind}:${id}`) <= 0;
    for (const el of [tile, poor && els.topbar.querySelector('.tb-energy')]) {
      if (!el) continue;
      el.classList.remove('nope');
      void el.offsetWidth; // 连着拖两次也要再抖一次
      el.classList.add('nope');
    }
  }

  function startDrag() {
    if (!drag || drag.started) return;
    drag.started = true;
    drag.wasArmed = ui.armed; // 如果只是"按得久了一点"的点击，要能还原到按下之前
    ui.armed = null;
    hideTip();
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    document.body.classList.add('dragging-item');
    planet.setZones(drag.kind === 'item');
    moveDrag(drag.x, drag.y);
  }

  /** 这里不能投：提示原因，响一声 */
  function refuseDrop(why) {
    toast(t(why === 'blocked' ? 'toast.blocked' : 'toast.tooFar'));
    audio.play('refuse');
  }

  const TURN_HOLD = 420; // 停多久算"想去那个村"（毫秒）。比路过久，又不用等

  /**
   * 拖着东西时鼠标占着，没法转星球。在村名上停一下（左栏的村落，或者星球边上远处的名牌），就转到那个村，接着往下投。
   * moved：是不是鼠标自己挪的。返回正停在哪个村名上；没有、或者已经转过去了就是 -1
   */
  function turnTarget(under, over, x, y, moved) {
    if (drag.kind === 'miracle') return -1; // 神迹对整个星球生效，不用找村子
    const row = under?.closest?.('.dossier li')?.querySelector('[data-village]');
    const seen = row ? Number(row.dataset.village) : over ? planet.farLabelAt(x, y) : -1;
    const at = wantedName(drag, seen, moved);
    if (at !== drag.turnTo) {
      clearTimeout(drag.turning);
      drag.turnTo = at;
      drag.turned = false;
      const d = drag;
      if (at >= 0) d.turning = setTimeout(() => {
        if (drag !== d || !planet.focus(at)) return;
        d.turned = true;
        ui.lastSeen = at;
        audio.play('tick');
      }, TURN_HOLD);
    }
    return drag.turned ? -1 : at;
  }

  /** 手里的东西现在悬在哪、能不能投。moved = false：鼠标没动，只是重新看一眼 */
  function moveDrag(x, y, moved = true) {
    drag.x = x;
    drag.y = y;
    if (!drag.started) return;
    drag.ghost.style.transform = atMouse(x, y);
    const under = document.elementFromPoint(x, y);
    const over = under === els.canvas;
    const heading = turnTarget(under, over, x, y, moved);
    const hit = over && heading < 0 ? planet.pick(x, y) : null;
    let label = heading < 0 ? dragName(drag) : t('drop.turn', { village: state.villages[heading].name });
    if (drag.kind === 'miracle') {
      // 神迹对整个星球生效，拖到星球上哪里都行（只决定演出的中心）
      drag.hit = hit;
      drag.far = false;
      planet.setHover(hit ? { village: -1, p: hit.p, itemId: null } : null);
    } else if (drag.kind === 'gather') {
      // 采集：那里有什么就采什么；在村落附近采得多，但他们看得见
      const probe = hit ? planet.probe(hit.p) : null;
      drag.hit = probe ? hit : null;
      drag.far = !!hit && !probe;
      planet.setHover(hit ? { village: probe ? probe.village : -1, p: hit.p, itemId: null } : null);
      drag.local = probe && probe.village >= 0 ? SAMPLE_BY_ID[probe.kind].local : null;
      if (probe) {
        label = gatherLabel(probe);
      } else if (hit) {
        label = t('gather.none');
      }
    } else if (drag.kind === 'item') {
      // 物品：鼠标指哪儿就悬在哪儿，不再被挤到旁边；不能投的地方变红并显示"禁止投放"
      drag.hit = hit && hit.ok ? hit : null;
      drag.far = !!hit && !hit.ok;
      drag.why = hit ? hit.why : null;
      planet.setHover(hit ? { village: hit.ok ? hit.village : -1, p: hit.p, itemId: drag.id, bad: !hit.ok } : null);
      if (drag.far) label = badSpot(drag.why);
      // 这个村已经比别人多收了好几件：照样能投，但提醒一句别的村会不满
      const envy = drag.hit ? envyOf(state, hit.village) : 0;
      drag.envy = envy > 0;
      drag.local = drag.envy ? envyCost(envy) : null;
      if (drag.envy) label = t('drop.envy', { name: label });
      const odds = drag.hit ? villageOdds(drag.id, hit.village) : '';
      if (odds) label += `\n${odds}`;
    } else {
      drag.hit = hit && hit.village >= 0 ? hit : null;
      drag.far = !!hit && !drag.hit;
      if (drag.hit) label = observeLabel(drag.hit.village);
      planet.setHover(drag.hit ? { village: drag.hit.village, p: null, itemId: null } : null);
    }
    const no = drag.kind === 'item' && drag.far;
    fillTag(drag.ghost, label, no);
    drag.ghost.classList.toggle('ok', !!drag.hit);
    drag.ghost.classList.toggle('far', drag.far && !no);
    drag.ghost.classList.toggle('no', no);
    drag.ghost.classList.toggle('warn', drag.kind === 'item' && !!drag.envy);
    document.body.classList.toggle('drop-no', no);
  }

  /** upOn：松手时鼠标底下的元素。还在原来那个格子上，就当成一次普通点击 */
  function endDrag(apply, upOn = null) {
    if (!drag) return;
    if (apply && drag.started) moveDrag(drag.x, drag.y, false); // 松手这一刻底下是什么，就按什么算
    clearTimeout(drag.timer);
    clearTimeout(drag.turning);
    const d = drag;
    drag = null;
    if (!d.started) return;
    d.ghost.remove();
    document.body.classList.remove('dragging-item', 'drop-no');
    const tile = upOn?.closest?.('[data-drag]');
    const stillThere = !!tile && tile.dataset.drag === d.kind && tile.dataset.id === d.id;
    if (stillThere) ui.armed = d.wasArmed; // 接着会收到浏览器的 click 事件，由它处理
    else {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
    }
    if (apply && d.hit) {
      if (d.kind === 'miracle') cast(d.id, d.hit.p);
      else if (d.kind === 'gather') gatherAt(d.hit.p);
      else useOn({ kind: d.kind, id: d.id }, d.hit.village, d.hit.p, true);
    } else if (apply && d.far) {
      if (d.kind === 'item') refuseDrop(d.why);
      else toast(t(d.kind === 'gather' ? 'toast.gatherNone' : 'toast.tooFar'));
    } else if (apply && d.turnTo >= 0 && !d.turned) dropOnName(d);
    planet.setHover(null);
    planet.setZones(ui.armed?.kind === 'item');
  }

  /**
   * 没等星球转过去，直接在村名上松了手：以前什么都不发生，也不说为什么。意思很清楚，就是给那个村。
   * 观察直接观察；物品和采集还得挑个地方，所以把那个村转过来，东西留在手里，再点一下地面
   */
  function dropOnName(d) {
    const village = d.turnTo;
    planet.focus(village);
    ui.lastSeen = village;
    if (d.kind === 'observe') return useOn({ kind: 'observe', id: 'observe' }, village, null, true);
    kbdPick(null);
    ui.armed = { kind: d.kind, id: d.id };
    if (d.kind === 'item') toast(t('toast.turned', { village: state.villages[village].name, name: ITEM_BY_ID[d.id].name }));
    audio.play('tick');
    refresh();
  }

  root.addEventListener('pointerdown', (ev) => {
    const tile = ev.target.closest('[data-drag]');
    if (!tile || state.phase !== 'play' || ev.button > 0) return;
    const kind = tile.dataset.drag;
    const id = tile.dataset.id;
    const usable =
      !tile.classList.contains('off') && !tile.classList.contains('locked') &&
      (kind !== 'item' || canDropItem(state, id)) && (kind !== 'miracle' || canCastMiracle(state, id));
    if (!usable) {
      refused = { tile, kind, id, x: ev.clientX, y: ev.clientY }; // 只是点一下的话，由 click 那边回答
      return;
    }
    drag = { kind, id, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, started: false, ghost: null, hit: null, far: false, turnTo: -1, passing: -1 };
    drag.timer = setTimeout(startDrag, 180); // 按住不动一小会儿也算开始拖
  });
  window.addEventListener('pointermove', (ev) => {
    root.classList.remove('settling');
    // 正用键盘选着地方：碰了一下桌子、鼠标跳几个像素不算，挪出去一小段才把小牌子还给鼠标
    if (byKeys) {
      bump ??= { x: ev.clientX, y: ev.clientY };
      byKeys = Math.hypot(ev.clientX - bump.x, ev.clientY - bump.y) < 8;
    }
    if (!byKeys) armedHover(ev.clientX, ev.clientY);
    if (!(ev.buttons & 1)) refused = null;
    // 拖着的时候按下了右键 = 反悔；左键其实早就松开了（松手那一下被浏览器的菜单或对话框吃掉）也一样：不投，放回去。
    // 以前先松左键再松右键，东西照样投下去；丢了松手的话，东西一直粘在鼠标上，下一次点击就投出去了
    if (drag && (ev.buttons & 2 || !(ev.buttons & 1))) {
      chorded = !!(ev.buttons & 2);
      if (letGo()) audio.play('tick');
      return;
    }
    if (refused && !refused.told && Math.hypot(ev.clientX - refused.x, ev.clientY - refused.y) > 6) refuseDrag();
    if (!drag) return;
    if (!drag.started && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 6) startDrag();
    moveDrag(ev.clientX, ev.clientY);
  });
  window.addEventListener('pointerup', (ev) => {
    if (refused?.told) {
      // 已经说过为什么拿不起来了：松手时的那次 click 不要再说一遍
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
    }
    refused = null;
    endDrag(true, ev.target);
  });
  window.addEventListener('pointercancel', () => {
    refused = null;
    endDrag(false);
  });
  window.addEventListener('blur', () => {
    refused = null;
    endDrag(false);
  });

  // 用右键反悔的时候，鼠标不一定在星球上：在侧栏上也不要弹出浏览器的菜单
  let chorded = false;
  window.addEventListener('contextmenu', (ev) => {
    if (chorded) ev.preventDefault();
    chorded = false;
  });

  /** 放下手里的东西：正在拖的不投了，点选着的收起来。返回手里本来有没有东西 */
  function letGo() {
    const had = !!drag?.started || !!ui.armed;
    endDrag(false);
    ui.armed = null;
    kbdPick(null);
    if (had) refresh();
    return had;
  }

  // 在星球上按右键 = 反悔，放下手里的东西。以前和左键一样：物品直接投了下去，还弹出浏览器的菜单
  els.canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    if (!ui.menu && letGo()) audio.play('tick');
  });

  // 玩家切到别的应用或别的标签页：声音全部停住，开场故事也停在原地；回来再接着放（作者 2026-12-13 要求）。
  // 只跟着事件走，不看一开始有没有焦点（嵌在别的页面里时，一开始往往没有焦点）。
  window.addEventListener('blur', () => setAway(true));
  window.addEventListener('focus', () => setAway(false));
  document.addEventListener('visibilitychange', () => setAway(document.hidden || !document.hasFocus()));

  // 一局玩到一半，手滑关了页面、碰到鼠标侧键的“后退”、按着 W 转星球时带到了 Ctrl（Ctrl+W 是关标签页）：
  // 这一局就没了，先让浏览器问一声。什么时候算有一局可丢，见 losesRun；调试模式不问，免得挡住自动化测试
  if (!debug) window.addEventListener('beforeunload', (ev) => {
    if (!started || !losesRun(state, inTitle())) return;
    steerStop(); // 按着 W 碰到 Ctrl+W：松开 W 时确认框正开着，这边收不到，选了“留下”星球会一直转下去
    ev.preventDefault();
    ev.returnValue = true; // 老一点的浏览器认这个
  });

  // 窗口变大小（也包括进出全屏）：界面重新算该放大几倍
  window.addEventListener('resize', () => {
    applyUiScale();
    if (ui.menu === 'settings') drawMenu(); // “界面大小”这一行只在大窗口里列出来
    renderDossier(els.dossier, state, ui.lastSeen); // 左栏能放下几个村变了，重排一次
    updateTip();
  });

  root.addEventListener('submit', (ev) => {
    const form = ev.target.closest('[data-form="debug"]');
    if (!form) return;
    ev.preventDefault();
    applyDebugForm(form, state);
    reviewOpen = false;
    resync();
  });

  // 显卡重置、电脑睡眠唤醒时星球画面会暂时没有：先把时间停住
  els.canvas.addEventListener('planet-context-lost', () => {
    setSpeed(0);
    toast(t('toast.contextLost'), 9);
  });
  els.canvas.addEventListener('planet-context-restored', () => toast(t('toast.contextBack')));

  newGame(seed);
  planet.sync(showcaseOf(state), true);
  drawMenu();
  requestAnimationFrame(frame);
}
