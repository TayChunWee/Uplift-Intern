// 主页面上的那颗星球：还没开始玩的时候，先让人看见"后来会变成什么样"。
// 就是手上这颗星球本身（同一个种子、同样的山和海），只是借来一个后面的时代和一批礼物；
// 点"开始任务"时 app.js 会把它换回石器时代。只给画面看，不进规则，也不影响这一局。
const ERA = 6;
// [哪个村, 物品, 被认成什么]。同一个村认成同一种，村子的样子会跟着变（planet/culture.js）
const GIFTS = [
  [0, 'wheel', 'relic'], [0, 'radio', 'relic'], [0, 'microwave', 'relic'], [0, 'duck', 'relic'],
  [1, 'abacus', 'toy'], [1, 'wheel', 'toy'], [1, 'flute', 'toy'], [1, 'gunpowder', 'toy'],
  [2, 'rope', 'weapon'], [2, 'pot', 'weapon'], [2, 'telescope', 'weapon'], [2, 'duck', 'weapon'],
  [3, 'seeds', 'tool'], [3, 'compass', 'tool'], [3, 'press', 'tool'], [3, 'steam', 'tool'],
  [4, 'telescope', 'relic'], [4, 'clock', 'relic'],
  [5, 'flute', 'toy'], [5, 'selfie', 'toy'],
];

export function showcaseOf(state) {
  return {
    ...state,
    era: ERA,
    stats: { contentment: 60, faith: 55, aggression: 40 },
    artifacts: GIFTS.map(([village, itemId, interp], i) => ({ itemId, interp, village, era: ERA, tick: 0, dropId: -1 - i })),
  };
}
