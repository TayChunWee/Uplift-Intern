// 3D 小星球场景：真正的球体，可以朝任意方向拖动旋转、滚轮/双指/按钮缩放。
// 两层画布：sky（2D，星空和光晕）在下，planet（WebGL）在上。星球画在 stage 元素所占区域的正中。
import {
  TAU, WORDS, clamp, dot, cross, norm, anyPerp, tangentToward, moveAlong, angleBetween,
  qAxisAngle, qMul, qNorm, qToMat3, mat3Apply, perspective, C, Mesh, createRenderer,
} from './glkit.js';
import {
  PLANET_R, VILLAGE_RADIUS, DROP_ZONE, polar, activeVillages, createWorld, setEra, stepWorld, placeArtifact, syncArtifacts, attractResidents, summon, notice,
  dropCheck, dropBlocks, addPending, settleArtifact, removeArtifact, gatherProbe, samplesNear, regrowDeco, openSpot,
} from './sim.js';
import { createFauna, stepFauna, drawFauna, scareProwlers, setProwlers } from './fauna.js';
import { MIRACLE_FX, drawScan } from './fx.js';
import { EXPRESSION } from '../../../data/villages.js';
import {
  buildBuilding, buildingFx, SMOKE_AT, buildSmoke, buildDeco, buildItem, buildArtifact, buildShip,
  lookFor, updatePose, drawResident, shapeFor,
} from './models.js';
import { dragTurn, wheelZoom } from './scale.js';
import { makeRng } from '../../rng.js';
import { buildSurface, buildPeaks, plantFlora, buildFlora } from './terrain.js';
import { CELLS, byCell, cellMarks, cellTable, cullFor } from './cells.js';
import { buildGround, softPatch } from './ground.js';
import { createSky, drawSky } from './sky.js';
import { createTraffic, drawTraffic } from './traffic.js';
import { tallyReadings, cultureSpots, campSpots, buildCulture } from './culture.js';
import { createClouds, drawClouds } from './clouds.js';
import { castBlob, castHull } from './shadows.js';
import { createPip } from './pip.js';
import { createShow, showOmen, drawShow, ORBIT, clearShow } from './finale.js';
import { DOWNFALLS } from './downfall.js';
import { openFestival, stepFestival, drawFestival, closeFestival } from './festival.js';
import { FAIL_ENDINGS } from '../../../data/endings.js';
import { crisisLeft } from '../../resolve.js';
import { calm } from '../motion.js';
import { makePace } from '../pace.js';
import { uiScale } from '../uiscale.js';

const R = PLANET_R;
const FOV = (30 * Math.PI) / 180;
const ZOOM_MIN = 0.72;
const ZOOM_MAX = 32; // 最近：贴着地面看居民
const ZOOM_START = 1.7; // 开局拉近一点：看得清第一个村里有人在做什么，也还看得出是一颗小星球
const TILT_MAX = 1.02; // 拉到最近时镜头压低的角度（弧度）
const VISIT_ZOOM = 4.2; // 点一下已经在面前的村名：推近到这么近看村里
const FINALE_ZOOM = 2.2; // 结局演出推到多近
const TOUR_ZOOM = 2.5; // 主页面：看得清居民在做什么，也还看得出是一颗小星球
const TOUR_STAY = 15; // 主页面：一个村看多少秒
const FINALE_TILT = 0.75; // 结局演出时镜头压低的角度（弧度）：斜着看，天线才看得出是立着的
const FIT = 0.47; // 默认缩放下，星球半径占舞台短边的比例
const LIGHT = norm([-0.42, 0.62, 0.66]); // 光从左上前方来，固定在镜头上
const DROP_TIME = 0.5; // 玩家点选投放：从半空落下的时间
const PLOP_TIME = 0.26; // 玩家拖拽投放：从手里（悬停的高度）落地的时间
const DROP_H = 36;
const CARRY_H = 10; // 拖拽时物品悬在地面上方多高
const GATHER_R = 10; // 采集光束能够到多远的东西
const GATHER_TIME = 1.1; // 采集光束把东西吸上去的时间
const REGROW = 70; // 被采走的东西多久之后长回来 / 补上来
const POP_TIME = 2.6; // 解读标签停留多久
const POP_STEP = 30; // 两个气泡叠起来时隔多高（像素）
const FEST_POP = 5; // 节日的名字停留多久：没人预告，要给玩家时间发现它
const BANNER_TIME = 2.8; // 舞台上的大字停留多久
const ERA_BANNER = 4.6; // 新时代的大字底下还有一句话，多留一会儿
const WAVE_TIME = 2.1; // 换时代的光波扫过整颗星球要多久（秒）
const SPIN_DECAY = 3.2; // 松手后惯性衰减的快慢
const ARRIVE_TIME = 2.4; // 开新局时从远处飞近要多久（秒）
const STILL_TIME = 4; // 减少动态效果时，失败的演出只留最后这么多秒
const ONE = [1, 1, 1];
const U = 1 / PLANET_R;
const SHADOW = C('#1a1440', 0.2);
const DECO_SHADE = C('#123024');
const DECO_FOOT = { tree: 2.5, pine: 2.5, shrub: 1.7, rock: 1.75 }; // 树石脚下影子的大小

export function createPlanet({ canvas, sky, stage, yearEl, labelsEl }, { onPick, canJump, onLabel }) {
  const renderer = createRenderer(canvas);
  const sctx = sky.getContext('2d');
  if (!renderer) console.error('WebGL is not available: the planet view is disabled.');

  const buffers = renderer && {
    planet: renderer.makeBuffer(), // 地面和山
    flora: renderer.makeBuffer(), // 花草：三分之一，多远都画
    floraNear: renderer.makeBuffer(), // 其余三分之二，拉近了才画
    ground: renderer.makeBuffer(), // 建筑脚下的影子和村中心的空地（半透明，贴地）
    fixed: renderer.makeBuffer(),
    fixedOld: renderer.makeBuffer(), // 换时代的光波扫过去之前，还没换掉的旧房子
    art: renderer.makeBuffer(),
    deco: renderer.makeBuffer(),
    shade: renderer.makeBuffer(), // 树石脚下的影子（半透明，贴地）
    castDeco: renderer.makeBuffer(), // 影子用的替身（shadows.js）：树石、建筑、礼物和摆设各一份
    castFixed: renderer.makeBuffer(),
    castArt: renderer.makeBuffer(),
    crowd: renderer.makeBuffer(), // 居民、动物、船、建筑上会动的零件
    crowdAlpha: renderer.makeBuffer(), // 它们的影子和烟（半透明）
    dyn: renderer.makeBuffer(),
    alpha: renderer.makeBuffer(),
    pipDyn: renderer.makeBuffer(), // 画中画自己的会动的东西
    pipAlpha: renderer.makeBuffer(),
  };
  const fixedMesh = new Mesh(200000);
  const groundMesh = new Mesh(20000);
  const artMesh = new Mesh(20000);
  const castMesh = new Mesh(20000); // 建筑和礼物的替身轮流用它搭
  const castDecoMesh = new Mesh(90000);
  const crowdMesh = new Mesh(120000);
  const crowdAlpha = new Mesh(16000);
  let crowdAt = -1; // 上面两个网格是什么时候建的（time）
  let crowdLod = -1;
  const dynMesh = new Mesh(30000);
  let decoMesh = null;
  let shadeMesh = null;
  let decoParts = []; // 每样树石在 deco 和 shade 两个网格里各占哪一段顶点 { d, at: [起点, 个数], foot: [起点, 个数], shown }
  let planetMesh = null; // 留着一份：显卡上下文恢复时直接重新上传
  let planetCells = null; // 地面分成 80 块，各在哪一段（cells.js）
  let floraMesh = null;
  let floraNearMesh = null;
  const alphaMesh = new Mesh(8000);
  const pip = renderer ? createPip(stage?.querySelector('.quote-pop')) : null; // 地面镜头装在舞台底部的卡片里
  const coachEl = stage?.querySelector('.coach'); // 新手引导的气泡：村名要让开它
  let lost = false; // 显卡上下文丢了，还没恢复
  let culled = true; // 只画看得见的那些块；调试时可以关掉来对照
  // 画在星球画布前面的一层 2D 画布：目前只有日食的太阳用
  const front = document.createElement('canvas');
  front.className = 'planet-front';
  front.setAttribute('aria-hidden', 'true');
  front.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:none';
  canvas.after(front);
  const fctx = front.getContext('2d');

  let world = null;
  let skyArt = null; // 这一局的星星和星云（sky.js）
  let skyDrawn = { key: '', art: null, at: 0 }; // 上一次画天空时镜头在哪、是哪一片天、什么时候
  let Q = [0, 0, 0, 1]; // 整个世界的朝向（拖动旋转改的就是它）
  const m3 = new Float32Array(9); // 世界朝向（不含镜头俯仰），逻辑判断用
  const mView = new Float32Array(9); // 世界朝向 × 镜头俯仰，传给着色器
  let cam = { d: 460, tilt: 0, cy: 0, cz: 1, horizon: 0.2, shift: [0, 0, -560] };
  let spinVel = [0, 0]; // 松手后的惯性（绕屏幕 x、y 轴的角速度）
  let idleFor = 99; // 多久没被拖动了
  let attract = false; // 主页面开着：镜头自己慢慢巡视各个村子（stepTour）
  let tour = null; // { n, t }：正在看第几个村、看了几秒
  let kept = null; // 进主页面之前镜头停在哪儿 { Q, zoom }，点"继续"时放回去
  let aside = 0; // 主页面的标题在左边，星球往右让开多少（0–1，进出时慢慢变）
  let arriving = 0; // 入场动画还剩多久
  let zoom = ZOOM_START; // 1 = 整个星球刚好放进舞台，越大越近
  let zoomNow = ZOOM_START; // 平滑后的缩放
  let fixedDirty = true;
  let artDirty = true;
  let time = 0;
  let last = performance.now();
  let view = { w: 1, h: 1, cx: 0, cy: 0, fit: 560, fpx: 1300, pxPerUnit: 3 };
  let ship = { dir: [1, 0, 0], axis: [0, 1, 0], alt: ORBIT };
  let speed = 1; // 游戏时间的倍速（0 = 暂停）：居民、动物、落地和神迹演出都跟着它走；镜头和拖动不受影响
  const puzzled = { village: -1, at: -9 }; // 物品正悬在哪个村头顶、上次冒问号是什么时候
  let pops = []; // 物品被认定之后弹出来的小标签 { p, el, t }
  let beams = []; // 正在进行的采集 { p, kind, thing, t }
  let banner = null; // 新时代的大字 { text, t }
  let decoDirty = false;
  let regrowClock = 0;
  let yearShown = '';
  let focus = null; // 投放时镜头要对准的方向（世界坐标）
  let steerBy = [0, 0, 0]; // 键盘按着哪边：[往右看, 往上看, 拉近]，各是 -1、0、1
  let steerVel = [0, 0, 0]; // 实际转得多快：跟着 steerBy 变，起步和停下带一点缓冲
  let zoomAnchor = null; // 滚轮缩放时鼠标指着的那一点 { p, x, y }：缩放过程中让它一直留在鼠标底下
  let falling = [];
  let puffs = [];
  const pointers = new Map();
  let pinch = 0;
  let bodies = []; // 各村落的人种 id（来自游戏状态）
  let hover = null; // 拖拽物正悬在哪：{ village, p, itemId, bad }
  let zones = false; // 正拿着物品：把能投和不能投的地方用颜色标出来
  let clouds = []; // 天上飘的云（只是布景）
  let show = null; // 结局演出（finale.js），没在演是 null
  let fest = null; // 村里正在过的节日（festival.js），没有是 null
  let festDt = 0; // 上次画它之后走了多少游戏时间
  let wave = null; // 换时代时扫过星球的光波 { p, t, front, amp, omen }，没在扫是 null
  let dreadClock = 0;
  let lastArt = null; // 最近被认定的那件礼物：换时代的欢呼不把围着它的人带走
  let gameState = null; // setGame / sync 传进来的游戏状态，只读
  let beastClock = 0;
  let cloudFade = 1; // 云的浓淡：镜头拉近或手里拿着东西时变淡，免得挡住地面
  const plan = new Map(); // 已经投下、居民还没认定的物品：投放编号 → 地上的那件东西
  let fxQueue = []; // 排着队演出的神迹
  let scans = []; // 正在进行的观察扫描
  let shipGoal = null; // 飞船要飞去的地方 { p, until }
  let shipFree = true;
  let tint = ONE; // 整个画面的染色（日食变暗、闪电发白）
  let labelNodes = [];
  let labelHover = -1; // 鼠标正停在哪个村名牌上
  let mouseAt = null; // 鼠标在画布上的位置（不在画布上是 null）
  let pulse = null; // 神迹演出时天空的颜色 { color, k }
  let press = null; // 用来区分"点一下"和"拖动"
  const perf = { update: 0, sky: 0, build: 0, draw: 0, frames: 0 }; // 调试用：各阶段耗时（毫秒，滑动平均）
  const tick = (key, t0) => {
    perf[key] += (performance.now() - t0 - perf[key]) * 0.1;
  };

  // ───── 对外接口 ─────
  function setGame(s) {
    fest = null; // 连同旧的居民一起丢掉
    endFinale();
    pip?.close();
    gameState = s;
    kept = null;
    tour = null;
    world = createWorld(s.seed);
    world.fauna = createFauna(world);
    world.traffic = createTraffic(world);
    skyArt = createSky(s.seed);
    ship.axis = norm([skyArt.stars[0].x - 0.5, 1, skyArt.stars[0].y - 0.5]); // 飞船从哪个方向绕，每局不同
    ship.dir = anyPerp(ship.axis);
    faceHome();
    spinVel = [0, 0];
    arriving = 0;
    for (const pp of pops) pp.el.remove();
    pops = [];
    beams = [];
    banner = null;
    focus = null;
    falling = [];
    puffs = [];
    fxQueue = [];
    scans = [];
    plan.clear();
    hover = null;
    shipGoal = null;
    wave = null;
    tint = ONE;
    pulse = null;
    setYear(null);
    clouds = createClouds(s.seed);
    buildPlanetMesh();
    buildDecoMesh();
    sync(s);
  }

  /** 立刻把星球对齐到游戏状态（不播动画） */
  function sync(s, instant = false) {
    if (!world) return;
    gameState = s;
    if (s.phase === 'play') endFinale(); // 回退到结局之前了
    stopFestival();
    setEra(world, s.era, instant || world.era < 0);
    world.stats = s.stats; // 直接引用（只读）：居民要照现在的数值挑动作。以前存的是一份副本，只在换时代时更新
    bodies = s.villages.map((v) => v.body);
    // 人种的长相随时代慢慢显现（开局完全一样）；每个居民显现的程度略有不同。
    // 长相比数值显现得稍早一点，好让玩家有东西可看。
    const expr = Math.pow(EXPRESSION[Math.min(s.era, EXPRESSION.length - 1)], 0.7);
    for (const r of world.residents) r.shape = shapeFor(bodies[r.home], expr * (0.8 + (r.seed % 1) * 0.2));
    // 猛兽：刚被"驱赶野兽"赶走的那一阵不出现
    setProwlers(world, s.tick >= s.beastsUntil);
    syncArtifacts(world, s.artifacts);
    tallyReadings(world, s.artifacts);
    // 还在半空的不能同时出现在地上（换时代时可能正有东西在下落）
    for (const a of world.artifacts) a.hidden = falling.some((f) => f.art === a);
    fixedDirty = true;
    artDirty = true;
  }

  /** 游戏时间的倍速。0 = 暂停：星球上的一切停住，但还能转动和缩放 */
  function setSpeed(k) {
    speed = k;
  }

  /** 把第一个村落转到镜头前 */
  function faceHome() {
    Q = [0, 0, 0, 1];
    const c = world.villages[0].c;
    const start = focusDir();
    const ang = angleBetween(c, start);
    if (ang > 1e-4) Q = qAxisAngle(norm(cross(c, start)), ang);
  }

  /**
   * 开新局的入场：星球从远处转着飞近，停下来时第一个村落正对镜头；舞台上闪一下 text。
   * 只动镜头，不动游戏。转的总角度 = 初速度 ÷ 衰减系数，所以先往回拧这么多，转完正好回到原位。
   */
  function arrive(text) {
    const spin = 5.2;
    faceHome();
    Q = qNorm(qMul(qAxisAngle([0, 1, 0], -spin / SPIN_DECAY), Q));
    spinVel = [0, spin];
    zoom = ZOOM_START;
    zoomNow = 0.12;
    arriving = ARRIVE_TIME;
    zoomAnchor = null;
    focus = null;
    idleFor = 0;
    banner = { text, t: 0 };
  }

  /** 主页面：镜头巡视各个村子，星球让到右边；离开主页面时恢复 */
  function setAttract(on) {
    if (!!on === attract) return;
    attract = !!on;
    tour = null;
    spinVel = [0, 0];
    focus = null;
    if (!on) {
      if (kept) ({ Q, zoom } = kept);
      else {
        faceHome();
        zoom = ZOOM_START;
      }
      kept = null;
    }
    if (on) {
      kept = { Q, zoom };
      aside = 1;
      zoom = zoomNow = TOUR_ZOOM;
      // 回主页面了：结局演出和画中画都收掉，别在背后接着演
      endFinale();
      pip?.close();
    }
  }

  /**
   * 新时代：从 village 那个村（带来这次进步的那个）扫出一圈光，旧房子沉下去、新房子由近到远长起来，
   * 扫到的居民欢呼；舞台上闪一下时代的名字和一句话。
   * 房子的起落全在着色器里做（glkit.js 的 uWave）：旧的那份网格换个名字接着用，不用每帧重搭。
   */
  function eraUp(s, text, line = '', village = -1) {
    banner = { text, line, t: 0, time: line ? ERA_BANNER : BANNER_TIME, cls: 'era' };
    if (!world) return;
    if (!renderer || lost || calm()) {
      sync(s);
      return;
    }
    const v = world.villages[village];
    const p = v && facing(v.c, 0.05) ? v.c : miracleSpot(); // 那个村在背面时，从看得见的村扫出来
    if (!wave) [buffers.fixed, buffers.fixedOld] = [buffers.fixedOld, buffers.fixed];
    sync(s, true);
    world.omen = { act: 'wave', alt: 'dance', altShare: 0.6, share: 0.85, until: world.time + 3.6, p, cos: 1, spare: lastArt };
    wave = { p, t: 0, front: 0, amp: 0, omen: world.omen };
  }

  /**
   * 有数值在危机倒计时：一部分居民先露出那个结局的样子（downfall.js 的 dread），最后 20 秒人更多。
   * 只读规则的状态；文字还是只在手机和数值条上。
   */
  function updateDread() {
    let worst = null;
    if (gameState?.phase === 'play' && !attract) {
      for (const id of Object.keys(gameState.crisis)) {
        const left = crisisLeft(gameState, id);
        if (!worst || left < worst.left) worst = { id, left, side: gameState.crisis[id].side };
      }
    }
    if (worst) stopFestival();
    const end = worst && FAIL_ENDINGS.find((e) => e.stat === worst.id && e.side === worst.side && (e.minEra == null || gameState.era >= e.minEra));
    const sign = end && DOWNFALLS[end.id]?.dread;
    if (!sign) world.dread = null;
    else {
      if (world.dread?.act !== sign[0]) world.dread = { act: sign[0], tool: sign[1] ?? null, share: 0, since: world.time };
      world.dread.share = worst.left < 20 ? 0.62 : 0.34;
    }
  }

  /** 光波往外走：起步慢，好看清第一个村怎么变的 */
  function stepWave(dt) {
    wave.t += dt;
    wave.front = 0.55 * wave.t + 0.5 * wave.t * wave.t;
    wave.amp = Math.min(1, wave.t / 0.15) * (1 - clamp((wave.t - 1.2) / (WAVE_TIME - 1.2), 0, 1));
    wave.omen.cos = Math.cos(Math.min(Math.PI, wave.front)); // 只有扫到的人才欢呼
    if (wave.t >= WAVE_TIME) wave = null;
  }

  /** 把镜头转向星球上的某个方向（拖动时会取消） */
  function focusOn(p) {
    releaseShow();
    focus = p;
    zoomAnchor = null;
    spinVel = [0, 0];
    idleFor = 0;
  }

  function zoomBy(factor) {
    releaseShow();
    zoom = clamp(zoom * factor, ZOOM_MIN, ZOOM_MAX);
    idleFor = 0;
  }

  let steerAt = null;
  /** 键盘按着方向键（往哪边看）、加减号（拉近拉远）。v = [往右, 往上, 拉近]，松开就传 0。at()：以屏幕上哪一点为中心缩放，返回空就是画面正中 */
  function steer(v, at = null) {
    steerAt = at;
    if (v.some(Boolean)) {
      releaseShow();
      focus = null;
      zoomAnchor = null;
      spinVel = [0, 0];
    }
    steerBy = v;
  }

  const STEER_PX = 560; // 按住方向键时，画面正中的地面每秒走多少像素。按屏幕算，拉近了也一样顺手
  function stepSteer(dt) {
    const k = 1 - Math.exp(-dt * 10);
    steerVel = steerVel.map((v, i) => v + (steerBy[i] - v) * k);
    const [x, y, near] = steerVel;
    if (Math.abs(x) + Math.abs(y) + Math.abs(near) < 0.01) return;
    idleFor = 0;
    const turn = STEER_PX * radPerPx() * dt;
    // 往右看 = 星球往左转。镜头斜着看地面时，竖着要多转一些，看起来才和横着一样快
    Q = qMul(qAxisAngle([1, 0, 0], (y * turn) / Math.cos(cam.tilt)), qMul(qAxisAngle([0, 1, 0], -x * turn), Q));
    if (!near) return;
    const at = steerBy[0] || steerBy[1] ? null : steerAt?.();
    if (at) anchorAt(at[0], at[1]);
    zoom = clamp(zoom * Math.exp(near * 1.7 * dt), ZOOM_MIN, ZOOM_MAX);
  }

  // ───── 选落点：屏幕坐标 ↔ 星球表面 ─────
  /**
   * 屏幕上的一点指着星球表面的哪里。没指到星球返回 null。
   * 返回 { p, village, at }：p 是指着的地方；village 是这里算哪个村（离所有已建立的村落都太远是 -1）；
   * at 是东西投下去实际会落在哪（避开建筑和树之后）。
   */
  /** 屏幕上的一点指着星球表面的哪里：返回镜头坐标系里从球心指向那一点的向量（长度 R），没指到返回 null */
  function rayHit(x, y) {
    const d = norm([(x - view.cx) / view.fpx, -(y - view.cy) / view.fpx, -1]);
    const s = cam.shift; // 球心在镜头坐标系里的位置
    const b = dot(d, s);
    const disc = b * b - (dot(s, s) - R * R);
    if (disc < 0) return null;
    const t = b - Math.sqrt(disc);
    if (t <= 0) return null;
    return [d[0] * t - s[0], d[1] * t - s[1], d[2] * t - s[2]];
  }

  /** 镜头坐标系里的方向 → 星球自己的坐标系 */
  function viewToLocal(h) {
    const m = mView;
    return norm([
      m[0] * h[0] + m[1] * h[1] + m[2] * h[2],
      m[3] * h[0] + m[4] * h[1] + m[5] * h[2],
      m[6] * h[0] + m[7] * h[1] + m[8] * h[2],
    ]);
  }

  /** 镜头坐标系里的方向 → 没有俯仰的坐标系（Q 就是在这里面转的） */
  function unTilt(h) {
    const c = Math.cos(cam.tilt);
    const s = Math.sin(cam.tilt);
    return norm([h[0], h[1] * c - h[2] * s, h[1] * s + h[2] * c]);
  }

  /** 接下来的缩放以屏幕上的 (x, y) 为中心：记下它现在指着星球上的哪一点（连续缩放、鼠标没挪开时沿用上一次记下的） */
  function anchorAt(x, y) {
    if (zoomAnchor && Math.hypot(x - zoomAnchor.x, y - zoomAnchor.y) < 4) return;
    const h = rayHit(x, y);
    zoomAnchor = h ? { p: viewToLocal(h), x, y } : null;
  }

  /**
   * 以鼠标为中心缩放：滚轮开始时记下鼠标指着的那一点，缩放的每一帧都把星球转一下，
   * 让那一点留在鼠标底下。这样鼠标指着哪儿，镜头就朝哪儿拉近。
   */
  function holdZoomAnchor() {
    if (!zoomAnchor) return;
    if (Math.abs(zoom - zoomNow) < zoom * 0.002) {
      zoomAnchor = null;
      return;
    }
    const h = rayHit(zoomAnchor.x, zoomAnchor.y);
    if (!h) {
      // 缩小到鼠标已经不在星球上了，就不再跟
      zoomAnchor = null;
      return;
    }
    // 鼠标底下现在是哪个方向，再把记下的那一点转过去
    const want = unTilt(h);
    const cur = mat3Apply(m3, zoomAnchor.p);
    const ang = angleBetween(cur, want);
    if (ang < 1e-5) return;
    Q = qNorm(qMul(qAxisAngle(norm(cross(cur, want)), ang), Q));
    qToMat3(Q, m3);
    updateCamera(0);
  }

  function pick(x, y) {
    if (!world) return null;
    const h = rayHit(x, y);
    if (!h) return null;
    const p = viewToLocal(h);
    const chk = dropCheck(world, p);
    return { p, village: chk.village, ok: chk.ok, why: chk.why };
  }

  /** 星球上的一点（方向 p，离球心 height）画在屏幕上的哪里；在背面或镜头后面返回 null */
  function project(p, height) {
    if (!facing(p, 0.02)) return null;
    const m = mView;
    const X = p[0] * height, Y = p[1] * height, Z = p[2] * height;
    const vx = m[0] * X + m[3] * Y + m[6] * Z + cam.shift[0];
    const vy = m[1] * X + m[4] * Y + m[7] * Z + cam.shift[1];
    const vz = m[2] * X + m[5] * Y + m[8] * Z + cam.shift[2];
    if (vz > -1) return null;
    return [view.cx + (vx / -vz) * view.fpx, view.cy - (vy / -vz) * view.fpx];
  }

  /** 星球表面 p 那里，屏幕上一个像素相当于多长 */
  function unitsPerPixel(p) {
    if (!p) return 0.4;
    const m = mView;
    const depth = -((m[2] * p[0] + m[5] * p[1] + m[8] * p[2]) * R + cam.shift[2]);
    return Math.max(0.01, depth / view.fpx);
  }

  /**
   * 拖拽物正悬在哪。h = null 或 { village, p, itemId, bad }：p 是鼠标指着的那一点，
   * itemId 有值时在它上方画出这件物品；bad = true 表示这里不能投，标记变红并竖起禁止标志。
   */
  function setHover(h) {
    hover = h;
    idleFor = 0;
    const v = h?.itemId && !h.bad ? h.village : -1;
    if (v !== puzzled.village) {
      // 换了一个村：头顶冒个问号。来回晃的时候不要一直冒
      if (v >= 0 && time - puzzled.at > 0.8) {
        pop(world.villages[v].c, '?', 'huh', v);
        puzzled.at = time;
      }
      puzzled.village = v;
    }
  }

  /** 玩家手里拿着物品时打开：各村能投的范围铺成绿色，放不了的地方盖上红圈 */
  function setZones(on) {
    zones = !!on;
  }

  /** 贴着球面的一块圆片或圆环：以村落 v 的中心为圆心，半径从 r0 到 r1（长度单位） */
  function capAt(mesh, v, r0, r1, height, col) {
    const sides = 40;
    const rings = Math.max(1, Math.ceil((r1 - r0) / 10));
    mesh._ensure(sides * rings * 6);
    const pt = (i, k) => {
      const d = polar(v.c, v.e1, v.e2, (i / sides) * TAU, (r0 + ((r1 - r0) * k) / rings) * U);
      return [d[0] * height, d[1] * height, d[2] * height];
    };
    for (let k = 0; k < rings; k++) {
      let a = pt(0, k);
      let b = pt(0, k + 1);
      for (let i = 1; i <= sides; i++) {
        const c = pt(i, k);
        const d = pt(i, k + 1);
        mesh._tri(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], 0, 0, 0, col, true);
        mesh._tri(a[0], a[1], a[2], d[0], d[1], d[2], c[0], c[1], c[2], 0, 0, 0, col, true);
        a = c;
        b = d;
      }
    }
  }

  /**
   * 把物品投到 p：立刻落到地上，居民先围过来看。dropId 是引擎给这次投放的编号。
   * quick = true 表示是拖拽松手，从悬停的高度直接落地；否则从半空落下。
   */
  function dropItem(dropId, itemId, village, p, quick = false) {
    if (!world) return false;
    if (fest?.v.index === village) stopFestival(); // 有新东西掉下来了，节先不过了
    const art = addPending(world, itemId, village, p);
    art.hidden = true;
    plan.set(dropId, art);
    falling.push({ art, itemId, t: 0, dur: quick ? PLOP_TIME : DROP_TIME, from: R + (quick ? CARRY_H : DROP_H) });
    summon(world, art); // 趁它还在往下掉，附近的人先跑过来
    notice(world, 'drop', art.p);
    shipGoal = { p: art.p, until: time + 1.6 };
    idleFor = 0;
    return true;
  }

  /**
   * 居民认定了这件东西是什么：插上解读的小旗，头顶弹出一个标签。
   * index 是它在 state.artifacts 里的位置；label 是标签上的字。
   */
  function reveal(dropId, index, itemId, interp, village, label) {
    if (!world) return;
    let art = plan.get(dropId);
    plan.delete(dropId);
    if (art) {
      // 快进时 sync 可能已经按状态先放过这一件了：以玩家投下的位置为准
      for (const other of world.artifacts.filter((a) => a !== art && !a.pending && a.index === index)) removeArtifact(world, other);
      settleArtifact(world, art, index);
      art.interp = interp;
      if (art.hidden) {
        // 倍速很高时，可能还没落地就认定了
        art.hidden = false;
        falling = falling.filter((f) => f.art !== art);
      }
    } else {
      art = placeArtifact(world, index, itemId, interp, village);
    }
    const tally = world.villages[village]?.readings;
    if (tally) tally[interp]++;
    artDirty = true;
    lastArt = art;
    attractResidents(world, art, 6);
    pop(art.p, label, interp);
    if (!show && !attract) pip?.open(art);
  }

  /** 在星球表面的 p 上方弹出一个小标签，慢慢飘走。给了 village 就冒在那个村的名牌上头：村子在背面、在画面外时也看得见 */
  function pop(p, text, cls = '', village = -1, time = POP_TIME) {
    if (!labelsEl) return;
    const el = document.createElement('div');
    el.className = `vpop ${cls}`;
    el.textContent = text;
    labelsEl.appendChild(el);
    pops.push({ p, el, t: 0, village, time });
  }

  /** 丢掉所有"还没认定"的物品（开新局、回退、调试改状态之后） */
  function clearPending() {
    if (world) for (const art of plan.values()) removeArtifact(world, art);
    falling = falling.filter((f) => !f.art.pending);
    plan.clear();
    artDirty = true;
  }

  /** p 这里能采到什么：{ kind, village, thing } 或 null。见 sim.js 的 gatherProbe */
  function probe(p) {
    return world ? gatherProbe(world, p, GATHER_R) : null;
  }

  /** 把 probe 找到的那样东西采走：一道光把它吸上飞船，过一阵它会长回来 */
  function gather(found) {
    if (!world || !found) return;
    const thing = found.thing;
    thing.gone = true;
    if (found.kind === 'fauna') {
      thing.backAt = world.fauna.time + REGROW;
    } else {
      thing.backAt = world.time + REGROW;
      decoDirty = true;
    }
    beams.push({ p: thing.p, kind: found.kind, thing, t: 0 });
    shipGoal = { p: thing.p, until: time + 1.8 };
    // 在野外采没人知道；在村边采，看见的人各有各的想法
    if (found.village >= 0) {
      notice(world, found.kind, thing.p);
      pop(world.villages[found.village].c, '!', 'huh', found.village);
    }
    idleFor = 0;
  }

  /**
   * 点按施放（没拖到星球上）时演在哪：舞台里看得见的村子里，离正中最近的那个。
   * 镜头正在转向某个村时（刚点了村名）就演在那个村，不然等神迹演起来，原来的地方已经转出画面了。
   * 一个村都看不见时（比如转到了星球另一面）才用画面正中，免得演在背后什么都看不到。
   */
  function miracleSpot() {
    let best = null;
    let bestD = Infinity;
    const heading = focus && activeVillages(world).find((v) => angleBetween(v.c, focus) * R < VILLAGE_RADIUS);
    if (heading) return heading.c;
    const box = view.rect;
    for (const v of activeVillages(world)) {
      const at = project(v.c, R + 4);
      if (!at || (box && (at[0] < box.left || at[0] > box.right || at[1] < box.top || at[1] > box.bottom))) continue;
      const d = Math.hypot(at[0] - view.cx, at[1] - view.cy);
      if (d < bestD) {
        bestD = d;
        best = v.c;
      }
    }
    return best ?? pick(view.cx, view.cy)?.p ?? world.villages[0].c;
  }

  /** 施放神迹：立刻在星球上演出来。p 是演出的中心（没给就落在朝向镜头的最近村子上） */
  function castMiracle(id, name, p = null) {
    const def = MIRACLE_FX[id];
    if (!def || !world) return;
    stopFestival();
    const center = p ?? miracleSpot();
    const e1 = anyPerp(center);
    fxQueue.push({ id, def, name, center, e1, e2: cross(center, e1), t: 0, started: false });
    idleFor = 0;
  }

  /** 观察某个村落：扫描光 */
  function scan(village) {
    const v = world?.villages[village];
    if (!v) return;
    scans.push({ v, t: 0 });
    notice(world, 'scan', v.c);
    shipGoal = { p: v.c, until: time + 1.6 };
  }

  /** 礼物又送给了 village：别的村冲着那边挥拳头，头顶冒出 label（一句嘀咕） */
  function envy(village, label) {
    const lucky = world?.villages[village];
    if (!lucky) return;
    for (const v of activeVillages(world)) {
      if (v === lucky) continue;
      notice(world, 'envy', v.c, lucky.c, `envy${v.index}`);
      pop(v.c, label, 'huh cross', v.index);
    }
  }

  /** 冷落了半天的村终于收到礼物：手舞足蹈，名牌旁冒出 label */
  function ourTurn(village, label) {
    const v = world?.villages[village];
    if (!v) return;
    notice(world, 'turn', v.c);
    pop(v.c, label, 'huh glad', v.index);
  }

  /** 倒计时停了：各村都坐下来歇口气，离镜头最近的那个村冒出 label */
  function relief(label) {
    if (!world) return;
    for (const v of activeVillages(world)) notice(world, 'relief', v.c, v.c, `relief${v.index}`);
    const near = miracleSpot();
    const v = activeVillages(world).find((x) => x.c === near);
    if (v) pop(v.c, label, 'huh glad', v.index);
  }

  /**
   * 村里过节（festival.js）：village 村拿 itemId 办一场 kind 式的节日，名牌旁冒出节日的名字。
   * 纯画面，镜头不动。没有空地、人不够、或者正在演别的，返回 false。
   */
  function festival(village, kind, itemId, label) {
    const v = world?.villages[village];
    if (!v || fest || show || attract || fxQueue.length || wave) return false;
    // 场地挑离画面中间偏下最近的：靠里会被房子挡住，太靠前又跑到数值栏底下
    const hit = rayHit(view.cx, view.cy + (view.rect?.height ?? 600) * 0.1);
    fest = openFestival(world, v, kind, itemId, hit ? viewToLocal(hit) : norm(eyeAt()));
    if (!fest) return false;
    pop(v.c, label, kind, village, FEST_POP);
    return true;
  }

  /** 已经建立的村，离镜头正中近的排在前面 */
  function inFront() {
    if (!world) return [];
    qToMat3(Q, m3);
    const eye = [m3[2], m3[5], m3[8]];
    return activeVillages(world).sort((a, b) => dot(b.c, eye) - dot(a.c, eye)).map((v) => v.index);
  }

  function stopFestival() {
    if (fest) closeFestival(fest);
    fest = null;
  }

  // ───── 给键盘操作用 ─────
  /** 村落 i 里最空的一块能投放的地方；没有就是 null。keep：上次挑好的那块要是还空着，就不换 */
  function spotNear(i, keep = null) {
    if (!world) return null;
    return keep && dropCheck(world, keep).ok ? keep : openSpot(world, i);
  }

  /** 星球表面 p 那里现在在屏幕上哪儿 [x, y]；转在背面时是 null */
  const screenOf = (p) => project(p, R);

  /** 村落 i 附近每种样本各一样；i = -1 是野外，挑离村落 from 近的。见 sim.js 的 samplesNear */
  function samplesAt(i, from = i) {
    return world ? samplesNear(world, i, world.villages[from].c) : [];
  }

  /** 把村落 i 转到面前。村子还没建立返回 false */
  function focusVillage(i) {
    const v = world?.villages[i];
    if (!v || world.era < v.founded) return false;
    focusOn(v.c);
    return true;
  }

  /** 点村名（星球上的名牌、线索板里的名字）：不在面前就转过去；已经在面前了就推近看村里，再点一次退回来 */
  function visitVillage(i) {
    const v = world?.villages[i];
    if (!v || world.era < v.founded) return false;
    qToMat3(Q, m3);
    const facingIt = angleBetween(mat3Apply(m3, v.c), focusDir()) < 0.15;
    if (facingIt) zoom = zoom < VISIT_ZOOM * 0.8 ? VISIT_ZOOM : ZOOM_START;
    focusOn(v.c);
    notice(world, 'hello', v.c); // 他们抬头打个招呼
    return true;
  }

  /** 去看第 index 件礼物（state.artifacts 里的位置）现在怎么样了：转过去，打开地面镜头。已经不在地上了返回 false */
  function watchGift(index) {
    releaseShow();
    const art = peekGift(index);
    if (art) focusOn(art.p);
    return !!art;
  }

  /** 只打开地面镜头对准第 index 件礼物，不转动星球（组合、重新发现的卡片用） */
  function peekGift(index) {
    const art = attract ? null : world?.artifacts.find((a) => a.index === index && !a.pending && !a.hidden);
    if (art) pip?.open(art);
    else pip?.close(); // 已经不在地上了：不要留着上一件的画面
    return art ?? null;
  }

  // ───── 结局演出 ─────
  /** endingId 见 data/endings.js。没走到无线电时代的结局只把镜头推到最大的村子 */
  function finale(endingId) {
    if (!world) return;
    endFinale();
    stopFestival();
    pip?.close();
    for (const pp of pops) pp.el.remove();
    pops = [];
    banner = null;
    fxQueue = []; // 最后几秒放的神迹没救回来：它的天色和动作不要盖住结局
    world.omen = null;
    tint = ONE;
    pulse = null;
    show = createShow(world, endingId, miracleSpot());
    show.pace = show.def?.draw ? 1.8 : 1.1; // 镜头推过去的快慢：失败的演出短，推快一点
    show.hold = true; // 镜头还归演出管；玩家一动手就放开
    show.lean = 0; // 镜头压低到几成
    show.prevZoom = zoom;
    show.omen = showOmen(show);
    zoom = show.def?.zoom ?? FINALE_ZOOM;
    zoomAnchor = null;
    focus = null;
    spinVel = [0, 0];
    // 出事的那一刻玩家可能正拖着星球：这一把不再算数，不然两边抢镜头，看不到是哪个村
    pointers.clear();
    press = null;
    canvas.classList.remove('dragging');
    if (show.omen) world.omen = show.omen;
    artDirty = true;
    if (show.cut.length) decoDirty = true;
    stepShow(0);
    if (calm()) {
      // 不做推镜头的动画，直接就位。失败的演出也不从头演：跳到快演完的时候，留几秒看清他们怎么了
      zoomNow = zoom;
      show.lean = 1;
      for (let left = (show.def?.time ?? 0) - STILL_TIME; left > 0; left -= 0.1) {
        stepShow(0.1);
        stepWorld(world, 0.1);
        for (const r of world.residents) updatePose(r, 0.1);
      }
      aimShow(1);
      updateCamera(0);
      aimShip();
    }
  }

  function endFinale() {
    if (!show) return;
    if (world?.omen === show.omen) world.omen = null;
    if (show.cut.length) decoDirty = true;
    clearShow(world, show);
    tint = ONE;
    pulse = null;
    zoom = show.prevZoom;
    show = null;
    artDirty = true;
    shipFree = false; // 下一帧飞船重新挑一根轴继续绕
  }

  function releaseShow() {
    if (show) show.hold = false;
  }

  const showZoom = () => show.def?.zoom ?? FINALE_ZOOM;
  const showTilt = () => show.def?.tilt ?? FINALE_TILT;
  /** 要看的那一点停在舞台正中往上多少（弧度）：推得越近，同样的角度在屏幕上挪得越多 */
  const showLift = () => (show.def?.draw && showZoom() > 1 ? (0.085 * (view.rect?.height ?? 600) * (view.fit - R)) / (showZoom() * view.fpx * R) : 0.09);

  /** 把最大的村子转到舞台中间偏上一点：卡片在画面下方，天线和飞船在它上面 */
  function aimShow(k) {
    qToMat3(Q, m3);
    const cur = mat3Apply(m3, show.aim);
    const phi = showLift();
    const want = [0, Math.sin(phi), Math.cos(phi)];
    const ang = angleBetween(cur, want);
    if (ang > 2e-3) Q = qNorm(qMul(qAxisAngle(norm(cross(cur, want)), ang * k), Q));
    qToMat3(Q, m3);
  }

  /** 飞船该飞多高：镜头推得近时飞低一点，不然它在画面外面 */
  const shipAlt = () => (show?.def?.draw && showZoom() > 1 ? R + 22 : ORBIT);

  /** 飞船停在村子上方的天上：算出要让它出现在舞台上部，得在村子"屏幕上方"多远的地方 */
  function aimShip() {
    if (!show.hold && show.ship) return;
    const h = view.rect?.height ?? 600;
    const want = h * (show.def?.draw ? 0.4 : 0.34); // 离舞台中心往上多少像素
    const alt = shipAlt();
    const d = (view.fit - R) / showZoom();
    const s = Math.sin(showTilt()), c = Math.cos(showTilt());
    let best = 0.3;
    let bestErr = Infinity;
    for (let psi = 0.02; psi < 1.2; psi += 0.01) {
      // 没俯仰时的位置 (0, y, z) 经过俯仰和平移后画在舞台中心往上多少像素
      const y = alt * Math.sin(psi), z = alt * Math.cos(psi);
      const vy = y * c + z * s - R * s;
      const vz = -y * s + z * c - R * c - d;
      const err = Math.abs((vy / -vz) * view.fpx - want);
      if (vz < -1 && err < bestErr) {
        bestErr = err;
        best = psi;
      }
    }
    qToMat3(Q, m3);
    const v = show.aim;
    const up = tangentToward(v, norm([v[0] + m3[1], v[1] + m3[4], v[2] + m3[7]])); // m3 第二行 = 屏幕上方在星球坐标系里的方向
    show.ship = moveAlong(v, up, Math.max(show.def?.draw ? 0.03 : 0.12, best - showLift()));
  }

  function stepShow(dt) {
    show.t += dt * speed;
    show.lean += ((show.hold ? 1 : 0) - show.lean) * (1 - Math.exp(-dt * show.pace));
    show.def?.step?.(world, show, dt * speed);
    if (show.hold) aimShow(1 - Math.exp(-dt * (show.pace + 0.4)));
    aimShip();
    ship.dir = moveAlong(ship.dir, tangentToward(ship.dir, show.ship), angleBetween(ship.dir, show.ship) * (1 - Math.exp(-dt * 3)));
    if (calm() && dt === 0) ship.dir = show.ship;
  }

  /** 村落名牌。list[i] = { text, tag } 或 null（还没建立） */
  function setLabels(list) {
    if (!labelsEl) return;
    while (labelNodes.length < list.length) {
      const el = document.createElement('div');
      el.className = 'vlabel';
      el.innerHTML = '<span class="vl-name"></span><span class="vl-tag"></span>';
      labelsEl.appendChild(el);
      labelNodes.push({ el, on: false });
    }
    list.forEach((item, i) => {
      const node = labelNodes[i];
      node.on = !!item;
      node.size = null; // 字变了，名牌的大小重新量
      if (!item) return;
      node.el.querySelector('.vl-name').textContent = item.text;
      node.el.querySelector('.vl-tag').textContent = item.tag ?? '';
      node.el.classList.toggle('known', !!item.tag);
    });
  }

  /** 看不见的那一点（在星球背面）朝哪边：返回星球轮廓外侧、朝着它的那个屏幕位置 */
  function rimPoint(p) {
    const m = mView;
    const vx = m[0] * p[0] + m[3] * p[1] + m[6] * p[2];
    const vy = m[1] * p[0] + m[4] * p[1] + m[7] * p[2];
    const len = Math.hypot(vx, vy);
    const [sx, sy, sz] = cam.shift;
    if (len < 1e-4 || sz > -1) return null;
    const cx = view.cx + (sx / -sz) * view.fpx;
    const cy = view.cy - (sy / -sz) * view.fpx;
    const d = Math.hypot(sx, sy, sz);
    const rs = (R * view.fpx) / Math.sqrt(Math.max(1, d * d - R * R));
    const u = uiScale();
    return [cx + (vx / len) * (rs + 16 * u), cy - (vy / len) * (rs + 16 * u) + 10 * u];
  }

  /**
   * 屏幕上的这一点落在哪个村名牌上（没有就是 -1）。名牌本身不接收鼠标事件，
   * 点击、拖动、滚轮仍然都先到星球的画布上，所以在名牌上按住拖动照样能转星球、滚轮照样能缩放。
   */
  function labelAt(x, y) {
    if (arriving > 0) return -1;
    for (let i = 0; i < labelNodes.length; i++) {
      const node = labelNodes[i];
      if (!node.at || !node.box) continue;
      const [w, h] = node.box;
      if (Math.abs(x - node.at[0]) <= w / 2 + 4 && y >= node.at[1] - h - 4 && y <= node.at[1] + 4) return i;
    }
    return -1;
  }

  /** 屏幕上的这一点是不是停在一块"远处"的名牌上（那个村在背面或画面外）：是就返回第几个村，不是 -1。拖着东西找村子时用 */
  function farLabelAt(x, y) {
    const i = labelAt(x, y);
    return i >= 0 && labelNodes[i].el.classList.contains('far') ? i : -1;
  }

  /**
   * 第 i 个名牌现在算不算按钮。canJump 返回 'far' 时，只有停在画面边上的那些算：
   * 采集是连着点的，眼前的名牌就浮在村子上方，点偏一点不该把镜头转走。
   */
  function labelActive(i) {
    const can = canJump ? canJump() : true;
    return can === 'far' ? labelNodes[i].el.classList.contains('far') : !!can;
  }

  /** 鼠标停在哪个名牌上：那个名牌亮起来，鼠标变成手指。不算按钮的时候不亮 */
  function setLabelHover(i) {
    if (i >= 0 && !labelActive(i)) i = -1;
    if (i === labelHover) return;
    labelHover = i;
    canvas.classList.toggle('on-label', i >= 0);
  }

  /** 名牌或标签的矩形（底边中点 x、y，宽高）有没有压在画中画上 */
  function underPip(box, x, y, w, h) {
    return !!box && x + w / 2 > box.left && x - w / 2 < box.right && y > box.top && y - h < box.bottom;
  }

  /** 贴着名牌冒的字放在哪：平时在名牌上头；名牌已经顶到画面上边时改放下头，不然会被顶栏切掉 */
  function abovePlate(plate, t, half) {
    const [x, y] = plate.at;
    const u = uiScale();
    const h = plate.box?.[1] ?? 20 * u;
    const box = view.rect;
    const top = y - h - (3 + t * 5) * u;
    if (!box) return [x, top];
    return [clamp(x, box.left + half, box.right - half), top - 30 * u < box.top ? y + 32 * u : top];
  }

  function updateLabels() {
    const u = uiScale(); // 名牌和气泡放大了几倍：位置和大小都按屏幕像素算，写进样式时再除回去
    const shown = []; // 这一帧要显示的名牌
    labelNodes.forEach((node, i) => {
      const v = world.villages[i];
      node.at = null;
      // 结局演出时天线正好穿过那个村的名牌，先收起来
      let at = null;
      let far = false;
      if (node.on && v && !(show && show.village === v)) {
        // 村名一直显示（作者 2026-12-14 要求，好辨认方向）：看得见的村子名牌贴在村子上方；
        // 转到背面或在画面外的，名牌停在星球边上（或画面边上）它所在的那个方向，颜色淡一些
        at = project(v.c, R + 22);
        if (!at) {
          at = rimPoint(v.c);
          far = true;
        }
      }
      if (!at) {
        node.el.style.opacity = '0';
        node.el.classList.remove('pick');
        return;
      }
      const box = view.rect;
      if (box) {
        const x = clamp(at[0], box.left + 44 * u, box.right - 44 * u);
        const y = clamp(at[1], box.top + 30 * u, box.bottom - 44 * u);
        if (Math.hypot(x - at[0], y - at[1]) > 36 * u) far = true;
        at = [x, y];
      }
      if (!node.size && node.el.offsetWidth) node.size = [node.el.offsetWidth, node.el.offsetHeight];
      const w = (node.size?.[0] ?? 80) * u;
      const h = (node.size?.[1] ?? 20) * u;
      node.box = [w, h];
      shown.push({ node, i, x: at[0], y: at[1], far, w, h });
    });

    // 两个名牌叠在一起时错开一个名牌高度：看得见的村子先占位置，淡的和编号靠后的让开。
    // 判定点没点中（labelAt）用的是挪过之后的 node.at，所以点哪个就是哪个
    shown.sort((a, b) => a.far - b.far || a.i - b.i);
    const placed = [];
    // 引导的气泡也占一块地方：开局那几步它正好压在画面底边的村名上
    const tip = coachEl?.classList.contains('on') && coachEl.getBoundingClientRect();
    if (tip?.width) placed.push({ x: tip.left + tip.width / 2, y: tip.bottom, w: tip.width, h: tip.height });
    const clash = (l, y) => placed.find((o) => Math.abs(o.x - l.x) < (o.w + l.w) / 2 && y - l.h < o.y && o.y - o.h < y);
    const top = view.rect ? view.rect.top + 24 * u : 0;
    for (const l of shown) {
      let hit = clash(l, l.y);
      if (hit) {
        const up = l.y <= hit.y + 1;
        let y = l.y;
        for (let k = 0; k < placed.length && hit; k++) {
          y = up ? hit.y - hit.h - 2 * u : hit.y + l.h + 2 * u;
          hit = clash(l, y);
        }
        if (y < top) {
          // 顶到头了，改成往下错
          y = l.y;
          hit = clash(l, y);
          for (let k = 0; k < placed.length && hit; k++) {
            y = hit.y + l.h + 2 * u;
            hit = clash(l, y);
          }
        }
        l.y = y;
      }
      placed.push(l);
    }

    const pipBox = pip?.rect();
    for (const { node, i, x, y, far, w, h } of shown) {
      const covered = underPip(pipBox, x, y, w, h);
      node.at = covered ? null : [x, y];
      node.el.style.opacity = covered ? '0' : far ? '0.6' : '1';
      node.el.classList.toggle('far', far);
      node.el.classList.toggle('pick', i === labelHover);
      node.el.style.transform = `translate(${Math.round(x) / u}px, ${Math.round(y) / u}px) translate(-50%, -100%)`;
      node.el.classList.toggle('hover', hover?.village === i);
    }
    // 每帧重算一次：星球在转，名牌会从不动的鼠标底下移开（或移过来）
    setLabelHover(mouseAt && !pointers.size ? labelAt(mouseAt[0], mouseAt[1]) : -1);
    const laid = []; // 这一帧已经摆好的气泡：后来的撞上了就往上叠一层（窄窗口里两个村挨着，"又是他们？"和"轮到我们了！"会同时冒）
    for (const pp of pops) {
      const plate = labelNodes[pp.village];
      pp.half ??= Math.max(58, pp.el.offsetWidth / 2 + 6); // 字有多宽：长名字（节日）也不伸到面板底下
      const at = plate ? plate.at && abovePlate(plate, pp.t, pp.half * u) : project(pp.p, R + 9 + pp.t * 4);
      if (!at || underPip(pipBox, at[0], at[1], 60 * u, 26 * u)) {
        pp.el.style.opacity = '0';
        continue;
      }
      pp.wide ??= pp.el.offsetWidth / 2;
      let y = at[1];
      const step = POP_STEP * u;
      for (const o of laid) if (Math.abs(o.x - at[0]) < (o.wide + pp.wide) * u && Math.abs(o.y - y) < step) y = o.y - step;
      laid.push({ x: at[0], y, wide: pp.wide });
      pp.el.style.opacity = String(Math.min(1, (1 - pp.t / pp.time) * 3));
      const k = 0.7 + Math.min(1, pp.t * 7) * 0.3;
      pp.el.style.transform = `translate(${Math.round(at[0]) / u}px, ${Math.round(y) / u}px) translate(-50%, -100%) scale(${k.toFixed(2)})`;
    }
  }

  /** 投放时要把落点转到哪里：远看时放在画面中间偏上，拉近后放在正中 */
  function focusDir() {
    const k = 1 - cam.tilt / TILT_MAX;
    return norm([0, 0.34 * k, 1]);
  }

  /** 主页面的镜头：在一个村子上空慢慢横移，看够了就升高一点，飘到下一个村 */
  function stepTour(dt) {
    const vs = activeVillages(world);
    if (!tour) {
      tour = { n: 0, t: 0 };
      Q = qNorm(Q);
      const p = vs[0].c;
      const ang = angleBetween(p, focusDir());
      Q = ang > 1e-4 ? qAxisAngle(norm(cross(p, focusDir())), ang) : [0, 0, 0, 1];
    }
    tour.t += dt;
    if (tour.t > TOUR_STAY && vs.length > 1) tour = { n: (tour.n + 1) % vs.length, t: 0 };
    const cur = mat3Apply(qToMat3(Q, m3), vs[tour.n % vs.length].c);
    const f = focusDir();
    const pan = 0.1 - 0.2 * Math.min(1, tour.t / TOUR_STAY); // 在那儿停留的时候慢慢横移
    const want = norm([f[0] * Math.cos(pan) + f[2] * Math.sin(pan), f[1], f[2] * Math.cos(pan) - f[0] * Math.sin(pan)]);
    const ang = angleBetween(cur, want);
    if (ang > 1e-4) Q = qMul(qAxisAngle(norm(cross(cur, want)), Math.min(ang * (1 - Math.exp(-dt * 0.8)), 0.42 * dt)), Q);
    zoom = ang > 0.4 ? TOUR_ZOOM * 0.68 : TOUR_ZOOM;
  }

  /**
   * 镜头：默认正对球心；拉近时不是简单地靠近，而是围着"正对镜头的那块地面"压低视角，
   * 这样拉近后是斜着看居民，而不是只看到头顶。
   */
  function updateCamera(dt) {
    if (arriving > 0) arriving -= dt;
    // 入场时慢慢飞近；结局演出推镜头更慢
    zoomNow += (zoom - zoomNow) * (1 - Math.exp(-dt * (arriving > 0 ? 2.6 : show?.hold ? show.pace : attract ? 0.9 : 9)));
    const d = (view.fit - R) / zoomNow; // 镜头到焦点地面的距离
    const u = clamp((zoomNow - 1.35) / (5.2 - 1.35), 0, 1); // 稍一拉近就开始斜着看：正上方看下去只有屋顶
    let tilt = u * u * (3 - 2 * u) * TILT_MAX;
    if (show) tilt += (showTilt() - tilt) * show.lean;
    const s = Math.sin(tilt);
    const c = Math.cos(tilt);
    // 俯仰后的旋转矩阵：Rx(-tilt) × 世界朝向
    for (let col = 0; col < 3; col++) {
      const x = m3[col * 3], y = m3[col * 3 + 1], z = m3[col * 3 + 2];
      mView[col * 3] = x;
      mView[col * 3 + 1] = y * c + z * s;
      mView[col * 3 + 2] = -y * s + z * c;
    }
    // 镜头在"未俯仰"坐标系里的位置，用来判断哪些东西朝着镜头
    const py = -d * s;
    const pz = R + d * c;
    const len = Math.hypot(py, pz);
    cam = { d, tilt, cy: py / len, cz: pz / len, horizon: R / len, len, shift: [0, -R * s, -R * c - d] };
    view.pxPerUnit = view.fpx / d;
  }

  /** 舞台上的大字。cls：'era' = 新时代的名字（靠上，line 是底下那句小字），'small' = 神迹的名字（小一号、靠上），'' = 正中 */
  function setYear(text, alpha = 1, cls = '', line = '') {
    if (!yearEl) return;
    const key = text ? `${cls}|${text}` : '';
    if (key !== yearShown) {
      yearShown = key;
      yearEl.classList.toggle('small', cls === 'small');
      yearEl.classList.toggle('era', cls === 'era');
      yearEl.textContent = text ?? '';
      if (line) {
        const sub = document.createElement('small');
        sub.textContent = line;
        yearEl.append(sub);
      }
    }
    yearEl.style.opacity = text ? alpha.toFixed(2) : '0';
  }

  // ───── 星球本体：地面、山和花草（terrain.js） ─────
  function buildPlanetMesh() {
    if (!renderer) return;
    const rng = makeRng(`${world.seed}/scenery`);
    planetMesh = planetMesh ?? new Mesh(260000);
    planetMesh.reset();
    buildSurface(planetMesh, world); // 细分球本来就是按块排的，每块一样多
    planetCells = cellTable(planetMesh, Int32Array.from({ length: CELLS + 1 }, (_, i) => (planetMesh.n / CELLS) * i));
    buildPeaks(planetMesh, world, rng);
    const flora = plantFlora(world, world.plots, rng);
    const third = Math.floor(flora.length / 3);
    floraMesh = bakeFlora(floraMesh, flora.slice(0, third));
    floraNearMesh = bakeFlora(floraNearMesh, flora.slice(third));
    uploadPlanet();
  }

  function bakeFlora(mesh, list) {
    mesh = mesh ?? new Mesh(120000);
    mesh.reset();
    const marks = cellMarks(mesh);
    for (const [cell, f] of byCell(list)) {
      marks.enter(cell);
      buildFlora(mesh, f);
    }
    mesh.cells = cellTable(mesh, marks.done()[0]);
    return mesh;
  }

  /** 开局和显卡上下文恢复时整块上传 */
  function uploadPlanet() {
    renderer.upload(buffers.planet, planetMesh);
    renderer.upload(buffers.flora, floraMesh);
    renderer.upload(buffers.floraNear, floraNearMesh);
    buffers.planet.cells = planetCells;
    buffers.flora.cells = floraMesh.cells;
    buffers.floraNear.cells = floraNearMesh.cells;
  }

  // ───── 坐标系辅助 ─────
  const frameAt = (mesh, p, fwd, height, scale) => {
    const right = cross(p, fwd);
    mesh.setFrame(right, p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);
  };
  /** 这个方向上的东西现在朝着镜头吗（margin 越大越宽松，给高的建筑留余量） */
  const facing = (p, margin) => {
    const y = m3[1] * p[0] + m3[4] * p[1] + m3[7] * p[2];
    const z = m3[2] * p[0] + m3[5] * p[1] + m3[8] * p[2];
    return y * cam.cy + z * cam.cz > cam.horizon - margin;
  };
  /** 这个方向上的东西会不会出现在画面里。pad：往外留多少余量（长度单位），东西越高大留得越多 */
  const inView = (p, pad) => {
    const m = mView;
    const X = p[0] * R, Y = p[1] * R, Z = p[2] * R;
    const vz = m[2] * X + m[5] * Y + m[8] * Z + cam.shift[2];
    if (vz > -1) return vz < pad;
    const k = view.fpx / -vz;
    const x = view.cx + (m[0] * X + m[3] * Y + m[6] * Z + cam.shift[0]) * k;
    const y = view.cy - (m[1] * X + m[4] * Y + m[7] * Z + cam.shift[1]) * k;
    return x > -pad * k && x < view.w + pad * k && y > -pad * k && y < view.h + pad * k;
  };

  /**
   * 树、灌木、石头单独烤成一个网格，脚下的影子是另一个。每样东西记下自己占的那两段顶点：被采走时只把那两段写成全 0
   * （三个顶点重合的三角形画不出来），长回来再写回去。整块重建上传有十几兆，会卡一下。
   */
  function buildDecoMesh() {
    decoDirty = false;
    decoParts = [];
    if (!renderer) return;
    decoMesh = decoMesh ?? new Mesh(400000);
    shadeMesh = shadeMesh ?? new Mesh(90000);
    decoMesh.reset();
    shadeMesh.reset();
    castDecoMesh.reset();
    const marks = cellMarks(decoMesh, shadeMesh, castDecoMesh);
    for (const [cell, d] of byCell(world.deco)) {
      marks.enter(cell);
      const at = decoMesh.n;
      const foot = shadeMesh.n;
      frameAt(decoMesh, d.p, anyPerp(d.p), R, 1);
      buildDeco(decoMesh, d);
      const w = DECO_FOOT[d.kind] * d.s;
      softPatch(shadeMesh, d.p, [[w * 0.55, 0.3], [w * 1.25, 0]], DECO_SHADE, 0.09, 8);
      const cast = castDecoMesh.n;
      castBlob(castDecoMesh, decoMesh, at, decoMesh.n - at, d.p);
      decoParts.push({ d, at: [at, decoMesh.n - at], foot: [foot, shadeMesh.n - foot], cast: [cast, castDecoMesh.n - cast], shown: true });
    }
    const [a, b, c] = marks.done();
    buffers.deco.cells = cellTable(decoMesh, a);
    buffers.shade.cells = cellTable(shadeMesh, b);
    buffers.castDeco.cells = cellTable(castDecoMesh, c, true);
    uploadDeco();
  }

  /** 整块上传，再把已经被采走的抹掉（开局和显卡上下文恢复时） */
  function uploadDeco() {
    renderer.upload(buffers.deco, decoMesh);
    renderer.upload(buffers.shade, shadeMesh);
    renderer.upload(buffers.castDeco, castDecoMesh);
    for (const part of decoParts) part.shown = true;
    refreshDeco();
  }

  function refreshDeco() {
    decoDirty = false;
    for (const part of decoParts) {
      const visible = !part.d.gone;
      if (visible === part.shown) continue;
      part.shown = visible;
      for (const [buffer, mesh, [start, count]] of [[buffers.deco, decoMesh, part.at], [buffers.shade, shadeMesh, part.foot], [buffers.castDeco, castDecoMesh, part.cast]]) {
        renderer.patch(buffer, visible ? mesh.data.subarray(start * WORDS, (start + count) * WORDS) : new Float32Array(count * WORDS), start);
      }
    }
  }

  /** 不常变的东西（建好的建筑）烤成一个静态网格 */
  function rebuildFixed() {
    fixedMesh.reset();
    castMesh.reset();
    for (const plot of world.plots) {
      if (!plot.type || plot.pop < 1) continue;
      const at = fixedMesh.n;
      frameAt(fixedMesh, plot.p, plot.fwd, R, 1);
      buildBuilding(fixedMesh, plot.type, plot.v, world.era);
      if (plot.type !== 'field') castHull(castMesh, fixedMesh, at, fixedMesh.n - at, plot.p, plot.fwd);
    }
    renderer.upload(buffers.fixed, fixedMesh);
    renderer.upload(buffers.castFixed, castMesh);
    groundMesh.reset();
    buildGround(groundMesh, world);
    renderer.upload(buffers.ground, groundMesh);
    fixedDirty = false;
  }

  /** 落地的文物单独烤一个网格：物品落地、被认定时只重烤这一小块，不用把所有建筑重烤一遍 */
  function rebuildArt() {
    artMesh.reset();
    castMesh.reset();
    for (const a of world.artifacts) {
      if (a.hidden) continue;
      const at = artMesh.n;
      const fwd = tangentToward(a.p, a.village.c);
      frameAt(artMesh, a.p, fwd, R, 1);
      buildArtifact(artMesh, a);
      castHull(castMesh, artMesh, at, artMesh.n - at, a.p, fwd);
    }
    // 村子的风气（culture.js）。新长出来的东西冒一团土，看得见是刚立起来的
    const seen = new Set();
    for (const v of activeVillages(world)) {
      // 演结局时天线立在最大那个村的第一个空当上（finale.js），那一处让开
      v.props = [...campSpots(world, v), ...cultureSpots(world, v)].filter((spot) => !(show?.def && show.village === v && spot.where === 'core' && spot.i === 0));
      buildCulture(artMesh, v, v.props, (spot, from) => {
        if (spot.where !== 'roof') castHull(castMesh, artMesh, from, artMesh.n - from, spot.p, tangentToward(spot.p, v.c));
      });
      for (const spot of v.props) {
        seen.add(spot.key);
        if (world.propsSeen && !world.propsSeen.has(spot.key)) puffs.push({ p: spot.p, t: 0 });
      }
    }
    world.propsSeen = seen;
    renderer.upload(buffers.art, artMesh);
    renderer.upload(buffers.castArt, castMesh);
    artDirty = false;
  }

  /** 每帧都在变的东西：居民、火焰、风车、飞船、下落的物品 */
  /**
   * 居民、动物、船、建筑上会动的零件：顶点最多的一块。只建画面里看得见的。
   * 拉远时一个人只有几个像素高，每秒重建 30 次就够了；镜头转动用的是矩阵，不受影响。返回这一帧有没有重建
   */
  function buildCrowd() {
    const figPx = 3.1 * view.pxPerUnit; // 一个大人在屏幕上大约多少像素高
    const lod = figPx > 42 ? 2 : figPx > 10.5 ? 1 : 0; // 开局的镜头（ZOOM_START）刚好落在最省的那一档
    if (lod < 2 && lod === crowdLod && time - crowdAt < 0.031 && time >= crowdAt) return false;
    crowdAt = time;
    crowdLod = lod;
    crowdMesh.reset();
    crowdAlpha.reset();

    // 建筑：正在"弹出来"的、以及带动态部件的
    for (const plot of world.plots) {
      if (!plot.type || !facing(plot.p, 0.35) || !inView(plot.p, 26)) continue;
      if (plot.pop < 1) {
        const k = plot.pop < 0.7 ? (plot.pop / 0.7) * 1.12 : 1.12 - ((plot.pop - 0.7) / 0.3) * 0.12;
        frameAt(crowdMesh, plot.p, plot.fwd, R, Math.max(0.01, k));
        buildBuilding(crowdMesh, plot.type, plot.v, world.era);
        continue;
      }
      if (wave && angleBetween(plot.p, wave.p) > wave.front - 0.12) continue; // 光波还没扫到，房子还没长起来
      frameAt(crowdMesh, plot.p, plot.fwd, R, 1);
      buildingFx(crowdMesh, plot.type, time);
      const smoke = SMOKE_AT[plot.type];
      if (smoke) {
        frameAt(crowdAlpha, plot.p, plot.fwd, R, 1);
        crowdAlpha.translate(smoke[0], smoke[1], smoke[2]);
        buildSmoke(crowdAlpha, time, plot.v);
      }
    }

    // 神物的光晕
    for (const a of world.artifacts) {
      if (a.hidden || a.interp !== 'relic' || !facing(a.p, 0.1) || !inView(a.p, 9)) continue;
      frameAt(crowdAlpha, a.p, anyPerp(a.p), R + 2.2, 1);
      crowdAlpha.ball(3.6 + Math.sin(time * 2) * 0.3, C('#ffd166', 0.16), 1, true);
    }

    // 居民
    for (const r of world.residents) {
      if (!r.pose || !facing(r.p, 0.08) || !inView(r.p, 9)) continue;
      const right = cross(r.p, r.h);
      const T = [r.p[0] * R, r.p[1] * R, r.p[2] * R];
      const size = r.size * (r.shape?.size ?? 1);
      crowdMesh.setFrame(right, r.p, r.h, T, size);
      drawResident(crowdMesh, r, lookFor(r, world.era), lod);
      crowdAlpha.setFrame(right, r.p, r.h, [T[0] * 1.0006, T[1] * 1.0006, T[2] * 1.0006], size);
      crowdAlpha.disc(1.2 * (r.shape?.wide ?? 1), 8, SHADOW, true);
    }

    // 动物
    drawFauna(crowdMesh, crowdAlpha, world, { facing, inView, time, lod });
    drawTraffic(crowdMesh, crowdAlpha, world, { facing, time, era: world.era });
    return true;
  }

  /** 镜头在星球坐标系里的位置 */
  const eyeAt = () => [0, 1, 2].map((k) => -(mView[k * 3] * cam.shift[0] + mView[k * 3 + 1] * cam.shift[1] + mView[k * 3 + 2] * cam.shift[2]));

  /** 每帧都要跟手的东西：拖拽提示、飞船、下落的物品、神迹、云 */
  function buildDynamic() {
    dynMesh.reset();
    alphaMesh.reset();

    // 手里拿着物品：能投的范围铺一层绿，放不了的地方（建筑、树、石头、已有的文物）盖上红圈
    if (zones) {
      // 草地本身就是绿的，所以用偏亮的薄荷色，再加一圈亮边
      const green = C('#c9ffd9', 0.42);
      const rim = C('#f2fff5', 0.95);
      const red = C('#ff4d42', 0.62);
      for (const v of activeVillages(world)) {
        if (!facing(v.c, 0.6)) continue;
        capAt(alphaMesh, v, 0, DROP_ZONE, R + 0.45, green);
        capAt(alphaMesh, v, DROP_ZONE, DROP_ZONE + 1.6, R + 0.5, rim);
        for (const blk of dropBlocks(world, v)) {
          if (!facing(blk.p, 0.1)) continue;
          frameAt(alphaMesh, blk.p, anyPerp(blk.p), R + 0.8, 1);
          alphaMesh.disc(blk.r, 14, red, true);
        }
      }
    }

    // 拖拽物悬停的地方：观察、采集时村落外一圈转动的光点；物品悬在鼠标指着的那一点上方
    if (hover) {
      const v = world.villages[hover.village];
      if (v && !zones) {
        const col = C('#ffd166', 0.75);
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU + time * 0.5;
          const dir = [v.e1[0] * Math.cos(a) + v.e2[0] * Math.sin(a), v.e1[1] * Math.cos(a) + v.e2[1] * Math.sin(a), v.e1[2] * Math.cos(a) + v.e2[2] * Math.sin(a)];
          const q = moveAlong(v.c, dir, (VILLAGE_RADIUS + 7) * U);
          if (!facing(q, 0.05)) continue;
          frameAt(alphaMesh, q, anyPerp(q), R + 0.5, 1);
          alphaMesh.disc(1.3, 6, col, true);
        }
      }
      if (hover.p && facing(hover.p, 0.1)) {
        const fwd = anyPerp(hover.p);
        const bad = !!hover.bad;
        const hue = bad ? '#ff4d42' : '#ffd166';
        frameAt(alphaMesh, hover.p, fwd, R + 1.1, 1);
        alphaMesh.disc(bad ? 3.8 : 2.6, 14, C(hue, bad ? 0.7 : 0.5), true);
        if (hover.itemId) {
          alphaMesh.cyl(0.3, 0.3, CARRY_H, 6, C(hue, 0.35), true);
          frameAt(dynMesh, hover.p, fwd, R + CARRY_H + Math.sin(time * 4) * 0.6, 1.25);
          dynMesh.rotY(time * 2);
          buildItem(dynMesh, hover.itemId);
        }
        if (bad) {
          // 禁止标志：一个带斜杠的红圈，始终正对镜头，竖在物品上方
          const h = R + (hover.itemId ? CARRY_H + 7.5 : 6);
          const right = [m3[0], m3[3], m3[6]];
          const up = [m3[1], m3[4], m3[7]];
          const toCam = [m3[2], m3[5], m3[8]];
          alphaMesh.setFrame(right, toCam, up, [hover.p[0] * h, hover.p[1] * h, hover.p[2] * h], 1);
          const rr = 3.1;
          alphaMesh.disc(rr + 0.5, 20, C('#ffffff', 0.92), true);
          const redSolid = C('#e8362b', 1);
          for (let i = 0; i < 20; i++) {
            const a0 = (i / 20) * TAU;
            const a1 = ((i + 1) / 20) * TAU;
            alphaMesh.beam(Math.cos(a0) * rr, 0.2, Math.sin(a0) * rr, Math.cos(a1) * rr, 0.2, Math.sin(a1) * rr, 0.95, redSolid, true);
          }
          alphaMesh.beam(-rr * 0.68, 0.2, rr * 0.68, rr * 0.68, 0.2, -rr * 0.68, 0.95, redSolid, true);
        }
      }
    }

    // 已经投下、居民还没认定的物品：脚下一圈光，表示"他们还在琢磨"
    for (const art of plan.values()) {
      if (art.hidden || !facing(art.p, 0.1)) continue;
      frameAt(alphaMesh, art.p, anyPerp(art.p), R + 0.3, 1);
      alphaMesh.disc(3 + Math.sin(time * 3) * 0.3, 12, C('#ffd166', 0.34 + Math.sin(time * 3) * 0.1), true);
    }

    // 云和它们落在地上的影子
    const eye = eyeAt(); // 云的软边要按镜头的位置算
    if (cloudFade > 0.02) {
      drawClouds(alphaMesh, clouds, time, cloudFade, facing, eye);
    }

    // 神迹和观察的演出
    const fx = fxQueue[0];
    if (fx?.started || scans.length) {
      const ctx = {
        dyn: dynMesh, alpha: alphaMesh, facing, time, world, center: fx?.center, e1: fx?.e1, e2: fx?.e2,
        right: [mView[0], mView[3], mView[6]], up: [mView[1], mView[4], mView[7]], eye, px: unitsPerPixel(fx?.center),
      };
      if (fx?.started) fx.def.draw?.(ctx, Math.min(1, fx.t / fx.def.time));
      for (const s of scans) drawScan(ctx, s.v, s.t / 1.3);
    }

    // 下落中的物品
    for (const f of falling) {
      const p = Math.min(1, f.t / f.dur);
      const height = f.from - (f.from - R) * p * p;
      const fwd = anyPerp(f.art.p);
      frameAt(dynMesh, f.art.p, fwd, height, 1);
      dynMesh.rotY(f.t * 1.5);
      buildItem(dynMesh, f.itemId);
    }

    // 采集：一道光从飞船照下来，把东西吸上去
    for (const b of beams) {
      if (!facing(b.p, 0.3)) continue;
      const k = Math.min(1, b.t / GATHER_TIME);
      const fwd = anyPerp(b.p);
      frameAt(alphaMesh, b.p, fwd, R, 1);
      alphaMesh.cyl(2.4, 4.6, ORBIT - R - 4, 10, C('#9be8ff', 0.3 * Math.sin(k * Math.PI)), true);
      alphaMesh.disc(4 + k * 2, 14, C('#9be8ff', 0.35 * (1 - k)), true);
      const rise = k * k * (ORBIT - R - 8);
      if (b.kind === 'fauna') {
        frameAt(dynMesh, b.p, fwd, R + 1.5 + rise, 1 - k * 0.6);
        dynMesh.rotY(b.t * 6);
        dynMesh.ball(1.5, C('#f0b27a'), 0);
        dynMesh.at(1.1, 0.6, 0, () => dynMesh.ball(0.8, C('#d99561'), 0));
      } else {
        frameAt(dynMesh, b.p, fwd, R + rise, 1 - k * 0.7);
        dynMesh.rotY(b.t * 5);
        buildDeco(dynMesh, b.thing);
      }
    }

    // 落地的尘土
    for (const pf of puffs) {
      const k = pf.t / 0.8;
      frameAt(alphaMesh, pf.p, anyPerp(pf.p), R, 1);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        alphaMesh.at(Math.cos(a) * (1.5 + k * 4), 0.6 + k * 1.2, Math.sin(a) * (1.5 + k * 4), () =>
          alphaMesh.ball(0.9 + k * 1.3, C('#fff4dc', (1 - k) * 0.6), 0, true)
        );
      }
    }

    if (fest) {
      if (facing(fest.v.c, 0.45)) {
        const big = 1 + 0.6 * clamp((7 - view.pxPerUnit) / 3.5, 0, 1); // 镜头拉远时主角画大一点，从远处也认得出在过什么节
        drawFestival({ dyn: dynMesh, alpha: alphaMesh, time: world.time, dt: festDt, big }, fest);
      }
      festDt = 0;
    }

    // 飞船。镜头拉近之后不画：它会正好悬在投放 / 采集的目标上方，把目标挡住（结局演出时一定画）
    const sfwd = tangentToward(ship.dir, cross(ship.axis, ship.dir));
    if (cam.d > 260 || show) {
      frameAt(dynMesh, ship.dir, sfwd, ship.alt + Math.sin(time * 2) * 0.6, 1.05 + 0.45 * clamp((ship.alt - R - 22) / 18, 0, 1));
      buildShip(dynMesh, time);
    }

    if (show) {
      drawShow({
        dyn: dynMesh, alpha: alphaMesh, world, time, shipAlt: ship.alt, tint, still: calm(), screenRight: [m3[0], m3[3], m3[6]],
        right: [mView[0], mView[3], mView[6]], up: [mView[1], mView[4], mView[7]], out: [mView[2], mView[5], mView[8]], // 屏幕右、上、朝外在星球坐标系里的方向
      }, show);
    }
  }

  // ───── 每帧更新 ─────
  function update(dt) {
    time += dt;
    idleFor += dt;
    const sdt = dt * speed; // 游戏时间走了多少（暂停时是 0）

    // 飞船：跟着拖拽物走，或者飞到刚投放 / 观察 / 采集的地方上空；没事的时候绕着星球转
    const goal = hover?.p ?? (shipGoal && time < shipGoal.until ? shipGoal.p : null);
    if (show) {
      // 结局演出时飞船停在最大的村子上方（见 stepShow）
    } else if (goal) {
      shipFree = false;
      const ang = angleBetween(ship.dir, goal);
      if (ang > 1e-3) ship.dir = moveAlong(ship.dir, tangentToward(ship.dir, goal), ang * (1 - Math.exp(-dt * 5)));
    } else {
      if (!shipFree) {
        shipFree = true;
        ship.axis = anyPerp(ship.dir);
      }
      ship.dir = moveAlong(ship.dir, norm(cross(ship.axis, ship.dir)), dt * 0.07);
    }

    // 神迹：一个一个演。开始的那一刻让居民（和猛兽）做出反应
    const fx = fxQueue[0];
    if (fx) {
      if (!fx.started) {
        fx.started = true;
        const o = fx.def.omen;
        if (o) {
          world.omen = {
            act: o.act, share: o.share, until: world.time + fx.def.time * 0.9,
            p: o.range ? fx.center : null, cos: o.range ? Math.cos(o.range * U) : 0,
          };
          fx.omen = world.omen;
        }
        if (fx.id === 'beasts') scareProwlers(world);
      }
      fx.t += sdt * (fxQueue.length > 1 ? 1.8 : 1); // 后面还排着别的神迹：这一个演快一点
      const k = Math.min(1, fx.t / fx.def.time);
      const o = fx.def.omen;
      if (o?.then && k > o.at && fx.omen === world.omen) world.omen.act = o.then; // 演到一半换个动作
      tint = fx.def.tint?.(k) ?? ONE;
      pulse = { color: fx.def.color, k: fx.def.glow?.(k) ?? 0 };
      if (fx.t >= fx.def.time) {
        fxQueue.shift();
        tint = ONE;
        pulse = null;
      }
    }
    // 失败的演出：天色跟着变
    if (show?.def?.tint && !fxQueue.length) {
      tint = show.def.tint(show.t);
      if (show.def.sky) pulse = { color: show.def.sky[0], k: show.def.sky[1] * Math.min(1, show.t / 3) };
    }
    // 舞台上的大字：神迹的名字优先，其次是新时代的名字
    if (banner) {
      banner.t += dt;
      if (banner.t > (banner.time ?? BANNER_TIME)) banner = null;
    }
    const showing = fxQueue[0]?.started ? fxQueue[0] : null;
    if (showing) setYear(showing.name, Math.min(1, Math.sin(Math.min(1, showing.t / showing.def.time) * Math.PI) * 3), 'small');
    else if (banner) setYear(banner.text, Math.min(1, Math.sin((banner.t / (banner.time ?? BANNER_TIME)) * Math.PI) * 3), banner.cls, banner.line);
    else setYear(null);

    if (wave) stepWave(sdt);
    if (hover?.itemId && !hover.bad && hover.village >= 0) notice(world, 'carry', hover.p);
    for (const b of beams) b.t += sdt;
    beams = beams.filter((b) => b.t < GATHER_TIME);
    for (const pp of pops) pp.t += dt;
    pops = pops.filter((pp) => {
      if (pp.t < pp.time) return true;
      pp.el.remove();
      return false;
    });
    regrowClock += sdt;
    if (regrowClock > 1) {
      regrowClock = 0;
      if (regrowDeco(world)) decoDirty = true;
    }
    for (const s of scans) s.t += sdt;
    scans = scans.filter((s) => s.t < 1.3);
    pip?.update(world);
    // 被赶走的猛兽到时间就回来（不用等换时代）。只管叫回来：赶走由神迹演出开始时做，别抢在它前面
    dreadClock += dt;
    if (dreadClock > 0.4) {
      dreadClock = 0;
      updateDread();
    }
    beastClock += dt;
    if (beastClock > 1) {
      beastClock = 0;
      if (world.fauna?.prowlersAway && gameState && gameState.tick >= gameState.beastsUntil) setProwlers(world, true);
    }

    ship.alt += (shipAlt() - ship.alt) * (1 - Math.exp(-dt * 1.8));

    stepSteer(dt);
    // 世界朝向：镜头对准落点 / 松手后的惯性 / 闲置时慢慢自转
    if (focus) {
      const cur = mat3Apply(qToMat3(Q, m3), focus);
      const want = focusDir();
      const ang = angleBetween(cur, want);
      if (ang > 2e-3) Q = qMul(qAxisAngle(norm(cross(cur, want)), ang * (1 - Math.exp(-dt * 5))), Q);
    } else if (!pointers.size && !show?.hold) {
      if (Math.abs(spinVel[0]) + Math.abs(spinVel[1]) > 1e-4) {
        Q = qMul(qAxisAngle([1, 0, 0], spinVel[0] * dt), qMul(qAxisAngle([0, 1, 0], spinVel[1] * dt), Q));
        const decay = Math.exp(-dt * SPIN_DECAY);
        spinVel = [spinVel[0] * decay, spinVel[1] * decay];
      }
      if (attract) {
        // 玩家刚拖过它的话，先等一会儿再接着巡视
        if (!calm() || !tour) { if (idleFor > 5 || !tour) stepTour(calm() ? 0 : dt); }
      } else if (idleFor > 6 && zoom < 1.25 && !zones && !hover && !calm()) Q = qMul(qAxisAngle([0, 1, 0], 0.03 * dt), Q); // 没人动它、也没拉近时，慢慢自转。手里拿着东西时不转：鼠标没动，落点却跑了
    }
    Q = qNorm(Q);
    qToMat3(Q, m3);
    if (show) stepShow(dt);

    updateCamera(dt);
    holdZoomAnchor();
    const cloudWant = clamp(1 - (zoomNow - 1.6) / 1.4, 0, 1) * (zones || hover ? 0.25 : 1) * (show ? 0 : 1);
    cloudFade += (cloudWant - cloudFade) * (1 - Math.exp(-dt * 5)); // 按时间算，不按画了几帧算：屏幕刷新率不同，淡出要一样快

    for (const f of falling) {
      f.t += sdt;
      if (f.t >= f.dur && !f.landed) {
        f.landed = true;
        f.art.hidden = false;
        artDirty = true;
        puffs.push({ p: f.art.p, t: 0 });
      }
    }
    falling = falling.filter((f) => !f.landed);
    for (const p of puffs) p.t += sdt;
    puffs = puffs.filter((p) => p.t < 0.8);

    if (fest) {
      festDt += sdt;
      if (!stepFestival(fest, sdt)) stopFestival();
    }
    if (sdt > 0) {
      if (stepWorld(world, sdt)) fixedDirty = artDirty = true;
      stepFauna(world, sdt);
      for (const r of world.residents) updatePose(r, sdt);
    } else {
      // 暂停时也要让还没有姿势的居民先站好，否则第一局开局暂停时一个人都画不出来
      for (const r of world.residents) if (!r.pose) updatePose(r, 0);
    }
  }

  // ───── 绘制 ─────
  /**
   * 天空要铺满整个画面三遍（星云、两层光晕）。镜头不动时上面只有星星在慢慢闪，一秒画十五次就看不出差别；
   * 镜头远近、画面大小、神迹的天色一变就马上重画，光晕要一直贴着星球的边
   */
  function refreshSky(w, h, dpr) {
    const n = Math.round;
    const key = `${w},${h},${dpr},${n(view.cx * 4)},${n(view.cy * 4)},${n(Math.log(cam.d) * 4000)},${n(cam.tilt * 1e4)},${pulse ? pulse.color + n(pulse.k * 100) : ''}`;
    if (key === skyDrawn.key && skyArt === skyDrawn.art && Math.abs(time - skyDrawn.at) < 0.06) return;
    skyDrawn = { key, art: skyArt, at: time };
    drawSky(sctx, skyArt, { w, h, dpr, time, view, cam, pulse });
  }

  /** 星球前面的 2D 画布：神迹有要画在最前面的东西时才打开 */
  function drawFront(w, h, dpr) {
    const fx = fxQueue[0];
    const on = !!(fx?.started && fx.def.front);
    front.style.display = on ? 'block' : 'none';
    if (!on) return;
    if (front.width !== canvas.width || front.height !== canvas.height) {
      front.width = canvas.width;
      front.height = canvas.height;
    }
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, w, h);
    fx.def.front(fctx, Math.min(1, fx.t / fx.def.time), view.rect);
  }

  function drawFrame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.25); // 时间戳偶尔会比上一帧早一点，不能让时间倒着走
    last = now;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const cv of [canvas, sky]) {
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
    }
    const rect = stage.getBoundingClientRect();
    const fpx = h / 2 / Math.tan(FOV / 2);
    const rpxWant = Math.max(60, Math.min(rect.width, rect.height) * FIT);
    view.w = w;
    view.h = h;
    view.rect = rect;
    aside += ((attract ? 1 : 0) - aside) * (1 - Math.exp(-dt * 3));
    if (aside < 0.002) aside = 0;
    view.cx = rect.left + rect.width / 2 + aside * w * 0.2;
    view.cy = rect.top + rect.height / 2 + aside * h * 0.05;
    view.fpx = fpx;
    view.fit = R / Math.sin(Math.atan(rpxWant / fpx)); // 让星球刚好这么大的镜头距离（到球心）

    if (world) {
      let t0 = performance.now();
      // 掉帧时把这一帧拆成几小步走完：规则那边一帧最多补 0.25 秒，画面不能比它慢，不然物品还在半空，结果已经出来了
      const steps = Math.max(1, Math.ceil(dt / 0.05));
      for (let i = 0; i < steps; i++) update(dt / steps);
      if (renderer) updateLabels(); // 没有 WebGL 时星球看不见，名牌也就不摆了
      tick('update', t0);
      t0 = performance.now();
      refreshSky(w, h, dpr);
      drawFront(w, h, dpr);
      tick('sky', t0);
      if (renderer && !lost) {
        if (fixedDirty) rebuildFixed();
        if (artDirty) rebuildArt();
        if (decoDirty) refreshDeco();
        t0 = performance.now();
        const crowdNew = buildCrowd();
        buildDynamic();
        tick('build', t0);
        t0 = performance.now();
        if (crowdNew) {
          renderer.upload(buffers.crowd, crowdMesh, true);
          renderer.upload(buffers.crowdAlpha, crowdAlpha, true);
        }
        renderer.upload(buffers.dyn, dynMesh, true);
        renderer.upload(buffers.alpha, alphaMesh, true);
        // 画中画要在主场景之前画（借画布的一角，画完拷走再清掉）
        const waves = calm() ? 0 : time;
        pip?.render({ renderer, glCanvas: canvas, buffers, world, time, waves, tint, light: LIGHT, dpr, culled });
        const lens = {
          proj: perspective(FOV, w / h, Math.max(1.5, cam.d * 0.3), cam.d + R * 2.6),
          rot: mView,
          shift: cam.shift,
          off: [(view.cx - w / 2) / (w / 2), -(view.cy - h / 2) / (h / 2)],
        };
        renderer.begin(canvas.width, canvas.height, {
          ...lens,
          cull: culled ? cullFor(lens) : null,
          light: LIGHT,
          tint,
          time: waves,
          wave,
          radius: R,
        });
        renderer.draw(buffers.planet);
        renderer.draw(buffers.flora);
        if (zoomNow >= 1.9) renderer.draw(buffers.floraNear);
        // 贴地的东西先画完（路、脚下的暗斑、影子），再画立着的
        renderer.transparent(true);
        renderer.draw(buffers.shade);
        renderer.draw(buffers.ground);
        renderer.shadows([[buffers.castDeco, 0], [buffers.castFixed, wave ? 1 : 0], [buffers.castArt, 0]]);
        renderer.transparent(false);
        renderer.draw(buffers.deco);
        if (wave) renderer.draw(buffers.fixedOld, -1);
        renderer.draw(buffers.fixed, wave ? 1 : 0);
        renderer.draw(buffers.art);
        renderer.draw(buffers.crowd);
        renderer.draw(buffers.dyn);
        renderer.transparent(true);
        renderer.draw(buffers.crowdAlpha);
        renderer.draw(buffers.alpha);
        renderer.transparent(false);
        tick('draw', t0);
        perf.frames++;
      }
    }
  }

  const due = makePace();
  let covered = false; // 开场故事和制作名单铺满画面、完全盖住星球的时候：不画，把机器让给视频
  function frame(now) {
    // 某一帧出错也要排下一帧，否则星球会整个停住
    try {
      if (due(now) && !covered) drawFrame(now);
    } finally {
      requestAnimationFrame(frame);
    }
  }

  // ───── 操作：拖动旋转（任意方向）、滚轮 / 双指缩放 ─────
  /** 鼠标移动 1 像素，星球表面大约转过多少弧度（拉近后转得更细） */
  const radPerPx = () => 1 / (view.pxPerUnit * R);

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return; // 右键、中键不是点击也不是拖动（右键由 app.js 当成"放下手里的东西"）
    releaseShow();
    focus = null;
    zoomAnchor = null;
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: performance.now() });
    press = { x: ev.clientX, y: ev.clientY, moved: false };
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add('dragging');
    spinVel = [0, 0];
    idleFor = 0;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    const p = pointers.get(ev.pointerId);
    if (!p) return;
    if (ev.buttons & 2) press = null; // 又按下了右键：这一下是反悔，不算点星球
    if (!(ev.buttons & 1)) return endPointer(ev); // 左键早就松开了，只是没收到通知：别让星球粘在鼠标上
    const dx = ev.clientX - p.x;
    const dy = ev.clientY - p.y;
    const from = rayHit(p.x, p.y);
    const now = performance.now();
    const dtMs = Math.max(1, now - p.t);
    p.x = ev.clientX;
    p.y = ev.clientY;
    p.t = now;
    idleFor = 0;
    if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 5) press.moved = true;
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && d > 0) zoomBy(d / pinch);
      pinch = d;
      return;
    }
    const k = radPerPx();
    // 往右拖 = 绕屏幕竖轴转；往下拖 = 绕屏幕横轴转。合起来就能朝任意方向转。
    let turn = [dy * k, dx * k];
    // 抓住的那一点要一直在鼠标底下。拉近后镜头是斜着看的，竖着走一个像素要转的角度比横着大得多，不能都按 k 算
    const to = from && rayHit(ev.clientX, ev.clientY);
    if (to) {
      const exact = dragTurn(unTilt(from), unTilt(to));
      const cap = (3 * k * Math.hypot(dx, dy)) / Math.hypot(...exact); // 贴着地平线时一个像素就是一大片地，照实转会猛地窜出去
      turn = cap < 1 ? exact.map((a) => a * cap) : exact;
    }
    Q = qNorm(qMul(qAxisAngle([1, 0, 0], turn[0]), qMul(qAxisAngle([0, 1, 0], turn[1]), Q)));
    const v = 1000 / dtMs;
    spinVel = turn.map((a, i) => clamp(a * v, -6, 6) * 0.6 + spinVel[i] * 0.4);
  });

  canvas.addEventListener('pointermove', (ev) => {
    mouseAt = [ev.clientX, ev.clientY];
  });
  canvas.addEventListener('pointerleave', () => {
    mouseAt = null;
  });

  const endPointer = (ev) => {
    const p = pointers.get(ev.pointerId);
    pointers.delete(ev.pointerId);
    if (!pointers.size) canvas.classList.remove('dragging');
    // 停住再松手就不带惯性
    if (p && performance.now() - p.t > 80) spinVel = [0, 0];
    pinch = 0;
  };
  canvas.addEventListener('pointerup', (ev) => {
    // 没拖动就松手 = 点了一下星球。按多久都算：以前按过半秒就没反应，也不说为什么
    if (press && !press.moved) {
      // 点在村名牌上 = 沿最短的路把那个村转到面前（作者 2026-12-15 要求），已经在面前就推近；手里拿着工具或物品时照旧算点在星球上
      const li = labelAt(ev.clientX, ev.clientY);
      if (li >= 0 && labelActive(li)) {
        if (!onLabel?.(li)) visitVillage(li);
      }
      else onPick?.(pick(ev.clientX, ev.clientY));
    }
    press = null;
  });
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      releaseShow();
      anchorAt(ev.clientX, ev.clientY);
      if (zoomAnchor) {
        focus = null;
        spinVel = [0, 0];
      }
      zoomBy(wheelZoom(ev.deltaY, ev.ctrlKey));
    },
    { passive: false }
  );

  // ───── 显卡上下文丢失和恢复（睡眠唤醒、驱动重置时会发生） ─────
  // 事件派发在画布上并冒泡，界面那边听到后暂停游戏
  const announce = (name) => canvas.dispatchEvent(new CustomEvent(name, { bubbles: true }));
  if (renderer) {
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault(); // 不这样做浏览器就不会恢复它
      lost = true;
      pip?.close();
      announce('planet-context-lost');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      try {
        renderer.restore();
        if (world) {
          uploadPlanet();
          uploadDeco();
          fixedDirty = artDirty = true;
        }
        lost = false;
        announce('planet-context-restored');
      } catch (err) {
        console.error(err); // 刚恢复又丢了：等下一次恢复
      }
    });
  } else if (stage) {
    // 没有 WebGL：星球画不出来，在舞台上说一声。文字由 applyStaticI18n 按 data-i18n 填
    const note = document.createElement('p');
    note.className = 'no-webgl';
    note.dataset.i18n = 'stage.noWebgl';
    stage.appendChild(note);
  }

  requestAnimationFrame(frame);
  return {
    setGame, sync, setSpeed, setAttract, setCovered: (on) => (covered = on), arrive, eraUp, zoomBy, steer, focusOn, farLabelAt, pick, setHover, setZones, dropItem, reveal, pop, clearPending, setLabels,
    castMiracle, scan, envy, ourTurn, relief, festival, inFront, feasting: () => (fest ? { village: fest.v.index, kind: fest.kind, itemId: fest.itemId } : null), probe, gather, finale, spotNear, samplesAt, screenOf, focus: focusVillage, visit: visitVillage, watchGift, peekGift, closeCam: () => pip?.close(),
    /** 提前失败的演出：要演多久（秒），别的情况是 0；演完了没有（按画面自己的时间算，机器慢时也演得完） */
    showTime: () => show?.def?.time ?? 0,
    showDone: () => !(show?.t < show?.def?.time),
    debug: () => ({
      world, Q, cam, zoom, view, perf, project, fx: fxQueue, beams, pops, gl: renderer?.gl, show, fest, pip: pip?.debug(), labels: labelNodes,
      verts: { planet: planetMesh?.n ?? 0, flora: (floraMesh?.n ?? 0) + (floraNearMesh?.n ?? 0), fixed: fixedMesh.n, ground: groundMesh.n, art: artMesh.n, deco: decoMesh?.n ?? 0, crowd: crowdMesh.n, dyn: dynMesh.n, alpha: alphaMesh.n + crowdAlpha.n },
      culling: (on) => (culled = on),
      // 调试用：不等画面刷新，直接把模拟往前推若干秒（内置预览面板的刷新率很低时用它看动画的各个阶段）
      advance: (sec) => {
        for (let i = 0; i < sec / 0.033; i++) update(0.033);
        drawFrame(performance.now());
      },
    }),
  };
}
