// 制作名单（通关后黑幕上滚动的那一段，GDD 第 11.15 节）。文本字段统一 { en, zh }。
// 这是 Honest AI Jam 的参赛作品，所以每一项都照实写是谁做的。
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

/** 名单上一块一块的内容：role 是小字的职责，lines 是下面的名字 */
export const CREDITS = [
  {
    role: { en: 'Direction, design decisions, playtesting', zh: '方向 · 设计决定 · 试玩' },
    // 作者 2026-12-13 决定：署名用 itch 用户名
    lines: [{ en: 'TayChunWee (a human)', zh: 'TayChunWee（人类）' }],
  },
  {
    role: { en: 'Code, 3D models, icons, sound effects', zh: '代码 · 3D 模型 · 图标 · 音效' },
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
    role: { en: 'Made for', zh: '参赛' },
    lines: [{ en: 'Honest AI Jam', zh: 'Honest AI Jam' }],
  },
];

export const CREDITS_END = { en: 'Thanks for playing.', zh: '感谢游玩。' };
