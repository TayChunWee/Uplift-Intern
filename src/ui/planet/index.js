// 3D 小星球场景：真正的球体，可以朝任意方向拖动旋转、滚轮/双指/按钮缩放。
// 两层画布：sky（2D，星空和光晕）在下，planet（WebGL）在上。星球画在 stage 元素所占区域的正中。
import { makeRng, next } from '../../rng.js';
import {
  TAU, clamp, dot, cross, norm, anyPerp, tangentToward, moveAlong, angleBetween,
  qAxisAngle, qMul, qNorm, qToMat3, mat3Apply, perspective, C, Mesh, icoSphere, createRenderer,
} from './glkit.js';
import {
  PLANET_R, VILLAGE_RADIUS, DROP_ZONE, polar, activeVillages, createWorld, setEra, stepWorld, placeArtifact, syncArtifacts, attractResidents,
  dropCheck, dropBlocks, addPending, settleArtifact, removeArtifact, gatherProbe, regrowDeco, openSpot,
} from './sim.js';
import { createFauna, stepFauna, drawFauna, scareProwlers, setProwlers } from './fauna.js';
import { MIRACLE_FX, drawScan } from './fx.js';
import { EXPRESSION } from '../../../data/villages.js';
import {
  buildBuilding, buildingFx, SMOKE_AT, buildSmoke, buildDeco, buildItem, buildArtifact, buildShip,
  lookFor, updatePose, drawResident, shapeFor,
} from './models.js';
import { buildGround } from './ground.js';
import { createClouds, drawClouds } from './clouds.js';
import { createPip } from './pip.js';
import { createShow, showOmen, drawShow, ORBIT } from './finale.js';

const R = PLANET_R;
const FOV = (30 * Math.PI) / 180;
const ZOOM_MIN = 0.72;
const ZOOM_MAX = 32; // 最近：贴着地面看居民
const ZOOM_START = 1.3; // 开局稍微拉近一点，星球比舞台略大
const TILT_MAX = 1.02; // 拉到最近时镜头压低的角度（弧度）
const FINALE_ZOOM = 2.2; // 结局演出推到多近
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
const BANNER_TIME = 2.8; // 新时代的大字停留多久
const SPIN_DECAY = 3.2; // 松手后惯性衰减的快慢
const ARRIVE_TIME = 2.4; // 开新局时从远处飞近要多久（秒）
const ONE = [1, 1, 1];
const U = 1 / PLANET_R;
const SHADOW = C('#1a1440', 0.2);

export function createPlanet({ canvas, sky, stage, yearEl, labelsEl }, { onPick, canJump }) {
  const renderer = createRenderer(canvas);
  const sctx = sky.getContext('2d');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!renderer) console.error('WebGL is not available: the planet view is disabled.');

  const buffers = renderer && {
    planet: renderer.makeBuffer(),
    ground: renderer.makeBuffer(), // 建筑脚下的影子和村中心的空地（半透明，贴地）
    fixed: renderer.makeBuffer(),
    art: renderer.makeBuffer(),
    deco: renderer.makeBuffer(),
    dyn: renderer.makeBuffer(),
    alpha: renderer.makeBuffer(),
    pipDyn: renderer.makeBuffer(), // 画中画自己的会动的东西
    pipAlpha: renderer.makeBuffer(),
  };
  const fixedMesh = new Mesh(200000);
  const groundMesh = new Mesh(20000);
  const artMesh = new Mesh(20000);
  const dynMesh = new Mesh(120000);
  let decoMesh = null;
  let decoParts = []; // 树石网格里每样东西占的顶点段 { d, start, count, shown }
  let planetMesh = null; // 留着一份：显卡上下文恢复时直接重新上传
  const alphaMesh = new Mesh(8000);
  const pip = renderer ? createPip(stage) : null;
  let lost = false; // 显卡上下文丢了，还没恢复
  // 画在星球画布前面的一层 2D 画布：目前只有日食的太阳用
  const front = document.createElement('canvas');
  front.className = 'planet-front';
  front.setAttribute('aria-hidden', 'true');
  front.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:none';
  canvas.after(front);
  const fctx = front.getContext('2d');

  let world = null;
  let stars = [];
  let Q = [0, 0, 0, 1]; // 整个世界的朝向（拖动旋转改的就是它）
  const m3 = new Float32Array(9); // 世界朝向（不含镜头俯仰），逻辑判断用
  const mView = new Float32Array(9); // 世界朝向 × 镜头俯仰，传给着色器
  let cam = { d: 460, tilt: 0, cy: 0, cz: 1, horizon: 0.2, shift: [0, 0, -560] };
  let spinVel = [0, 0]; // 松手后的惯性（绕屏幕 x、y 轴的角速度）
  let idleFor = 99; // 多久没被拖动了
  let attract = false; // 主页面开着：一直慢慢自转
  let arriving = 0; // 入场动画还剩多久
  let zoom = ZOOM_START; // 1 = 整个星球刚好放进舞台，越大越近
  let zoomNow = ZOOM_START; // 平滑后的缩放
  let fixedDirty = true;
  let artDirty = true;
  let time = 0;
  let last = performance.now();
  let view = { w: 1, h: 1, cx: 0, cy: 0, fit: 560, fpx: 1300, pxPerUnit: 3 };
  let ship = { dir: [1, 0, 0], axis: [0, 1, 0] };
  let speed = 1; // 游戏时间的倍速（0 = 暂停）：居民、动物、落地和神迹演出都跟着它走；镜头和拖动不受影响
  let pops = []; // 物品被认定之后弹出来的小标签 { p, el, t }
  let beams = []; // 正在进行的采集 { p, kind, thing, t }
  let banner = null; // 新时代的大字 { text, t }
  let decoDirty = false;
  let regrowClock = 0;
  let yearShown = '';
  let focus = null; // 投放时镜头要对准的方向（世界坐标）
  let zoomAnchor = null; // 滚轮缩放时鼠标指着的那一点 { p, x, y }：缩放过程中让它一直留在鼠标底下
  let falling = [];
  let puffs = [];
  const pointers = new Map();
  let pinch = 0;
  let bodies = []; // 各村落的人种 id（来自游戏状态）
  let hover = null; // 拖拽物正悬在哪：{ village, p, itemId, bad }
  let zones = false; // 正拿着物品：把能投和不能投的地方用颜色标出来
  let peaks = []; // 雪山的位置（只是布景）：[{ p, cos }]，山脚下的树和石头不画
  let clouds = []; // 天上飘的云（只是布景）
  let show = null; // 结局演出（finale.js），没在演是 null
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
    endFinale();
    pip?.close();
    gameState = s;
    world = createWorld(s.seed);
    world.fauna = createFauna(world);
    const rs = makeRng(s.seed + '/sky');
    stars = Array.from({ length: 170 }, () => ({
      x: next(rs), y: next(rs), r: 0.5 + next(rs) * 1.3, ph: next(rs) * TAU, sp: 0.5 + next(rs) * 1.5, warm: next(rs) < 0.25,
    }));
    ship.axis = norm([next(rs) - 0.5, 1, next(rs) - 0.5]);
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
    tint = ONE;
    pulse = null;
    setYear(null);
    clouds = createClouds(s.seed);
    buildPlanetMesh();
    buildDecoMesh();
    sync(s);
  }

  /** 立刻把星球对齐到游戏状态（不播动画） */
  function sync(s) {
    if (!world) return;
    gameState = s;
    if (s.phase === 'play') endFinale(); // 回退到结局之前了
    setEra(world, s.era, world.era < 0);
    world.stats = { ...s.stats };
    bodies = s.villages.map((v) => v.body);
    // 人种的长相随时代慢慢显现（开局完全一样）；每个居民显现的程度略有不同。
    // 长相比数值显现得稍早一点，好让玩家有东西可看。
    const expr = Math.pow(EXPRESSION[Math.min(s.era, EXPRESSION.length - 1)], 0.7);
    for (const r of world.residents) r.shape = shapeFor(bodies[r.home], expr * (0.8 + (r.seed % 1) * 0.2));
    // 猛兽：刚被"驱赶野兽"赶走的那一阵不出现
    setProwlers(world, s.tick >= s.beastsUntil);
    syncArtifacts(world, s.artifacts);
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

  /** 主页面：没人拖的时候一直慢慢自转 */
  function setAttract(on) {
    attract = !!on;
    if (on) {
      // 回主页面了：结局演出和画中画都收掉，别在背后接着演
      endFinale();
      pip?.close();
    }
  }

  /** 新时代：建筑弹出来，居民换装，新的村落出现；舞台上闪一下时代的名字 */
  function eraUp(s, text) {
    sync(s);
    banner = { text, t: 0 };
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
    // 鼠标底下现在是哪个方向（换回没有俯仰的坐标系），再把记下的那一点转过去
    const c = Math.cos(cam.tilt);
    const sn = Math.sin(cam.tilt);
    const want = norm([h[0], h[1] * c - h[2] * sn, h[1] * sn + h[2] * c]);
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

  /**
   * 拖拽物正悬在哪。h = null 或 { village, p, itemId, bad }：p 是鼠标指着的那一点，
   * itemId 有值时在它上方画出这件物品；bad = true 表示这里不能投，标记变红并竖起禁止标志。
   */
  function setHover(h) {
    hover = h;
    idleFor = 0;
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
    const art = addPending(world, itemId, village, p);
    art.hidden = true;
    plan.set(dropId, art);
    falling.push({ art, itemId, t: 0, dur: quick ? PLOP_TIME : DROP_TIME, from: R + (quick ? CARRY_H : DROP_H) });
    world.lookAt = { p: art.p, until: world.time + 0.8 };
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
    artDirty = true;
    attractResidents(world, art, 6);
    pop(art.p, label, interp);
    if (!show && !attract) pip?.open(art, label, interp);
  }

  /** 在星球表面的 p 上方弹出一个小标签，慢慢飘走 */
  function pop(p, text, cls = '') {
    if (!labelsEl) return;
    const el = document.createElement('div');
    el.className = `vpop ${cls}`;
    el.textContent = text;
    labelsEl.appendChild(el);
    pops.push({ p, el, t: 0 });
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
    world.lookAt = { p: thing.p, until: world.time + 1.4 };
    idleFor = 0;
  }

  /**
   * 点按施放（没拖到星球上）时演在哪：舞台里看得见的村子里，离正中最近的那个。
   * 一个村都看不见时（比如转到了星球另一面）才用画面正中，免得演在背后什么都看不到。
   */
  function miracleSpot() {
    let best = null;
    let bestD = Infinity;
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
    shipGoal = { p: v.c, until: time + 1.6 };
  }

  // ───── 给键盘操作用 ─────
  /** 村落 i 附近现在能投东西的一个点（和 pick() 返回的 p 同一种格式）；村子还没建立或没有空地返回 null */
  function spotNear(i) {
    return world ? openSpot(world, i) : null;
  }

  /** 把村落 i 转到面前。村子还没建立返回 false */
  function focusVillage(i) {
    const v = world?.villages[i];
    if (!v || world.era < v.founded) return false;
    focusOn(v.c);
    return true;
  }

  // ───── 结局演出 ─────
  /** endingId 见 data/endings.js。没走到无线电时代的结局只把镜头推到最大的村子 */
  function finale(endingId) {
    if (!world) return;
    endFinale();
    pip?.close();
    for (const pp of pops) pp.el.remove();
    pops = [];
    banner = null;
    show = createShow(world, endingId);
    show.hold = true; // 镜头还归演出管；玩家一动手就放开
    show.lean = 0; // 镜头压低到几成
    show.prevZoom = zoom;
    show.omen = showOmen(show);
    zoom = FINALE_ZOOM;
    zoomAnchor = null;
    focus = null;
    spinVel = [0, 0];
    if (show.omen) world.omen = show.omen;
    stepShow(0);
    if (reduceMotion) {
      // 不做推镜头的动画，直接就位
      zoomNow = zoom;
      show.lean = 1;
      aimShow(1);
      updateCamera(0);
      aimShip();
    }
  }

  function endFinale() {
    if (!show) return;
    if (world?.omen === show.omen) world.omen = null;
    zoom = show.prevZoom;
    show = null;
    shipFree = false; // 下一帧飞船重新挑一根轴继续绕
  }

  function releaseShow() {
    if (show) show.hold = false;
  }

  /** 把最大的村子转到舞台中间偏上一点：卡片在画面下方，天线和飞船在它上面 */
  function aimShow(k) {
    qToMat3(Q, m3);
    const cur = mat3Apply(m3, show.village.c);
    const phi = 0.09;
    const want = [0, Math.sin(phi), Math.cos(phi)];
    const ang = angleBetween(cur, want);
    if (ang > 2e-3) Q = qNorm(qMul(qAxisAngle(norm(cross(cur, want)), ang * k), Q));
    qToMat3(Q, m3);
  }

  /** 飞船停在村子上方的天上：算出要让它出现在舞台上部，得在村子"屏幕上方"多远的地方 */
  function aimShip() {
    if (!show.hold && show.ship) return;
    const h = view.rect?.height ?? 600;
    const want = h * 0.34; // 离舞台中心往上多少像素
    const d = (view.fit - R) / FINALE_ZOOM;
    const s = Math.sin(FINALE_TILT), c = Math.cos(FINALE_TILT);
    let best = 0.3;
    let bestErr = Infinity;
    for (let psi = 0.1; psi < 1.2; psi += 0.01) {
      // 没俯仰时的位置 (0, y, z) 经过俯仰和平移后画在舞台中心往上多少像素
      const y = ORBIT * Math.sin(psi), z = ORBIT * Math.cos(psi);
      const vy = y * c + z * s - R * s;
      const vz = -y * s + z * c - R * c - d;
      const err = Math.abs((vy / -vz) * view.fpx - want);
      if (vz < -1 && err < bestErr) {
        bestErr = err;
        best = psi;
      }
    }
    qToMat3(Q, m3);
    const v = show.village.c;
    const up = tangentToward(v, norm([v[0] + m3[1], v[1] + m3[4], v[2] + m3[7]])); // m3 第二行 = 屏幕上方在星球坐标系里的方向
    show.ship = moveAlong(v, up, Math.max(0.12, best - 0.09));
  }

  function stepShow(dt) {
    show.t += dt * speed;
    show.lean += ((show.hold ? 1 : 0) - show.lean) * (1 - Math.exp(-dt * 1.1));
    if (show.hold) aimShow(1 - Math.exp(-dt * 1.3));
    aimShip();
    ship.dir = moveAlong(ship.dir, tangentToward(ship.dir, show.ship), angleBetween(ship.dir, show.ship) * (1 - Math.exp(-dt * 3)));
    if (reduceMotion && dt === 0) ship.dir = show.ship;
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
    return [cx + (vx / len) * (rs + 16), cy - (vy / len) * (rs + 16) + 10];
  }

  /**
   * 屏幕上的这一点落在哪个村名牌上（没有就是 -1）。名牌本身不接收鼠标事件，
   * 点击、拖动、滚轮仍然都先到星球的画布上，所以在名牌上按住拖动照样能转星球、滚轮照样能缩放。
   */
  function labelAt(x, y) {
    if (arriving > 0) return -1;
    for (let i = 0; i < labelNodes.length; i++) {
      const node = labelNodes[i];
      if (!node.at || !node.size) continue;
      const [w, h] = node.size;
      if (Math.abs(x - node.at[0]) <= w / 2 + 4 && y >= node.at[1] - h - 4 && y <= node.at[1] + 4) return i;
    }
    return -1;
  }

  /** 鼠标停在哪个名牌上：那个名牌亮起来，鼠标变成手指。手里拿着工具或物品时（canJump 说不行）不算 */
  function setLabelHover(i) {
    if (i >= 0 && canJump && !canJump()) i = -1;
    if (i === labelHover) return;
    labelHover = i;
    canvas.classList.toggle('on-label', i >= 0);
  }

  /** 名牌或标签的矩形（底边中点 x、y，宽高）有没有压在画中画上 */
  function underPip(box, x, y, w, h) {
    return !!box && x + w / 2 > box.left && x - w / 2 < box.right && y > box.top && y - h < box.bottom;
  }

  function updateLabels() {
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
        const x = clamp(at[0], box.left + 44, box.right - 44);
        const y = clamp(at[1], box.top + 30, box.bottom - 44);
        if (Math.hypot(x - at[0], y - at[1]) > 36) far = true;
        at = [x, y];
      }
      if (!node.size && node.el.offsetWidth) node.size = [node.el.offsetWidth, node.el.offsetHeight];
      const [w, h] = node.size ?? [80, 20];
      shown.push({ node, i, x: at[0], y: at[1], far, w, h });
    });

    // 两个名牌叠在一起时错开一个名牌高度：看得见的村子先占位置，淡的和编号靠后的让开。
    // 判定点没点中（labelAt）用的是挪过之后的 node.at，所以点哪个就是哪个
    shown.sort((a, b) => a.far - b.far || a.i - b.i);
    const placed = [];
    const clash = (l, y) => placed.find((o) => Math.abs(o.x - l.x) < (o.w + l.w) / 2 && Math.abs(o.y - y) < l.h);
    const top = view.rect ? view.rect.top + 24 : 0;
    for (const l of shown) {
      let hit = clash(l, l.y);
      if (hit) {
        const up = l.y <= hit.y + 1;
        let y = l.y;
        for (let k = 0; k < placed.length && hit; k++) {
          y = up ? hit.y - l.h - 2 : hit.y + l.h + 2;
          hit = clash(l, y);
        }
        if (y < top) {
          // 顶到头了，改成往下错
          y = l.y;
          hit = clash(l, y);
          for (let k = 0; k < placed.length && hit; k++) {
            y = hit.y + l.h + 2;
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
      node.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      node.el.classList.toggle('hover', hover?.village === i);
    }
    // 每帧重算一次：星球在转，名牌会从不动的鼠标底下移开（或移过来）
    setLabelHover(mouseAt && !pointers.size ? labelAt(mouseAt[0], mouseAt[1]) : -1);
    for (const pp of pops) {
      const at = project(pp.p, R + 9 + pp.t * 4);
      if (!at || underPip(pipBox, at[0], at[1], 60, 26)) {
        pp.el.style.opacity = '0';
        continue;
      }
      pp.el.style.opacity = String(Math.min(1, (1 - pp.t / POP_TIME) * 3));
      const k = 0.7 + Math.min(1, pp.t * 7) * 0.3;
      pp.el.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px) translate(-50%, -100%) scale(${k.toFixed(2)})`;
    }
  }

  /** 投放时要把落点转到哪里：远看时放在画面中间偏上，拉近后放在正中 */
  function focusDir() {
    const k = 1 - cam.tilt / TILT_MAX;
    return norm([0, 0.34 * k, 1]);
  }

  /**
   * 镜头：默认正对球心；拉近时不是简单地靠近，而是围着"正对镜头的那块地面"压低视角，
   * 这样拉近后是斜着看居民，而不是只看到头顶。
   */
  function updateCamera(dt) {
    if (arriving > 0) arriving -= dt;
    // 入场时慢慢飞近；结局演出推镜头更慢
    zoomNow += (zoom - zoomNow) * (1 - Math.exp(-dt * (arriving > 0 ? 2.6 : show?.hold ? 1.1 : 9)));
    const d = (view.fit - R) / zoomNow; // 镜头到焦点地面的距离
    const u = clamp((zoomNow - 2.2) / (12.8 - 2.2), 0, 1);
    let tilt = u * u * (3 - 2 * u) * TILT_MAX;
    if (show) tilt += (FINALE_TILT - tilt) * show.lean;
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

  /** 舞台上的大字：新时代的名字（正中），或神迹的名字（small：小一号、靠上，不挡住演出） */
  function setYear(text, alpha = 1, small = false) {
    if (!yearEl) return;
    const key = text ? `${small ? 's' : 'b'}${text}` : '';
    if (key !== yearShown) {
      yearShown = key;
      yearEl.classList.toggle('small', small);
      yearEl.textContent = text ?? '';
    }
    yearEl.style.opacity = text ? alpha.toFixed(2) : '0';
  }

  // ───── 星球本体：细分二十面体，每个小三角面按地形上色 ─────
  function buildPlanetMesh() {
    if (!renderer) return;
    const tris = icoSphere(6);
    const mesh = new Mesh(tris.length / 3 + 90000);
    const cols = {
      deep: C('#4aaee6'), water: C('#6cc5ee'), sand: C('#e6d28f'),
      forest: C('#5fb96b'), grass: C('#7ccf7a'), meadow: C('#93da86'), sunny: C('#b5e08a'),
    };
    const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 1];
    const sm = (lo, hi, v) => {
      const t = clamp((v - lo) / (hi - lo), 0, 1);
      return t * t * (3 - 2 * t);
    };
    // 地面的颜色按顶点算、在面内渐变：森林、草地、草甸之间是慢慢过渡的，不再是一块块拼出来的
    const landAt = (p) => {
      const n = world.noise(p);
      let c = mix(cols.forest, cols.grass, sm(-0.8, -0.35, n));
      c = mix(c, cols.meadow, sm(0.1, 0.6, n));
      c = mix(c, cols.sunny, sm(0.85, 1.35, n));
      const k = 1 + world.noise([p[1], p[2], p[0]]) * 0.03; // 大片的明暗起伏
      return [c[0] * k, c[1] * k, c[2] * k, 1];
    };
    const colorAt = (p) => {
      const near = world.pondAt(p);
      if (!near) return landAt(p);
      const r = near.pond.r;
      const d = near.d;
      if (d < r * 0.92) return mix(cols.deep, cols.water, sm(r * 0.4, r * 0.92, d));
      if (d < r + 0.012) return mix(cols.water, cols.sand, sm(r * 0.92, r + 0.002, d));
      return mix(cols.sand, landAt(p), sm(r + 0.012, r + 0.025, d));
    };
    const count = tris.length / 9;
    for (let i = 0; i < count; i++) {
      const o = i * 9;
      // 每个面的亮度仍然略有不同，留一点手工拼的质感
      const k = 0.985 + (((i * 2654435761) >>> 0) % 1000) / 1000 * 0.03;
      for (let v = 0; v < 3; v++) {
        const x = tris[o + v * 3], y = tris[o + v * 3 + 1], z = tris[o + v * 3 + 2];
        const c = colorAt([x, y, z]);
        mesh._vert(x * R, y * R, z * R, x, y, z, [c[0] * k, c[1] * k, c[2] * k, 1]);
      }
    }
    buildScenery(mesh);
    planetMesh = mesh;
    renderer.upload(buffers.planet, mesh);
  }

  /**
   * 地面上的点缀，和星球本体烤在同一个网格里：几座雪山，草地上的花、草丛和蘑菇。
   * 只是画面，谁都不会和它们发生关系（居民和动物的活动范围里不放山）。用独立的随机流。
   */
  function buildScenery(mesh) {
    const rng = makeRng(`${world.seed}/scenery`);
    const dirRand = () => {
      const z = next(rng) * 2 - 1;
      const a = next(rng) * TAU;
      const s = Math.sqrt(1 - z * z);
      return [Math.cos(a) * s, Math.sin(a) * s, z];
    };
    const rnd = (lo, hi) => lo + next(rng) * (hi - lo);

    // ── 雪山：离村落、池塘、动物的家、村落之间的路都远远的 ──
    peaks = [];
    const vs = world.villages;
    const roads = [];
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) roads.push([vs[i].c, vs[j].c, norm(cross(vs[i].c, vs[j].c))]);
    const nearRoad = (p, gap) =>
      roads.some(([a, b, n]) => Math.abs(dot(p, n)) < Math.sin(gap) && dot(cross(a, p), n) > 0 && dot(cross(p, b), n) > 0);
    const homes = world.fauna?.animals ?? [];
    for (let tries = 0; tries < 900 && peaks.length < 6; tries++) {
      const p = dirRand();
      if (vs.some((v) => angleBetween(p, v.c) < (VILLAGE_RADIUS + 40) * U)) continue;
      if (world.ponds.some((pond) => angleBetween(p, pond.c) < pond.r + 20 * U)) continue;
      if (homes.some((a) => angleBetween(p, a.home) < (a.range + 18) * U)) continue;
      if (nearRoad(p, 20 * U)) continue;
      if (peaks.some((m) => angleBetween(p, m.p) < 60 * U)) continue;
      peaks.push({ p, cos: Math.cos(17 * U) });
      const rockLow = C('#8f9a8c'), rock = C('#9a94a8'), rockHi = C('#aaa4b8'), snow = C('#f6f4ff');
      const n = 3 + Math.floor(next(rng) * 2);
      for (let k = 0; k < n; k++) {
        const big = k === 0;
        const at = big ? p : moveAlong(p, tangentToward(p, dirRand()), rnd(6, 10) * U);
        const r = big ? rnd(9.5, 12) : rnd(5.5, 8);
        const h = big ? rnd(10, 12.5) : rnd(5.5, 9);
        frameAt(mesh, at, anyPerp(at), R - 0.4, 1);
        mesh.rotY(next(rng) * TAU);
        mesh.scale(1, 1, rnd(0.78, 1));
        // 山用带棱角的锥体叠出来（下半截山坡、上半截山尖、一顶雪帽），棱面分明才像山
        mesh.cyl(r, r * 0.5, h * 0.55, 7, big ? rockLow : rock);
        mesh.at(0, h * 0.55, 0, () => mesh.cyl(r * 0.5, 0, h * 0.45, 7, big ? rock : rockHi));
        mesh.at(0, h * 0.72, 0, () => mesh.cyl(r * 0.311 + 0.25, 0, h * 0.28 + 0.2, 7, snow));
      }
    }

    // ── 花、草丛、蘑菇 ──
    const plotCos = Math.cos(9 * U);
    const petals = ['#ffffff', '#ffd166', '#ff9ab5', '#c9a6ff', '#ff8a5c', '#9fe6ff'].map((h) => C(h));
    const blade = [C('#5fb96b'), C('#8fd67a'), C('#4fa862')];
    const stem = C('#5aa860');
    const capRed = C('#e8554d'), capTan = C('#e8c98f'), stalk = C('#f6efe0');
    for (let i = 0; i < 6200; i++) {
      const p = dirRand();
      const roll = next(rng);
      const turn = next(rng) * TAU;
      const size = rnd(0.75, 1.3);
      const pick = next(rng);
      if (world.pondAt(p)) continue;
      if (peaks.some((m) => dot(p, m.p) > m.cos)) continue;
      if (world.plots.some((pl) => dot(p, pl.p) > plotCos)) continue;
      const n = world.noise(p);
      frameAt(mesh, p, anyPerp(p), R - 0.05, size);
      mesh.rotY(turn);
      if (n < -0.55) {
        // 森林里：蘑菇，偶尔一丛草
        if (roll < 0.35) {
          mesh.tube(0, 0, 0, 0, 0.5, 0, 0.14, 0.1, 5, stalk);
          mesh.at(0, 0.45, 0, () => mesh.lathe([[0.42, 0], [0.36, 0.16], [0.16, 0.3], [0, 0.34]], 6, pick < 0.6 ? capRed : capTan, false, true));
        } else if (roll < 0.6) {
          for (let k = 0; k < 3; k++) mesh.at(Math.cos(k * 2.1) * 0.22, 0, Math.sin(k * 2.1) * 0.22, () => mesh.cyl(0.13, 0, 0.8 + k * 0.25, 3, blade[k]));
        }
      } else if (n > 0.1 && roll < 0.6) {
        // 草甸上：一朵小花（一根茎，一圈花瓣，一点花心）
        const col = petals[Math.floor(pick * petals.length) % petals.length];
        mesh.tube(0, 0, 0, 0, 0.55, 0, 0.05, 0.04, 4, stem);
        mesh.at(0, 0.5, 0, () => mesh.lathe([[0.1, 0], [0.42, 0.14], [0.34, 0.2], [0.12, 0.16]], 6, col, false));
        mesh.at(0, 0.66, 0, () => mesh.ball(0.12, C('#ffd166'), 0));
      } else if (roll < 0.75) {
        for (let k = 0; k < 3; k++) mesh.at(Math.cos(k * 2.1) * 0.22, 0, Math.sin(k * 2.1) * 0.22, () => mesh.cyl(0.13, 0, 0.7 + k * 0.3, 3, blade[k]));
      }
    }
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

  /**
   * 树、灌木、石头单独烤成一个网格。每样东西记下自己占的那一段顶点：被采走时只把那一段写成全 0
   * （三个顶点重合的三角形画不出来），长回来再写回去。整块重建上传有十几兆，会卡一下。
   */
  function buildDecoMesh() {
    decoDirty = false;
    decoParts = [];
    if (!renderer) return;
    decoMesh = decoMesh ?? new Mesh(200000);
    decoMesh.reset();
    for (const d of world.deco) {
      if (peaks.some((m) => dot(d.p, m.p) > m.cos)) continue;
      const start = decoMesh.n;
      frameAt(decoMesh, d.p, anyPerp(d.p), R, 1);
      buildDeco(decoMesh, d);
      decoParts.push({ d, start, count: decoMesh.n - start, shown: true });
    }
    uploadDeco();
  }

  /** 整块上传，再把已经被采走的抹掉（开局和显卡上下文恢复时） */
  function uploadDeco() {
    renderer.upload(buffers.deco, decoMesh);
    for (const part of decoParts) part.shown = true;
    refreshDeco();
  }

  function refreshDeco() {
    decoDirty = false;
    for (const part of decoParts) {
      const visible = !part.d.gone;
      if (visible === part.shown) continue;
      part.shown = visible;
      const data = visible ? decoMesh.data.subarray(part.start * 10, (part.start + part.count) * 10) : new Float32Array(part.count * 10);
      renderer.patch(buffers.deco, data, part.start);
    }
  }

  /** 不常变的东西（建好的建筑）烤成一个静态网格 */
  function rebuildFixed() {
    fixedMesh.reset();
    for (const plot of world.plots) {
      if (!plot.type || plot.pop < 1) continue;
      frameAt(fixedMesh, plot.p, plot.fwd, R, 1);
      buildBuilding(fixedMesh, plot.type, plot.v, world.era);
    }
    renderer.upload(buffers.fixed, fixedMesh);
    groundMesh.reset();
    buildGround(groundMesh, world);
    renderer.upload(buffers.ground, groundMesh);
    fixedDirty = false;
  }

  /** 落地的文物单独烤一个网格：物品落地、被认定时只重烤这一小块，不用把所有建筑重烤一遍 */
  function rebuildArt() {
    artMesh.reset();
    for (const a of world.artifacts) {
      if (a.hidden) continue;
      frameAt(artMesh, a.p, tangentToward(a.p, a.village.c), R, 1);
      buildArtifact(artMesh, a);
    }
    renderer.upload(buffers.art, artMesh);
    artDirty = false;
  }

  /** 每帧都在变的东西：居民、火焰、风车、飞船、下落的物品 */
  function buildDynamic() {
    dynMesh.reset();
    alphaMesh.reset();

    // 建筑：正在"弹出来"的、以及带动态部件的
    for (const plot of world.plots) {
      if (!plot.type || !facing(plot.p, 0.35)) continue;
      if (plot.pop < 1) {
        const k = plot.pop < 0.7 ? (plot.pop / 0.7) * 1.12 : 1.12 - ((plot.pop - 0.7) / 0.3) * 0.12;
        frameAt(dynMesh, plot.p, plot.fwd, R, Math.max(0.01, k));
        buildBuilding(dynMesh, plot.type, plot.v, world.era);
        continue;
      }
      frameAt(dynMesh, plot.p, plot.fwd, R, 1);
      buildingFx(dynMesh, plot.type, time);
      const smoke = SMOKE_AT[plot.type];
      if (smoke) {
        frameAt(alphaMesh, plot.p, plot.fwd, R, 1);
        alphaMesh.translate(smoke[0], smoke[1], smoke[2]);
        buildSmoke(alphaMesh, time, plot.v);
      }
    }

    // 神物的光晕
    for (const a of world.artifacts) {
      if (a.hidden || a.interp !== 'relic' || !facing(a.p, 0.1)) continue;
      frameAt(alphaMesh, a.p, anyPerp(a.p), R + 2.2, 1);
      alphaMesh.ball(3.6 + Math.sin(time * 2) * 0.3, C('#ffd166', 0.16), 1, true);
    }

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

    // 居民
    const figPx = 3.1 * view.pxPerUnit; // 一个大人在屏幕上大约多少像素高
    const lod = figPx > 42 ? 2 : figPx > 9 ? 1 : 0;
    for (const r of world.residents) {
      if (!r.pose || !facing(r.p, 0.08)) continue;
      const right = cross(r.p, r.h);
      const T = [r.p[0] * R, r.p[1] * R, r.p[2] * R];
      const size = r.size * (r.shape?.size ?? 1);
      dynMesh.setFrame(right, r.p, r.h, T, size);
      drawResident(dynMesh, r, lookFor(r, world.era), lod);
      alphaMesh.setFrame(right, r.p, r.h, [T[0] * 1.0006, T[1] * 1.0006, T[2] * 1.0006], size);
      alphaMesh.disc(1.2 * (r.shape?.wide ?? 1), 8, SHADOW, true);
    }

    // 动物
    drawFauna(dynMesh, alphaMesh, world, { facing, time, lod });

    // 云和它们落在地上的影子
    const cloudWant = clamp(1 - (zoomNow - 1.6) / 1.4, 0, 1) * (zones || hover ? 0.25 : 1) * (show ? 0 : 1);
    cloudFade += (cloudWant - cloudFade) * 0.08;
    if (cloudFade > 0.02) {
      // 镜头在星球坐标系里的位置（云的软边要按它算）
      const eye = [0, 1, 2].map((k) => -(mView[k * 3] * cam.shift[0] + mView[k * 3 + 1] * cam.shift[1] + mView[k * 3 + 2] * cam.shift[2]));
      drawClouds(alphaMesh, clouds, time, cloudFade, facing, eye);
    }

    // 神迹和观察的演出
    const fx = fxQueue[0];
    if (fx?.started || scans.length) {
      const ctx = { dyn: dynMesh, alpha: alphaMesh, facing, time, world, center: fx?.center, e1: fx?.e1, e2: fx?.e2 };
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

    // 飞船。镜头拉近之后不画：它会正好悬在投放 / 采集的目标上方，把目标挡住（结局演出时一定画）
    const sfwd = tangentToward(ship.dir, cross(ship.axis, ship.dir));
    if (cam.d > 260 || show) {
      frameAt(dynMesh, ship.dir, sfwd, ORBIT + Math.sin(time * 2) * 0.6, 1.5);
      buildShip(dynMesh, time);
    }

    if (show) drawShow({ dyn: dynMesh, alpha: alphaMesh, time, still: reduceMotion, screenRight: [m3[0], m3[3], m3[6]] }, show);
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
        }
        if (fx.id === 'beasts') scareProwlers(world);
      }
      fx.t += sdt;
      const k = Math.min(1, fx.t / fx.def.time);
      tint = fx.def.tint?.(k) ?? ONE;
      pulse = { color: fx.def.color, k: fx.def.glow?.(k) ?? 0 };
      if (fx.t >= fx.def.time) {
        fxQueue.shift();
        tint = ONE;
        pulse = null;
      }
    }
    // 舞台上的大字：神迹的名字优先，其次是新时代的名字
    if (banner) {
      banner.t += dt;
      if (banner.t > BANNER_TIME) banner = null;
    }
    const showing = fxQueue[0]?.started ? fxQueue[0] : null;
    if (showing) setYear(showing.name, Math.min(1, Math.sin(Math.min(1, showing.t / showing.def.time) * Math.PI) * 3), true);
    else if (banner) setYear(banner.text, Math.min(1, Math.sin((banner.t / BANNER_TIME) * Math.PI) * 3));
    else setYear(null);

    for (const b of beams) b.t += sdt;
    beams = beams.filter((b) => b.t < GATHER_TIME);
    for (const pp of pops) pp.t += dt;
    pops = pops.filter((pp) => {
      if (pp.t < POP_TIME) return true;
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
    pip?.update(dt, speed > 0, world);
    // 被赶走的猛兽到时间就回来（不用等换时代）。只管叫回来：赶走由神迹演出开始时做，别抢在它前面
    beastClock += dt;
    if (beastClock > 1) {
      beastClock = 0;
      if (world.fauna?.prowlersAway && gameState && gameState.tick >= gameState.beastsUntil) setProwlers(world, true);
    }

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
      // 没人动它、也没拉近时，慢慢自转
      if ((attract || (idleFor > 6 && zoom < 1.25)) && !reduceMotion) Q = qMul(qAxisAngle([0, 1, 0], (attract ? 0.05 : 0.03) * dt), Q);
    }
    Q = qNorm(Q);
    qToMat3(Q, m3);
    if (show) stepShow(dt);

    updateCamera(dt);
    holdZoomAnchor();

    for (const f of falling) {
      f.t += sdt;
      if (f.t >= f.dur && !f.landed) {
        f.landed = true;
        f.art.hidden = false;
        artDirty = true;
        attractResidents(world, f.art);
        puffs.push({ p: f.art.p, t: 0 });
      }
    }
    falling = falling.filter((f) => !f.landed);
    for (const p of puffs) p.t += sdt;
    puffs = puffs.filter((p) => p.t < 0.8);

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
  function drawSky(w, h, dpr) {
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.sp + s.ph));
      sctx.fillStyle = s.warm ? `rgba(255,220,170,${a})` : `rgba(230,235,255,${a})`;
      sctx.beginPath();
      sctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
      sctx.fill();
    }
    // 星球背后的光晕和大气（按星球在画面上的实际位置和大小画）
    const fpx = view.fpx;
    const depth = -cam.shift[2];
    const gx = view.cx;
    const gy = view.cy - (cam.shift[1] / depth) * fpx;
    const rpx = fpx * Math.tan(Math.asin(Math.min(0.999, R / cam.len))) * (cam.len / depth);
    let g = sctx.createRadialGradient(gx, gy, rpx * 0.9, gx, gy, rpx * 2.1);
    g.addColorStop(0, 'rgba(130,120,255,0.22)');
    g.addColorStop(1, 'rgba(130,120,255,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    g = sctx.createRadialGradient(gx, gy, rpx * 0.97, gx, gy, rpx * 1.2);
    g.addColorStop(0, 'rgba(150,215,255,0.4)');
    g.addColorStop(1, 'rgba(150,215,255,0)');
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.arc(gx, gy, rpx * 1.2, 0, TAU);
    sctx.fill();
    if (pulse && pulse.k > 0.01) {
      g = sctx.createRadialGradient(gx, gy, rpx * 0.9, gx, gy, rpx * 2.6);
      g.addColorStop(0, `rgba(${pulse.color},${0.55 * pulse.k})`);
      g.addColorStop(1, `rgba(${pulse.color},0)`);
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, w, h);
    }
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
    const dt = clamp((now - last) / 1000, 0, 0.05); // 时间戳偶尔会比上一帧早一点，不能让时间倒着走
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
    view.cx = rect.left + rect.width / 2;
    view.cy = rect.top + rect.height / 2;
    view.fpx = fpx;
    view.fit = R / Math.sin(Math.atan(rpxWant / fpx)); // 让星球刚好这么大的镜头距离（到球心）

    if (world) {
      let t0 = performance.now();
      update(dt);
      if (renderer) updateLabels(); // 没有 WebGL 时星球看不见，名牌也就不摆了
      tick('update', t0);
      t0 = performance.now();
      drawSky(w, h, dpr);
      drawFront(w, h, dpr);
      tick('sky', t0);
      if (renderer && !lost) {
        if (fixedDirty) rebuildFixed();
        if (artDirty) rebuildArt();
        if (decoDirty) refreshDeco();
        t0 = performance.now();
        buildDynamic();
        tick('build', t0);
        t0 = performance.now();
        renderer.upload(buffers.dyn, dynMesh, true);
        renderer.upload(buffers.alpha, alphaMesh, true);
        // 画中画要在主场景之前画（借画布的一角，画完拷走再清掉）
        pip?.render({ renderer, glCanvas: canvas, buffers, world, time, tint, light: LIGHT, dpr });
        renderer.begin(canvas.width, canvas.height, {
          proj: perspective(FOV, w / h, Math.max(1.5, cam.d * 0.3), cam.d + R * 2.6),
          rot: mView,
          shift: cam.shift,
          off: [(view.cx - w / 2) / (w / 2), -(view.cy - h / 2) / (h / 2)],
          light: LIGHT,
          tint,
        });
        renderer.draw(buffers.planet);
        renderer.draw(buffers.deco);
        renderer.draw(buffers.fixed);
        renderer.draw(buffers.art);
        renderer.draw(buffers.dyn);
        renderer.transparent(true);
        renderer.draw(buffers.ground);
        renderer.draw(buffers.alpha);
        renderer.transparent(false);
        tick('draw', t0);
        perf.frames++;
      }
    }
  }

  function frame(now) {
    // 某一帧出错也要排下一帧，否则星球会整个停住
    try {
      drawFrame(now);
    } finally {
      requestAnimationFrame(frame);
    }
  }

  // ───── 操作：拖动旋转（任意方向）、滚轮 / 双指缩放 ─────
  /** 鼠标移动 1 像素，星球表面大约转过多少弧度（拉近后转得更细） */
  const radPerPx = () => 1 / (view.pxPerUnit * R);

  canvas.addEventListener('pointerdown', (ev) => {
    releaseShow();
    focus = null;
    zoomAnchor = null;
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: performance.now() });
    press = { x: ev.clientX, y: ev.clientY, t: performance.now(), moved: false };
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
    const dx = ev.clientX - p.x;
    const dy = ev.clientY - p.y;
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
    Q = qNorm(qMul(qAxisAngle([1, 0, 0], dy * k), qMul(qAxisAngle([0, 1, 0], dx * k), Q)));
    const v = 1000 / dtMs;
    spinVel = [clamp(dy * k * v, -6, 6) * 0.6 + spinVel[0] * 0.4, clamp(dx * k * v, -6, 6) * 0.6 + spinVel[1] * 0.4];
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
    // 没拖动就松手 = 点了一下星球
    if (press && !press.moved && performance.now() - press.t < 500) {
      // 点在村名牌上 = 沿最短的路把那个村转到面前（作者 2026-12-15 要求）；手里拿着工具或物品时照旧算点在星球上
      const li = labelAt(ev.clientX, ev.clientY);
      if (li >= 0 && world.villages[li] && (!canJump || canJump())) focusOn(world.villages[li].c);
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
      // 以鼠标为中心：记下鼠标现在指着星球上的哪一点（连续滚动、鼠标没挪开时沿用上一次记下的）
      const same = zoomAnchor && Math.hypot(ev.clientX - zoomAnchor.x, ev.clientY - zoomAnchor.y) < 4;
      if (!same) {
        const h = rayHit(ev.clientX, ev.clientY);
        zoomAnchor = h ? { p: viewToLocal(h), x: ev.clientX, y: ev.clientY } : null;
      }
      if (zoomAnchor) {
        focus = null;
        spinVel = [0, 0];
      }
      zoomBy(Math.exp(-ev.deltaY * 0.0014));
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
          renderer.upload(buffers.planet, planetMesh);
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
    setGame, sync, setSpeed, setAttract, arrive, eraUp, zoomBy, focusOn, pick, setHover, setZones, dropItem, reveal, pop, clearPending, setLabels,
    castMiracle, scan, probe, gather, finale, spotNear, focus: focusVillage,
    debug: () => ({
      world, Q, cam, zoom, view, perf, project, peaks, fx: fxQueue, beams, pops, gl: renderer?.gl, show, pip: pip?.debug(), labels: labelNodes,
      verts: { fixed: fixedMesh.n, ground: groundMesh.n, art: artMesh.n, deco: decoMesh?.n ?? 0, dyn: dynMesh.n, alpha: alphaMesh.n },
      // 调试用：不等画面刷新，直接把模拟往前推若干秒（内置预览面板的刷新率很低时用它看动画的各个阶段）
      advance: (sec) => {
        for (let i = 0; i < sec / 0.033; i++) update(0.033);
        drawFrame(performance.now());
      },
    }),
  };
}
