// 手机：上司 Vrell 发来的话都在这里，像聊天一样一条条出现；地面日志只留星球上发生的事。
// 只是界面：消息全部来自 state.log 里已有的条目，不影响结算。文字在显示的时候才取，所以换语言后会跟着变。
import { CONFIG } from '../../data/config.js';
import { ENDING_BY_ID } from '../../data/endings.js';
import { TERM_GENS } from '../state.js';
import { t } from '../i18n.js';
import { esc, statLabel } from './dom.js';

const AGAIN_LINES = 3; // 第二局起的两句开场白，各有几种说法（phone.again.a1 … b3）
const INTRO_PARTS = 7; // 开局简报拆成几条（locales 里的 phone.intro.1 … 7）
const PHONE_KINDS = new Set(['intro', 'vrell', 'warn', 'crisis', 'fail', 'calm']);

// 警告时，主要原因是这几种就直说（vrell.warnBy.数值.哪头.原因），不说通用的那句：
// 好斗明明是别的村眼红推上去的，还劝人"别递棍子"，等于指错了路
const WARN_BY = { 'aggression.high': ['envy', 'gather'], 'contentment.low': ['envy', 'gather'], 'faith.high': ['miracle'] };
export const warnByKey = (e, by) => (e.kind === 'warn' && WARN_BY[`${e.stat}.${e.side}`]?.includes(by) ? `vrell.warnBy.${e.stat}.${e.side}.${by}` : null);

/** 去掉句子开头的"Vrell 主管："：聊天界面上已经有名字了 */
const speakerless = (text) => text.replace(/^[^:：]{1,24}[:：]\s*/, '');

/** 这条日志是不是进手机（进了手机就不进地面日志） */
export function isPhoneEntry(e) {
  return PHONE_KINDS.has(e.kind) || (e.kind === 'final' && e.key === 'report.term');
}

/**
 * 一条日志拆成几条消息。cls：vrell 普通消息 / alert 红色的最后通牒 / sys 居中的系统提示。
 * wait：上一条出现后隔几秒再出现（真实时间）。ping：出现时响一声（警告和危机自己有音效，就不再响）。
 * tag：{ stat, side }，这句话说的是哪条数值太高还是太低，写成小标（话本身是俏皮话，常常不提数值的名字）。about：和哪条数值有关。
 * nth：同一条警告（危机）这一局里第几次了，第二次起换一句；again：不是第一局了，简报只发两句新的；
 * by：警告换成按原因说的那一句（warnByKey 给的键）；help：第一局第一次进红区，多说一句去哪儿看怎么救（'wait' = 能救场的现在一个都放不出来，要等）；after：上一局的结局（同一次打开页面里），第一句就拿它说事；'same' 是又来了同一颗星球。
 */
export function partsOf(e, { nth = 0, again = false, seed = '', after = null, help = false, by = null } = {}) {
  // 这一局第一次有村落因为偏心不满：上司提醒一句。这条日志本身仍然留在地面日志里
  if (e.kind === 'envy') return e.first ? [{ gen: e.gen, cls: 'vrell', key: 'vrell.envy', wait: 1.4, ping: true }] : [];
  if (!isPhoneEntry(e)) return [];
  const base = { gen: e.gen, about: e.stat };
  const tag = e.stat && e.side ? { stat: e.stat, side: e.side } : undefined;
  switch (e.kind) {
    case 'intro': {
      const gens = TERM_GENS;
      if (again) {
        // 玩过的人不用再听一遍规矩：从几句里按种子各挑一句
        const pick = [...seed].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
        const first = after === 'same' ? 'after.same' : ENDING_BY_ID[after] ? `after.${ENDING_BY_ID[after].grade === 'F' ? after : 'done'}` : `again.a${(pick % AGAIN_LINES) + 1}`;
        const second = `again.b${((pick >>> 5) % AGAIN_LINES) + 1}`;
        // 提到上一局的那句放在后面说：通知条上会一直留到下一件事发生，不会两秒就被换掉
        return (first.startsWith('after.') ? [second, first] : [first, second]).map((k, i) => ({
          ...base, cls: 'vrell', key: `phone.${k}`, vars: { gens }, wait: i ? 2.2 : 0.8, ping: true,
        }));
      }
      return Array.from({ length: INTRO_PARTS }, (_, i) => ({
        ...base, cls: 'vrell', key: `phone.intro.${i + 1}`, vars: { gens }, wait: i ? 1.6 : 0.6, ping: true,
      }));
    }
    case 'crisis':
      return [
        // 进危机区时换一句更重的话，不把刚才那句警告原样再说一遍
        { ...base, tag, cls: 'vrell', key: `vrell.crisis${nth % 2 ? '2' : ''}.${e.stat}.${e.side}`, wait: 0 },
        { ...base, cls: 'alert', key: `vrell.lastChance.${e.side}`, stat: e.stat, vars: { seconds: e.seconds ?? CONFIG.crisisSeconds }, wait: 0.9, ping: true },
        ...(help ? [{ ...base, cls: 'vrell', key: help === 'wait' ? 'phone.helpWait' : 'phone.help', wait: 3.2, ping: true }] : []),
      ];
    case 'calm':
      return [{ ...base, cls: 'sys', key: 'report.calm', stat: e.stat, wait: 0 }];
    case 'fail':
      return [{ ...base, cls: 'alert', key: e.key, strip: true, wait: 0 }];
    case 'vrell':
      return [{ ...base, cls: 'vrell', key: e.key, strip: true, wait: 0.4, ping: true }];
    default: {
      if (by) return [{ ...base, tag, cls: 'vrell', key: by, wait: 0 }];
      // 警告：第一次用引擎给的那句，再犯就换一句（vrell.warn2、vrell.warn3 轮着来）
      const key = e.kind === 'warn' && nth ? e.key.replace('vrell.warn.', `vrell.warn${2 + ((nth - 1) % 2)}.`) : e.key;
      return [{ ...base, tag, cls: 'vrell', key, strip: true, wait: 0 }];
    }
  }
}

/**
 * 旧教训：上次就是这条数值往这一头出的事，这回又到了黄区，上司把上次报告里"下次"那句再念一遍。
 * heed：{ stat, side, lesson, from }，lesson 是 review.next. 后面的部分，from 是从第几步起算（回退之后只看后来的警告）
 */
export function heedParts(e, heed) {
  if (!heed || e.kind !== 'warn' || e.stat !== heed.stat || e.side !== heed.side || e.tick < heed.from) return [];
  return ['phone.heed', `review.next.${heed.lesson}`].map((key) => ({ gen: e.gen, cls: 'vrell', key, wait: 2.4, ping: true }));
}

export function partText(p) {
  const text = t(p.key, p.stat ? { ...p.vars, stat: statLabel(p.stat) } : p.vars);
  return p.strip ? speakerless(text) : text;
}

/** 这句话在通知条上要留几秒才读得完：一个汉字、假名算两个字母 */
export function readSecs(text) {
  const units = [...text].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e7f ? 2 : 1), 0);
  return Math.min(5.5, Math.max(2.4, 1.4 + units * 0.04));
}

const tagHtml = (p) => (p?.tag ? `<i class="ph-tag">${esc(t(`phone.tag.${p.tag.side}`, { stat: statLabel(p.tag.stat) }))}</i>` : '');

// Vrell 的头像：板着脸的主管，代码画的 SVG
const AVATAR = `<svg class="ph-avatar" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="16" fill="#3a3458"/><path d="M11 7.5L9 3.4M21 7.5l2-4.1" fill="none" stroke="#5fd4b8" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="3.2" r="1.7" fill="#ffd166"/><circle cx="23" cy="3.2" r="1.7" fill="#ffd166"/><path d="M5 32c0-5 4.6-8 11-8s11 3 11 8z" fill="#ff8a5c"/><path d="M13.5 24.500l2.5 3 2.5-3z" fill="#fff4dc"/><ellipse cx="16" cy="15" rx="8.6" ry="9.2" fill="#5fd4b8"/><path d="M16 5.800c4.7 0 8.6 4.1 8.6 9.2 0 3.6-2 6.8-4.8 8.3 1.7-2 2.6-4.8 2.6-7.8 0-4.6-2.5-8.3-6.4-9.700z" fill="#3fb096"/><ellipse cx="12.6" cy="14.6" rx="2.3" ry="2.6" fill="#fff"/><ellipse cx="19.4" cy="14.6" rx="2.3" ry="2.6" fill="#fff"/><circle cx="13" cy="15" r="1.1" fill="#2b2540"/><circle cx="19" cy="15" r="1.1" fill="#2b2540"/><path d="M9.8 10.800l5 1.700M22.2 10.800l-5 1.7" fill="none" stroke="#2b2540" stroke-width="1.7" stroke-linecap="round"/><path d="M13.2 20.400h5.6" fill="none" stroke="#2b2540" stroke-width="1.6" stroke-linecap="round"/><circle cx="22.5" cy="27.5" r="1.5" fill="#ffd166"/></svg>`;

const DOTS = '<span class="ph-dots"><i></i><i></i><i></i></span>';

/**
 * 左栏顶上的通知条：头像、名字、最新一条消息、未读数。点一下打开手机。
 * m：{ last: 最新的一条, unread, typing: 对方正在输入, alert: 有数值在危机区, alertText: 危机时显示的那一行（哪条数值、还剩几秒）, open }
 */
export function renderPhoneBar(el, m) {
  el.className = `phone-bar${m.alert ? ' alert' : ''}${m.unread ? ' unread' : ''}${m.open ? ' open' : ''}`;
  el.title = t('phone.tip');
  // 倒计时里不显示"正在输入"：几秒钟的三个点，正好盖住最要紧的一行
  const dots = m.typing && !m.alert;
  const last = m.alert && m.alertText ? esc(m.alertText) : dots ? DOTS : esc(m.last ? partText(m.last) : t('phone.none'));
  const html = `${AVATAR}<span class="pb-text"><b>${esc(t('phone.name'))}${dots || (m.alert && m.alertText) ? '' : tagHtml(m.last)}</b><span class="pb-last">${last}</span></span>${
    m.unread ? `<span class="pb-badge">${m.unread > 9 ? '9+' : m.unread}</span>` : ''
  }`;
  // 内容没变就不重建：危机时这里每秒刷新一次，重建正好夹在按下和松开之间会吃掉点击
  if (el._html !== html) el.innerHTML = el._html = html;
}

function bubble(p, i, parts) {
  const gen = i === 0 || parts[i - 1].gen !== p.gen ? `<div class="ph-gen">${esc(t('feed.gen', { n: p.gen }))}</div>` : '';
  return `${gen}<div class="ph-msg ${p.cls}${p.fresh ? ' fresh' : ''}">${tagHtml(p)}<p>${esc(partText(p))}</p></div>`;
}

/** 手机本体。m：{ open, parts, typing } */
export function renderPhone(el, m) {
  if (!m.open) {
    el.className = 'phone';
    el.innerHTML = '';
    return;
  }
  el.className = 'phone on';
  el.innerHTML = `
    <div class="ph-body" role="dialog" aria-label="${esc(t('phone.name'))}">
      <div class="ph-notch"></div>
      <header class="ph-head">
        ${AVATAR}
        <div class="ph-who"><b>${esc(t('phone.name'))}</b><span>${esc(t('phone.status'))}</span></div>
        <button class="ph-close" data-action="phone-toggle" aria-label="${esc(t('phone.close'))}" title="${esc(t('phone.close'))}">×</button>
      </header>
      <div class="ph-list">${m.parts.map(bubble).join('')}${m.typing ? `<div class="ph-msg vrell typing">${DOTS}</div>` : ''}</div>
      <footer class="ph-foot">${esc(t('phone.noReply'))}</footer>
    </div>`;
  const list = el.querySelector('.ph-list');
  list.scrollTop = list.scrollHeight;
}
