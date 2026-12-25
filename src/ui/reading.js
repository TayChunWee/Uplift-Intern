// 一段话要读多久（秒）。通知条和卡片停多久都按这里算，不写死：三种语言长短差得远，同一张卡片上的台词也有长有短。
// 以前卡片一律留 7.5 秒，按平常的默读速度，英文有一多半没读完就收走了。

/** 读起来有多长：拉丁字母算 1，假名和全角标点算 2，汉字算 cjk */
const lengthOf = (text, cjk) => {
  let n = 0;
  for (const ch of text ?? '') n += ch >= '\u4e00' && ch <= '\u9fff' ? cjk : ch > '\u2e7f' ? 2 : 1;
  return n;
};

/** 舞台顶上的提示条留多久。以前"为什么不能投在这里"只亮 2.6 秒，读一半就没了，新手偏偏最需要看懂这一句 */
export const toastSecs = (text) => Math.min(9, Math.max(2.4, 1 + lengthOf(text, 3) * 0.05));

/** 上司的一句话在通知条上留多久。句子短，看完还能打开手机重看，所以算得紧一点 */
export const readSecs = (text) => Math.min(5.5, Math.max(2.4, 1.4 + lengthOf(text, 2) * 0.04));

/**
 * 舞台底部的卡片。line：读完标题和那句台词要多久，后面排着队的（组合、换时代）至少等到这时候；
 * all：连同“为什么”和别的村的反应，一共留多久。标题每张都差不多，foot 里的扫一眼就行，都只算一半
 */
export function cardSecs(head, text, foot = '') {
  const line = Math.min(8, 1 + (lengthOf(head, 3) * 0.5 + lengthOf(text, 3)) * 0.05);
  return { line, all: Math.min(12, Math.max(6, line + lengthOf(foot, 3) * 0.025)) };
}
