// 上司的短评：实习生在下面做了点什么，过一会儿手机上就来一句。
// 只看日志条目，不影响结算。同一份日志从头走一遍，得到的短评总是一样的，所以回退、换语言之后重建手机也对得上。
// 文字在 locales 的 vrell.note.*。同一件事一局只说一次；说多了就不好笑了。
import { CONFIG } from '../../data/config.js';

const GAP = 32 * CONFIG.tps; // 两条短评至少隔这么久（引擎步数）
const GAP_BIG = 9 * CONFIG.tps; // 重要的事可以跟得紧一点
const HUSH = 14 * CONFIG.tps; // 刚发过警告或危机，先不说俏皮话
const HABIT = 3; // 同一个村第几次把东西认成同一类时，上司看出了苗头
const ERA_NOTES = new Set([2, 3, 4, 5, 6, 7]);
const RULES = new Set(['era.3']); // 说的是规则（从这个时代起好斗会自己涨），不是俏皮话：不管刚说过什么都要说

export const newBoss = () => ({ last: -Infinity, alarm: -Infinity, said: new Set(), gifts: 0, kinds: new Set(), reads: {}, miracles: 0, samples: 0 });

/** 这条日志值得说什么：[键名, 重不重要]，没有就是 null */
function react(e, m) {
  switch (e.kind) {
    case 'item': {
      m.gifts++;
      m.kinds.add(e.itemId);
      const seen = `${e.village}:${e.interp}`;
      m.reads[seen] = (m.reads[seen] ?? 0) + 1;
      if (m.gifts === 1) return [`first.${e.interp}`, true];
      if (m.reads[seen] === HABIT) return [`habit.${e.interp}`, true];
      if (m.gifts >= 10 && m.kinds.size <= 4) return ['same', false];
      return null;
    }
    case 'miracle':
      m.miracles++;
      if (e.id === 'smite') return ['smite', false];
      return m.miracles === 1 ? ['miracle.first', false] : m.miracles >= 3 ? ['miracle.third', false] : null;
    case 'gather':
      m.samples += e.n ?? 1;
      if (e.sample === 'fauna') return ['gather.fauna', false];
      return m.samples >= 12 ? ['gather.many', false] : null;
    case 'era':
      return ERA_NOTES.has(e.era) ? [`era.${e.era}`, true] : null;
    case 'combo':
      return ['combo', true];
    case 'rediscover':
      return ['late', false];
    case 'calm':
      return ['calm', true];
    default:
      return null;
  }
}

/** 按顺序喂日志条目；要说话时返回 { key, vars }，不说返回 null。memo 是 newBoss() 给的，会被改动 */
export function bossNote(e, memo) {
  if (e.kind === 'warn' || e.kind === 'crisis') memo.alarm = e.tick;
  const r = react(e, memo);
  if (!r || memo.said.has(r[0])) return null;
  const [id, big] = r;
  if (!RULES.has(id)) {
    if (e.kind !== 'calm' && e.tick - memo.alarm < HUSH) return null;
    if (e.tick - memo.last < (big ? GAP_BIG : GAP)) return null;
  }
  memo.said.add(id);
  memo.last = e.tick;
  return { key: `vrell.note.${id}`, vars: { gens: e.gens } };
}
