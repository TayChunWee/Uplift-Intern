// 种子随机。引擎里所有随机都走这里，随机状态存在 state.rng = { s: uint32 } 里，
// 这样 structuredClone(state) 就能完整保存/复现一局（为"特批回退"做准备）。

/** 把任意字符串种子哈希成 32 位无符号整数 */
export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function makeRng(seedStr) {
  return { s: hashSeed(String(seedStr)) };
}

/** mulberry32：返回 [0,1) */
export function next(rs) {
  rs.s = (rs.s + 0x6d2b79f5) >>> 0;
  let t = rs.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const chance = (rs, p) => next(rs) < p;
export const int = (rs, min, max) => min + Math.floor(next(rs) * (max - min + 1));
export const pick = (rs, arr) => arr[Math.floor(next(rs) * arr.length)];

/** weights: { key: weight }，按对象键顺序累加，保证确定性 */
export function weighted(rs, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let r = next(rs) * total;
  for (const [k, w] of entries) {
    r -= w;
    if (r < 0) return k;
  }
  return entries[entries.length - 1][0];
}

/** 新局用的随机种子字符串（唯一允许使用 Math.random 的地方：只用来起名，不参与结算） */
export function randomSeedString() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 8; i++) {
    s += A[Math.floor(Math.random() * A.length)];
    if (i === 3) s += '-';
  }
  return s;
}
