// 图标：全部是代码里写的 SVG，扁平卡通配色，不用图片文件，也不用 emoji。
// 每个图标画在 32×32 的格子里。icon(kind, id) 返回一段 SVG 字符串。
const C = {
  sun: '#ffd166',
  coral: '#ff8a5c',
  teal: '#5fd4b8',
  blue: '#7cc4ff',
  red: '#ff6b6b',
  paper: '#fff4dc',
  wood: '#c98a55',
  bark: '#8f5a36',
  ink: '#2b2540',
  steel: '#b9b4d8',
  slate: '#7d769f',
  leaf: '#8be36f',
  sky: '#9be8ff',
};

// 常用的线条写法：圆头、圆角、不填充
const L = (w, col) => `fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

const ITEMS = {
  rope: `<path d="M7 21c0-5 18-5 18 0s-18 5-18 0M7 15c0-5 18-5 18 0M10 9c2-4 10-4 12 0" ${L(3.2, C.wood)}/><path d="M25 21l3 5" ${L(3.2, C.bark)}/>`,
  ember: `<path d="M16 3c5 6 9 10 9 16a9 9 0 0 1-18 0c0-4 3-6 4-10 2 2 3 3 3 5 1-4 2-7 2-11z" fill="${C.coral}"/><path d="M16 16c3 3 4 5 4 7a4 4 0 0 1-8 0c0-3 2-4 4-7z" fill="${C.sun}"/>`,
  pot: `<path d="M10 9h12v2c4 3 5 6 5 9 0 5-5 8-11 8S5 25 5 20c0-3 1-6 5-9z" fill="${C.coral}"/><rect x="8.5" y="5" width="15" height="5" rx="2.5" fill="${C.bark}"/><path d="M8 19c3 2 13 2 16 0" ${L(2, C.sun)}/>`,
  fishhook: `<path d="M19 7v12a6 6 0 0 1-12 0v-3l4 3" ${L(3, C.steel)}/><circle cx="19" cy="5" r="2.4" ${L(2.2, C.steel)}/>`,
  seeds: `<path d="M16 28V14" ${L(2.6, C.leaf)}/><path d="M16 17c-6 0-9-4-9-9 6 0 9 4 9 9z" fill="${C.leaf}"/><path d="M16 14c5 0 8-3 8-8-5 0-8 3-8 8z" fill="${C.teal}"/><ellipse cx="9" cy="26" rx="2.6" ry="1.8" fill="${C.wood}"/><ellipse cx="23" cy="26" rx="2.6" ry="1.8" fill="${C.wood}"/>`,
  wheel: `<circle cx="16" cy="16" r="11" ${L(4, C.wood)}/><path d="M16 5v22M5 16h22M8.2 8.2l15.6 15.6M23.8 8.2L8.2 23.8" ${L(1.8, C.bark)}/><circle cx="16" cy="16" r="3" fill="${C.bark}"/>`,
  bronze: `<path d="M9 12h14l5 11H4z" fill="#d99a4e"/><path d="M9 12h14l2 4.4H7z" fill="#f3c27a"/>`,
  flute: `<path d="M5 26L26 5" ${L(5.5, C.sun)}/><circle cx="11" cy="20" r="1.5" fill="${C.ink}"/><circle cx="15.5" cy="15.5" r="1.5" fill="${C.ink}"/><circle cx="20" cy="11" r="1.5" fill="${C.ink}"/>`,
  alphabet: `<rect x="4" y="5" width="24" height="22" rx="5" fill="${C.paper}"/><path d="M9 22l4-11 4 11M10.6 18h4.8" ${L(2.4, C.ink)}/><path d="M20 12v10M20 17c5-2 5 5 0 5" ${L(2.4, C.coral)}/>`,
  abacus: `<rect x="4" y="5" width="24" height="22" rx="4" ${L(2.6, C.wood)}/><path d="M5 12h22M5 20h22" ${L(1.6, C.bark)}/><circle cx="10" cy="12" r="2.6" fill="${C.coral}"/><circle cx="16" cy="12" r="2.6" fill="${C.sun}"/><circle cx="20" cy="20" r="2.6" fill="${C.teal}"/><circle cx="25" cy="20" r="2.6" fill="${C.blue}"/>`,
  compass: `<circle cx="16" cy="16" r="12" fill="${C.paper}"/><circle cx="16" cy="16" r="12" ${L(2.6, C.wood)}/><path d="M16 6l3.4 10h-6.8z" fill="${C.red}"/><path d="M16 26l-3.4-10h6.8z" fill="${C.slate}"/>`,
  telescope: `<path d="M5 14l16-7 3 6-16 7z" fill="${C.sun}"/><path d="M21 7l5-2 3 6-5 2z" fill="${C.coral}"/><path d="M14 17l-5 11M14 17l6 11M14 17v11" ${L(2.2, C.steel)}/>`,
  press: `<rect x="7" y="4" width="18" height="24" rx="3" fill="${C.paper}"/><rect x="10" y="8" width="7" height="7" rx="1.5" fill="${C.coral}"/><path d="M19.5 9.5h3M19.5 13.5h3M10 19h12M10 23h9" ${L(1.8, C.ink)}/>`,
  gunpowder: `<circle cx="15" cy="19" r="9.5" fill="${C.slate}"/><path d="M21 12l4-5" ${L(2.6, C.wood)}/><path d="M26 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="${C.sun}"/><path d="M10 16c1-3 3-4 5-4" ${L(1.8, C.steel)}/>`,
  clock: `<circle cx="16" cy="16" r="12" fill="${C.paper}"/><circle cx="16" cy="16" r="12" ${L(2.6, C.coral)}/><path d="M16 9v7l5 3" ${L(2.4, C.ink)}/>`,
  steam: `<rect x="5" y="13" width="17" height="10" rx="3" fill="${C.coral}"/><rect x="18" y="9" width="8" height="14" rx="2" fill="${C.red}"/><rect x="8" y="7" width="4" height="7" rx="1" fill="${C.slate}"/><circle cx="10" cy="24" r="3.4" fill="${C.ink}" stroke="${C.steel}" stroke-width="1.6"/><circle cx="21" cy="24" r="3.4" fill="${C.ink}" stroke="${C.steel}" stroke-width="1.6"/><circle cx="12" cy="4" r="2.4" fill="${C.paper}"/><circle cx="17" cy="3" r="1.8" fill="${C.paper}"/>`,
  duck: `<ellipse cx="15" cy="21" rx="10.5" ry="7" fill="${C.sun}"/><circle cx="21" cy="11" r="6" fill="${C.sun}"/><path d="M26 10l5 1.5-5 2.5z" fill="${C.coral}"/><circle cx="22.5" cy="9.5" r="1.3" fill="${C.ink}"/><path d="M8 20c3 3 8 3 11 0" ${L(1.8, '#e6b23e')}/>`,
  bulb: `<path d="M16 3a9 9 0 0 1 5 16.5V22H11v-2.5A9 9 0 0 1 16 3z" fill="${C.sun}"/><rect x="11.5" y="23" width="9" height="5.5" rx="2" fill="${C.steel}"/><path d="M13 14l3 3 3-3" ${L(1.8, C.coral)}/>`,
  radio: `<path d="M9 10L22 3" ${L(2, C.steel)}/><rect x="4" y="10" width="24" height="17" rx="4" fill="${C.wood}"/><circle cx="12" cy="18.5" r="5" fill="${C.ink}"/><circle cx="12" cy="18.5" r="2" fill="${C.steel}"/><path d="M20 15h5M20 19h5M20 23h5" ${L(1.8, C.paper)}/>`,
  laser: `<rect x="3" y="18" width="15" height="6" rx="3" transform="rotate(-30 10 21)" fill="${C.steel}"/><path d="M17 15L30 7" ${L(2.4, C.red)}/><circle cx="29.5" cy="7.3" r="2.2" fill="${C.red}"/>`,
  microwave: `<rect x="3" y="7" width="26" height="18" rx="3.5" fill="${C.steel}"/><rect x="6" y="10" width="14" height="12" rx="2" fill="${C.blue}"/><circle cx="24.5" cy="12" r="1.6" fill="${C.ink}"/><circle cx="24.5" cy="17" r="1.6" fill="${C.ink}"/><rect x="23" y="20" width="3.4" height="2.4" rx="1" fill="${C.coral}"/>`,
  smartphone: `<rect x="9" y="3" width="14" height="26" rx="3.5" fill="${C.slate}"/><rect x="11" y="6" width="10" height="17" rx="1.5" fill="${C.blue}"/><circle cx="16" cy="26" r="1.3" fill="${C.paper}"/>`,
  selfie: `<path d="M8 29L18 14" ${L(2.6, C.steel)}/><rect x="14" y="3" width="11" height="15" rx="2.5" transform="rotate(20 19.5 10.5)" fill="${C.slate}"/><rect x="16" y="5.5" width="7" height="9" rx="1" transform="rotate(20 19.5 10.5)" fill="${C.blue}"/>`,
  lunchbox: `<path d="M11 10V8a5 5 0 0 1 10 0v2" ${L(2.4, C.steel)}/><rect x="4" y="10" width="24" height="17" rx="4" fill="${C.red}"/><path d="M4 17h24" ${L(1.8, C.paper)}/><rect x="14" y="15" width="4" height="4" rx="1" fill="${C.sun}"/>`,
};

const MIRACLES = {
  rain: `<path d="M9 16a5 5 0 0 1 1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8z" fill="${C.paper}"/><path d="M10 20l-1.5 4M16 20l-1.5 6M22 20l-1.5 4" ${L(2.2, C.blue)}/>`,
  beasts: `<ellipse cx="16" cy="20" rx="6.5" ry="5.5" fill="${C.sun}"/><circle cx="7.5" cy="13" r="2.8" fill="${C.sun}"/><circle cx="13" cy="8" r="2.8" fill="${C.sun}"/><circle cx="19" cy="8" r="2.8" fill="${C.sun}"/><circle cx="24.5" cy="13" r="2.8" fill="${C.sun}"/>`,
  harvest: `<path d="M16 29V9" ${L(2.2, C.sun)}/><path d="M16 9c-3-1-4-3-4-6 3 1 4 3 4 6zM16 9c3-1 4-3 4-6-3 1-4 3-4 6zM16 15c-4 0-6-2-7-5 4 0 6 2 7 5zM16 15c4 0 6-2 7-5-4 0-6 2-7 5zM16 21c-4 0-6-2-7-5 4 0 6 2 7 5zM16 21c4 0 6-2 7-5-4 0-6 2-7 5z" fill="${C.sun}"/>`,
  smite: `<path d="M18 2L7 18h7l-2 12 13-18h-8z" fill="${C.sun}"/>`,
  eclipse: `<circle cx="16" cy="16" r="10" fill="${C.sun}"/><circle cx="19.5" cy="14" r="9" fill="${C.ink}"/><circle cx="19.5" cy="14" r="9" ${L(1.4, C.slate)}/>`,
};

const TOOLS = {
  observe: `<path d="M3 16c4-7 9-10 13-10s9 3 13 10c-4 7-9 10-13 10S7 23 3 16z" fill="${C.paper}"/><circle cx="16" cy="16" r="5.5" fill="${C.blue}"/><circle cx="16" cy="16" r="2.4" fill="${C.ink}"/>`,
  gather: `<path d="M16 3v11" ${L(2.6, C.sky)}/><path d="M9 12l7 8 7-8z" fill="${C.sky}"/><path d="M6 27c3-4 17-4 20 0" ${L(2.4, C.leaf)}/>`,
};

// 时代进度条尽头的终点标记：一座小天线；forbid 是"这里不能投"的禁止标志
const MISC = {
  forbid: `<circle cx="16" cy="16" r="11" fill="none" stroke="#fff" stroke-width="4"/><path d="M8.4 8.4l15.2 15.2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  gear: `<path d="M16 4.5v4M16 23.5v4M4.5 16h4M23.5 16h4M7.9 7.9l2.8 2.8M21.3 21.3l2.8 2.8M24.1 7.9l-2.8 2.8M10.7 21.3l-2.8 2.8" ${L(3.4, C.paper)}/><circle cx="16" cy="16" r="7.2" fill="none" stroke="${C.paper}" stroke-width="3.4"/><circle cx="16" cy="16" r="2.4" fill="${C.sun}"/>`,
  antenna: `<path d="M16 29V14M10 29h12" ${L(2.6, C.paper)}/><circle cx="16" cy="12" r="3" fill="${C.coral}"/><path d="M8 6a11 11 0 0 0 0 12M24 6a11 11 0 0 1 0 12" ${L(2.2, C.sun)}/>`,
};

const SETS = { item: ITEMS, miracle: MIRACLES, observe: TOOLS, gather: TOOLS, misc: MISC };

/** kind：item / miracle / observe / gather / misc。没有对应图标时返回一个圆点，不会留空 */
export function icon(kind, id) {
  const body = SETS[kind]?.[id] ?? `<circle cx="16" cy="16" r="7" fill="${C.steel}"/>`;
  return `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;
}

export const ICON_IDS = { item: Object.keys(ITEMS), miracle: Object.keys(MIRACLES) };
