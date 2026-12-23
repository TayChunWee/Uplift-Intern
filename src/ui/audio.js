// 声音。只是表现层，不读写结算用的状态。
// 音效：assets/sfx/ 里的短录音（CC0，来源见 data/credits.js 的 SFX；作者 2026-12-13 让 AI 从试听库里挑，听过六轮才全部定下来），
//       哪个声音用哪几个文件见下面的 SAMPLES。文件没读到、或者表里没有的声音，用 WebAudio 当场合成（SOUNDS）。
// 配乐：作者 2026-12-13 在试听页里选的七首 CC0 曲子（assets/music/，来源见 data/credits.js），按场景切换，见下面的"配乐"。
//       文件放不出来时退回原来用代码合成的铺底（startMusic）。
// 结构：音效和合成的铺底各走一条总线，再汇到总音量，最后过一个限幅器。静音只动总音量。
// 设置里可以分别调总音量、音效、背景声、语音（0–1），存在浏览器里。
// 浏览器要求先有一次点击或按键才能出声，所以第一次操作时才真正创建。
import { makeRng, next } from '../rng.js';

const KEY = 'upliftIntern.sound';
const VOL_KEY = 'upliftIntern.volume';
const SFX = 0.9;
const MUSIC = 0.3; // 背景要明显压在音效下面
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const MASTER = 0.8;
const DUCK = 0.4; // 旁白在念的时候配乐降到平时的这么多
// ───── 配乐文件：哪个场景放哪一首（作者 2026-12-13 选定） ─────
export const TRACKS = ['title', 'story', 'calm', 'crisis', 'credits', 'win', 'lose'];
const TRACK_URL = (name) => `./assets/music/${name}.mp3`;
const RETRY_MS = 15000; // 一首配乐下载失败后，隔多久再试
const FILE_MUSIC = 0.5; // 曲子都压到了差不多的响度（约 -20 LUFS），这是"背景声 100%"时的音量
const KEEP_PLACE = new Set(['calm', 'crisis']); // 这两首来回切的时候接着上次的地方放，别的每次从头
const ALSO_LOAD = { calm: ['crisis'] }; // 放到这一首时，把可能马上要用的那首也先加载
const FADE_IN = 1.6; // 秒
const FADE_OUT = 1.2;
const STEP = 0.05; // 每隔这么久挪一下音量（秒）
// ───── 音效文件（assets/sfx/，都是 CC0，出处在 data/credits.js 的 SFX；由 tools/sfx/build.py 剪好、压好） ─────
// 声音名 → 放哪几下。每一下是 [文件, 延后几秒, 变速, 这一下的音量（可不写，默认 1）]（变速小于 1 = 更低更慢）；gain 是音量（按 build.py 量出来的响度定的）；
// fixed：每次都一样，不加那一点点随机的音高变化（旋律和警报变了调会怪）。
// 表里没有的声音（arrive、fail、final，以及作者选回合成版的 msg、sparkle）用下面 SOUNDS 里合成的那一版。
const SAMPLE_URL = (file) => `./assets/sfx/${file}.mp3`;
const SAMPLES = {
  tick: { seq: [['tick', 0, 1.4]], gain: 0.1 }, // 低低的一声"呜"，快放到 1.4 倍（作者第五轮说它不错但太慢，第六轮从几种加快的办法里选了这个）
  refuse: { seq: [['refuse', 0, 1]], gain: 0.17 },
  drop: { seq: [['drop', 0, 1]], gain: 0.16 }, // 一串很快往下走的低音
  // 四种解读：锅碗叮当一阵（作者第五轮说它别那么吵就行，第六轮选了"滤掉尖的高音、音量调低"的这一版）、三声越来越高的"啵"、挥一下再"当"一声、一声钟
  tool: { seq: [['pots', 0, 1]], gain: 0.07 },
  toy: { seq: [['pop1', 0, 1], ['pop2', 0.1, 1.2], ['pop1', 0.2, 1.5]], gain: 0.16 },
  weapon: { seq: [['swing', 0, 0.8, 0.45], ['clang', 0.11, 1]], gain: 0.23 },
  relic: { seq: [['bell', 0, 1]], gain: 0.3 },
  // 采集：往上一拔的电子音、一下弹跳的"啵嘤"、石头磕碰的一声（三个都是作者 2026-12-13 从备选里自己选的）
  'gather.flora': { seq: [['pluck', 0, 1]], gain: 0.11 },
  'gather.fauna': { seq: [['hop', 0, 1]], gain: 0.07 },
  'gather.mineral': { seq: [['rock', 0, 1]], gain: 0.4 },
  unlock: { seq: [['unlock', 0, 1]], gain: 0.22 },
  miracle: { seq: [['magic', 0, 1]], gain: 0.26, fixed: true }, // 一小段号角，剪到 1.4 秒（作者：两秒多太长）
  observe: { seq: [['scan', 0, 1]], gain: 0.11 },
  era: { seq: [['era', 0, 1]], gain: 0.21, fixed: true },
  warn: { seq: [['warn', 0, 1]], gain: 0.12, fixed: true },
  crisis: { seq: [['alarm', 0, 1]], gain: 0.13, fixed: true },
  calm: { seq: [['calm', 0, 1]], gain: 0.16 },
  // msg（手机来消息）和 sparkle（发现组合）没有录音：作者 2026-12-13 第三轮听过备选后，选回了代码合成的那一版。
};
export const SAMPLE_FILES = [...new Set(Object.values(SAMPLES).flatMap((s) => s.seq.map((hit) => hit[0])))];
const MIN_GAP = 0.07; // 同一种声音两次之间最少隔这么久（秒），快进时不会叠成一片噪音
const note = (semi) => 220 * Math.pow(2, semi / 12); // 以 A3 为 0，按半音算频率
const PENTA = [0, 2, 4, 7, 9];

export function createAudio() {
  let ctx = null;
  let master, sfxBus, musicBus, synthBus, padFilter, tensionGain, noiseBuf, analyser;
  let muted = false;
  let ducked = false; // 旁白在念的时候把配乐压低
  let narr = null; // 正在放的那一句旁白录音
  let away = false; // 玩家切到了别的应用或别的标签页：所有声音停住
  let unlocked = false; // 玩家点过或按过键了（浏览器在这之前不让出声）
  let want = null; // 现在该放哪一首（null = 不放）
  let duckLevel = 1; // 旁白压低配乐的程度，慢慢变
  let musicBroken = false; // 有曲子放不出来：退回合成的铺底
  const tracks = {}; // name → { el, level（0–1，淡入淡出用）}
  let musicTimer = null;
  const vol = { master: 1, sfx: 1, music: 1, voice: 1 };
  try {
    muted = localStorage.getItem(KEY) === 'off';
    const saved = JSON.parse(localStorage.getItem(VOL_KEY) || 'null');
    if (saved) for (const k of Object.keys(vol)) if (k in saved) vol[k] = clamp01(saved[k]);
  } catch {
    /* 存不了就算了 */
  }
  const rs = makeRng('audio'); // 只用来给音高和节奏加一点变化
  const last = {};
  const buffers = {}; // 文件名 → 解码好的录音
  let samplePlays = 0; // 调试用：一共放过多少次录音
  let sampleFails = 0;
  let mood = { era: 1, tension: 0 };
  let plinkTimer = null;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch {
      return false;
    }
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER * vol.master;
    sfxBus = ctx.createGain();
    sfxBus.gain.value = SFX * vol.sfx;
    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC * vol.music * (ducked ? DUCK : 1);
    // 合成的铺底平时是关着的，只有曲子文件放不出来才打开
    synthBus = ctx.createGain();
    synthBus.gain.value = musicBroken ? 1 : 0;
    synthBus.connect(musicBus);
    sfxBus.connect(master);
    musicBus.connect(master);
    master.connect(limiter);
    limiter.connect(ctx.destination);
    // 只用来在调试时量输出的峰值，确认没有爆音
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    limiter.connect(analyser);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = next(rs) * 2 - 1;

    startMusic();
    loadSamples();
    return true;
  }

  /** 把音效文件读进来。一共几百 KB；读到之前、或者读不到的，play 会用合成的那一版 */
  function loadSamples() {
    for (const file of SAMPLE_FILES) {
      fetch(SAMPLE_URL(file))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((data) => new Promise((ok, bad) => ctx.decodeAudioData(data, ok, bad)))
        .then((buf) => {
          buffers[file] = buf;
        })
        .catch(() => {
          sampleFails++;
        });
    }
  }

  /** 放一段录音。有就放并返回 true；没有（没读到、表里没有）返回 false，由合成的那一版顶上 */
  function sample(key, v) {
    const def = SAMPLES[key];
    if (!def || def.seq.some((hit) => !buffers[hit[0]])) return false;
    const now = ctx.currentTime;
    for (const [file, t0, rate, level = 1] of def.seq) {
      const src = ctx.createBufferSource();
      src.buffer = buffers[file];
      src.playbackRate.value = rate * (def.fixed ? 1 : v);
      const g = ctx.createGain();
      g.gain.value = def.gain * level;
      src.connect(g);
      g.connect(sfxBus);
      src.start(now + t0);
    }
    samplePlays++;
    return true;
  }

  /** 第一次点击或按键时调用 */
  function unlock() {
    unlocked = true;
    if (!ensure()) return;
    if (ctx.state === 'suspended' && !away) ctx.resume();
    // 有的浏览器要先问一次，朗读用的声音列表才会加载
    try {
      window.speechSynthesis?.getVoices();
    } catch {
      /* 忽略 */
    }
  }

  /** 一个带包络的音。f → to 是音高滑动；t0 是延后多久开始 */
  function tone({ type = 'sine', f, to = 0, t0 = 0, dur = 0.2, vol = 0.1, attack = 0.006, bus = sfxBus, detune = 0 }) {
    const t = ctx.currentTime + t0;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** 一段过了滤波的噪声（风声、落地、嘶嘶声） */
  function noise({ t0 = 0, dur = 0.2, vol = 0.1, f = 1200, to = 0, q = 1, type = 'bandpass' }) {
    const t = ctx.currentTime + t0;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f, t);
    if (to) flt.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxBus);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  /** 依次响起的一串音 */
  const run = (semis, { type = 'triangle', step = 0.08, dur = 0.16, vol = 0.09, v = 1 } = {}) =>
    semis.forEach((s, i) => tone({ type, f: note(s) * v, t0: i * step, dur, vol }));

  // v 是每次略有不同的音高系数，同一个声音连着响也不会一模一样
  const SOUNDS = {
    tick: (v) => tone({ type: 'triangle', f: 880 * v, dur: 0.05, vol: 0.05 }),
    refuse: () => {
      tone({ type: 'triangle', f: 196, dur: 0.08, vol: 0.08 });
      tone({ type: 'triangle', f: 174, t0: 0.09, dur: 0.1, vol: 0.08 });
    },
    // 物品离开飞船往下掉
    drop: (v) => {
      noise({ dur: 0.5, vol: 0.07, f: 2600, to: 320, q: 2 });
      tone({ f: 560 * v, to: 140, dur: 0.5, vol: 0.09 });
    },
    // 四种解读，各有各的脾气
    tool: (v) => run([12, 16, 19], { v, step: 0.09, dur: 0.22 }),
    toy: (v) => run([19, 24, 19, 28], { v, step: 0.075, dur: 0.1, vol: 0.08 }),
    weapon: (v) => {
      tone({ type: 'sawtooth', f: note(-12) * v, to: note(-15), dur: 0.55, vol: 0.09 });
      tone({ type: 'sawtooth', f: note(-6) * v, to: note(-8), dur: 0.45, vol: 0.05 });
      noise({ dur: 0.18, vol: 0.09, f: 900, q: 0.8 });
    },
    relic: (v) => [12, 19, 24, 31].forEach((s, i) => tone({ f: note(s) * v, t0: i * 0.03, dur: 1.5, vol: 0.06, detune: i * 3 })),
    // 采集：植物、动物、矿物各一个音色
    gather: (v, kind) => {
      if (kind === 'mineral') {
        tone({ type: 'triangle', f: 1320 * v, dur: 0.07, vol: 0.09 });
        noise({ dur: 0.06, vol: 0.06, f: 3000, q: 3 });
      } else if (kind === 'fauna') {
        tone({ f: 440 * v, to: 660 * v, dur: 0.1, vol: 0.09 });
        tone({ f: 520 * v, to: 780 * v, t0: 0.11, dur: 0.1, vol: 0.07 });
      } else {
        tone({ type: 'triangle', f: 660 * v, to: 990 * v, dur: 0.13, vol: 0.09 });
      }
    },
    unlock: (v) => run([12, 16, 19, 24], { v, step: 0.07, dur: 0.2 }),
    miracle: (v) => {
      noise({ dur: 0.9, vol: 0.08, f: 300, to: 3200, q: 1.5 });
      tone({ f: note(7) * v, to: note(19) * v, dur: 0.9, vol: 0.08, attack: 0.3 });
    },
    observe: (v) => {
      tone({ f: 1320 * v, dur: 0.6, vol: 0.07 });
      tone({ f: 1320 * v, t0: 0.26, dur: 0.5, vol: 0.03 });
    },
    sparkle: (v) => run([24, 28, 31, 36], { v, type: 'sine', step: 0.05, dur: 0.25, vol: 0.05 }),
    // 换时代：三个往上走的和弦
    era: () => {
      [[0, 7, 12], [5, 12, 17], [7, 12, 16, 19]].forEach((chord, i) =>
        chord.forEach((s) => tone({ type: 'triangle', f: note(s), t0: i * 0.3, dur: i === 2 ? 1.3 : 0.5, vol: 0.07 }))
      );
    },
    warn: () => {
      tone({ f: 660, dur: 0.14, vol: 0.07 });
      tone({ f: 660, t0: 0.2, dur: 0.14, vol: 0.07 });
    },
    crisis: () => {
      for (let i = 0; i < 3; i++) {
        tone({ type: 'triangle', f: 740, t0: i * 0.3, dur: 0.14, vol: 0.1 });
        tone({ type: 'triangle', f: 554, t0: i * 0.3 + 0.15, dur: 0.14, vol: 0.1 });
      }
    },
    calm: () => tone({ f: 554, to: 740, dur: 0.32, vol: 0.07 }),
    // 手机来消息：两声短促的"嘀嘟"
    msg: (v) => {
      tone({ type: 'sine', f: 1175 * v, dur: 0.07, vol: 0.06 });
      tone({ type: 'sine', f: 1568 * v, t0: 0.09, dur: 0.1, vol: 0.06 });
    },
    // 开新局：飞船滑进轨道，一声由低到高的长音，落在一个和弦上
    arrive: () => {
      tone({ type: 'sine', f: 110, to: 440, dur: 1.5, vol: 0.06 });
      noise({ dur: 1.6, vol: 0.05, f: 300, to: 2400, q: 0.8 });
      [0, 7, 12, 16].forEach((s2, i) => tone({ type: 'triangle', f: note(s2), t0: 1.45 + i * 0.07, dur: 1.4, vol: 0.055 }));
    },
    fail: () => {
      run([12, 8, 5, 0], { step: 0.22, dur: 0.42, vol: 0.09 });
      tone({ type: 'sawtooth', f: note(-24), t0: 0.66, dur: 1.2, vol: 0.06 });
    },
    // 发出信号：三声短促的电波，然后一个慢慢展开的和弦
    final: () => {
      for (let i = 0; i < 3; i++) tone({ f: 1046, t0: i * 0.18, dur: 0.09, vol: 0.08 });
      [0, 7, 12, 16, 19].forEach((s, i) => tone({ type: 'triangle', f: note(s), t0: 0.7 + i * 0.12, dur: 2.2, vol: 0.06 }));
    },
  };

  function play(name, arg) {
    if (muted || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
    const now = ctx.currentTime;
    if (now - (last[name] ?? -1) < MIN_GAP) return;
    last[name] = now;
    const v = 1 + (next(rs) - 0.5) * 0.06;
    if (!sample(SAMPLES[`${name}.${arg}`] ? `${name}.${arg}` : name, v)) SOUNDS[name](v, arg);
  }

  // ───── 背景：一层很低的铺底，上面零星落下几个五声音阶的音；有数值告急时多一层不安的脉动 ─────
  function startMusic() {
    padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 420;
    padFilter.Q.value = 0.7;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    padGain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 4);
    for (const [semi, detune] of [[-24, -6], [-24, 7], [-17, 3], [-12, -4]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = note(semi);
      o.detune.value = detune;
      o.connect(padFilter);
      o.start();
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 140;
    lfo.connect(lfoAmt);
    lfoAmt.connect(padFilter.frequency);
    lfo.start();
    padFilter.connect(padGain);
    padGain.connect(synthBus);

    // 不安的那一层：比根音高半音的低音，音量一下一下地起伏
    const tense = ctx.createOscillator();
    tense.type = 'triangle';
    tense.frequency.value = note(-23);
    const trem = ctx.createGain();
    trem.gain.value = 0.5;
    const tremLfo = ctx.createOscillator();
    tremLfo.frequency.value = 2.6;
    const tremAmt = ctx.createGain();
    tremAmt.gain.value = 0.5;
    tremLfo.connect(tremAmt);
    tremAmt.connect(trem.gain);
    tensionGain = ctx.createGain();
    tensionGain.gain.value = 0;
    tense.connect(trem);
    trem.connect(tensionGain);
    tensionGain.connect(synthBus);
    tense.start();
    tremLfo.start();

    schedulePlink();
  }

  function schedulePlink() {
    // 时代越靠后，音落得越密
    const wait = 1.6 + next(rs) * (4.2 - Math.min(8, mood.era) * 0.3);
    plinkTimer = setTimeout(() => {
      if (ctx.state === 'running' && !muted && musicBroken) {
        const semi = PENTA[Math.floor(next(rs) * PENTA.length)] + (next(rs) < 0.35 ? 24 : 12);
        tone({ f: note(semi), dur: 2.4, vol: 0.1, attack: 0.02, bus: synthBus });
        tone({ f: note(semi + 12), dur: 1.2, vol: 0.025, attack: 0.02, bus: synthBus });
      }
      schedulePlink();
    }, wait * 1000);
  }

  /** 每帧调用也没关系：只有变了才动。era 是当前时代，tension 是 0–1 的紧张程度 */
  function setMood(era, tension) {
    if (era === mood.era && tension === mood.tension) return;
    mood = { era, tension };
    if (!ctx) return;
    const t = ctx.currentTime;
    tensionGain.gain.setTargetAtTime(tension * 0.22, t, 0.6);
    padFilter.frequency.setTargetAtTime(380 + Math.min(8, era) * 45, t, 2);
  }

  // ───── 配乐：每个场景一首曲子，换场景时一首淡出、一首淡入 ─────
  // 用 <audio> 边下边放（七首加起来 16 MB，不能一次全读进内存），音量由下面的定时器一点点挪。
  function trackOf(name) {
    if (tracks[name]) return tracks[name];
    const el = new Audio();
    el.preload = 'auto';
    el.loop = true;
    el.volume = 0;
    const tr = { el, level: 0, broken: false, retryAt: 0 };
    el.addEventListener('error', () => {
      // 这一首放不了（文件没带上，或网络抖了一下）：只记这一首，过一会儿再试
      tr.broken = true;
      tr.retryAt = performance.now() + RETRY_MS;
    });
    el.src = TRACK_URL(name);
    return (tracks[name] = tr);
  }

  const musicLoud = () => (muted ? 0 : clamp01(FILE_MUSIC * vol.music * vol.master));

  function stepMusic() {
    if (away) return;
    duckLevel += Math.max(-STEP / 0.3, Math.min(STEP / 0.8, (ducked ? DUCK : 1) - duckLevel));
    const loud = musicLoud();
    // 只有现在该放的这一首放不出来时，才用合成的铺底顶上
    const broken = !!tracks[want]?.broken;
    if (broken !== musicBroken) {
      musicBroken = broken;
      if (ctx) synthBus.gain.setTargetAtTime(broken ? 1 : 0, ctx.currentTime, 0.5);
    }
    for (const name of Object.keys(tracks)) {
      const tr = tracks[name];
      if (tr.broken) {
        if (performance.now() >= tr.retryAt && name === want) {
          tr.broken = false;
          tr.el.load();
        }
        continue;
      }
      const on = name === want && unlocked && loud > 0;
      tr.level = on ? Math.min(1, tr.level + STEP / FADE_IN) : Math.max(0, tr.level - STEP / FADE_OUT);
      tr.el.volume = clamp01(tr.level * tr.level * loud * duckLevel); // 平方：听起来更接近匀速的淡入淡出
      if (tr.level > 0 && tr.el.paused) {
        tr.el.play()?.catch?.(() => {
          /* 还不让出声，下一轮再试 */
        });
      } else if (tr.level === 0 && !tr.el.paused) {
        tr.el.pause();
        if (!KEEP_PLACE.has(name)) tr.el.currentTime = 0;
      }
    }
  }

  /** 每帧调用也没关系：只有变了才动。name 是 TRACKS 里的一个，或 null（不放） */
  function setTrack(name) {
    if (name === want) return;
    want = name;
    if (!name) return;
    trackOf(name);
    for (const other of ALSO_LOAD[name] ?? []) trackOf(other);
    if (!musicTimer) musicTimer = setInterval(stepMusic, STEP * 1000);
  }

  /** 新开一局：来回切的那两首从头放 */
  function rewindMusic() {
    for (const name of KEEP_PLACE) {
      const tr = tracks[name];
      if (!tr) continue;
      try {
        tr.el.currentTime = 0;
      } catch {
        /* 还没加载好，本来就在开头 */
      }
    }
  }

  function setMuted(v) {
    muted = !!v;
    try {
      localStorage.setItem(KEY, muted ? 'off' : 'on');
    } catch {
      /* 存不了就算了 */
    }
    applyVolume();
    if (muted) {
      hush();
      stopNarration();
    }
  }

  function applyVolume() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(muted ? 0 : MASTER * vol.master, t, 0.03);
    sfxBus.gain.setTargetAtTime(SFX * vol.sfx, t, 0.03);
    musicBus.gain.setTargetAtTime(MUSIC * vol.music * (ducked ? DUCK : 1), t, ducked ? 0.25 : 0.6);
    if (narr) narr.volume = narrLoud();
  }

  /** kind：master / sfx / music / voice；v：0–1 */
  function setVolume(kind, v) {
    if (!(kind in vol)) return;
    vol[kind] = clamp01(v);
    try {
      localStorage.setItem(VOL_KEY, JSON.stringify(vol));
    } catch {
      /* 存不了就算了 */
    }
    applyVolume();
  }

  // ───── 语音：用浏览器自带的朗读功能念一句英文。没有这个功能、或者静音时什么都不做 ─────
  let spoken = null; // 调试用：最近一次念的是什么
  function speak(text) {
    const loud = 0.9 * vol.voice * vol.master;
    if (muted || loud <= 0 || !('speechSynthesis' in window)) return false;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      const voice = synth.getVoices().find((v) => /^en[-_]/i.test(v.lang));
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.pitch = 1.25;
      u.volume = loud;
      synth.speak(u);
      spoken = text;
      return true;
    } catch {
      return false;
    }
  }

  function hush() {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* 忽略 */
    }
  }

  // ───── 旁白：开场故事里一句一句的录音（assets/story/vo_*.mp3），走"语音"音量 ─────
  const narrLoud = () => clamp01(0.95 * vol.voice * vol.master);
  function narrate(url) {
    stopNarration();
    if (muted || narrLoud() <= 0) return false;
    try {
      narr = new Audio(url);
      narr.volume = narrLoud();
      if (!away) {
        narr.play()?.catch?.(() => {
          /* 放不出来就只看字幕 */
        });
      }
      return true;
    } catch {
      narr = null;
      return false;
    }
  }

  function stopNarration() {
    if (!narr) return;
    try {
      narr.pause();
    } catch {
      /* 忽略 */
    }
    narr = null;
  }

  /**
   * 玩家切到别的应用或别的标签页（on = true）时把所有声音停住，回来再接着放（作者 2026-12-13 要求）。
   * 配乐和音效靠挂起 AudioContext，旁白录音和朗读各自暂停。
   */
  function setAway(on) {
    on = !!on;
    if (on === away) return;
    away = on;
    try {
      if (away) {
        if (ctx && ctx.state === 'running') ctx.suspend();
        for (const tr of Object.values(tracks)) tr.el.pause(); // 回来之后由 stepMusic 接着放
        narr?.pause();
        window.speechSynthesis?.pause?.();
      } else {
        if (ctx && ctx.state === 'suspended') ctx.resume();
        if (narr && !narr.ended) narr.play()?.catch?.(() => {});
        window.speechSynthesis?.resume?.();
      }
    } catch {
      /* 忽略 */
    }
  }

  /** 旁白开着的时候把配乐压低，关掉后恢复 */
  function duck(on) {
    ducked = !!on;
    applyVolume();
  }

  /** 调试用：当前这一小段输出的峰值（0–1） */
  function peak() {
    if (!analyser) return 0;
    const buf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);
    let m = 0;
    for (const x of buf) m = Math.max(m, Math.abs(x));
    return m;
  }

  return {
    unlock, play, speak, hush, narrate, stopNarration, duck, setAway, setMood, setTrack, rewindMusic, setMuted, setVolume,
    isMuted: () => muted,
    volumes: () => ({ ...vol }),
    debug: () => ({ state: ctx?.state ?? 'none', muted, vol: { ...vol }, gains: ctx ? [master.gain.value, sfxBus.gain.value, musicBus.gain.value] : null, mood, last, peak: peak(), samples: { loaded: Object.keys(buffers).length, failed: sampleFails, plays: samplePlays, seconds: Object.fromEntries(Object.entries(buffers).map(([f, b]) => [f, +b.duration.toFixed(3)])) }, spoken, ducked, away, music: { want, broken: musicBroken, unlocked, tracks: Object.keys(tracks).map((n) => [n, +tracks[n].level.toFixed(2), +tracks[n].el.currentTime.toFixed(2), tracks[n].el.paused, +tracks[n].el.volume.toFixed(3)]) }, narrating: narr ? narr.src.split('/').pop() : null, narrAt: narr ? narr.currentTime : null }),
  };
}
