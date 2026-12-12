// 开场故事（GDD 第 11.14 节）：五幕画面加一句话，讲实习生为什么会被派到这颗星球。
// 只是界面：每一幕是一段视频（assets/story/s1.mp4 … s5.mp4，作者要求用 Seedance 生成，见 GDD 第 11.14 节），
// 文字在 locales 的 story.1 … story.5。视频放不出来时，退回下面用代码画的 SVG（动起来靠 CSS）。
// 第一次点"开始任务"时自动播放，可以随时跳过；以后可以从主页面的"开场故事"重看。
import { t } from '../i18n.js';
import { esc } from './dom.js';

export const STORY_STEPS = 5;
export const STORY_SECONDS = 9; // 每一幕自动停留多久（最后一幕不自动走，等玩家点"出发"）

const clip = (i) => `assets/story/s${i + 1}.mp4`;
const still = (i) => `assets/story/s${i + 1}.jpg`; // 视频的第一帧，视频还没加载出来时先显示它

const INK = '#fff4dc';
const TEAL = '#5fd4b8';
const TEAL_D = '#3fb096';
const CORAL = '#ff8a5c';
const SUN = '#ffd166';
const NIGHT = '#2b2540';
const DUSK = '#3a3458';
const LILAC = '#c9c3e0';
const LILAC_D = '#a59fc4';
const SKY = '#7cc4ff';
const GRASS = '#7fd67a';
const GRASS_D = '#5cba63';

// ───── 小零件 ─────
/** 背景的星星：位置是算出来的固定图案，不用随机数 */
function stars(n = 46) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = ((i * 137.5 + 23) % 640).toFixed(1);
    const y = ((i * 89.3 + 11) % 360).toFixed(1);
    const r = (0.8 + (i % 4) * 0.35).toFixed(2);
    out += `<circle class="st-star" style="animation-delay:${((i * 0.37) % 3).toFixed(2)}s" cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
  }
  return out;
}

/** 一颗星球：圆 + 右边一弯暗面 */
const planet = (cx, cy, r, color, shade) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/><path d="M${cx} ${cy - r}a${r} ${r} 0 0 1 0 ${2 * r}a${(r * 0.55).toFixed(1)} ${r} 0 0 0 0 ${-2 * r}z" fill="${shade}" opacity=".6"/>`;

/** 飞船：和游戏里"采集"图标上的是同一艘（淡紫色碟身、蓝色舱罩、三盏黄灯） */
const ship = (x, y, s = 1, cls = '') => `
  <g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">
    <ellipse cx="0" cy="0" rx="30" ry="10" fill="${LILAC}"/>
    <path d="M-29 2c4 5 16 8 29 8s25-3 29-8c-2 7-14 11-29 11s-27-4-29-11z" fill="${LILAC_D}"/>
    <path d="M-15-4a15 15 0 0 1 30 0z" fill="${SKY}"/>
    <circle cx="-19" cy="3" r="2.6" fill="${SUN}"/><circle cx="0" cy="5.4" r="2.6" fill="${SUN}"/><circle cx="19" cy="3" r="2.6" fill="${SUN}"/>
  </g></g>`;

/** 上司 Vrell：和手机头像是同一张脸（青色、两根触角、板着脸、橙色制服） */
const vrell = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-4.5-9.5l-2.5-11M4.5-9.5l2.5-11" fill="none" stroke="${TEAL}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="-7.2" cy="-21.4" r="1.9" fill="${SUN}"/><circle cx="7.2" cy="-21.4" r="1.9" fill="${SUN}"/>
    <path d="M-12 22c0-9 5-13 12-13s12 4 12 13z" fill="${CORAL}"/>
    <path d="M-3 9l3 4 3-4z" fill="${INK}"/>
    <ellipse cx="0" cy="-1" rx="9.4" ry="10" fill="${TEAL}"/>
    <path d="M0-11c5.2 0 9.4 4.5 9.4 10 0 4-2.2 7.4-5.2 9 1.8-2.2 2.8-5.2 2.8-8.5 0-5-2.7-9-7-10.5z" fill="${TEAL_D}"/>
    <ellipse cx="-3.7" cy="-1.4" rx="2.5" ry="2.8" fill="#fff"/><ellipse cx="3.7" cy="-1.4" rx="2.5" ry="2.8" fill="#fff"/>
    <circle cx="-3.3" cy="-1" r="1.2" fill="${NIGHT}"/><circle cx="3.3" cy="-1" r="1.2" fill="${NIGHT}"/>
    <path d="M-6.8-5.6l5.4 1.9M6.8-5.6l-5.4 1.9" fill="none" stroke="${NIGHT}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M-3 5h6" fill="none" stroke="${NIGHT}" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="7" cy="17" r="1.6" fill="${SUN}"/>
  </g>`;

/** 实习生（玩家）：黄色的小个子，一根触角，抱着写了名字的饭盒 */
const intern = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0-11l1-11" fill="none" stroke="${SUN}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="1.2" cy="-22.6" r="2.1" fill="${TEAL}"/>
    <path d="M-10 22c0-8 4-12 10-12s10 4 10 12z" fill="${TEAL}"/>
    <circle cx="0" cy="-2" r="10" fill="${SUN}"/>
    <path d="M0-12c5.5 0 10 4.5 10 10s-3 8.6-6.6 9.6c2.4-2.4 3.6-5.8 3.6-9.3 0-4.8-2.6-8.8-7-10.3z" fill="#f0b445"/>
    <ellipse cx="-3.8" cy="-3" rx="2.9" ry="3.3" fill="#fff"/><ellipse cx="3.6" cy="-3" rx="2.9" ry="3.3" fill="#fff"/>
    <circle cx="-3.2" cy="-2.4" r="1.4" fill="${NIGHT}"/><circle cx="4.2" cy="-2.4" r="1.4" fill="${NIGHT}"/>
    <path d="M-2.4 3.6c1.6-1.2 3.2-1.2 4.8 0" fill="none" stroke="${NIGHT}" stroke-width="1.5" stroke-linecap="round"/>
    <rect x="-8" y="11" width="16" height="10" rx="2.5" fill="${CORAL}"/>
    <rect x="-8" y="11" width="16" height="3.6" rx="1.8" fill="${INK}"/>
    <path d="M-3 16.8h6" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
    <path class="st-sweat" d="M13-9c1.6 2.4 2.4 3.8 2.4 5a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.6 2.4-5z" fill="${SKY}"/>
  </g>`;

/** 援助局的空间站：一圈环、中间一座亮着窗的塔、塔顶的天线 */
const station = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-150 0a150 46 0 0 1 300 0" fill="none" stroke="${LILAC_D}" stroke-width="13"/>
    <path d="M0-96v-34" stroke="${LILAC}" stroke-width="5" stroke-linecap="round"/>
    <path d="M-16-136a16 16 0 0 0 32 0z" fill="${LILAC}" transform="rotate(-24 0 -130)"/>
    <path d="M-44-64a44 36 0 0 1 88 0z" fill="${TEAL}"/>
    <rect x="-44" y="-64" width="88" height="128" rx="12" fill="${DUSK}"/>
    <path d="M10-64h22a12 12 0 0 1 12 12v104a12 12 0 0 1-12 12h-22z" fill="${NIGHT}" opacity=".45"/>
    ${[0, 1, 2, 3]
      .map((r) =>
        [0, 1, 2].map((c) => `<rect class="${(r + c) % 3 === 0 ? 'st-win' : ''}" x="${-30 + c * 24}" y="${-48 + r * 26}" width="13" height="13" rx="3" fill="${SUN}"/>`).join('')
      )
      .join('')}
    <path d="M-150 0a150 46 0 0 0 300 0" fill="none" stroke="${LILAC}" stroke-width="13"/>
    <circle cx="-150" cy="0" r="11" fill="${CORAL}"/><circle cx="150" cy="0" r="11" fill="${CORAL}"/>
  </g>`;

/** 一圈圈往外的电波：n 道弧，依次亮起 */
const waves = (x, y, rot, n = 3, color = SUN) => {
  let out = `<g transform="translate(${x} ${y}) rotate(${rot})" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round">`;
  for (let i = 0; i < n; i++) {
    const r = 14 + i * 13;
    out += `<path class="st-wave" style="animation-delay:${(i * 0.35).toFixed(2)}s" d="M${-r * 0.62} ${-r * 0.78}a${r} ${r} 0 0 1 ${r * 1.24} 0"/>`;
  }
  return out + '</g>';
};

// ───── 五幕 ─────
function scene1() {
  // 银河里到处是星球，每一颗头顶都只有一串省略号
  const ps = [
    [112, 96, 34, SKY, '#4a8fd0'], [258, 214, 52, CORAL, '#d9603a'], [424, 104, 26, TEAL, TEAL_D], [546, 236, 40, '#b79cff', '#8468d6'],
    [356, 304, 18, SUN, '#e0a83a'], [566, 66, 14, '#ff6b6b', '#d44a4a'], [70, 274, 22, GRASS, GRASS_D],
  ];
  const quiet = [[112, 96, 34], [424, 104, 26], [546, 236, 40], [258, 214, 52]];
  return `${stars()}
    <ellipse cx="258" cy="214" rx="82" ry="16" fill="none" stroke="${INK}" stroke-width="5" opacity=".5" transform="rotate(-14 258 214)"/>
    ${ps.map((p) => planet(...p)).join('')}
    ${quiet
      .map(
        ([x, y, r], i) => `<g transform="translate(${x + r * 0.5} ${y - r - 20})"><g class="st-quiet" style="animation-delay:${(i * 1.1).toFixed(1)}s">
          <rect x="-4" y="-12" width="44" height="24" rx="12" fill="${INK}"/><path d="M4 10l-6 9 12-7z" fill="${INK}"/>
          <circle cx="8" cy="0" r="2.6" fill="${DUSK}"/><circle cx="18" cy="0" r="2.6" fill="${DUSK}"/><circle cx="28" cy="0" r="2.6" fill="${DUSK}"/></g></g>`
      )
      .join('')}`;
}

function scene2() {
  // 援助局：朝外发着电波，对面是一个空着的对话框
  return `${stars(30)}
    ${station(230, 214)}
    ${waves(262, 76, 58)}
    <g class="st-float">
      <rect x="428" y="78" width="150" height="92" rx="26" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/>
      <path d="M452 168l-14 26 34-22" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/>
      <path d="M490 110c0-9 6-14 14-14s14 5 14 13c0 10-13 10-13 20" fill="none" stroke="${SUN}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="505" cy="146" r="4.6" fill="${SUN}"/>
    </g>`;
}

function scene3() {
  // 一颗年轻的星球：飞船悄悄放下一件东西；地面上从篝火、到房子、到天线
  const at = (x, y, deg, body) => `<g transform="translate(${x} ${y}) rotate(${deg})">${body}</g>`;
  return `${stars(26)}
    <circle cx="320" cy="640" r="400" fill="${GRASS_D}"/><circle cx="320" cy="646" r="400" fill="${GRASS}"/>
    ${at(150, 284, -25, `
      <path d="M-46 0l23-40 23 40z" fill="#b9825a"/><path d="M-23-40l23 40h-12z" fill="#8f5f3e"/>
      <path d="M12 0h26" stroke="#8f5f3e" stroke-width="6" stroke-linecap="round"/>
      <path class="st-flame" d="M25-3c-8-7-6-15 0-22 6 7 8 15 0 22z" fill="${CORAL}"/><path class="st-flame" d="M25-4c-4-4-3-8 0-12 3 4 4 8 0 12z" fill="${SUN}"/>`)}
    ${at(320, 246, 0, `
      <rect x="-26" y="-30" width="52" height="30" rx="4" fill="${INK}"/><path d="M-32-28l32-24 32 24z" fill="${CORAL}"/>
      <rect x="12" y="-52" width="9" height="16" fill="#d9603a"/><rect x="-6" y="-16" width="12" height="16" rx="3" fill="#b9825a"/>
      <circle class="st-smoke" cx="16" cy="-60" r="5" fill="${INK}" opacity=".7"/><circle class="st-smoke" style="animation-delay:1.1s" cx="16" cy="-60" r="4" fill="${INK}" opacity=".7"/>`)}
    ${at(502, 290, 27, `
      <path d="M-15 0l15-58 15 58M-10-20h20M-6-38h12" fill="none" stroke="${LILAC}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="0" cy="-62" r="6" fill="${SUN}"/>`)}
    ${waves(536, 226, 27)}
    <path d="M190 262c34-22 62-30 92-32M358 230c32 2 62 10 96 32" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round" opacity=".75"/>
    <path d="M276 222l10 8-12 5zM450 252l6 12-13-2z" fill="${INK}" opacity=".75"/>
    <path d="M112 112l-34 150h80z" fill="${SKY}" opacity=".3"/>
    <g class="st-gift"><rect x="103" y="150" width="30" height="24" rx="4" fill="${CORAL}"/><path d="M118 150v24M103 160h30" stroke="${INK}" stroke-width="4"/></g>
    ${ship(118, 104, 1.25, 'st-hover')}`;
}

function scene4() {
  // 值班板：外勤官都派出去了，最后一行的位置空着；上司指着抱饭盒的实习生
  const rows = [['#b79cff', SKY], [CORAL, TEAL], ['#ff6b6b', '#b79cff']];
  return `
    <rect x="150" y="26" width="340" height="156" rx="18" fill="${NIGHT}" stroke="${LILAC_D}" stroke-width="4"/>
    ${rows
      .map(
        ([face, world], i) => `<g transform="translate(0 ${54 + i * 32})" opacity=".8">
          <circle cx="190" cy="0" r="11" fill="${face}"/><circle cx="186" cy="-2" r="2.2" fill="${NIGHT}"/><circle cx="194" cy="-2" r="2.2" fill="${NIGHT}"/>
          <path d="M214 0h112" stroke="${INK}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".6"/>
          ${ship(346, -1, 0.42)}
          ${planet(404, 0, 11, world, NIGHT)}
          <path d="M440-1l6 6 11-12" fill="none" stroke="${TEAL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`
      )
      .join('')}
    <g transform="translate(0 150)">
      <rect class="st-blink" x="164" y="-17" width="312" height="34" rx="12" fill="${SUN}" opacity=".18"/>
      <circle cx="190" cy="0" r="11" fill="none" stroke="${SUN}" stroke-width="3" stroke-dasharray="4 5"/>
      <path d="M214 0h112" stroke="${INK}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".6"/>
      ${planet(404, 0, 11, GRASS, GRASS_D)}
      <path d="M440-7v8" stroke="${SUN}" stroke-width="4" stroke-linecap="round"/><circle cx="440" cy="8" r="2.4" fill="${SUN}"/>
    </g>
    <path class="st-dash" d="M190 172c0 46 110 20 226 62" fill="none" stroke="${SUN}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>
    <path d="M414 224l14 14-18 2z" fill="${SUN}"/>
    <path d="M226 284l52-14" stroke="${TEAL}" stroke-width="9" stroke-linecap="round"/>
    ${vrell(196, 282, 3.1)}
    <g class="st-bob">${intern(456, 292, 2.5)}</g>`;
}

function scene5() {
  // 出发：从援助局沿着一条虚线飞向一颗绿色的小星球，后面连着一条通着上司的线
  return `${stars(34)}
    ${station(78, 70, 0.34)}
    <path d="M118 84c120-40 250-8 322 112" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" opacity=".7"/>
    <circle cx="512" cy="322" r="150" fill="${GRASS_D}"/><circle cx="508" cy="326" r="150" fill="${GRASS}"/>
    <path d="M430 200c22-16 52-24 82-24s58 8 78 22c-22-2-34 8-52 8s-26-10-44-8-28 10-64 2z" fill="${INK}"/>
    <ellipse cx="452" cy="286" rx="44" ry="20" fill="${GRASS_D}" opacity=".7"/><ellipse cx="580" cy="262" rx="30" ry="14" fill="${GRASS_D}" opacity=".7"/>
    <g fill="#b9825a"><path d="M488 246l10-16 10 16z"/><path d="M518 258l9-14 9 14z"/><path d="M470 272l8-13 8 13z"/></g>
    <path class="st-flame" d="M504 262c-4-4-3-8 0-12 3 4 4 8 0 12z" fill="${CORAL}"/>
    <g class="st-fly">${ship(0, 0, 1.15)}</g>
    <g transform="translate(150 150)">
      <circle r="27" fill="${NIGHT}" stroke="${TEAL}" stroke-width="4"/>
      <clipPath id="st-badge"><circle r="25"/></clipPath>
      <g clip-path="url(#st-badge)">${vrell(0, 8, 1.2)}</g>
      ${waves(22, -22, 45, 2, TEAL)}
    </g>`;
}

const SCENES = [scene1, scene2, scene3, scene4, scene5];

/** step：现在是第几幕（0 起）。整块可以点（下一幕）；右上角是"跳过"，最后一幕是"出发" */
export function storyHtml(step) {
  const last = step >= STORY_STEPS - 1;
  const dots = Array.from(
    { length: STORY_STEPS },
    (_, i) => `<i class="${i < step ? 'done' : i === step ? `now${last ? ' hold' : ''}` : ''}" style="--st-time:${STORY_SECONDS}s"><b></b></i>`
  ).join('');
  return `
    <div class="story" data-action="story-next" role="dialog" aria-label="${esc(t('menu.story'))}">
      <button class="btn small story-skip" data-action="story-skip">${esc(t('story.skip'))}</button>
      <div class="story-stage" data-step="${step}">
        <div class="story-art">
          <svg viewBox="0 0 640 360" aria-hidden="true" focusable="false">${SCENES[step]()}</svg>
          <video class="story-video" src="${clip(step)}" poster="${still(step)}" muted playsinline autoplay preload="auto" disablepictureinpicture tabindex="-1"></video>
        </div>
        <p class="story-text">${esc(t(`story.${step + 1}`))}</p>
      </div>
      <div class="story-foot">
        <span class="story-dots">${dots}</span>
        ${
          last
            ? `<button class="btn primary big story-go" data-action="story-next">${esc(t('story.go'))}</button>`
            : `<span class="story-hint">${esc(t('story.next'))}</span>`
        }
      </div>
    </div>`;
}

let warm = null; // 提前加载下一幕的视频，翻页时不用等

/** 页面搭好之后调用：视频放不出来就拿掉它，露出底下的 SVG；顺便预加载下一幕 */
export function mountStory(el, step) {
  const v = el.querySelector('.story-video');
  if (!v) return;
  const drop = () => v.remove();
  v.addEventListener('error', drop);
  v.play?.()?.catch?.(() => {
    /* 浏览器不让自动播放：留着第一帧的画面就行 */
  });
  if (step < STORY_STEPS - 1) {
    warm = document.createElement('video');
    warm.muted = true;
    warm.preload = 'auto';
    warm.src = clip(step + 1);
    new Image().src = still(step + 1);
  }
}
