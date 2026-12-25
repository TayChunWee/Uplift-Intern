// 自动化测试：只用 Node 自带的 node:test，不装任何东西。
//
//   node tools/test.mjs            快的一档：数据、三语、引擎不变量、组合、危机、回退、可复现（几秒）
//   node tools/test.mjs --slow     再加平衡基准：200 个种子的 careful / random（一两分钟，看机器忙不忙）
//
// 只测引擎和数据，不开浏览器。界面的冒烟测试还没有写。
// 约定：每一条断言失败时都要说得出"哪个种子、第几步、什么操作"，这样才能照着重现。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONFIG, TECH_MODS } from '../data/config.js';
import { STATS, ZONES } from '../data/stats.js';
import { ITEMS, ITEM_BY_ID } from '../data/items.js';
import { MIRACLES } from '../data/miracles.js';
import { COMBOS } from '../data/combos.js';
import { ERAS, MAX_ERA } from '../data/eras.js';
import { INTERP_IDS, INTERPS, GAP_WEIGHTS, OBSOLETE, STAT_WEIGHT_MODS } from '../data/interpretations.js';
import { EPILOGUES } from '../data/epilogues.js';
import { envyAfter } from '../src/ui/lines.js';
import { scaleFor, UI_SIZES } from '../src/ui/uiscale.js';
import { makePace, slowDown } from '../src/ui/pace.js';
import { cardSecs, readSecs, toastSecs } from '../src/ui/reading.js';
import { losesRun, makeGuard, wantedName } from '../src/ui/input.js';
import { dragTurn, isPinch, wheelZoom } from '../src/ui/planet/scale.js';
import { newLull, noteLull, festivalsDue, heldFestival } from '../src/ui/lull.js';
import { SAMPLES, SAMPLE_IDS, RECIPES, STARTING_ITEMS } from '../data/samples.js';
import { BODY_TYPES, BODY_IDS, EXPRESSION, VILLAGE_COUNT, VILLAGE_FOUNDED, MAX_SCANS } from '../data/villages.js';
import { FAIL_ENDINGS, FINAL_ENDINGS, ENDING_BY_ID } from '../data/endings.js';
import * as S from '../src/state.js';
import { stepGame, advance, gradeOf, crisisLeft, pickFinalEnding } from '../src/resolve.js';
import { interpretProbabilities, interpretationEffects, whyRead } from '../src/interpret.js';
import { makeStrategyRng, autoPlayToEnd, autoRun } from '../src/autoplay.js';
import { record, incidentOf, ledgerOf, recentPushes, closestCall, pushedBy } from '../src/incident.js';
import { freeze, rescueOf, lessonOf, LESSON_KEYS } from '../src/hindsight.js';
import { preloadBlock } from './preload.mjs';
import { makeRng, next } from '../src/rng.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SLOW = process.argv.includes('--slow');
const LANGS = ['en', 'zh', 'ja'];
const STAT_IDS = STATS.map((s) => s.id);
const DIRECTIONS = STAT_IDS.flatMap((s) => [[s, 'low'], [s, 'high']]);

// ───────────────────────── 数据：引用都对得上 ─────────────────────────

test('数据：编号不重复，数值在合理范围', () => {
  for (const [what, list] of Object.entries({ ITEMS, MIRACLES, COMBOS, SAMPLES, ERAS, STATS, ENDINGS: [...FAIL_ENDINGS, ...FINAL_ENDINGS] })) {
    const ids = list.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `${what} 里有重复的 id`);
  }
  for (const i of ITEMS) {
    assert.ok(Number.isInteger(i.tier) && i.tier >= 0 && i.tier <= MAX_ERA, `${i.id} 的 tier 不对`);
    assert.ok(i.cost >= 1 && i.cost <= CONFIG.energyMax, `${i.id} 的 cost 不对`);
    assert.ok(i.power >= 1, `${i.id} 的 power 不对`);
    for (const a of i.affinity ?? []) assert.ok(INTERP_IDS.includes(a), `${i.id} 的 affinity 写了不存在的解读 ${a}`);
    for (const k of Object.keys(i.extra ?? {})) assert.ok(INTERP_IDS.includes(k), `${i.id} 的 extra 写了不存在的解读 ${k}`);
  }
  for (const m of MIRACLES) {
    assert.ok(m.cost >= 1 && m.cost <= CONFIG.energyMax, `${m.id} 的 cost 不对`);
    for (const k of Object.keys(m.effects)) assert.ok(k === 'tech' || STAT_IDS.includes(k), `${m.id} 改了不存在的数值 ${k}`);
  }
  for (const s of SAMPLES) for (const k of Object.keys(s.local)) assert.ok(STAT_IDS.includes(k), `样本 ${s.id} 改了不存在的数值 ${k}`);
});

test('数据：每件物品要么开局就有，要么有配方；配方都采得齐', () => {
  for (const i of ITEMS) assert.ok(STARTING_ITEMS.includes(i.id) !== !!RECIPES[i.id], `${i.id} 必须二选一：开局自带，或者有配方`);
  for (const [id, need] of Object.entries(RECIPES)) {
    assert.ok(ITEM_BY_ID[id], `配方写了不存在的物品 ${id}`);
    for (const [k, n] of Object.entries(need)) {
      assert.ok(SAMPLE_IDS.includes(k), `${id} 的配方写了不存在的样本 ${k}`);
      assert.ok(Number.isInteger(n) && n > 0, `${id} 的配方数量不对`);
    }
  }
});

test('数据：组合、解读、心情引用的东西都存在', () => {
  for (const c of COMBOS) {
    for (const id of c.when.items ?? []) assert.ok(ITEM_BY_ID[id], `组合 ${c.id} 写了不存在的物品 ${id}`);
    for (const id of [c.when.allInterp, c.when.anyInterp, c.when.minInterpCount?.interp]) if (id) assert.ok(INTERP_IDS.includes(id), `组合 ${c.id}：${id}`);
    for (const k of [...Object.keys(c.deltas), ...Object.keys(c.randomSign ?? {})]) assert.ok(k === 'tech' || STAT_IDS.includes(k), `组合 ${c.id}：${k}`);
    for (const k of Object.keys(c.when.minStat ?? {})) assert.ok(STAT_IDS.includes(k), `组合 ${c.id}：${k}`);
  }
  for (const [m, mood] of Object.entries(CONFIG.moods)) assert.ok(MIRACLES.some((x) => x.id === m) && INTERP_IDS.includes(mood.interp), `心情 ${m}`);
  for (const m of [...TECH_MODS, ...STAT_WEIGHT_MODS]) assert.ok(STAT_IDS.includes(m.stat));
  assert.equal(GAP_WEIGHTS.at(-1).maxGap, Infinity, '超前度的最后一档必须兜底');
  for (const r of GAP_WEIGHTS) assert.deepEqual(Object.keys(r.w).sort(), [...INTERP_IDS].sort());
  assert.ok(OBSOLETE.every((r) => r.mult > 0 && r.mult < 1));
});

test('数据：村落和人种', () => {
  assert.equal(VILLAGE_FOUNDED.length, VILLAGE_COUNT);
  assert.equal(EXPRESSION.length, ERAS.length, '每个时代都要写人种显现的程度');
  for (const [id, b] of Object.entries(BODY_TYPES)) {
    for (const k of Object.keys(b.interp ?? {})) assert.ok(INTERP_IDS.includes(k), `${id}：${k}`);
    for (const k of Object.keys(b.drift ?? {})) assert.ok(STAT_IDS.includes(k), `${id}：${k}`);
  }
});

test('数据：六个方向都有失败结局，通关结局有兜底', () => {
  for (const [stat, side] of DIRECTIONS) {
    assert.ok(FAIL_ENDINGS.some((e) => e.stat === stat && e.side === side && e.minEra == null), `${stat} ${side} 没有兜底的失败结局`);
  }
  assert.deepEqual(FINAL_ENDINGS.at(-1).when, {}, '最后一个通关结局不能有条件');
});

// ───────────────────────── 文字：三种语言齐全 ─────────────────────────

const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const dict = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(read(`locales/${l}.json`))]));

test('文字：界面文字三种语言的键和占位符一致', () => {
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(dict[l]), Object.keys(dict.en), `${l}.json 的键和 en.json 不一样`);
    for (const [k, v] of Object.entries(dict[l])) {
      assert.ok(typeof v === 'string' && v.trim(), `${l}.json 的 ${k} 是空的`);
      assert.deepEqual(holes(v), holes(dict.en[k]), `${l}.json 的 ${k} 占位符不一致`);
    }
  }
});

test('文字：内容数据里每段文字都有三种语言', async () => {
  let n = 0;
  const walk = (o, where) => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.en === 'string') {
      n++;
      for (const l of LANGS) {
        assert.ok(typeof o[l] === 'string' && o[l].trim(), `${where} 缺 ${l}`);
        assert.deepEqual(holes(o[l]), holes(o.en), `${where} 的 ${l} 占位符不一致`);
      }
      return;
    }
    for (const [k, v] of Object.entries(o)) walk(v, `${where}.${k}`);
  };
  for (const f of fs.readdirSync(path.join(ROOT, 'data'))) {
    const m = await import(`../data/${f}`);
    for (const [name, v] of Object.entries(m)) if (typeof v !== 'function') walk(v, `${f}:${name}`);
  }
  assert.ok(n > 300, `只找到 ${n} 段，多半是没走到`);
});

test('文字：代码里用到的键都存在（包括按编号拼出来的）', () => {
  const files = [];
  const list = (d) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) e.isDirectory() ? list(`${d}/${e.name}`) : files.push(`${d}/${e.name}`); };
  list('src');
  const need = new Set();
  for (const f of files) for (const m of read(f).matchAll(/\bt\(\s*'([\w.]+)'/g)) need.add(m[1]);
  for (const [stat, side] of DIRECTIONS) for (const kind of ['warn', 'crisis']) need.add(`vrell.${kind}.${stat}.${side}`);
  for (const s of STAT_IDS) for (const kind of ['what', 'drift']) need.add(`stat.${kind}.${s}`);
  for (const e of FINAL_ENDINGS) need.add(`review.vrell.${e.id}`);
  for (const e of FAIL_ENDINGS) need.add(`phone.after.${e.id}`);
  for (const k of ['done', 'same']) need.add(`phone.after.${k}`);
  need.add('phone.heed');
  for (const k of ['aggression.high.envy', 'aggression.high.gather', 'contentment.low.envy', 'contentment.low.gather', 'faith.high.miracle']) need.add(`vrell.warnBy.${k}`);
  need.add('phone.help');
  need.add('phone.helpWait');
  for (const s2 of SAMPLE_IDS) need.add(`review.rescue.${s2}`);
  for (const w of ['ahead', 'looks', 'aggression', 'faith', 'contentment', 'harvest', 'eclipse', 'village', 'unsure', 'ready', 'old', 'luck', 'chance', 'even', 'close', 'reach', 'still']) need.add(`why.${w}`);
  for (const w of ['farther', 'earlier', 'longer', 'shorter', 'same']) need.add(`review.versus.${w}`);
  for (const s of SAMPLE_IDS) need.add(`gather.line.${s}`);
  for (const i of INTERP_IDS) if (i !== 'tool') need.add(`report.rediscover.${i}`);
  const lost = [...need].filter((k) => !(k in dict.en));
  assert.deepEqual(lost, [], '这些键在 locales 里没有');
});

// ───────────────────────── 引擎：不变量（随机轰炸） ─────────────────────────

/** 任何时候都必须成立的事。where 用来在出错时说清楚是哪一局的哪一步 */
function checkInvariants(s, where, { stepped = true } = {}) {
  const ok = (cond, msg) => assert.ok(cond, `${msg}（${where}，第 ${s.tick} 步）`);
  for (const id of STAT_IDS) ok(Number.isFinite(s.stats[id]) && s.stats[id] >= 0 && s.stats[id] <= 100, `${id} = ${s.stats[id]}`);
  ok(Number.isFinite(s.tech) && s.tech >= 0 && s.tech <= CONFIG.techPerEra, `tech = ${s.tech}`);
  ok(Number.isInteger(s.era) && s.era >= 0 && s.era <= MAX_ERA, `era = ${s.era}`);
  ok(s.energy >= -1e-9 && s.energy <= CONFIG.energyMax + 1e-9, `energy = ${s.energy}`);
  ok(s.beam >= -1e-9 && s.beam <= CONFIG.beamMax + 1e-9, `beam = ${s.beam}`);
  for (const [k, n] of Object.entries(s.samples)) ok(SAMPLE_IDS.includes(k) && Number.isInteger(n) && n >= 0, `样本 ${k} = ${n}`);
  ok(new Set(s.unlocked).size === s.unlocked.length && s.unlocked.every((id) => ITEM_BY_ID[id]), '解锁列表');
  ok(new Set(s.combos).size === s.combos.length, '同一个组合触发了两次');
  ok(s.artifacts.every((a) => ITEM_BY_ID[a.itemId] && INTERP_IDS.includes(a.interp) && S.isVillageFounded(s, a.village)), '文物列表');
  ok(s.checkpoints.length <= CONFIG.checkpointKeep, '存档点太多');
  ok(s.pending.every((p) => p.at >= s.tick), '有到点没结算的事');
  // 危机记录在 stepGame 里更新：玩家刚采完样本、下一步还没走的那一瞬间允许对不上
  if (stepped) for (const [k, c] of Object.entries(s.crisis)) ok(S.zoneOf(s.stats[k]) === 'crisis' && c.since <= s.tick, `危机记录 ${k}`);
  ok((s.phase === 'review') === (s.ending != null), `phase = ${s.phase}，ending = ${s.ending}`);
}

/** 日志：编号连续，时间不倒退（回退会把两者一起倒回去，所以只看当前这一份） */
function checkLog(s, where) {
  s.log.forEach((e, i) => {
    assert.equal(e.seq, i, `日志编号断了（${where}）`);
    if (e.kind === 'gather') assert.ok(e.n >= 1 && e.n <= 3, `采集日志里写着采到 ${e.n} 份（${where}，第 ${i} 条）`);
    if (i) assert.ok(e.tick >= s.log[i - 1].tick, `日志时间倒退（${where}，第 ${i} 条 ${e.kind}）`);
  });
}

// 故意乱来的参数：不存在的编号、还没建立的村、负数、空值
const BAD_IDS = ['nope', '', null, undefined, 0, 'rain'];
const BAD_VILLAGES = [-1, 99, null, undefined, NaN, 5];

/** 随机做一个动作，返回说明。一半是合法参数，一半是乱填的 */
function randomAction(s, rs) {
  const pick = (a) => a[Math.floor(next(rs) * a.length)];
  const item = () => (next(rs) < 0.85 ? pick(ITEMS).id : pick(BAD_IDS));
  const village = () => (next(rs) < 0.8 ? Math.floor(next(rs) * VILLAGE_COUNT) : pick(BAD_VILLAGES));
  const kind = Math.floor(next(rs) * 7);
  if (kind === 0) { const a = item(), b = village(); return [`drop ${a}→${b}`, () => S.dropItem(s, a, b)]; }
  if (kind === 1) { const a = next(rs) < 0.85 ? pick(MIRACLES).id : pick(BAD_IDS); return [`miracle ${a}`, () => S.castMiracle(s, a)]; }
  if (kind === 2) { const a = next(rs) < 0.85 ? pick(SAMPLE_IDS) : pick(BAD_IDS), b = village(); return [`gather ${a} @${b}`, () => S.gather(s, a, b)]; }
  if (kind === 3) { const a = item(); return [`unlock ${a}`, () => S.unlockItem(s, a)]; }
  if (kind === 4) { const b = village(); return [`observe ${b}`, () => S.observeVillage(s, b)]; }
  if (kind === 5) return ['rollback', () => S.rollback(s)];
  return ['wait', () => null];
}

test('引擎：乱按 60 局，数值不越界、不出 NaN、日志不乱', () => {
  for (let g = 0; g < 60; g++) {
    const s = S.createGame(`fuzz-${g}`);
    const rs = makeRng(`fuzz-${g}/actions`);
    let last = '';
    for (let i = 0; i < 9000; i++) {
      if (next(rs) < 0.12) {
        const [name, run] = randomAction(s, rs);
        last = name;
        const before = { energy: s.energy, beam: s.beam };
        const got = run();
        // 没成功的动作不能扣东西
        if (!got) assert.deepEqual({ energy: s.energy, beam: s.beam }, before, `fuzz-${g}：${name} 没成功却扣了东西`);
        checkInvariants(s, `fuzz-${g}，刚做完 ${last}`, { stepped: false });
      }
      stepGame(s);
      if (i % 50 === 0) checkInvariants(s, `fuzz-${g}，上一个动作 ${last}`);
      if (s.phase === 'review' && !S.canRollback(s)) break;
    }
    checkLog(s, `fuzz-${g}`);
    assert.ok(s.phase === 'review', `fuzz-${g} 走了 15 分钟还没结束`);
    // 结束之后什么都不许再动
    const frozen = JSON.stringify(s);
    advance(s, 5);
    for (const i of ITEMS) S.dropItem(s, i.id, 0);
    for (const m of MIRACLES) S.castMiracle(s, m.id);
    for (const k of SAMPLE_IDS) S.gather(s, k, 0);
    assert.equal(JSON.stringify(s), frozen, `fuzz-${g}：结束以后状态还在变`);
  }
});

// ───────────────────────── 引擎：可复现 ─────────────────────────

/** 按一条确定的操作序列打一局，可以中途把状态存成文字再读回来 */
function scripted(seed, { roundTripAt = -1 } = {}) {
  let s = S.createGame(seed);
  const rs = makeRng(`${seed}/script`);
  for (let i = 0; i < 6000 && s.phase === 'play'; i++) {
    if (i === roundTripAt) s = JSON.parse(JSON.stringify(s));
    if (next(rs) < 0.1) randomAction(s, rs)[1]();
    stepGame(s);
  }
  return JSON.stringify(s);
}

test('可复现：同一个种子加同样的操作，结果一字不差；存成文字再读回来也一样', () => {
  for (const seed of ['A', 'B', 'PZSG-3RB4', '中文种子']) {
    const a = scripted(seed);
    assert.equal(scripted(seed), a, `${seed} 两次不一样`);
    assert.equal(scripted(seed, { roundTripAt: 777 }), a, `${seed} 存取一次之后走歪了（状态里有存不进 JSON 的东西）`);
  }
  assert.notEqual(scripted('A'), scripted('B'));
});

test('可复现：引擎代码里没有别的随机数和时钟', () => {
  for (const f of ['src/state.js', 'src/resolve.js', 'src/interpret.js', 'src/autoplay.js']) {
    const code = read(f).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const bad of ['Math.random', 'Date.', 'performance.', 'document', 'window', 'i18n']) assert.ok(!code.includes(bad), `${f} 里出现了 ${bad}`);
  }
});

// ───────────────────────── 引擎：规则 ─────────────────────────

/** 开一局，停在指定时代，三条数值摆在中间；能量和样本给足 */
function lab(seed = 'lab', era = 0) {
  const s = S.createGame(seed);
  s.era = era;
  Object.assign(s.stats, { contentment: 50, faith: 50, aggression: 50 });
  for (const k of SAMPLE_IDS) s.samples[k] = 99;
  return s;
}
/** 直接摆一件已经认定的文物，不走随机 */
const put = (s, itemId, interp) => s.artifacts.push({ itemId, interp, tick: s.tick, era: s.era, village: 0, dropId: ++s.dropSeq });

test('投放：扣能量、进冷却、1.6 秒后揭晓、没解锁和没建立的村投不了', () => {
  const s = lab();
  const e0 = s.energy;
  assert.equal(S.dropItem(s, 'wheel', 0), 0, '没解锁也投出去了');
  assert.equal(S.dropItem(s, 'rope', 3), 0, '投给了还没建立的村');
  assert.ok(S.dropItem(s, 'rope', 0) > 0);
  assert.equal(s.energy, e0 - ITEM_BY_ID.rope.cost);
  assert.equal(S.dropItem(s, 'rope', 0), 0, '冷却中还能再投');
  advance(s, CONFIG.revealSeconds - 0.2);
  assert.equal(s.artifacts.length, 0, '揭晓得太早');
  advance(s, 0.3);
  assert.equal(s.artifacts.length, 1, '到点没揭晓');
  assert.ok(Math.abs(S.cooldownLeft(s, 'item:rope') - (CONFIG.itemCooldown - CONFIG.revealSeconds - 0.1)) < 0.2);
});

test('采集：日志里写的份数就是仓库里真的多出来的', () => {
  const s = S.createGame('gather');
  advance(s, 30); // 让日志里先有几条别的，编号和份数才不会碰巧相同
  for (const kind of SAMPLE_IDS) {
    s.beam = CONFIG.beamMax;
    const before = s.samples[kind];
    const got = S.gather(s, kind, 0);
    const e = s.log[s.log.length - 1];
    assert.equal(e.kind, 'gather');
    assert.equal(s.samples[kind] - before, got.n, kind);
    assert.equal(e.n, got.n, `${kind}：仓库多了 ${got.n} 份，日志写的是 ${e.n}`);
  }
});

test('解锁：样本扣得对，扣不够不给解锁', () => {
  const s = lab();
  for (const [id, need] of Object.entries(RECIPES)) {
    for (const k of SAMPLE_IDS) s.samples[k] = need[k] ?? 0;
    const k0 = Object.keys(need)[0];
    s.samples[k0]--;
    assert.equal(S.unlockItem(s, id), false, `${id}：样本不够也解锁了`);
    s.samples[k0]++;
    assert.equal(S.unlockItem(s, id), true, `${id}：样本够了解锁不了`);
    assert.deepEqual(Object.values(s.samples), [0, 0, 0], `${id}：扣的数量不对`);
  }
});

test('解读：概率加起来是 1；界面显示的概率和实际掷出来的一致', () => {
  const s = lab('prob', 4);
  for (const i of ITEMS) for (const v of [null, 0, 1, 2]) {
    const p = interpretProbabilities(s, i, v);
    assert.ok(Math.abs(Object.values(p).reduce((a, b) => a + b, 0) - 1) < 1e-9, i.id);
    for (const id of INTERP_IDS) for (const d of Object.values(interpretationEffects(s, i, id, v))) assert.ok(Number.isFinite(d), `${i.id} ${id}`);
  }
  // 轮子投 1500 次，四种解读出现的比例应该落在概率附近
  const want = interpretProbabilities(lab('roll', 2), ITEM_BY_ID.wheel, 0);
  const got = Object.fromEntries(INTERP_IDS.map((k) => [k, 0]));
  const N = 1500;
  for (let n = 0; n < N; n++) {
    const g = S.createGame('roll');
    g.era = 2;
    Object.assign(g.stats, { contentment: 50, faith: 50, aggression: 50 });
    g.rng.s = (n * 2654435761) >>> 0;
    g.unlocked.push('wheel');
    S.dropItem(g, 'wheel', 0);
    advance(g, CONFIG.revealSeconds + 0.1);
    got[g.artifacts[0].interp]++;
  }
  for (const id of INTERP_IDS) assert.ok(Math.abs(got[id] / N - want[id]) < 0.045, `${id}：显示 ${want[id].toFixed(3)}，实际 ${(got[id] / N).toFixed(3)}`);
});

/** 摆出刚好满足条件的局面 */
function meet(s, c) {
  const w = c.when;
  if (w.minEra != null) s.era = Math.max(s.era, w.minEra);
  for (const [k, v] of Object.entries(w.minStat ?? {})) s.stats[k] = v + 3; // 留一点余量：组合每秒才查一次，这一秒里数值会往下漂
  for (const id of w.items) put(s, id, w.allInterp ?? w.anyInterp ?? 'tool');
  for (let n = 0; n < (w.minInterpCount?.n ?? 0); n++) put(s, 'rope', w.minInterpCount.interp);
}
for (const c of COMBOS) {
  test(`组合：${c.id} 条件满足就触发，只触发一次，数值变化照表`, () => {
    const s = lab(`combo-${c.id}`, 0);
    meet(s, c);
    const before = { ...s.stats, tech: s.tech, era: s.era };
    advance(s, 1.1);
    const hits = s.log.filter((e) => e.kind === 'combo' && e.combo === c.id);
    assert.equal(hits.length, 1, '没有触发，或者触发了不止一次');
    for (const [k, d] of Object.entries(c.deltas)) assert.ok(Math.abs((hits[0].deltas[k] ?? 0) - d) < 1e-9, `${k} 应该变 ${d}，实际 ${hits[0].deltas[k]}（之前 ${before[k]}）`);
    for (const [k, d] of Object.entries(c.randomSign ?? {})) assert.equal(Math.abs(hits[0].deltas[k]), d);
    if (c.setEra != null) assert.equal(s.era, c.setEra);
    for (const id of c.when.items) put(s, id, c.when.allInterp ?? c.when.anyInterp ?? 'tool');
    advance(s, 5);
    assert.equal(s.log.filter((e) => e.kind === 'combo' && e.combo === c.id).length, 1, '第二次又触发了');
  });
  test(`组合：${c.id} 少一件就不触发`, () => {
    const s = lab(`combo-miss-${c.id}`, 0);
    meet(s, c);
    s.artifacts = s.artifacts.filter((a) => a.itemId !== c.when.items[0]);
    advance(s, 3);
    assert.ok(!s.combos.includes(c.id));
  });
}

for (const [stat, side] of DIRECTIONS) {
  test(`危机：${stat} ${side} 停满 ${CONFIG.crisisSeconds} 秒才失败，中途离开就清零`, () => {
    const hold = (s) => { s.stats[stat] = side === 'low' ? 2 : 98; };
    const s = lab(`crisis-${stat}-${side}`, 3);
    advance(s, 400); // 有的失败结局要开局一段时间之后才生效
    if (s.phase !== 'play') return; // 这个种子自己先结束了，不算
    s.crisis = {};
    s.zones = {};
    hold(s);
    // 停到差一点点，再拉回来
    for (let i = 0; i < S.ticksOf(CONFIG.crisisSeconds) - 5; i++) { hold(s); for (const k of STAT_IDS) if (k !== stat) s.stats[k] = 50; stepGame(s); }
    assert.equal(s.phase, 'play', '不到时间就失败了');
    assert.ok(crisisLeft(s, stat) < 1.2, `倒计时显示还剩 ${crisisLeft(s, stat)}`);
    s.stats[stat] = 50;
    stepGame(s);
    assert.equal(crisisLeft(s, stat), null, '离开危机区后倒计时没清掉');
    assert.ok(s.log.some((e) => e.kind === 'calm' && e.stat === stat));
    // 再进去一次，这次停满
    let n = 0;
    while (s.phase === 'play' && n < 5000) { hold(s); for (const k of STAT_IDS) if (k !== stat) s.stats[k] = 50; stepGame(s); n++; }
    assert.ok(Math.abs(n - S.ticksOf(CONFIG.crisisSeconds)) <= 2, `停了 ${n / CONFIG.tps} 秒才失败`);
    assert.ok(s.failed);
    assert.equal(ENDING_BY_ID[s.ending].stat, stat);
    assert.equal(ENDING_BY_ID[s.ending].side, side);
  });
}

test('回退：只能用一次，回到没有危机的时候，之后最高 A', () => {
  let tried = 0;
  for (let g = 0; g < 40; g++) {
    const s = S.createGame(`rb-${g}`);
    autoPlayToEnd(s, makeStrategyRng(s, 'random'), 'random');
    if (!s.failed) continue;
    tried++;
    const died = s.tick;
    const latest = JSON.parse(s.checkpoints.at(-1)).tick;
    assert.ok(S.rollback(s));
    assert.equal(s.phase, 'play');
    assert.equal(s.ending, null);
    assert.ok(s.tick < died && s.tick <= latest, `rb-${g}：没有倒回去`);
    assert.ok(Object.keys(s.crisis).length === 0 || s.tick === 0 || s.checkpoints.length === 1, `rb-${g}：回到了危机里`);
    checkInvariants(s, `rb-${g} 回退之后`);
    checkLog(s, `rb-${g} 回退之后`);
    assert.equal(S.rollback(s), false, '回退了第二次');
    s.ending = 'answered';
    assert.equal(gradeOf(s), CONFIG.rollbackGradeCap);
    s.ending = null;
    // 接着玩，再失败时也不许再回退
    autoPlayToEnd(s, makeStrategyRng(s, 'random'), 'random');
    assert.equal(S.canRollback(s), false);
  }
  assert.ok(tried >= 30, `只有 ${tried} 局失败，样本太少`);
});

test('偏心：第三件开始别的村不满，轮着送就没事', () => {
  const s = lab('envy', 0);
  assert.deepEqual([S.envyOf(s, 0)], [0]);
  s.gifts = { 0: CONFIG.envy.gap, 1: 0, 2: 0 };
  assert.equal(S.envyOf(s, 0), CONFIG.envy.base);
  assert.equal(S.envyOf(s, 1), 0);
  s.gifts = { 0: 50, 1: 0, 2: 0 };
  assert.equal(S.envyOf(s, 0), CONFIG.envy.max, '没有封顶');
  s.gifts = { 0: 5, 1: 5, 2: 5 };
  assert.equal(S.envyOf(s, 0), 0);
  // 新建立的村从最少的数量算起，不能一出现别人就都成了偏心
  s.era = 2;
  assert.equal(S.giftCounts(s)[3], 5);
});

test('结局：每个通关结局都摆得出来，评级照表', () => {
  const make = (era, stats) => { const s = lab('end', era); Object.assign(s.stats, stats); return s; };
  const cases = {
    reverse_uplift: make(8, { aggression: 75 }),
    worshipped: make(8, { faith: 80 }),
    answered: make(8, {}),
    static: make(8, { contentment: 10 }),
    smoke_signals: make(7, {}),
    late_bloomers: make(6, {}),
    rubbing_sticks: make(2, {}),
  };
  assert.deepEqual(Object.keys(cases).sort(), FINAL_ENDINGS.map((e) => e.id).sort(), '加了新结局，这里要跟着补一个');
  for (const [id, s] of Object.entries(cases)) assert.equal(pickFinalEnding(s), id);
  const s = cases.answered;
  s.ending = 'answered';
  assert.equal(gradeOf(s), 'A', '只送过一种东西不该拿 S');
  ITEMS.slice(0, CONFIG.sBreadth).forEach((i) => put(s, i.id, 'tool'));
  assert.equal(gradeOf(s), 'S');
});

test('时限：到了议会的期限就按当前进度结算', () => {
  const s = lab('term', 0);
  // 每一步都把数值按在中间、科技清零，让它永远走不到无线电
  for (let i = 0; i < S.ticksOf(CONFIG.termCycles * CONFIG.cycle) + 5 && s.phase === 'play'; i++) {
    for (const k of STAT_IDS) s.stats[k] = 50;
    s.tech = 0;
    stepGame(s);
  }
  assert.equal(s.phase, 'review');
  assert.equal(S.secondsOf(s), CONFIG.termCycles * CONFIG.cycle);
  assert.equal(s.failed, false);
  assert.equal(s.ending, 'rubbing_sticks');
});

test('观察：最多两次，第二次才算摸清', () => {
  const s = lab('obs', 2);
  s.energy = CONFIG.energyMax;
  assert.equal(S.observeVillage(s, 0).revealed, false);
  assert.equal(S.observeVillage(s, 0).revealed, MAX_SCANS === 2);
  assert.equal(S.observeVillage(s, 0), null);
});

test('村落：每局至少有三种人，村名不重复', () => {
  for (let g = 0; g < 300; g++) {
    const s = S.createGame(`v-${g}`);
    assert.equal(s.villages.length, VILLAGE_COUNT);
    assert.ok(new Set(s.villages.map((v) => v.body)).size >= 3, `v-${g}`);
    assert.ok(s.villages.every((v) => BODY_IDS.includes(v.body)));
    for (const l of LANGS) assert.equal(new Set(s.villages.map((v) => v.name[l])).size, VILLAGE_COUNT, `v-${g} 有两个村同名（${l}）`);
  }
});

test('入口页：预加载清单和实际用到的模块一致', () => {
  assert.ok(read('index.html').replaceAll('\r\n', '\n').includes(preloadBlock()), '清单过期了：跑一下 node tools/preload.mjs');
});

// ───────────────────────── 空当提示 ─────────────────────────

test('空当提示：推荐的不超前、还没解锁、缺得最少；数值不稳时不推荐', () => {
  let said = 0;
  for (let i = 0; i < 12; i++) {
    const s = S.createGame(`hint-${i}`);
    const rs = makeStrategyRng(s, 'random');
    while (s.phase === 'play') {
      autoRun(s, rs, 1, 'random');
      const next = S.suggestUnlock(s);
      const steady = Object.values(s.stats).every((v) => v >= 20 && v <= 70);
      if (!steady) assert.equal(next, null, `hint-${i}：数值不稳还在推荐`);
      if (!next) continue;
      said++;
      const lack = (id) => Object.values(S.missingFor(s, id)).reduce((n, x) => n + x, 0);
      assert.ok(!S.isUnlocked(s, next.id) && next.tier <= Math.max(1, s.era), `${next.id} 在时代 ${s.era} 太超前`);
      for (const it of ITEMS) if (!S.isUnlocked(s, it.id) && it.tier <= Math.max(1, s.era)) assert.ok(lack(next.id) <= lack(it.id), `${it.id} 比 ${next.id} 更快凑齐`);
    }
  }
  assert.ok(said > 50, `只推荐了 ${said} 次`);
});

// ───────────────────────── 村里的节日 ─────────────────────────

test('节日：只在安静的时候办，倒计时里不办；用的是真送过、真被认成那一类的礼物；类型轮着来；不碰结算', () => {
  let held = 0;
  const kinds = {};
  for (let i = 0; i < 20; i++) {
    const s = S.createGame(`fest-${i}`);
    const rs = makeStrategyRng(s, 'careful');
    const m = newLull(s.log, s.tick);
    let idx = s.log.length;
    let inEra = 0;
    let era = 0;
    let last = -Infinity;
    while (s.phase === 'play') {
      autoRun(s, rs, 0.5, 'careful');
      for (; idx < s.log.length; idx++) noteLull(m, s.log[idx]);
      if (s.era !== era) [era, inEra] = [s.era, 0];
      const order = S.foundedVillages(s).map((v) => v.id);
      if (!festivalsDue(m, s, order).length) continue;
      const before = JSON.stringify(s); // 只在真要办的时候比，每步都比会慢几十倍
      const f = festivalsDue(m, s, order)[0];
      assert.equal(JSON.stringify(s), before, '挑节日时改动了游戏状态');
      assert.deepEqual(Object.keys(s.crisis), [], `fest-${i}：倒计时里还在过节`);
      assert.ok(s.artifacts.some((a) => a.village === f.village && a.itemId === f.itemId && a.interp === f.kind), `fest-${i}：${f.itemId} 没被 ${f.village} 村认成 ${f.kind}`);
      assert.ok(s.tick - last >= 28 * CONFIG.tps, `fest-${i}：两场隔得太近`);
      assert.ok(f.kind !== 'tool' || s.era >= 3, '气球出现得太早');
      heldFestival(m, s, f);
      last = s.tick;
      assert.ok(++inEra <= 2, `fest-${i}：时代 ${era} 办了 ${inEra} 场`);
      kinds[f.kind] = (kinds[f.kind] ?? 0) + 1;
      held++;
    }
  }
  assert.ok(held >= 60, `20 局一共只办了 ${held} 场`);
  for (const k of INTERP_IDS) assert.ok(kinds[k] >= held * 0.1, `${k} 类的节日太少：${JSON.stringify(kinds)}`);
});

// ───────────────────────── 事故曲线 ─────────────────────────

test('事故曲线：列出的原因加起来等于真的涨了多少；回退后把后面的记录截掉；没失败就没有', () => {
  let seen = 0;
  for (let i = 0; i < 25; i++) {
    const s = S.createGame(`inc-${i}`);
    const rs = makeStrategyRng(s, 'random');
    const curve = [];
    record(curve, s);
    assert.equal(incidentOf(s, curve), null, '还没失败就给出了事故');
    while (s.phase === 'play') {
      autoRun(s, rs, 1, 'random');
      record(curve, s);
    }
    const r = incidentOf(s, curve);
    if (!s.failed) {
      assert.equal(r, null);
      continue;
    }
    seen++;
    const why = `inc-${i} ${s.ending}`;
    const end = ENDING_BY_ID[s.ending];
    assert.equal(r.stat, end.stat, why);
    assert.ok(r.causes.length && r.causes.every((c) => c.sum > 0), why);
    assert.ok(r.leftAt >= r.from && r.leftAt < s.tick, `${why}：先爬后离开安全区`);
    // 离开安全区之后，曲线真的再没回去过
    for (const [tick, v] of r.points) if (tick > r.leftAt) assert.ok(r.up > 0 ? v > ZONES.safeMax : v < ZONES.safeMin, `${why} 第 ${tick} 步又回到了安全区`);
    // 往坏处推的减去往回拉的，等于这一路的净变化
    const start = r.points.find((p) => p[0] === r.from)[1];
    let back = 0;
    for (const e of s.log) {
      const d = e.deltas?.[r.stat];
      if (d && e.tick > r.from && d * r.up < 0) back -= d * r.up;
    }
    // 报告上写出来的整数：起点加各项减拉回来的，正好是最后显示的数
    const book = ledgerOf(r);
    assert.equal(book.start + r.up * (book.top.reduce((n, x) => n + x.n, 0) + book.rest - book.back), S.shownStat(s.stats[r.stat]), `${why}：报告上的数加不起来`);
    assert.ok(book.rest >= 0 && book.back >= 0, why);
    const pushed = r.causes.reduce((n, c) => n + c.sum, 0);
    const climb = (s.stats[r.stat] - start) * r.up;
    const extra = pushed - back - climb;
    // 时间自己把它往回带的那部分（比如信仰平时会掉）不算原因，这时推的比净变化多；时间在帮倒忙时两边相等
    if (r.causes.some((c) => c.kind === 'drift')) assert.ok(Math.abs(extra) < 1e-6, `${why}：推了 ${pushed}，拉回 ${back}，实际变了 ${climb}`);
    else assert.ok(extra > -1.001, `${why}：推了 ${pushed}，拉回 ${back}，实际却变了 ${climb}`);
    // 回退：比现在晚的记录作废，曲线的时间始终往前走
    if (S.rollback(s)) {
      record(curve, s);
      assert.equal(curve[curve.length - 1][0], s.tick, why);
      for (let k = 1; k < curve.length; k++) assert.ok(curve[k][0] > curve[k - 1][0], `${why} 回退后曲线的时间乱了`);
    }
  }
  assert.ok(seen >= 20, `25 局里只有 ${seen} 局失败`);
});

// ───────────────────────── 平衡基准 ─────────────────────────

function balance(strategy, n, prefix = 'S') {
  const out = { F: 0, S: 0, A: 0, other: 0, seconds: [] };
  for (let i = 0; i < n; i++) {
    const s = S.createGame(prefix + i);
    autoPlayToEnd(s, makeStrategyRng(s, strategy), strategy);
    const g = s.failed ? 'F' : gradeOf(s);
    out[g in out ? g : 'other']++;
    out.seconds.push(S.secondsOf(s));
  }
  out.seconds.sort((a, b) => a - b);
  return { ...out, median: out.seconds[n >> 1] };
}

test('下次的建议：同一类原因合起来比，没有专门建议的占大头时给通用的', () => {
  const c = (kind, id, sum) => ({ kind, id, sum, n: 1 });
  assert.equal(lessonOf('waiting', [c('item', 'relic', 36), c('miracle', 'smite', 30), c('miracle', 'beasts', 16)]), 'faith.high.miracle');
  assert.equal(lessonOf('waiting', [c('item', 'relic', 36), c('miracle', 'smite', 30)]), 'faith.high.relic');
  assert.equal(lessonOf('forever_war', [c('combo', 'arms_race', 40), c('envy', null, 10)]), 'aggression.high');
  assert.equal(lessonOf('forever_war', [c('combo', 'arms_race', 20), c('envy', null, 15)]), 'aggression.high.envy');
  assert.equal(lessonOf('forever_war', []), 'aggression.high');
});

test('好斗类的建议和"信仰·神物"都要带上"过了 70 先压下来再投"：同种子对照里只有这一条真的管用', () => {
  for (const lang of ['en', 'zh', 'ja']) {
    const dict = JSON.parse(read(`locales/${lang}.json`));
    const keys = Object.keys(dict).filter((k) => k.startsWith('review.next.aggression.high') || k.startsWith('review.next.contentment.high') || k === 'review.next.faith.high.relic' || k === 'review.next.faith.high.miracle');
    assert.ok(keys.length >= 6);
    for (const k of keys) assert.match(dict[k], /70/, `${lang} ${k}`);
    // 只说"用神迹"不够：降雨和丰收压不住好斗。要点名，而且点的都得真的能压
    const calm = MIRACLES.filter((m) => (m.effects.aggression ?? 0) < 0).map((m) => m.name[lang]);
    const useless = MIRACLES.filter((m) => !((m.effects.aggression ?? 0) < 0)).map((m) => m.name[lang]).filter((n) => n.length > 1); // 日文的"雨"太短，会误中别的字
    for (const k of keys.filter((x) => x.startsWith('review.next.aggression.high'))) {
      assert.ok(calm.some((n) => dict[k].includes(n)), `${lang} ${k} 没说用哪个神迹`);
      assert.ok(!useless.some((n) => dict[k].includes(n)), `${lang} ${k} 点了压不住好斗的神迹`);
    }
  }
});

test('倒计时里总有按钮能救：每条数值、每一头，都至少有一种神迹或采集能往回拉（上司会叫人去看按钮上的小标）', async () => {
  const { SAMPLES } = await import('../data/samples.js');
  const all = [...MIRACLES.map((m) => m.effects), ...SAMPLES.map((k) => k.local)];
  for (const stat of ['contentment', 'faith', 'aggression']) for (const sign of [1, -1]) assert.ok(all.some((e) => (e[stat] ?? 0) * sign > 0), `${stat} ${sign}`);
});

test('轮到我们了：只有偏心发生过、又投给了收得最少的村，才算补偿；一直轮着给不会冒出来', () => {
  const give = (s, v) => {
    s.energy = 6;
    for (const k of Object.keys(s.ready)) s.ready[k] = 0;
    s.stats = { contentment: 50, faith: 50, aggression: 50 };
    assert.ok(S.dropItem(s, ['rope', 'ember', 'pot'][s.artifacts.length % 3], v) !== false);
    const n = s.artifacts.length;
    for (let i = 0; i < 60 && s.artifacts.length === n; i++) stepGame(s);
    return S.wasLeftOut(s, v);
  };
  const s = S.createGame('turn');
  assert.deepEqual([0, 1, 0, 1, 2].map((v) => !!give(s, v)), [false, false, false, false, false], '轮着给');
  const g = S.createGame('turn2');
  assert.deepEqual([0, 0, 0, 0].map((v) => !!give(g, v)), [false, false, false, false], '一直给同一个');
  assert.equal(!!give(g, 1), true, '补给被冷落的村');
  assert.equal(!!give(g, 0), false);
});

test('写给人看的整数不跨界：写着 90 就一定在倒计时，写着 89 就一定没有', () => {
  for (let k = 0; k <= 1000; k++) {
    const v = k / 10;
    assert.equal(S.zoneOf(S.shownStat(v)), S.zoneOf(v), String(v));
    assert.ok(Math.abs(S.shownStat(v) - v) < 1.01 && Number.isInteger(S.shownStat(v)), String(v));
  }
});

test('上司的短评：每句都有文字，一局不重复；好斗开始自己涨的那个时代一定说明', async () => {
  const { newBoss, bossNote } = await import('../src/ui/boss.js');
  const starts = STATS.find((d) => d.id === 'aggression').drift.minEra;
  const rule = `vrell.note.era.${starts}`;
  let reached = 0;
  for (let i = 0; i < 12; i++) {
    const s = S.createGame(`BOSS-${i}`);
    autoPlayToEnd(s, makeStrategyRng(s), 'careful');
    const memo = newBoss();
    const keys = s.log.map((e) => bossNote(e, memo)?.key).filter(Boolean);
    assert.equal(new Set(keys).size, keys.length, '同一句说了两遍');
    for (const k of keys) assert.ok(k in dict.en, k);
    if (!s.log.some((e) => e.kind === 'era' && e.era === starts)) continue;
    reached++;
    assert.ok(keys.includes(rule), `BOSS-${i} 到了第 ${starts} 个时代，没说好斗会自己涨`);
  }
  assert.ok(reached >= 6, `只有 ${reached} 局走到那个时代`);
});

test('警告按原因说：礼物全给一个村时，好斗变黄的主要原因是别的村眼红；日志里记着领先几件', async () => {
  const { warnByKey } = await import('../src/ui/phone.js');
  let seen = 0;
  for (const seed of ['WB1', 'WB2', 'WB3', 'WB4']) {
    const s = S.createGame(seed);
    const curve = [];
    while (s.phase === 'play' && s.tick < 6000) {
      if (s.tick % 10 === 0) record(curve, s);
      s.stats.contentment = 50; // 只看好斗
      s.stats.faith = 50;
      if (s.tick % 60 === 0) {
        s.energy = 6;
        for (const k of Object.keys(s.ready)) s.ready[k] = 0;
        S.dropItem(s, ['rope', 'ember', 'pot'][(s.tick / 60) % 3], 0);
      }
      stepGame(s);
      const w = s.log.find((e) => e.kind === 'warn' && e.stat === 'aggression' && e.side === 'high');
      if (!w) continue;
      const why = pushedBy(s, curve, 'aggression', 'high', w.tick);
      assert.ok(why.length && why.every((c, i) => !i || c.sum <= why[i - 1].sum), '原因要从大到小');
      if (why[0].kind === 'envy') {
        seen++;
        assert.equal(warnByKey(w, 'envy'), 'vrell.warnBy.aggression.high.envy');
      }
      break;
    }
    for (const e of s.log.filter((x) => x.kind === 'envy')) assert.ok(e.lead >= 3, `领先 ${e.lead} 件`);
  }
  assert.ok(seen >= 2, `只有 ${seen} 局是眼红推上去的`);
  assert.equal(warnByKey({ kind: 'warn', stat: 'aggression', side: 'high' }, 'item'), null);
  assert.equal(warnByKey({ kind: 'crisis', stat: 'aggression', side: 'high' }, 'envy'), null);
});

test('旧教训：同一条数值、同一头、回退之后的警告才提；提的那句三种语言都有', async () => {
  const { heedParts } = await import('../src/ui/phone.js');
  const heed = { stat: 'aggression', side: 'high', lesson: 'aggression.high.weapon', from: 100 };
  const warn = (o) => ({ kind: 'warn', stat: 'aggression', side: 'high', tick: 200, gen: 9, ...o });
  assert.deepEqual(heedParts(warn(), heed).map((p) => p.key), ['phone.heed', 'review.next.aggression.high.weapon']);
  for (const e of [warn({ side: 'low' }), warn({ stat: 'faith' }), warn({ kind: 'crisis' }), warn({ tick: 50 })]) assert.deepEqual(heedParts(e, heed), []);
  assert.deepEqual(heedParts(warn(), null), []);
  for (const lang of ['en', 'zh', 'ja']) {
    const dict = JSON.parse(fs.readFileSync(new URL(`../locales/${lang}.json`, import.meta.url), 'utf8'));
    assert.ok(dict['phone.heed'] && dict['review.next.aggression.high.weapon'], lang);
  }
});

test('最险的一次：取倒计时剩得最少的那次；没进过红区是 null；到结束还没救回来的也算', () => {
  const log = [
    { kind: 'crisis', stat: 'faith', tick: 1000, seconds: 60 },
    { kind: 'calm', stat: 'faith', tick: 1200 }, // 剩 40 秒
    { kind: 'crisis', stat: 'aggression', tick: 2000, seconds: 60 },
    { kind: 'calm', stat: 'aggression', tick: 2480 }, // 剩 12 秒
    { kind: 'crisis', stat: 'faith', tick: 3000, seconds: 60 },
  ];
  assert.deepEqual(closestCall({ log, tick: 3100 }), { stat: 'aggression', left: 12, tick: 2480 });
  assert.deepEqual(closestCall({ log, tick: 3550 }), { stat: 'faith', left: 5, tick: 3550 });
  assert.equal(closestCall({ log: [{ kind: 'warn', stat: 'faith', tick: 5 }], tick: 900 }), null);
  // 真打几局：走完的局里，剩下的秒数总在 1 到 60 之间
  for (const seed of ['W12', 'W2', 'W8']) {
    const s = S.createGame(seed);
    autoPlayToEnd(s, makeStrategyRng(s), 'careful');
    assert.equal(s.failed, false);
    const c = closestCall(s);
    if (c) assert.ok(c.left >= 1 && c.left <= 60 && c.tick <= s.tick, JSON.stringify(c));
  }
});

test('偏心的代价：每一条"别的村不高兴"都接在惹出它的那件礼物后面，投之前算的和真扣的一样', () => {
  let seen = 0;
  for (let i = 0; i < 12; i++) {
    const s = S.createGame(`envy-${i}`);
    for (const k in s.stats) s.stats[k] = 50;
    const want = [];
    for (let n = 0; n < 8 && s.phase === 'play'; n++) {
      for (const k in s.stats) s.stats[k] = 50;
      s.energy = 6;
      for (const k in s.ready) s.ready[k] = 0;
      want.push(S.envyCost(S.envyOf(s, 0)));
      assert.ok(S.dropItem(s, 'rope', 0));
      for (let k = 0; k < 40; k++) stepGame(s);
    }
    const items = s.log.filter((e) => e.kind === 'item');
    const found = items.map((e) => envyAfter(s, e));
    assert.deepEqual(found.filter(Boolean), s.log.filter((e) => e.kind === 'envy'), '有一条没接上');
    found.forEach((e, k) => {
      const cost = Object.fromEntries(Object.entries(want[k]).filter(([, v]) => v));
      assert.deepEqual(e ? Object.fromEntries(Object.entries(e.deltas).map(([x, v]) => [x, Math.round(v)])) : {}, cost, `第 ${k + 1} 件`);
      if (e) seen++;
    });
  }
  assert.ok(seen > 50, `只碰上 ${seen} 次`);
});

test('各村去向：没收到礼物的村子最多时也不会读到同一句', () => {
  const most = Math.max(...Array.from({ length: 30 }, (_, i) => S.createGame(`ep-${i}`).villages.length));
  assert.ok(EPILOGUES.none.length >= most, `最多 ${most} 个村，只有 ${EPILOGUES.none.length} 句`);
});

test('预告：神迹和采集说好会动多少，做了就真的动多少；最近的推动按先后倒着列', () => {
  const s = S.createGame('preview');
  const tidy = (d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, +v.toFixed(6)])); // 去掉浮点尾巴
  for (const m of MIRACLES) {
    for (const k in s.stats) s.stats[k] = 50;
    s.energy = 6;
    s.tech = 50;
    assert.ok(S.castMiracle(s, m.id), m.id);
    while (!s.log.some((e) => e.kind === 'miracle' && e.id === m.id)) stepGame(s);
    const e = s.log.find((x) => x.kind === 'miracle' && x.id === m.id);
    assert.deepEqual(tidy(e.deltas), m.effects, `${m.id}：实际生效的和界面预告的不一样`);
    for (const k in m.effects) assert.equal(recentPushes(s, k)[0].e, e, `${m.id} 应该排在最前`);
  }
  for (const k of SAMPLES) {
    for (const x in s.stats) s.stats[x] = 50;
    s.beam = 1;
    assert.deepEqual(tidy(S.gather(s, k.id, 0).deltas), k.local, `村边采${k.id}`);
    s.beam = 1;
    assert.deepEqual(S.gather(s, k.id, -1).deltas, {}, `野外采${k.id}没人看见`);
  }
  assert.ok(recentPushes(s, 'faith').length === 3 && recentPushes(s, 'faith')[0].e.kind === 'gather');
});

test('为什么被这么看：原因对得上当时的局面，而且不碰随机数', () => {
  const s = S.createGame('why');
  const plain = s.villages.findIndex((v) => v.body === 'plain');
  const at = plain >= 0 ? plain : 0;
  s.era = 0; // 石器时代人种还没显现，村子不会成为原因
  const rng = JSON.stringify(s.rng);
  assert.equal(whyRead(s, ITEM_BY_ID.smartphone, 'relic', at)[0], 'ahead', '智能手机在石器时代被供起来，是因为太超前');
  assert.ok(whyRead(s, ITEM_BY_ID.smartphone, 'tool', at).includes('luck'));
  assert.ok(whyRead(s, ITEM_BY_ID.rope, 'tool', at).includes('ready'));
  s.era = 6;
  assert.ok(whyRead(s, ITEM_BY_ID.rope, 'tool', at).includes('old'), '科学时代送绳子：他们早就有了');
  s.era = 0;
  s.stats.aggression = 85;
  assert.ok(whyRead(s, ITEM_BY_ID.rope, 'weapon', at).includes('aggression'), '人人想打架的时候，绳子成了武器');
  s.stats.aggression = 40;
  s.mood = { interp: 'toy', mult: 2, until: s.tick + 100 };
  assert.equal(whyRead(s, ITEM_BY_ID.rope, 'toy', at)[0], 'harvest');
  assert.equal(JSON.stringify(s.rng), rng);
  // 真打几局：每件礼物的日志都带着原因，只会出现认识的那几种
  const known = new Set(['ahead', 'still', 'looks', 'aggression', 'faith', 'contentment', 'harvest', 'eclipse', 'village', 'ready', 'old', 'luck']);
  for (let i = 0; i < 6; i++) {
    const g = S.createGame(`why${i}`);
    autoPlayToEnd(g, makeStrategyRng(g), i % 2 ? 'random' : 'careful');
    for (const e of g.log) if (e.kind === 'item') assert.ok(Array.isArray(e.why) && e.why.every((w) => known.has(w)), JSON.stringify(e.why));
    // 说"没见过这么早的东西"和"已经有一件了"不能弄反
    const had = new Set();
    for (const e of g.log) if (e.kind === 'item') {
      const key = `${e.village}/${e.itemId}`;
      if (e.why[0] === 'ahead' || e.why[0] === 'still') assert.equal(e.why[0] === 'still', had.has(key), `why${i} ${key}`);
      had.add(key);
    }
  }
});

test('当时还来得及：报出来的救法照着做一遍，倒计时真的会停；建议的文字三种语言都有', () => {
  let failed = 0, saved = 0;
  for (let i = 0; i < 30; i++) {
    const s = S.createGame(`brink${i}`);
    const rng = makeStrategyRng(s);
    const brink = {}, curve = [];
    record(curve, s);
    while (s.phase === 'play') {
      autoRun(s, rng, 1, 'random');
      for (const id of Object.keys(s.crisis)) if (s.tick - s.crisis[id].since < CONFIG.tps) brink[id] = freeze(s);
      record(curve, s);
    }
    if (!s.failed) continue;
    failed++;
    const { stat, side } = ENDING_BY_ID[s.ending];
    assert.ok(brink[stat], `${s.seed}：没记下进红区的那一刻`);
    assert.ok(LESSON_KEYS.includes(lessonOf(s.ending, incidentOf(s, curve).causes)));
    const way = rescueOf(brink[stat], stat, side);
    if (!way) continue;
    saved++;
    // 照着做：能做的时候马上做，别的什么也不干
    const g = JSON.parse(brink[stat]);
    g.checkpoints = [];
    const todo = way.plan.flatMap((p) => Array(p.n).fill(p));
    const start = g.tick;
    while (g.phase === 'play' && g.crisis[stat]) {
      while (todo.length && (todo[0].kind === 'miracle' ? S.castMiracle(g, todo[0].id) : S.gather(g, todo[0].id, S.foundedVillages(g)[0].id))) todo.shift();
      stepGame(g);
    }
    assert.equal(g.phase, 'play', `${s.seed}：照着做还是失败了`);
    assert.equal(Math.max(1, Math.round((g.tick - start) / CONFIG.tps)), way.after);
  }
  assert.ok(failed >= 25 && saved >= failed * 0.6, `${failed} 局失败里只有 ${saved} 局给得出救法`);
  for (const lang of ['en', 'zh', 'ja']) {
    const dict = JSON.parse(fs.readFileSync(new URL(`../locales/${lang}.json`, import.meta.url), 'utf8'));
    for (const key of LESSON_KEYS) assert.ok(dict[`review.next.${key}`], `${lang} 缺 review.next.${key}`);
  }
});

test('村民的回应：看得见的人才有反应，围着礼物的不分心，过后各忙各的', async () => {
  const { createWorld, stepWorld, notice } = await import('../src/ui/planet/sim.js');
  const { dot } = await import('../src/ui/planet/glkit.js');
  const { PLANET_R } = await import('../src/ui/planet/scale.js');
  for (const seed of ['r1', 'r2', 'r3']) {
    const world = createWorld(seed);
    for (let i = 0; i < 200; i++) stepWorld(world, 0.1);
    const v = world.villages[0];
    const far = world.residents.filter((r) => dot(r.p, v.c) < Math.cos(60 / PLANET_R)).map((r) => [r, r.act]);
    notice(world, 'flora', v.c);
    stepWorld(world, 0.05);
    const cross = world.residents.filter((r) => r.act === 'fist' || r.act === 'gape');
    assert.ok(cross.length >= 3, `${seed}：村边少了柴火，只有 ${cross.length} 个人有反应`);
    for (const r of cross) assert.ok(dot(r.p, v.c) > Math.cos(31 / PLANET_R) && r.target?.kind !== 'artifact', `${seed}：离得太远或正围着礼物的人也有反应`);
    for (const [r] of far) assert.ok(r.act !== 'fist' && r.act !== 'gape', `${seed}：别的村的人也有反应`);
    // 反应不能把人挤到一起，也不能让人站着不动了
    const before = cross.map((r) => r.p);
    for (let i = 0; i < 250; i++) stepWorld(world, 0.1);
    assert.ok(world.residents.every((r) => r.act !== 'fist' && r.act !== 'gape'), `${seed}：过了二十几秒还在挥拳头`);
    const moved = cross.filter((r, i) => dot(r.p, before[i]) < Math.cos(1.5 / PLANET_R)).length;
    assert.ok(moved >= cross.length * 0.5, `${seed}：${cross.length} 个人里只有 ${moved} 个又走动起来`);
  }
});

test('失败的演出：镜头对着刚建起来、没几个人的村时换个人多的村；永恒战争两边一样多', async () => {
  const sim = await import('../src/ui/planet/sim.js');
  const { createShow } = await import('../src/ui/planet/finale.js');
  const world = (seed) => {
    const w = sim.createWorld(seed);
    sim.setEra(w, 3); // 第四个村刚建起来的时代，新手也常在这时候失败
    return w;
  };
  for (const seed of ['A1', 'B2', 'C3', 'D4', 'E5']) {
    for (const { index, c } of sim.activeVillages(world(seed))) {
      const w = world(seed);
      createShow(w, 'forever_war', c);
      const [a, b] = [0, 1].map((k) => w.residents.filter((r) => r.cast?.side === k).length);
      assert.ok(a + b >= 14 && Math.abs(a - b) <= 1, `种子 ${seed}，看着第 ${index} 个村时失败：${a} 个对 ${b} 个`);
    }
  }
});

test('顶点压过之后：位置一点不变，法线和颜色的误差小到看不出，不受光的面还是不受光', async () => {
  const { Mesh, WORDS } = await import('../src/ui/planet/glkit.js');
  const rng = makeRng('pack');
  const mesh = new Mesh(2); // 故意给得很小，中途要扩容好几次
  const want = [];
  for (let i = 0; i < 3000; i++) {
    const n = [next(rng) * 2 - 1, next(rng) * 2 - 1, next(rng) * 2 - 1], l = Math.hypot(...n) || 1;
    const lit = i % 7 !== 0;
    const v = {
      p: [next(rng) * 400 - 200, next(rng) * 400 - 200, next(rng) * 400 - 200],
      n: lit ? n.map((x) => x / l) : [0, 0, 0],
      c: [next(rng) * 1.2, next(rng), next(rng), i % 5 ? next(rng) : 2 + next(rng) * 2], // 透明度 2–4 是水面的写法
    };
    mesh._ensure(1);
    mesh._vert(...v.p, ...v.n, v.c);
    want.push(v);
  }
  // 照显卡的读法读回来
  const bytes = new DataView(mesh.data.buffer);
  want.forEach((v, i) => {
    const o = i * WORDS * 4;
    v.p.forEach((x, k) => assert.equal(bytes.getFloat32(o + k * 4, true), Math.fround(x), `第 ${i} 个顶点的位置`));
    const n = [0, 1, 2].map((k) => Math.max(-1, bytes.getInt8(o + 12 + k) / 127));
    v.n.forEach((x, k) => assert.ok(Math.abs(n[k] - x) < 0.0045, `第 ${i} 个顶点的法线 ${v.n} 变成 ${n}`));
    if (!v.n.some(Boolean)) assert.deepEqual(n, [0, 0, 0]);
    v.c.forEach((x, k) => assert.ok(Math.abs((bytes.getUint16(o + 16 + k * 2, true) / 65535) * 4 - x) < 0.0001, `第 ${i} 个顶点的颜色`));
  });
});

test('裁剪：画面里看得见的点，所在的那一块一定会画；背面和画面外的确实省掉了', async () => {
  const { CELLS, byCell, cellMarks, cellTable, cullFor, cellOf } = await import('../src/ui/planet/cells.js');
  const { perspective, WORDS } = await import('../src/ui/planet/glkit.js');
  const R = 160, rng = makeRng('cells');
  const dir = () => {
    for (;;) {
      const v = [next(rng) * 2 - 1, next(rng) * 2 - 1, next(rng) * 2 - 1], l = Math.hypot(...v);
      if (l > 0.1 && l < 1) return v.map((x) => x / l);
    }
  };
  // 假装成网格：五千个点，有的贴地，有的高到 14
  const pts = Array.from({ length: 5000 }, () => ({ p: dir(), h: next(rng) < 0.5 ? 0 : next(rng) * 14 }));
  const mesh = { n: 0, data: new Float32Array(pts.length * WORDS) };
  const marks = cellMarks(mesh);
  const cells = [];
  for (const [cell, q] of byCell(pts)) {
    marks.enter(cell);
    q.p.forEach((x, k) => (mesh.data[mesh.n * WORDS + k] = x * (R + q.h)));
    cells.push([cell, q]);
    mesh.n++;
  }
  const table = cellTable(mesh, marks.done()[0]);
  assert.equal(table.starts[CELLS], pts.length);
  assert.equal(cellOf(cells[0][1].p), cells[0][0]);
  let drawn = 0;
  for (let view = 0; view < 60; view++) {
    // 随便一个朝向，再按镜头的俯仰和远近摆好（和 index.js 的 updateCamera 同一套摆法）
    const z = dir(), t = dir();
    const x0 = [z[1] * t[2] - z[2] * t[1], z[2] * t[0] - z[0] * t[2], z[0] * t[1] - z[1] * t[0]], l = Math.hypot(...x0);
    const x = x0.map((v) => v / l), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const tilt = next(rng) * 1.1, s = Math.sin(tilt), c = Math.cos(tilt), d = 14 + next(rng) ** 3 * 600;
    const rot = new Float32Array(9);
    for (let k = 0; k < 3; k++) {
      rot[k * 3] = x[k];
      rot[k * 3 + 1] = y[k] * c + z[k] * s;
      rot[k * 3 + 2] = -y[k] * s + z[k] * c;
    }
    const lens = { proj: perspective(0.6, 16 / 9, 1, 2000), rot, shift: [0, -R * s, -R * c - d], off: [next(rng) * 0.4 - 0.2, next(rng) * 0.2 - 0.1] };
    const seen = cullFor(lens)(table);
    drawn += seen.reduce((n, v) => n + v, 0) / CELLS;
    const eye = [0, 3, 6].map((k) => -(rot[k] * lens.shift[0] + rot[k + 1] * lens.shift[1] + rot[k + 2] * lens.shift[2]));
    for (const [cell, q] of cells) {
      if (seen[cell]) continue;
      const w = q.p.map((v) => v * (R + q.h));
      const v = [0, 1, 2].map((k) => rot[k] * w[0] + rot[k + 3] * w[1] + rot[k + 6] * w[2] + lens.shift[k]);
      if (v[2] > -1) continue;
      if (Math.abs((lens.proj[0] * v[0]) / -v[2] + lens.off[0]) > 1 || Math.abs((lens.proj[5] * v[1]) / -v[2] + lens.off[1]) > 1) continue;
      // 在画面里：从镜头到这个点的线段有没有穿过星球
      const e = w.map((a, k) => a - eye[k]), len2 = e.reduce((n, a) => n + a * a, 0);
      const near = Math.max(0, Math.min(1, -eye.reduce((n, a, k) => n + a * e[k], 0) / len2));
      const gap = Math.hypot(...eye.map((a, k) => a + e[k] * near));
      assert.ok(gap < R - 1.2, `第 ${view} 个视角：高 ${q.h.toFixed(1)} 的点看得见，它那一块却没画`);
    }
  }
  assert.ok(drawn / 60 < 0.55, `平均还画了 ${Math.round((drawn / 60) * 100)}% 的块`);
});

test('界面大小：小窗口一点不放大；放大之后留给排版的地方不小于 1280×720；窗口越大越大', () => {
  const at = (w, h) => UI_SIZES.map((m) => scaleFor(m, w, h));
  for (const [w, h] of [[800, 600], [1000, 640], [1280, 720], [1920, 720], [1280, 1440]]) assert.deepEqual(at(w, h), [1, 1, 1], `${w}×${h}`);
  assert.deepEqual(at(1920, 1080), [1, 1.25, 1.5]);
  assert.deepEqual(at(2560, 1440), [1, 1.6, 2]);
  for (let w = 700; w <= 5200; w += 90) {
    for (let h = 500; h <= 2900; h += 70) {
      const [small, auto, large] = at(w, h);
      assert.equal(small, 1);
      assert.ok(auto <= large, `${w}×${h}：自动 ${auto} 比大 ${large} 还大`);
      for (const s of [auto, large]) {
        assert.ok(Math.abs(s * 20 - Math.round(s * 20)) < 1e-9, `${w}×${h}：${s} 不是 5% 一格`);
        if (s > 1) assert.ok(w / s >= 1280 - 1e-6 && h / s >= 720 - 1e-6, `${w}×${h} 放大 ${s} 倍后只剩 ${w / s}×${h / s}`);
      }
      for (const m of UI_SIZES) assert.ok(scaleFor(m, w + 90, h) >= scaleFor(m, w, h) && scaleFor(m, w, h + 70) >= scaleFor(m, w, h), `${w}×${h} ${m}：窗口变大，界面反而变小`);
    }
  }
});

test('界面大小：跟着鼠标或村子摆的东西，写进样式的像素都除过放大倍数', () => {
  const moved = [];
  for (const f of ['src/ui/app.js', 'src/ui/planet/index.js']) {
    for (const [i, line] of read(f).split('\n').entries()) if (/style\.transform = /.test(line)) moved.push([`${f}:${i + 1}`, line.trim()]);
  }
  assert.ok(moved.length >= 5, '没找到摆位置的代码，这条测试该改了');
  for (const [where, line] of moved) assert.ok(/\/ u\}px.*\/ u\}px|atMouse\(/.test(line), `${where} 没有除以 uiScale()：${line}`);
  // 每一样会跟着放大的东西，样式里都要写着 zoom
  const zoomed = /([^{}]*)\{\s*zoom: var\(--ui, 1\);/.exec(read('style.css'))[1];
  for (const c of ['.topbar', '.grid', '.tip', '.vlabel', '.vpop', '.drag-ghost', '.review-desk', '.settings-card']) assert.ok(zoomed.includes(c), `${c} 没有跟着放大`);
});

test('一秒画几次：高刷新率的屏幕隔着画，但不少于 60 次；间隔均匀；不在前台时降到 30 次左右', () => {
  const drawn = (hz, seconds = 2) => {
    const due = makePace();
    const at = [];
    for (let i = 0; i < hz * seconds; i++) {
      const now = 1000 + (i * 1000) / hz + Math.sin(i * 1.7) * 0.3; // 时间戳有一点抖动
      if (due(now)) at.push(i);
    }
    const gaps = new Set(at.slice(1).map((v, i) => v - at[i]));
    return { fps: at.length / seconds, even: gaps.size === 1 };
  };
  for (const [hz, want] of [[30, 30], [50, 50], [60, 60], [75, 75], [90, 90], [100, 100], [120, 60], [144, 72], [165, 83], [240, 80]]) {
    const r = drawn(hz);
    assert.ok(Math.abs(r.fps - want) <= 1, `${hz} 赫兹：画了 ${r.fps} 次，应该是 ${want}`);
    assert.ok(r.even, `${hz} 赫兹：画的间隔忽长忽短`);
  }
  slowDown(true);
  for (const hz of [60, 120, 144]) assert.ok(drawn(hz).fps >= 24 && drawn(hz).fps <= 31, `不在前台、${hz} 赫兹：${drawn(hz).fps}`);
  slowDown(false);
  const due = makePace();
  assert.ok(due(500) && due(499) && !due(500), '时间戳倒退时照画，之后照常');
});

test('缩放：触摸板捏合张开几倍，星球就放大几倍；滚轮一格不变；按着 Ctrl 滚鼠标不会一下冲太多', () => {
  // 浏览器把捏合报成 deltaY = -100 × ln(倍数)，拆成许多小份
  for (const f of [2, 0.5, 3]) {
    let z = 1;
    for (let i = 0; i < 20; i++) z *= wheelZoom((-100 * Math.log(f)) / 20, true);
    assert.ok(Math.abs(z / f - 1) < 1e-6, `手指 ${f} 倍，星球 ${z} 倍`);
  }
  assert.ok(Math.abs(wheelZoom(-100) - 1.15) < 0.01);
  assert.ok(wheelZoom(-100, true) < 1.25 && wheelZoom(-100, true) > 1.1);
  assert.ok(Math.abs(wheelZoom(-100) * wheelZoom(100) - 1) < 1e-9);
  // 侧栏上只拦捏合：平常滚动要能滚，按着 Ctrl 滚鼠标是玩家自己要放大网页
  const wheel = (ctrlKey, deltaY, deltaMode = 0) => ({ ctrlKey, deltaY, deltaMode });
  assert.ok(isPinch(wheel(true, -3.2)) && isPinch(wheel(true, 18)));
  assert.ok(!isPinch(wheel(false, -3.2)) && !isPinch(wheel(false, 100)) && !isPinch(wheel(true, -100)) && !isPinch(wheel(true, 3, 1)));
});

test('拖动星球：抓住的那一点转完正好到鼠标底下，不管抓在哪里、往哪边拖', async () => {
  const { mat3Apply, qAxisAngle, qMul, qToMat3 } = await import('../src/ui/planet/glkit.js');
  const at = (x, y) => [x, y, Math.sqrt(1 - x * x - y * y)]; // 朝着镜头的半个球面上的一点
  for (const a of [at(0, 0), at(0.6, 0.2), at(-0.3, 0.7), at(0.1, -0.8)]) {
    for (const [dx, dy] of [[0, 0], [0.05, 0], [0, 0.05], [-0.2, -0.1], [0.15, -0.05]]) {
      const b = at(a[0] + dx, a[1] + dy);
      const [x, y] = dragTurn(a, b);
      const got = mat3Apply(qToMat3(qMul(qAxisAngle([1, 0, 0], x), qAxisAngle([0, 1, 0], y)), new Float32Array(9)), a);
      assert.ok(Math.hypot(got[0] - b[0], got[1] - b[1], got[2] - b[2]) < 1e-5, `${a} → ${b}，转到了 ${got}`);
    }
  }
});

test('手机通知条：每句话都留够读完的时间，短的不拖、长的不赶', () => {
  for (const lang of ['zh', 'en', 'ja']) {
    const L = JSON.parse(read(`locales/${lang}.json`));
    for (const [k, text] of Object.entries(L)) {
      if (!/^(phone\.(intro|again|after|help)|vrell\.)/.test(k)) continue;
      const s = readSecs(text);
      assert.ok(s >= 2.4 && s <= 5.5, `${lang} ${k}：${s} 秒`);
    }
  }
  assert.ok(readSecs('大概吧。') < readSecs('仓里缺的东西，就从星球上采点样本来造，尽量别让他们看见。'));
});

test('揭晓的卡片和提示条：每一句按平常的默读速度都读得完才收走，也才轮到排在后面的', () => {
  // 默读速度：英文每分钟 240 词，中文 420 字，日文 550 字
  const pace = {
    en: (s) => s.split(/\s+/).length / 4,
    zh: (s) => s.replace(/[\s，。、：！？“”]/g, '').length / 7,
    ja: (s) => s.replace(/[\s、。：！？「」]/g, '').length / 9.2,
  };
  // 舞台顶上的提示条也按同一把尺子
  for (const lang of ['en', 'zh', 'ja']) {
    for (const [k, text] of Object.entries(JSON.parse(read(`locales/${lang}.json`)))) {
      if (!/^(toast\.(?!observe$)|detail\.unlockReady|dossier\.giftGone)/.test(k)) continue;
      const s = text.replace(/\{\w+\}/g, lang === 'en' ? 'Kelmo' : '种子袋');
      assert.ok(toastSecs(s) >= pace[lang](s) + 0.8, `${lang} ${k}：要读 ${pace[lang](s).toFixed(1)} 秒，只留 ${toastSecs(s).toFixed(1)} 秒`);
    }
  }
  const texts = [];
  const walk = (v) => {
    if (!v || typeof v !== 'object') return;
    if (typeof v.en === 'string' && typeof v.zh === 'string') texts.push(v);
    else Object.values(v).forEach(walk);
  };
  for (const it of ITEMS) walk([it.lines, it.more, it.early, it.again]);
  assert.ok(texts.length > 200);
  for (const lang of ['en', 'zh', 'ja']) {
    const head = JSON.parse(read(`locales/${lang}.json`))['report.itemHeadAt'].replace(/\{\w+\}/g, lang === 'en' ? 'Kelmo' : '种子袋');
    for (const x of texts) {
      const s = cardSecs(head, x[lang]);
      assert.ok(s.line >= pace[lang](x[lang]) + 0.8, `${lang}「${x[lang]}」要读 ${pace[lang](x[lang]).toFixed(1)} 秒，${s.line.toFixed(1)} 秒就轮到下一张`);
      assert.ok(s.all >= s.line && s.all <= 12);
    }
  }
});

test('平衡（快）：乱按 25 局全败；会看数值的 25 局里有输有赢', () => {
  assert.equal(balance('random', 25).F, 25);
  const c = balance('careful', 25);
  assert.ok(c.F >= 2 && c.F <= 17, `careful 失败 ${c.F}/25`);
  assert.ok(c.S + c.A >= 8, `careful 通关 ${c.S + c.A}/25`);
  assert.ok(c.median > 420 && c.median < 720, `一局的中位时长 ${c.median} 秒，偏离"约十分钟"太多`);
});

test('平衡（慢）：200 个种子对基准', { skip: !SLOW && '加 --slow 才跑' }, (t) => {
  const c = balance('careful', 200);
  const r = balance('random', 200);
  t.diagnostic(`careful 失败 ${c.F}、S ${c.S}、A ${c.A}，中位 ${c.median} 秒；random 失败 ${r.F}`);
  // 基准 2026-12-24：失败约 74、S 约 48。200 局的抽样误差约 ±7，所以给 ±12 的余地；真改了规则要手动更新这里
  assert.ok(Math.abs(c.F - 74) <= 12, `careful 失败 ${c.F}，基准 74`);
  assert.ok(Math.abs(c.S - 48) <= 12, `careful 评 S ${c.S}，基准 48`);
  assert.equal(r.F, 200, '乱按也能通关了');
});

test('误触：画面刚换过时紧跟着的几下不算；连着按多少下都漏不过去，停一停再按才算', () => {
  const g = makeGuard(450);
  assert.equal(g.blocks(0, true), false, '还没换过画面，不该挡');
  // 故事被跳过、游戏刚开始：还在一秒按四五下的人，哪一下都不能把时间按走
  g.arm(true, 0, 1000);
  for (let at = 1100; at < 4000; at += 230) assert.equal(g.blocks(at, true), true, `${at} 毫秒那一下漏过去了`);
  assert.equal(g.blocks(3860 + 460, true), false, '停过一会儿再按，应该算');
  // 能跳过的画面（故事、名单）：不能让一直按着想跳过的人反而跳不掉
  g.arm(false, 0, 10000);
  assert.equal(g.blocks(10200, true), true);
  assert.equal(g.blocks(10440, true), true);
  assert.equal(g.blocks(10460, true), false);
  // 鼠标：瞄准了按钮连点，过了那一小会儿就该有反应
  g.arm(true, 450, 20000);
  assert.equal(g.blocks(20300), true);
  assert.equal(g.blocks(20460), false);
  assert.equal(g.blocks(20460, true), true, '按键另外多挡一会儿');
  // 机器慢：事件是换画面之前就发生的，轮到处理时已经晚了，照样不算
  assert.equal(g.blocks(19900, true), true);
});

test('误关页面：玩过一会儿、这一局还能接着玩才先问；失败了还能回退的也问，回到主页面就不问了', () => {
  const s = S.createGame('leave');
  s.tick = 20 * CONFIG.tps - 1;
  assert.equal(losesRun(s, false), false, '刚开局，没什么可丢的');
  s.tick++;
  assert.equal(losesRun(s, false), true, '玩满 20 秒');
  assert.equal(losesRun(s, true), true, '玩到一半回到主页面：还能点“继续”');
  // 真的打到失败：通知上有“特批回退”，这时误关了一样丢一局
  autoPlayToEnd(s, makeStrategyRng(s, 'random'), 'random');
  assert.ok(s.failed && S.canRollback(s), '这一局应该是失败了、还能回退');
  assert.equal(losesRun(s, false), true, '失败了，还能回退');
  assert.equal(losesRun(s, true), false, '失败后回到主页面：只能开新的一局');
  S.rollback(s);
  assert.equal(losesRun(s, false), s.tick >= 20 * CONFIG.tps, '回退之后和平时一样');
  autoPlayToEnd(s, makeStrategyRng(s, 'random'), 'random');
  assert.ok(s.failed);
  assert.equal(losesRun(s, false), false, '回退用过了，又失败了：这一局真的完了');
  assert.equal(losesRun({ ...s, failed: false, ending: 'answered' }, false), false, '通关了');
});

test('拖着东西停在村名上：只有自己挪过去的才转，星球转动时滑到鼠标底下的不算', () => {
  const d = { turnTo: -1, passing: -1 };
  const see = (name, moved) => (d.turnTo = wantedName(d, name, moved));
  assert.equal(see(2, true), 2, '挪到村名上');
  assert.equal(see(2, false), 2, '停着不动，还是想去那儿');
  assert.equal(see(-1, false), -1, '星球转过去了，村名离开鼠标');
  assert.equal(see(4, false), -1, '另一个村名滑到鼠标底下');
  assert.equal(see(4, true), -1, '手抖了一下，还在那块名牌上');
  assert.equal(see(1, false), -1, '又滑过来一个');
  assert.equal(see(-1, true), -1, '挪开');
  assert.equal(see(1, true), 1, '自己挪回来，才算');
  assert.equal(see(3, true), 3, '直接挪到另一块上');
});

test('键盘采集：按 Tab 停的每一处都真的采得到，采到的正是说好的那种', async () => {
  const sim = await import('../src/ui/planet/sim.js');
  const { createFauna } = await import('../src/ui/planet/fauna.js');
  for (const seed of ['KG1', 'KG2']) {
    const w = sim.createWorld(seed);
    w.fauna = createFauna(w);
    for (const era of [0, 5]) {
      sim.setEra(w, era);
      for (let i = 0; i < 5; i++) sim.stepWorld(w, 0.1);
      const kinds = new Set();
      const home = w.villages[0].c;
      for (const [village, from] of [...sim.activeVillages(w).map((v) => [v.index, v.c]), [-1, home]]) {
        const stops = sim.samplesNear(w, village, from);
        assert.ok(stops.length >= 1, `${seed} 时代 ${era}：第 ${village} 个村附近什么都采不到`);
        for (const s of stops) {
          const got = sim.gatherProbe(w, s.p, 10);
          assert.ok(got && got.kind === s.kind && got.village === village, `${seed} 时代 ${era}：说是 ${s.kind}（村 ${village}），采到的是 ${got?.kind}（村 ${got?.village}）`);
          kinds.add(s.kind);
        }
      }
      assert.equal(kinds.size, 3, `${seed} 时代 ${era}：三种样本要都到得了，只有 ${[...kinds]}`);
    }
  }
});
