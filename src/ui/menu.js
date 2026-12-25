// 主页面和设置面板。只是界面，不碰结算用的状态。
// renderMenu 搭结构（打开、关闭、换语言时调用）；拖动音量条时只改旁边的数字，不重建。
import { CONFIG } from '../../data/config.js';
import { t, tx } from '../i18n.js';
import { esc } from './dom.js';
import { storyHtml, mountStory } from './story.js';
import { creditsHtml } from './credits.js';
import { UI_SIZES } from './uiscale.js';

const LANGS = [
  ['en', 'English'],
  ['zh', '中文'],
  ['ja', '日本語'],
];
const VOLUMES = ['master', 'sfx', 'music', 'voice'];

const pct = (v) => Math.round(v * 100) + '%';

function titleHtml(m) {
  // 有一局在进行时是五个按钮，一行放不下：在这里断开，不然最后一个会孤零零地掉到第二行
  const main = m.running
    ? `<button class="btn primary big" data-action="menu-continue">${esc(t('menu.continue'))}</button>
       <button class="btn big" data-action="menu-new">${esc(t('menu.newRun'))}</button>
      </div>
      <div class="title-actions">`
    : `<button class="btn primary big" data-action="menu-start">${esc(t('menu.start'))}</button>`;
  return `
    <div class="title-block">
      <div class="title-kicker">${esc(t('menu.kicker'))}</div>
      <h1 class="title-name">${esc(tx(CONFIG.title))}</h1>
      <p class="title-tag">${esc(t('menu.tagline'))}</p>
      <div class="title-actions">
        ${main}
        <button class="btn big" data-action="open-settings">${esc(t('menu.settings'))}</button>
        <button class="btn big" data-action="menu-story">${esc(t('menu.story'))}</button>
        <button class="btn big" data-action="menu-credits">${esc(t('menu.credits'))}</button>
      </div>
      <p class="title-foot">${esc(t(m.running ? 'menu.runNote' : 'menu.foot'))}</p>
      ${m.calmBySystem ? `<p class="title-foot calm-note">${esc(t('menu.motionNote'))}</p>` : ''}
    </div>`;
}

function settingsHtml(m) {
  const langs = LANGS.map(
    ([id, name]) => `<button class="seg-btn${m.lang === id ? ' on' : ''}" data-action="set-lang" data-lang="${id}">${esc(name)}</button>`
  ).join('');
  const sound = [false, true]
    .map(
      (off) =>
        `<button class="seg-btn${m.muted === off ? ' on' : ''}" data-action="set-sound" data-on="${off ? 0 : 1}">${esc(t(off ? 'menu.off' : 'menu.on'))}</button>`
    )
    .join('');
  const sizes = UI_SIZES.map(
    (id) => `<button class="seg-btn${m.uiSize === id ? ' on' : ''}" data-action="set-size" data-size="${id}">${esc(t(`menu.uiSize.${id}`))}</button>`
  ).join('');
  const motion = ['full', 'less'].map(
    (id) => `<button class="seg-btn${m.calm === (id === 'less') ? ' on' : ''}" data-action="set-motion" data-motion="${id}">${esc(t(`menu.motion.${id}`))}</button>`
  ).join('');
  const sliders = VOLUMES.map(
    (k) => `
      <label class="set-row">
        <span class="set-name">${esc(t(`menu.vol.${k}`))}</span>
        <input type="range" min="0" max="100" step="5" value="${Math.round(m.volumes[k] * 100)}" data-vol="${k}" />
        <output class="set-val" data-vol-out="${k}">${pct(m.volumes[k])}</output>
      </label>`
  ).join('');
  return `
    <div class="settings-card" role="dialog" aria-label="${esc(t('menu.settings'))}">
      <h2>${esc(t('menu.settings'))}</h2>
      <div class="set-row">
        <span class="set-name">${esc(t('menu.language'))}</span>
        <div class="seg">${langs}</div>
      </div>
      ${m.uiSize ? `<div class="set-row">
        <span class="set-name">${esc(t('menu.uiSize'))}</span>
        <div class="seg">${sizes}</div>
      </div>` : ''}
      <div class="set-row">
        <span class="set-name">${esc(t('menu.motion'))}</span>
        <div class="seg">${motion}</div>
      </div>
      <div class="set-row">
        <span class="set-name">${esc(t('menu.sound'))}</span>
        <div class="seg">${sound}</div>
      </div>
      <div class="set-sliders${m.muted ? ' muted' : ''}">${sliders}</div>
      <p class="set-note">${esc(t('menu.voiceNote'))}</p>
      <p class="set-note">${esc(t('menu.saveNote'))}</p>
      <div class="set-actions">
        <button class="btn primary" data-action="close-settings">${esc(t(m.from === 'title' ? 'menu.back' : 'menu.backToGame'))}</button>
        ${m.from === 'title' ? '' : `<button class="btn" data-action="to-title">${esc(t('menu.toTitle'))}</button>`}
      </div>
    </div>`;
}

/** 确认框。m.confirm：'toTitle'（游戏中回主页面）/ 'newRun'（丢掉正在进行的一局重开） */
function confirmHtml(m) {
  const k = m.confirm;
  return `
    <div class="settings-card confirm-card" role="alertdialog" aria-label="${esc(t(`confirm.${k}.title`))}">
      <h2>${esc(t(`confirm.${k}.title`))}</h2>
      <p class="confirm-body">${esc(t(`confirm.${k}.body`))}</p>
      <div class="set-actions">
        <button class="btn primary" data-action="confirm-no">${esc(t(`confirm.${k}.no`))}</button>
        <button class="btn" data-action="confirm-yes">${esc(t(`confirm.${k}.yes`))}</button>
      </div>
    </div>`;
}

/**
 * m.screen：null（关着）/ 'title' / 'settings' / 'confirm' / 'story'（开场故事，播到哪儿由 app.js 每帧告诉 story.js）/ 'credits'（制作名单，同样由 app.js 每帧推进）；m.from：设置是从哪儿打开的（'title' / 'game'）；
 * m.running：有一局正在进行；m.lang、m.muted、m.volumes、m.uiSize：当前的设置（窗口小、三档没区别时 uiSize 是 null，那一行不列出来）
 */
export function renderMenu(el, m) {
  if (!m.screen) {
    el.className = 'menu';
    el.innerHTML = '';
    return;
  }
  el.className = `menu on ${m.screen} from-${m.from}`;
  el.innerHTML =
    m.screen === 'title' ? titleHtml(m) : m.screen === 'confirm' ? confirmHtml(m) : m.screen === 'story' ? storyHtml() : m.screen === 'credits' ? creditsHtml() : settingsHtml(m);
  if (m.screen === 'story') mountStory(el);
}

/** 拖音量条的时候：只改旁边的百分比 */
export function showVolume(el, kind, v) {
  const out = el.querySelector(`[data-vol-out="${kind}"]`);
  if (out) out.textContent = pct(v);
}
