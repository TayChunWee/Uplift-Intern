// 制作名单（通关后黑幕上滚动的那一段，GDD 第 11.15 节）。文本字段统一 { en, zh }。
// 这是 Honest AI Jam 的参赛作品，所以每一项都照实写是谁做的。
// SFX 是音效录音的来源记录：素材包都来自 OpenGameArt，页面上的许可栏写的是 CC0；作者 2026-12-13 让 AI 从几百个里挑，听过三轮：前两轮各让换了十个，第三轮又换了七个，另有两个（手机消息、发现组合）选回了代码合成的版本；第四轮采集动物、采集矿物是作者从备选里自己选的，另有四个再换。
// MUSIC 同时是配乐的来源记录：七首都来自 OpenGameArt，页面上的许可栏写的是 CC0，由作者 2026-12-13 在试听页里选定。

/** 配乐：file 是 assets/music/ 里的文件名（按用处起的名），title / by / url 是原作品 */
export const MUSIC = [
  { file: 'title', use: { en: 'Title screen', zh: '主页面' }, title: 'Exploration Theme', by: 'CleytonKauffman', url: 'https://opengameart.org/content/exploration-theme' },
  { file: 'story', use: { en: 'Opening story', zh: '开场故事' }, title: 'Space Music: Out There', by: 'yd', url: 'https://opengameart.org/content/space-music-out-there' },
  { file: 'calm', use: { en: 'In orbit', zh: '任务中' }, title: 'Gravity Turn (calm)', by: 'vitalezzz', url: 'https://opengameart.org/content/gravity-turn' },
  { file: 'crisis', use: { en: 'Crisis', zh: '危机' }, title: 'Gravity Turn (action)', by: 'vitalezzz', url: 'https://opengameart.org/content/gravity-turn' },
  { file: 'win', use: { en: 'Review', zh: '评估' }, title: 'Calm Ambient 1 (Synthwave 4k)', by: 'cynicmusic', url: 'https://opengameart.org/content/calm-ambient-1-synthwave-4k' },
  { file: 'lose', use: { en: 'Mission aborted', zh: '任务中止' }, title: 'Calm Ambient 3 (Lifewave 2k)', by: 'cynicmusic', url: 'https://opengameart.org/content/calm-ambient-3-lifewave-2k' },
  { file: 'credits', use: { en: 'Credits', zh: '制作名单' }, title: 'Morning Sky', by: 'Centurion_of_war', url: 'https://opengameart.org/content/morning-sky' },
];

/** 音效：files 是 assets/sfx/ 里用到这个包的文件（哪个声音用哪个文件见 src/ui/audio.js 的 SAMPLES，怎么剪的见 tools/sfx/build.py） */
export const SFX = [
  { title: 'Interface Sounds', by: 'Kenney', url: 'https://opengameart.org/content/interface-sounds', files: ['refuse', 'drop', 'ratchet', 'unlock', 'scan', 'calm'] },
  { title: '51 UI sound effects (buttons, switches and clicks)', by: 'Kenney', url: 'https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks', files: ['tick'] },
  { title: '63 Digital sound effects (lasers, phasers, space etc.)', by: 'Kenney', url: 'https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc', files: ['hop'] },
  { title: '75 CC0 breaking / falling / hit sfx', by: 'rubberduck', url: 'https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx', files: ['twig', 'rock'] },
  { title: 'Metal Impact Sounds', by: 'BMacZero', url: 'https://opengameart.org/content/metal-impact-sounds', files: ['clang'] },
  { title: 'Pop sounds', by: 'cogitollc', url: 'https://opengameart.org/content/pop-sounds', files: ['pop1', 'pop2'] },
  { title: 'Bell dings/chimes', by: 'PWL', url: 'https://opengameart.org/content/bell-dingschimes', files: ['bell'] },
  { title: 'Win Jingle', by: 'Fupi', url: 'https://opengameart.org/content/win-jingle', files: ['era'] },
  { title: 'Classic fanfare lick', by: 'fvcalderan', url: 'https://opengameart.org/content/classic-fanfare-lick', files: ['magic'] },
  { title: 'Swishes Sound Pack', by: 'artisticdude', url: 'https://opengameart.org/content/swishes-sound-pack', files: ['swing'] },
  { title: 'Alert/Notification Sound', by: 'frosty ham', url: 'https://opengameart.org/content/alertnotification-sound', files: ['warn'] },
  { title: 'Short alarm', by: 'yd', url: 'https://opengameart.org/content/short-alarm', files: ['alarm'] },
];

/** 名单上一块一块的内容：role 是小字的职责，lines 是下面的名字 */
export const CREDITS = [
  {
    role: { en: 'Direction, design decisions, playtesting', zh: '方向 · 设计决定 · 试玩' },
    // 作者 2026-12-13 决定：署名用 itch 上显示的名字
    lines: [{ en: 'ovob (a human)', zh: 'ovob（人类）' }],
  },
  {
    role: { en: 'Code, 3D models, icons', zh: '代码 · 3D 模型 · 图标' },
    lines: [{ en: 'Claude (AI), all of it written as code', zh: 'Claude（AI），全部写成代码' }],
  },
  {
    role: { en: 'Text', zh: '文字' },
    lines: [{ en: 'Drafted by Claude (AI), chosen and corrected by the author', zh: 'Claude（AI）起草，作者取舍和修改' }],
  },
  {
    role: { en: 'Opening story, pictures', zh: '开场故事 · 画面' },
    lines: [{ en: 'Seedance 2.0 (AI video)', zh: 'Seedance 2.0（AI 视频）' }],
  },
  {
    role: { en: 'Opening story, narration', zh: '开场故事 · 旁白' },
    lines: [{ en: 'Seed Audio 1.5 (AI voice)', zh: 'Seed Audio 1.5（AI 语音）' }],
  },
  {
    role: { en: 'Music, picked by ear by the author. CC0, from OpenGameArt', zh: '音乐 · 作者亲耳挑选 · CC0，来自 OpenGameArt' },
    music: true,
  },
  {
    // 作者 2026-12-13：几百个音效没法逐个听，让 AI 自己分析、挑选；之后听了 AI 挑的十九个，让换了十个
    role: { en: 'Sound effects, picked by Claude (AI), reviewed by ear by the author. CC0, from OpenGameArt', zh: '音效 · Claude（AI）挑选，作者试听把关 · CC0，来自 OpenGameArt' },
    sfx: true,
    lines: [{ en: 'Five sounds are made by code', zh: '另有五个声音由代码合成' }],
  },
  {
    role: { en: 'Made for', zh: '参赛' },
    lines: [{ en: 'Honest AI Jam', zh: 'Honest AI Jam' }],
  },
];

export const CREDITS_END = { en: 'Thanks for playing.', zh: '感谢游玩。' };
