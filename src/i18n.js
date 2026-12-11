// 中英双语。UI 字符串在 locales/*.json；内容数据里的文本是 { en, zh }，用 tx() 取。
const LANGS = ['en', 'zh'];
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
  lang = LANGS.includes(saved) ? saved : (navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  await Promise.all(
    LANGS.map(async (l) => {
      const res = await fetch(`locales/${l}.json`);
      dict[l] = await res.json();
    })
  );
  applyDocLang();
}

function applyDocLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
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

/** 取内容数据里的双语文本 */
export function tx(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] ?? obj.en ?? '';
}

function fmt(v) {
  if (v == null) return '';
  if (typeof v === 'number') return v.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US');
  if (typeof v === 'object') return tx(v);
  return String(v);
}

/** 取 UI 字符串，支持 {name} 占位符；占位符的值可以是数字、字符串或 {en,zh} */
export function t(key, vars = {}) {
  const s = dict[lang]?.[key] ?? dict.en?.[key];
  if (s == null) return `[${key}]`;
  return s.replace(/\{(\w+)\}/g, (_, k) => fmt(vars[k]));
}
