// 英文、中文、日文三种语言（日文 2026-12-22 作者要求加）。
// UI 字符串在 locales/*.json；内容数据里的文本是 { en, zh, ja }，用 tx() 取。
// 某种语言缺了哪一条，就退回英文，不会显示成空白。
const LANGS = ['en', 'zh', 'ja'];
// 写进 <html lang> 的值：浏览器靠它给汉字挑字形（同一个汉字，中文和日文的写法不一样），CSS 的 :lang() 也看它
const DOC_LANG = { en: 'en', zh: 'zh-CN', ja: 'ja' };
// 数字的千位分隔等格式
const NUM_LOCALE = { en: 'en-US', zh: 'zh-CN', ja: 'ja-JP' };

/** 第一次打开时按浏览器的语言猜一个：中文、日文各认自己的，其余都用英文 */
function guessLang() {
  const nav = (navigator.language || 'en').toLowerCase();
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('ja')) return 'ja';
  return 'en';
}
const STORAGE_KEY = 'upliftIntern.lang';
const dict = {};
let lang = 'en';

export async function initI18n() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* itch 的 iframe 里 localStorage 可能被禁用 */
  }
  lang = LANGS.includes(saved) ? saved : guessLang();
  // 只有英文（缺字时的兜底）是必须的；别的语言下载失败不该让游戏起不来
  await load('en');
  if (lang !== 'en') await load(lang).catch((err) => console.error(err));
  for (const l of LANGS) if (!dict[l]) load(l).catch((err) => console.error(err));
  applyDocLang();
}

async function load(l) {
  const res = await fetch(`locales/${l}.json`);
  if (!res.ok) throw new Error(`locales/${l}.json: HTTP ${res.status}`);
  dict[l] = await res.json();
}

function applyDocLang() {
  document.documentElement.lang = DOC_LANG[lang];
}

export const getLang = () => lang;

export function setLang(l) {
  if (!LANGS.includes(l)) return;
  lang = l;
  try {
    localStorage.setItem(STORAGE_KEY, l);
  } catch {
    /* 忽略 */
  }
  applyDocLang();
}

/** 列举几样东西时中间用什么隔开：英文是逗号加空格，中文和日文是顿号 */
export const listSep = () => (lang === 'en' ? ', ' : '、');

/** 取内容数据里的多语言文本 */
export function tx(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] ?? obj.en ?? '';
}

function fmt(v) {
  if (v == null) return '';
  if (typeof v === 'number') return v.toLocaleString(NUM_LOCALE[lang]);
  if (typeof v === 'object') return tx(v);
  return String(v);
}

/** 取 UI 字符串，支持 {name} 占位符；占位符的值可以是数字、字符串或 {en,zh,ja} */
export function t(key, vars = {}) {
  const s = dict[lang]?.[key] ?? dict.en?.[key];
  if (s == null) return `[${key}]`;
  return s.replace(/\{(\w+)\}/g, (_, k) => fmt(vars[k]));
}
