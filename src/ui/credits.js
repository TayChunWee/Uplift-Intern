// 制作名单（GDD 第 11.15 节，作者 2026-12-13 的想法："通关成功后播那种电影结束的黑幕，就一次"）。
// 是菜单的一种状态（ui.menu === 'credits'）：黑底，名单从下往上滚，最后一行停在中间，然后淡出。
// 播到第几秒由 app.js 每帧告诉这里；这里只管摆位置，不碰游戏状态。
import { CONFIG } from '../../data/config.js';
import { CREDITS, CREDITS_END, MUSIC, SFX } from '../../data/credits.js';
import { t, tx } from '../i18n.js';
import { esc } from './dom.js';

export const CREDITS_SECONDS = 52; // 整段多长
const HOLD = 4.5; // 最后一行在中间停这么久
const FADE = 1.2; // 结尾淡出

export function creditsHtml() {
  const blocks = CREDITS.map((b) => {
    const own = (b.lines ?? []).map((l) => `<p class="cr-line"><b>${esc(tx(l))}</b></p>`).join('');
    const lines = b.music
      ? MUSIC.map((m) => `<p class="cr-line"><b>${esc(m.title)}</b><span>${esc(m.by)} · ${esc(tx(m.use))}</span></p>`).join('')
      : b.sfx
        ? SFX.map((m) => `<p class="cr-line"><b>${esc(m.title)}</b><span>${esc(m.by)}</span></p>`).join('') + own
        : own;
    return `<section class="cr-block${b.music || b.sfx ? ' music' : ''}"><h3>${esc(tx(b.role))}</h3>${lines}</section>`;
  }).join('');
  return `
    <div class="credits" role="dialog" aria-label="${esc(t('menu.credits'))}">
      <button class="btn story-skip" data-action="credits-skip">${esc(t('story.skip'))}</button>
      <div class="credits-roll">
        <h1 class="cr-title">${esc(tx(CONFIG.title))}</h1>
        ${blocks}
        <p class="cr-end">${esc(tx(CREDITS_END))}</p>
      </div>
    </div>`;
}

/** time：播到第几秒 */
export function updateCredits(el, time) {
  const root = el.querySelector('.credits');
  const roll = root?.querySelector('.credits-roll');
  if (!roll) return;
  const H = root.clientHeight;
  const end = roll.querySelector('.cr-end');
  // 从"整段在画面下面"滚到"最后一行在画面正中"
  const from = H;
  const to = H / 2 - (end.offsetTop + end.offsetHeight / 2);
  const p = Math.max(0, Math.min(1, time / (CREDITS_SECONDS - HOLD)));
  roll.style.transform = `translateY(${(from + (to - from) * p).toFixed(1)}px)`;
  root.classList.toggle('out', time >= CREDITS_SECONDS - FADE);
}
