// 3D 模型：全部用基础形体在代码里拼出来，没有外部素材。
// 所有模型都用圆润的形体：椭球、圆管、旋转体、圆角方块、拱顶。只有旗子、风车叶片、钟的指针这些本来就是薄片的东西还用方块。
// 约定：b 是 Mesh，调用前坐标系已经放在物体脚下（x 右、y 上、z 前）。
// 尺寸单位：星球半径 = 160（scale.js 的 PLANET_R），成年居民身高 ≈ 5。
import { C, TAU } from './glkit.js';

const PI = Math.PI;
const K = {
  wood: C('#8a5a3c'), woodD: C('#6e4530'), thatch: C('#b5793f'), straw: C('#c49a4a'),
  cream: C('#f6e7c8'), wall: C('#e8c98f'), tan: C('#d9a066'),
  rock: C('#8d8597'), rockL: C('#a39cb0'), rockD: C('#7b748a'), dark: C('#2b2540'), iron: C('#55506a'),
  red: C('#d0604e'), brick: C('#b8634e'), brickD: C('#9a4f3f'), stone: C('#a08a80'), stoneD: C('#8a756b'),
  sand: C('#d9b36c'), sandD: C('#cfa55c'), sandDD: C('#c4974c'), sandL: C('#ecd3a0'),
  marble: C('#f6efe0'), marbleD: C('#e3dccb'), castle: C('#a8a6b8'), castleD: C('#9896aa'),
  slate: C('#4f6f8f'), glass: C('#9fb4d9'), glassD: C('#7f93bb'), white: C('#f4f1ff'),
  green: C('#4fae6a'), greenL: C('#63c07c'), greenD: C('#3f9a5c'), pine: C('#3a8f62'), pineL: C('#4aa373'),
  soil: C('#a9713f'), berry: C('#ff6b8a'), gold: C('#ffd166'), orange: C('#ff8a3c'), coral: C('#ff8a5c'),
  skyBlue: C('#7cc4ff'), lit: C('#ffe9a8'), flagRed: C('#ff6b6b'), totemT: C('#4f9fb5'), totemY: C('#f2c14e'),
};
const HOUSE_WALLS = ['#f6e7c8', '#f2d9c0', '#e9e2d0', '#f7dcc0'].map((h) => C(h));
const ROOFS = ['#d0604e', '#b8553f', '#8f6fb0', '#4f8fb0'].map((h) => C(h));
const TOWN = ['#e8a87c', '#c9b8e8', '#9fc5b8', '#e8cf8a', '#d99aa5'].map((h) => C(h));
const pickV = (arr, v) => arr[Math.floor(v * arr.length) % arr.length];

// ───── 建筑（静态部分） ─────
// 墙用圆角方块，屋顶用拱顶或旋转体，门是半个椭圆（拱门），窗是圆的。
const KX = {
  moss: C('#7fbf6a'), tanL: C('#e6b57c'), thatchD: C('#9a6534'), strawL: C('#d9b566'),
  frame: C('#fff6e0'), slateD: C('#3f5a78'), pad: C('#8a8798'), padD: C('#6f6c80'),
  bone: C('#efe6d0'), teal: C('#5fd4b8'), lav: C('#c9c3e0'), lavD: C('#a59fc4'),
};

/** 拱门：半个椭圆露在地面上 */
function door(b, x, z, w = 0.7, h = 2.2, col = K.woodD) {
  b.at(x, 0.2, z, () => b.egg(w, h, 0.22, col));
}
/** 圆角矩形的一圈点 [x, y]，每个角三个点 */
function roundRect(w, h, r) {
  const pts = [];
  for (let q = 0; q < 4; q++) {
    const cx = (q === 0 || q === 3 ? 1 : -1) * (w / 2 - r);
    const cy = (q < 2 ? 1 : -1) * (h / 2 - r);
    for (let s = 0; s <= 2; s++) {
      const a = (q + s / 2) * (PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}
/**
 * 一扇窗：调用时坐标系原点在墙面上、+z 朝外。玻璃是一片贴着墙的圆角薄片，窗框比它凸出一截，
 * 所以看上去玻璃是略凹进去的。back：窗框外侧往墙里伸多深（墙是弧面时用来盖住缝），0 = 不画外侧。
 */
function pane(b, w, h, col, lit, back = 0.2) {
  const t = 0.17; // 窗框宽
  const glass = 0.03;
  const front = 0.2;
  const r = Math.min(w, h) * 0.3;
  const inner = roundRect(w, h, r);
  const outer = roundRect(w + t * 2, h + t * 2, r + t);
  const n = inner.length;
  b._ensure(n * 21);
  const P = (x, y, z) => [b._wx(x, y, z), b._wy(x, y, z), b._wz(x, y, z)];
  // ref 是法线要背离的那个点（见 Mesh._tri）
  const tri = (p, q, s, ref, c, unlit = false) =>
    b._tri(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2], ref[0], ref[1], ref[2], c, unlit);
  const behind = P(0, 0, -6);
  const mid = P(0, 0, (front + glass) / 2);
  const middle = P(0, 0, glass);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = inner[i], [bx, by] = inner[(i + 1) % n];
    const [cx, cy] = outer[i], [dx, dy] = outer[(i + 1) % n];
    tri(middle, P(ax, ay, glass), P(bx, by, glass), behind, col, lit);
    // 窗框正面
    tri(P(ax, ay, front), P(cx, cy, front), P(dx, dy, front), behind, KX.frame);
    tri(P(ax, ay, front), P(dx, dy, front), P(bx, by, front), behind, KX.frame);
    // 内侧壁：法线朝窗心，所以参照点取在外面
    const away = P((ax + bx) * 2, (ay + by) * 2, (front + glass) / 2);
    tri(P(ax, ay, glass), P(bx, by, glass), P(bx, by, front), away, KX.frame);
    tri(P(ax, ay, glass), P(bx, by, front), P(ax, ay, front), away, KX.frame);
    if (back) {
      tri(P(cx, cy, front), P(dx, dy, front), P(dx, dy, -back), mid, KX.frame);
      tri(P(cx, cy, front), P(dx, dy, -back), P(cx, cy, -back), mid, KX.frame);
    }
  }
}
/** 在墙面 (x, y, z) 上开一扇朝 turn 方向的窗（绕 y 轴：0 朝前，PI 朝后，±PI/2 朝两侧） */
function windowAt(b, x, y, z, turn, w, h, col, lit, back) {
  b.push();
  b.translate(x, y, z);
  b.rotY(turn);
  pane(b, w, h, col, lit, back);
  b.pop();
}
/** 朝前或朝后的窗 */
function win(b, x, y, z, r = 0.6, col = K.skyBlue, lit = false) {
  windowAt(b, x, y, z, z >= 0 ? 0 : PI, r * 1.8, r * 2.1, col, lit);
}
/** 朝左或朝右的窗 */
function winSide(b, x, y, z, r = 0.6, col = K.skyBlue, lit = false) {
  windowAt(b, x, y, z, x >= 0 ? PI / 2 : -PI / 2, r * 1.8, r * 2.1, col, lit);
}
/** 烟囱：一根圆管加一圈帽檐 */
function chimney(b, x, y0, y1, z, r = 0.55, col = K.stone, capCol = K.stoneD) {
  b.tube(x, y0, z, x, y1, z, r, r * 0.9, 8, col);
  b.at(x, y1, z, () => b.egg(r * 1.25, 0.26, r * 1.25, capCol));
}
/** 门口的一小丛花 */
function flowers(b, x, z, v) {
  b.at(x, 0.35, z, () => b.egg(0.75, 0.5, 0.55, K.greenL));
  const col = v < 0.33 ? K.berry : v < 0.66 ? K.gold : K.white;
  for (const [dx, dy, dz] of [[-0.35, 0.45, 0.2], [0.3, 0.5, 0.1], [0, 0.6, -0.15]]) {
    b.at(x + dx, 0.35 + dy, z + dz, () => b.egg(0.2, 0.16, 0.2, col));
  }
}
/** 圆锥形的茅草 / 瓦顶：底沿略翘，顶上收尖 */
function coneRoof(b, y, r, h, col, colTop = col) {
  b.lathe([[r, y - 0.25], [r * 0.9, y + h * 0.12], [r * 0.52, y + h * 0.55], [r * 0.16, y + h * 0.9], [0, y + h]], 10, [col, col, colTop, colTop, colTop], false, true);
}

const BUILD = {
  cave(b) {
    b.at(0, -0.6, 0, () => b.egg(5, 4.2, 4.6, K.rock, 1));
    b.at(-2.7, -0.5, -1.3, () => b.egg(3.1, 3, 2.9, K.rockD, 1));
    b.at(0.7, 2.75, -0.7, () => b.egg(3, 1, 2.6, KX.moss));
    b.at(0, 0, 3.3, () => b.egg(2.1, 2.5, 1.5, K.dark));
    b.at(-3.9, 0.2, 2.8, () => b.egg(1.4, 1.1, 1.2, K.rockL));
    b.at(3.7, 0.1, -2.7, () => b.egg(1.7, 1.2, 1.5, K.rockL));
    b.at(3.3, 0.2, 3, () => b.egg(0.9, 0.7, 0.9, K.rockD));
    // 洞口晾着的骨头
    b.tube(2.3, 0.4, 3.9, 3.3, 0.5, 4.3, 0.12, 0.12, 5, KX.bone);
    b.at(2.3, 0.4, 3.9, () => b.egg(0.22, 0.22, 0.22, KX.bone));
    b.at(3.3, 0.5, 4.3, () => b.egg(0.22, 0.22, 0.22, KX.bone));
  },

  tent(b, v) {
    const stripe = v < 0.5 ? KX.tanL : K.cream;
    b.lathe([[3.7, 0], [3.0, 1.5], [2.1, 3], [1.1, 4.5], [0.3, 5.6]], 9, [K.tan, stripe, K.tan, stripe, K.woodD], false);
    b.at(0, 0.2, 2.5, () => b.egg(1.25, 2.7, 1.1, K.dark));
    b.tube(-0.2, 5.2, 0, 0.7, 6.9, 0.2, 0.12, 0.09, 5, K.wood);
    b.tube(0.2, 5.2, 0, -0.7, 6.9, -0.2, 0.12, 0.09, 5, K.wood);
    b.tube(0, 5.2, 0.2, 0.1, 6.8, -0.7, 0.12, 0.09, 5, K.wood);
    // 压帐篷的石头
    b.at(-3.4, 0.2, 1.4, () => b.egg(0.6, 0.45, 0.5, K.rockL));
    b.at(3.3, 0.2, -1.6, () => b.egg(0.55, 0.4, 0.6, K.rock));
  },

  hut(b, v) {
    b.lathe([[3.2, 0], [3.45, 1.4], [3.2, 3.1]], 10, K.wall, false);
    coneRoof(b, 2.9, 4.5, 3.8, v < 0.5 ? K.thatch : K.straw, v < 0.5 ? KX.thatchD : KX.strawL);
    b.at(0, 6.7, 0, () => b.egg(0.45, 0.45, 0.45, K.woodD));
    door(b, 0, 3.25, 0.75, 2.2);
    winSide(b, 3.42, 1.7, 0.2, 0.5, K.dark);
    // 门口的陶罐
    b.at(1.9, 0, 3.4, () => b.lathe([[0.35, 0.2], [0.6, 0.7], [0.4, 1.2], [0.5, 1.4]], 7, K.brick));
  },

  house(b, v) {
    const wall = pickV(HOUSE_WALLS, v);
    const roof = pickV(ROOFS, (v * 7.3) % 1);
    b.rbox(6, 3.9, 5, 0.9, wall);
    b.at(0, 3.5, 0, () => b.vault(7.3, 3.1, 6.1, roof, 1.35, 6));
    door(b, -1.3, 2.5, 0.7, 2.3);
    b.at(-0.95, 1.25, 2.72, () => b.egg(0.12, 0.12, 0.12, K.gold));
    win(b, 1.4, 2.05, 2.5, 0.62);
    win(b, 0, 2.1, -2.5, 0.62, K.lit, true);
    b.at(0, 5.2, 3.0, () => b.egg(0.45, 0.45, 0.1, KX.frame));
    chimney(b, 1.9, 4.4, 7.1, -1.1);
    flowers(b, 1.4, 3.1, v);
    if (v > 0.5) flowers(b, -2.6, 3, (v * 3.7) % 1);
  },

  townhouse(b, v, era) {
    const h = 8 + Math.floor(v * 3) * 2.4;
    const col = pickV(TOWN, v);
    b.rbox(5.6, h, 5.4, 0.85, col);
    let row = 0;
    for (let y = 2.9; y + 1.2 < h; y += 2.4, row++) {
      for (const x of [-1.4, 1.4]) {
        const lit = (Math.floor(v * 97) + row * 3 + (x > 0 ? 1 : 0)) % 3 !== 0;
        // 楼房窗户多，窗框外侧壁省掉（墙是平的，看不出来）
        windowAt(b, x, y, 2.7, 0, 0.96, 1.24, lit ? K.lit : K.skyBlue, lit, 0);
        windowAt(b, x, y, -2.7, PI, 0.96, 1.24, lit ? K.skyBlue : K.lit, !lit, 0);
      }
      windowAt(b, 2.8, y, 0, PI / 2, 1.1, 1.24, K.skyBlue, false, 0);
      windowAt(b, -2.8, y, 0, -PI / 2, 1.1, 1.24, K.skyBlue, false, 0);
    }
    door(b, 0, 2.7, 0.75, 2.3);
    b.at(0, 2.55, 2.95, () => b.egg(1.5, 0.3, 0.6, pickV(ROOFS, (v * 5.1) % 1))); // 门上的雨棚
    if ((v * 13) % 1 < 0.5) {
      // 折线屋顶
      b.at(0, h - 0.2, 0, () => b.rbox(6, 2.2, 5.8, 1.2, K.slate, 0.62, 0.5));
    } else {
      // 平顶 + 屋顶花园
      b.at(0, h - 0.1, 0, () => b.rbox(6.1, 0.7, 5.9, 0.9, K.iron));
      b.at(-1.3, h + 0.9, -0.9, () => b.egg(1.1, 0.8, 1, K.greenL));
      b.at(-0.3, h + 0.8, -1.5, () => b.egg(0.8, 0.6, 0.8, K.green));
      b.at(1.5, h + 0.55, 1.2, () => b.lathe([[0.5, 0], [0.62, 0.4], [0.55, 1.1]], 7, K.woodD));
    }
    if (era >= 8) {
      const ax = 1.5, ay = h + ((v * 13) % 1 < 0.5 ? 1.9 : 0.6);
      b.tube(ax, ay, 1, ax, ay + 3, 1, 0.09, 0.07, 5, K.iron);
      b.tube(ax - 0.8, ay + 2.4, 1, ax + 0.8, ay + 2.4, 1, 0.06, 0.06, 4, K.iron);
      b.tube(ax - 0.5, ay + 1.8, 1, ax + 0.5, ay + 1.8, 1, 0.06, 0.06, 4, K.iron);
    }
  },

  tower(b, v) {
    const h = 15 + Math.floor(v * 3) * 4;
    if ((v * 11) % 1 < 0.5) {
      // 圆塔：一圈一圈的玻璃和楼板
      const prof = [[3.3, 0]];
      const cols = [K.glassD];
      const n = h > 16 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const y = 2.6 + (i * (h - 5.4)) / (n - 1);
        const r = 3.3 - y * 0.012;
        const band = (Math.floor(v * 50) + i) % 2 === 0 ? K.lit : K.white;
        prof.push([r, y], [r + 0.16, y], [r + 0.16, y + 0.7], [r, y + 0.7]);
        cols.push(K.glass, band, band, K.glass);
      }
      prof.push([3.0, h]);
      cols.push(K.glass);
      b.lathe(prof, 12, cols, true);
      b.at(0, h, 0, () => b.egg(2.6, 1.5, 2.6, K.glassD, 1));
    } else {
      b.rbox(6.2, h, 6.2, 1.5, K.glass);
      let i = 0;
      for (let y = 2.6; y < h - 1.4; y += 3.4, i++) {
        const lit = (Math.floor(v * 50) + i) % 3 === 0;
        b.at(0, y, 0, () => b.rbox(6.5, 0.8, 6.5, 1.65, lit ? K.lit : K.white, 1, 0.2, lit));
      }
      b.at(0, h - 0.1, 0, () => b.rbox(4.4, 1.7, 4.4, 1.2, K.glassD));
    }
    b.tube(0, h + 1.3, 0, 0, h + 4.6, 0, 0.14, 0.08, 5, K.iron);
    b.at(0, h + 4.6, 0, () => b.egg(0.22, 0.22, 0.22, K.flagRed, 0, true));
    door(b, 0, 3.15, 0.9, 2.4, K.glassD);
  },

  bush(b) {
    b.at(-0.9, 0.9, 0, () => b.egg(1.5, 1.25, 1.4, K.greenD));
    b.at(0.9, 1.1, 0.4, () => b.egg(1.7, 1.4, 1.5, K.greenL));
    b.at(0, 1.5, -0.7, () => b.egg(1.3, 1.1, 1.2, K.green));
    for (const [x, y, z] of [[-0.6, 1.9, 0.9], [1.4, 2.2, 1], [0.4, 1.3, 1.9], [-1.7, 1.1, 0.8], [1.9, 1.2, -0.2], [0.2, 2.4, -0.2]]) {
      b.at(x, y, z, () => b.egg(0.26, 0.26, 0.26, K.berry));
    }
  },

  field(b) {
    b.rbox(11.5, 0.3, 9.5, 1.4, K.soil, 1, 0.15);
    for (let x = -4.4; x <= 4.4; x += 2.2) b.at(x, 0.26, 0, () => b.egg(0.55, 0.16, 4.1, K.woodD)); // 垄
    let i = 0;
    for (let x = -4.4; x <= 4.4; x += 2.2) {
      for (let z = -3.6; z <= 3.6; z += 1.8, i++) {
        const h = 0.55 + ((i * 37) % 7) * 0.05;
        const ripe = i % 3 === 0;
        b.at(x, 0.3 + h * 0.8, z, () => b.egg(0.36, h, 0.36, ripe ? K.gold : K.greenL));
      }
    }
    // 稻草人
    b.tube(4.9, 0, -4, 4.9, 2.6, -4, 0.1, 0.1, 5, K.wood);
    b.tube(4.0, 1.9, -4, 5.8, 1.9, -4, 0.09, 0.09, 5, K.wood);
    b.at(4.9, 2.8, -4, () => b.egg(0.42, 0.42, 0.42, K.sandL));
    b.at(4.9, 3.1, -4, () => b.lathe([[0.75, 0], [0.4, 0.12], [0.2, 0.6], [0, 0.7]], 7, K.straw));
  },

  windmill(b) {
    b.lathe([[2.35, 0], [2.0, 4.5], [1.65, 8.8], [1.8, 9.1]], 10, [K.cream, K.cream, K.cream, K.tan], false);
    b.lathe([[2.05, 8.95], [1.75, 10.2], [0.95, 11.1], [0, 11.4]], 10, K.red, false);
    door(b, 0, 2.3, 0.7, 2.2, K.wood);
    win(b, 0, 5.2, 1.9, 0.42, K.dark);
    b.tube(0, 8.05, 1.2, 0, 7.95, 2.25, 0.32, 0.26, 7, K.woodD);
  },

  flint(b) {
    b.at(-1, 0.45, 0, () => b.egg(1.4, 1.05, 1.3, K.rockL));
    b.at(1, 0.6, 0.5, () => b.egg(1.7, 1.15, 1.4, K.rock));
    b.at(0.3, 0.3, -1.2, () => b.egg(0.95, 0.7, 0.9, K.rockD));
    b.at(0.9, 1.5, 0.4, () => b.egg(0.9, 0.35, 0.8, K.rockL));
    // 敲下来的燧石片
    for (const [x, z, a] of [[-1.9, 1.3, 0.4], [-0.4, 1.8, 1.9], [2.2, -0.9, 4]]) {
      b.at(x, 0.2, z, () => {
        b.rotY(a);
        b.cyl(0.32, 0, 0.75, 3, K.dark);
      });
    }
  },

  campfire(b) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      b.at(Math.cos(a) * 1.15, 0.2, Math.sin(a) * 1.15, () => b.egg(0.42, 0.3, 0.38, i % 2 ? K.rock : K.rockL));
    }
    b.tube(-0.95, 0.3, -0.3, 0.95, 0.6, 0.3, 0.2, 0.17, 6, K.woodD);
    b.tube(-0.3, 0.3, 0.95, 0.3, 0.6, -0.95, 0.2, 0.17, 6, K.wood);
    b.tube(-0.7, 0.3, 0.7, 0.6, 0.65, -0.5, 0.17, 0.15, 6, K.woodD);
  },

  forge(b) {
    b.rbox(6, 3.7, 5, 0.9, K.stone);
    b.at(0, 3.4, 0, () => b.vault(6.9, 1.5, 5.9, K.stoneD, 2, 6));
    chimney(b, 1.8, 3.9, 7.5, -1.2, 0.8, K.stoneD, K.iron);
    b.at(-0.8, 0.2, 2.5, () => b.egg(1.15, 2.3, 0.25, K.dark));
    // 铁砧
    b.tube(-4, 0, 2.6, -4, 0.95, 2.6, 0.38, 0.26, 7, K.dark);
    b.at(-4, 0.9, 2.6, () => b.rbox(1.6, 0.5, 0.7, 0.22, K.iron));
    // 水桶
    b.at(2.2, 0, 3.1, () => b.lathe([[0.5, 0.2], [0.68, 0.7], [0.62, 1.25]], 8, [K.wood, K.woodD, K.wood]));
    b.at(2.2, 1.2, 3.1, () => b.egg(0.52, 0.06, 0.52, K.skyBlue));
  },

  factory(b) {
    b.rbox(11, 5.3, 7, 0.9, K.brick);
    for (const x of [-3.65, 0, 3.65]) b.at(x, 5, 0, () => b.vault(3.75, 2, 7.1, K.brickD, 1.25, 5));
    b.at(-4.2, 0, -1.5, () => b.lathe([[1.1, 4.8], [0.95, 7.2], [0.95, 7.2], [0.9, 8.4], [0.9, 8.4], [0.8, 11.9], [0.98, 12.2]], 9,
      [K.stoneD, K.stoneD, K.white, K.white, K.stoneD, K.stoneD, K.iron], false));
    for (const x of [-3.7, -1.2]) win(b, x, 2.5, 3.5, 0.8, K.lit, true);
    b.at(3, 0.2, 3.5, () => b.egg(1.45, 3, 0.25, K.woodD));
    // 墙上的管子
    b.tube(5.55, 1, -2.4, 5.55, 4.2, -2.4, 0.22, 0.22, 6, K.iron);
    b.tube(5.55, 4.2, -2.4, 5.55, 4.2, 2, 0.22, 0.22, 6, K.iron);
    b.at(5.55, 4.2, -2.4, () => b.egg(0.3, 0.3, 0.3, K.iron));
  },

  stone(b) {
    b.rbox(1.9, 6.6, 1.4, 0.65, K.rockL, 0.72, 0.6);
    b.at(-2.3, 0, 0.6, () => {
      b.rotY(0.4);
      b.rbox(1.5, 4.1, 1.2, 0.55, K.rock, 0.78, 0.5);
    });
    b.at(2.2, 0, -0.5, () => {
      b.rotY(-0.3);
      b.rbox(1.4, 3.1, 1.2, 0.55, K.rockD, 0.8, 0.5);
    });
    b.at(0, 4.6, 0.62, () => b.egg(0.42, 0.42, 0.1, K.rockD)); // 刻的圆圈
    b.at(0, 3.3, 0.68, () => b.egg(0.26, 0.26, 0.1, K.rockD));
    b.at(-0.6, 0.25, 1.6, () => b.egg(0.8, 0.3, 0.6, KX.moss));
    b.at(1.2, 0.2, 1.2, () => b.egg(0.5, 0.35, 0.45, K.rockL));
  },

  totem(b) {
    b.lathe([[1.0, 0], [1.1, 0.5], [1.05, 2.1], [0.9, 2.3]], 9, K.red);
    b.at(0, 2.3, 0, () => b.lathe([[0.9, 0], [1.08, 0.3], [1.05, 1.9], [0.9, 2.1]], 9, K.totemY));
    b.at(0, 4.4, 0, () => b.lathe([[0.9, 0], [1.08, 0.3], [1.02, 1.8], [0.7, 2.15]], 9, K.totemT));
    // 翅膀
    b.at(-1.9, 5.4, 0, () => {
      b.rotZ(0.25);
      b.egg(1.5, 0.45, 0.28, K.totemY);
    });
    b.at(1.9, 5.4, 0, () => {
      b.rotZ(-0.25);
      b.egg(1.5, 0.45, 0.28, K.totemY);
    });
    // 两张脸
    for (const y of [5.5, 3.4]) {
      for (const x of [-0.42, 0.42]) {
        b.at(x, y, 0.98, () => b.egg(0.3, 0.3, 0.12, K.white));
        b.at(x, y, 1.06, () => b.egg(0.14, 0.14, 0.08, K.dark, 0, true));
      }
    }
    b.at(0, 4.95, 1.05, () => {
      b.rotX(PI / 2);
      b.cyl(0.26, 0, 0.7, 5, K.orange);
    });
    b.at(0, 2.85, 1.0, () => b.egg(0.5, 0.14, 0.12, K.dark, 0, true));
    b.at(0, 1.2, 1.02, () => b.egg(0.4, 0.4, 0.1, K.totemY));
    b.at(0, 6.45, 0, () => b.lathe([[0.75, 0], [0.5, 0.5], [0, 1.5]], 7, K.red, false));
  },

  granary(b) {
    for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) b.tube(x, 0, z, x * 0.9, 1.6, z * 0.9, 0.24, 0.2, 6, K.wood);
    b.lathe([[2.3, 1.4], [2.8, 2.6], [2.75, 4.1], [2.35, 5.1]], 10, [C('#d1a765'), C('#e0b877'), C('#e0b877'), C('#d1a765')], false, true);
    coneRoof(b, 5, 3.3, 2.7, K.thatch, KX.thatchD);
    b.at(0, 2.9, 2.75, () => b.egg(0.55, 0.85, 0.18, K.woodD));
    // 梯子
    b.tube(-0.4, 0, 3.6, -0.4, 2.3, 2.85, 0.07, 0.07, 4, K.woodD);
    b.tube(0.4, 0, 3.6, 0.4, 2.3, 2.85, 0.07, 0.07, 4, K.woodD);
    for (const k of [0.25, 0.5, 0.75]) b.tube(-0.4, 2.3 * k, 3.6 - 0.75 * k, 0.4, 2.3 * k, 3.6 - 0.75 * k, 0.06, 0.06, 4, K.woodD);
  },

  ziggurat(b) {
    b.rbox(12, 3.1, 12, 1, K.sand, 0.94, 0.4);
    b.at(0, 3, 0, () => b.rbox(8.6, 2.9, 8.6, 0.9, K.sandD, 0.94, 0.4));
    b.at(0, 5.8, 0, () => b.rbox(5.2, 2.7, 5.2, 0.8, K.sandDD, 0.94, 0.4));
    b.at(0, 0, 4.8, () => b.rbox(2.4, 3.1, 3, 0.3, K.sandL, 1, 0.15));
    b.at(0, 3, 3.3, () => b.rbox(2.4, 2.9, 2.6, 0.3, K.sandL, 1, 0.15));
    b.at(0, 5.8, 2, () => b.rbox(2.4, 2.7, 1.6, 0.3, K.sandL, 1, 0.15));
    b.at(0, 8.4, 0, () => b.lathe([[0.95, 0], [1.05, 0.5], [0.8, 1.0], [1.0, 1.2]], 8, K.coral));
    // 每层角上的小金球
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.at(sx * 5.1, 3.3, sz * 5.1, () => b.egg(0.4, 0.4, 0.4, K.gold));
      b.at(sx * 3.5, 6.1, sz * 3.5, () => b.egg(0.32, 0.32, 0.32, K.gold));
    }
  },

  temple(b) {
    b.rbox(12.5, 1, 8.5, 0.5, K.marbleD, 1, 0.2);
    for (const x of [-5, -1.7, 1.7, 5]) {
      for (const z of [3.4, -3.4]) {
        b.at(x, 0.9, z, () => b.lathe([[0.7, 0], [0.52, 0.35], [0.56, 2.4], [0.48, 4.4], [0.68, 4.8]], 7, K.marble, false));
      }
    }
    b.at(0, 0.9, 0, () => b.rbox(7.4, 4.8, 4.8, 0.6, C('#ece4d2')));
    b.at(0, 5.6, 0, () => b.rbox(12.5, 0.9, 8.5, 0.4, K.marbleD, 1, 0.2));
    b.at(0, 6.4, 0, () => b.vault(12.5, 2.5, 8.5, K.marble, 1.15, 6));
    b.at(0, 7.3, 4.3, () => b.egg(0.55, 0.55, 0.3, K.gold));
    b.at(0, 1.1, 2.45, () => b.egg(0.95, 2.6, 0.2, C('#7a6b9a')));
    b.at(0, 9, 0, () => b.egg(0.4, 0.4, 0.4, K.gold));
  },

  castle(b) {
    b.rbox(4.6, 8, 4.6, 0.9, K.castle);
    b.at(0, 7.6, 0, () => b.rbox(5.2, 1, 5.2, 0.9, K.castleD, 1, 0.25));
    coneRoof(b, 8.6, 3, 2.6, K.red);
    win(b, 0, 5.4, 2.3, 0.5, K.dark);
    for (const z of [5, -5]) b.at(0, 0, z, () => b.rbox(10, 4.3, 1, 0.35, K.castleD, 1, 0.2));
    for (const x of [5, -5]) b.at(x, 0, 0, () => b.rbox(1, 4.3, 10, 0.35, K.castleD, 1, 0.2));
    // 城垛
    for (const k of [-3, -1, 1, 3]) {
      b.at(k, 4.2, 5, () => b.rbox(0.9, 0.8, 1.05, 0.25, K.castle));
      b.at(k, 4.2, -5, () => b.rbox(0.9, 0.8, 1.05, 0.25, K.castle));
      b.at(5, 4.2, k, () => b.rbox(1.05, 0.8, 0.9, 0.25, K.castle));
      b.at(-5, 4.2, k, () => b.rbox(1.05, 0.8, 0.9, 0.25, K.castle));
    }
    for (const x of [5, -5]) {
      for (const z of [5, -5]) {
        b.at(x, 0, z, () => b.lathe([[1.5, 0], [1.4, 5.9], [1.75, 6.3], [1.75, 6.6]], 9, K.castle, false));
        b.at(x, 0, z, () => coneRoof(b, 6.5, 1.95, 2.4, K.slate, KX.slateD));
      }
    }
    b.at(0, 0.2, 5.5, () => b.egg(1.15, 3, 0.25, K.dark));
    b.tube(0, 11, 0, 0, 13.3, 0, 0.09, 0.07, 5, K.iron);
    b.at(0, 13.3, 0, () => b.egg(0.16, 0.16, 0.16, K.gold));
  },

  observatory(b) {
    b.lathe([[3.75, 0], [3.6, 0.6], [3.6, 3.2], [3.75, 3.5]], 12, [C('#d9d2e6'), C('#ece6f5'), C('#ece6f5'), C('#d9d2e6')], false);
    b.at(0, 3.4, 0, () => b.egg(3.6, 3.6, 3.6, K.glass, 1));
    b.tube(0, 4.6, 1, 0, 7.6, 3.4, 0.62, 0.72, 9, K.iron);
    b.tube(0, 7.45, 3.28, 0, 7.9, 3.64, 0.8, 0.8, 9, K.gold);
    b.at(0, 7.85, 3.6, () => {
      b.rotX(0.67);
      b.egg(0.68, 0.1, 0.68, K.skyBlue, 0, true);
    });
    door(b, 0, 3.6, 0.75, 2.2, C('#7a6b9a'));
    winSide(b, 3.62, 1.9, 0, 0.5);
    winSide(b, -3.62, 1.9, 0, 0.5);
  },

  clocktower(b) {
    b.rbox(3.4, 12, 3.4, 0.7, C('#d9c7a3'));
    b.at(0, 7.3, 0, () => b.rbox(3.95, 0.6, 3.95, 0.7, C('#b9a47c'), 1, 0.2));
    b.at(0, 11.6, 0, () => b.rbox(3.95, 0.6, 3.95, 0.7, C('#b9a47c'), 1, 0.2));
    coneRoof(b, 12.2, 2.7, 3.2, K.slate, KX.slateD);
    b.at(0, 15.4, 0, () => b.egg(0.3, 0.3, 0.3, K.gold));
    for (let i = 0; i < 4; i++) {
      b.push();
      b.rotY((i * PI) / 2);
      b.at(0, 9.75, 1.72, () => b.egg(1.1, 1.1, 0.12, C('#b9a47c')));
      b.at(0, 9.75, 1.8, () => b.egg(0.92, 0.92, 0.1, K.cream, 0, true));
      b.beam(0, 9.75, 1.92, 0, 10.5, 1.92, 0.14, K.dark, true);
      b.beam(0, 9.75, 1.92, 0.5, 9.75, 1.92, 0.14, K.dark, true);
      b.pop();
    }
    door(b, 0, 1.7, 0.7, 2.2);
    win(b, 0, 5, 1.7, 0.42, K.dark);
  },

  radiotower(b) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.tube(sx * 2.2, 0, sz * 2.2, sx * 0.25, 15, sz * 0.25, 0.22, 0.14, 6, K.flagRed);
    for (const y of [4, 8, 12]) {
      const hw = 2.2 - (1.95 * y) / 15;
      b.tube(-hw, y, -hw, hw, y, -hw, 0.12, 0.12, 5, K.cream);
      b.tube(hw, y, -hw, hw, y, hw, 0.12, 0.12, 5, K.cream);
      b.tube(hw, y, hw, -hw, y, hw, 0.12, 0.12, 5, K.cream);
      b.tube(-hw, y, hw, -hw, y, -hw, 0.12, 0.12, 5, K.cream);
    }
    b.tube(0, 15, 0, 0, 18, 0, 0.13, 0.08, 5, K.cream);
    b.at(0, 15, 0, () => b.egg(0.4, 0.3, 0.4, K.flagRed));
    // 圆盘天线
    b.at(0.9, 10.2, 0.9, () => {
      b.rotY(PI / 4);
      b.rotX(1.1);
      b.lathe([[0, 0], [0.7, 0.12], [1.1, 0.42]], 9, K.white, false);
      b.tube(0, 0, 0, 0, 0.7, 0, 0.05, 0.05, 4, K.iron);
    });
  },

  rocket(b) {
    b.lathe([[4.5, 0], [4.45, 0.4], [4.1, 0.55]], 12, [KX.padD, KX.pad, KX.pad]);
    b.at(0.8, 0.5, 0, () => {
      b.lathe([[0.75, 0], [1.25, 0.7], [1.36, 2.6], [1.36, 2.6], [1.36, 3.2], [1.36, 3.2], [1.3, 5.2], [1.05, 6.9], [1.05, 6.9], [0.55, 8.4], [0, 9.4]], 10,
        [K.iron, K.white, K.white, K.flagRed, K.flagRed, K.white, K.white, K.white, K.flagRed, K.flagRed, K.flagRed], false);
      for (let i = 0; i < 3; i++) {
        b.push();
        b.rotY((i / 3) * TAU + 0.5);
        b.at(1.75, 0, 0, () => b.rbox(1.5, 2.6, 0.3, 0.14, K.flagRed, 0.35, 0.1));
        b.pop();
      }
      b.at(0, 5.3, 1.24, () => b.egg(0.55, 0.55, 0.14, K.white));
      b.at(0, 5.3, 1.32, () => b.egg(0.4, 0.4, 0.12, K.skyBlue));
    });
    b.tube(-2.2, 0.5, 0, -2.2, 8.6, 0, 0.3, 0.26, 6, K.coral);
    b.tube(-2.2, 6, 0, -0.5, 6, 0, 0.18, 0.18, 5, K.coral);
    b.tube(-2.2, 3, 0, -0.5, 3, 0, 0.18, 0.18, 5, K.coral);
    b.at(-2.2, 8.6, 0, () => b.egg(0.4, 0.4, 0.4, K.gold));
  },
};

export function buildBuilding(b, type, v, era) {
  b.push();
  b.translate(0, -0.25, 0); // 稍微埋进地里一点，免得在球面上悬空
  BUILD[type]?.(b, v, era);
  b.pop();
}

// ───── 建筑的动态部分（每帧重画）：火焰、风车叶片、旗子、灯 ─────
/** 一团火：橙色的火苗，里面一根更高的黄色火芯，会跳、会左右晃 */
export function flame(b, t, s) {
  const f = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 15.3) * 0.08;
  b.push();
  b.rotZ(Math.sin(t * 6.1) * 0.09);
  b.scale(s, s * f, s);
  b.lathe([[0, 0], [0.72, 0.4], [0.6, 1.05], [0.22, 1.75], [0, 2.1]], 7, K.orange, false, false, true);
  b.lathe([[0, 0.3], [0.36, 0.8], [0.26, 1.7], [0, 2.75]], 6, K.gold, false, false, true);
  b.pop();
}

const FX = {
  campfire(b, t) {
    b.at(0, 0.3, 0, () => flame(b, t, 1));
  },
  forge(b, t) {
    const f = 0.8 + Math.sin(t * 8) * 0.15;
    b.at(-0.8, 0.2, 2.62, () => b.egg(0.8, 1.5 * f, 0.14, K.orange, 0, true));
    b.at(-0.8, 0.2, 2.7, () => b.egg(0.45, 0.8 * f, 0.1, K.gold, 0, true));
  },
  windmill(b, t) {
    b.push();
    b.translate(0, 7.95, 2.2);
    b.egg(0.42, 0.42, 0.3, K.woodD);
    b.rotZ(t * 0.8);
    for (let i = 0; i < 4; i++) {
      b.rotZ(TAU / 4);
      b.tube(0, 0, 0, 0, 5.3, 0, 0.11, 0.07, 5, K.woodD);
      b.at(0.5, 1, 0, () => b.box(0.95, 4.2, 0.1, K.white, 0.8));
    }
    b.pop();
  },
  castle(b, t) {
    const w = Math.sin(t * 5) * 0.25;
    b.push();
    b.translate(0, 12, 0);
    b.rotY(w);
    b.at(0.55, 0, 0, () => b.box(1.1, 1.1, 0.1, K.flagRed));
    b.translate(1.1, 0, 0);
    b.rotY(Math.sin(t * 5 + 1.2) * 0.45);
    b.at(0.45, 0.1, 0, () => b.box(0.9, 0.9, 0.1, K.flagRed, 0.6));
    b.pop();
  },
  radiotower(b, t) {
    b.at(0, 18.3, 0, () => b.egg(0.5, 0.5, 0.5, Math.sin(t * 4) > 0 ? K.gold : K.flagRed, 0, true));
  },
  ziggurat(b, t) {
    b.at(0, 9.4, 0, () => flame(b, t, 0.7));
  },
};

export function buildingFx(b, type, t) {
  const fx = FX[type];
  if (!fx) return;
  b.push();
  b.translate(0, -0.25, 0);
  fx(b, t);
  b.pop();
}

/** 哪些建筑会冒烟，以及烟从哪里冒出来 */
export const SMOKE_AT = { forge: [1.8, 7.6, -1.2], factory: [-4.2, 12.4, -1.5], rocket: [1.6, 0.6, 1] };

export function buildSmoke(b, t, seed) {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.28 + i / 3 + seed) % 1;
    b.at(Math.sin(p * 5 + i) * 0.8, p * 6.5, Math.cos(p * 4 + i) * 0.5, () =>
      b.ball(0.7 + p * 1.3, C('#ece8f5', (1 - p) * 0.5), 0, true)
    );
  }
}

// ───── 树、灌木、石头 ─────
const LEAF = [C('#4fae6a'), C('#63c07c'), C('#3f9a5c'), C('#7ccf7a'), C('#58b56e')];
const LEAF_WARM = [C('#8fcf6a'), C('#b5d66a'), C('#6fbf6a')];
const FRUIT = [C('#ff6b6b'), C('#ffb84d'), C('#ff8ab0')];
const MOSS = C('#7fbf6a');
const LEAF_AUTUMN = [C('#e8703a'), C('#f0a03c'), C('#d9503c'), C('#f2c14e')];
const LEAF_BLOSSOM = [C('#ffb3cf'), C('#ffd0e0'), C('#ff9bc0'), C('#fff0f5')];
const SNOW_CAP = C('#f4f8ff');
const CACTUS = C('#4fa878'), CACTUS_L = C('#6cc08c'), CACTUS_F = C('#ff8fb0');
const SANDROCK = C('#d9925f'), SANDROCK_L = C('#e8ab74'), SANDROCK_D = C('#c27a4c');

/** 椰子树：弯弯的树干，一把往下垂的长叶子 */
function buildPalm(b, v, bend) {
  b.tube(0, 0, 0, bend * 0.35, 2.4, 0, 0.42, 0.32, 6, K.wood);
  b.tube(bend * 0.35, 2.4, 0, bend, 5.0, 0, 0.32, 0.24, 6, K.wood);
  b.at(bend, 5.0, 0, () => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + v * 5;
      const x = Math.cos(a), z = Math.sin(a);
      const col = i % 2 ? K.green : K.greenL;
      b.tube(0, 0.1, 0, x * 1.4, 0.55, z * 1.4, 0.16, 0.34, 4, col);
      b.tube(x * 1.4, 0.55, z * 1.4, x * 2.7, -0.35, z * 2.7, 0.34, 0.06, 4, col);
    }
    b.at(0.25, -0.15, 0.2, () => b.ball(0.28, K.woodD, 0));
    b.at(-0.25, -0.15, -0.1, () => b.ball(0.28, K.woodD, 0));
  });
}

/** 仙人掌：一根主干，一两条弯上去的胳膊，有的顶上开花 */
function buildCactus(b, v, v2, v3) {
  const h = 3.2 + v2 * 1.4;
  b.tube(0, 0, 0, 0, h, 0, 0.62, 0.55, 8, CACTUS);
  b.at(0, h, 0, () => b.egg(0.55, 0.5, 0.55, CACTUS_L, 0));
  const arm = (side, y, up) => {
    b.tube(0, y, 0, side * 1.25, y + 0.15, 0, 0.36, 0.36, 7, CACTUS);
    b.at(side * 1.25, y + 0.15, 0, () => b.egg(0.4, 0.4, 0.4, CACTUS, 0));
    b.tube(side * 1.25, y + 0.15, 0, side * 1.3, y + up, 0, 0.36, 0.32, 7, CACTUS);
    b.at(side * 1.3, y + up, 0, () => b.egg(0.33, 0.33, 0.33, CACTUS_L, 0));
  };
  arm(1, 1.1 + v3 * 0.5, 1.3 + v2);
  if (v > 0.35) arm(-1, 1.6 + v3 * 0.4, 1.8 + v3);
  if (v3 < 0.5) b.at(0, h + 0.45, 0, () => b.ball(0.26, CACTUS_F, 0));
}

/** d.look：长在哪种地貌上（terrain.js），决定颜色和样子；普通草地上是 null */

export function buildDeco(b, d) {
  const v = d.v;
  const v2 = (v * 7.13) % 1;
  const v3 = (v * 13.7) % 1;
  b.push();
  b.translate(0, -0.2, 0);
  b.rotY(d.yaw);
  b.scale(d.s);
  if (d.look === 'palm') buildPalm(b, v, 0.9 + v2 * 0.8);
  else if (d.look === 'desert' && d.kind === 'shrub') buildCactus(b, v, v2, v3);
  else if (d.kind === 'tree') {
    // 阔叶树：略歪的树干，几团大小不一的树冠；有的结果子，有的是瘦高的
    const lean = (v2 - 0.5) * 0.7;
    const tall = v3 > 0.7;
    const trunkH = tall ? 3.6 : 2.9;
    b.tube(0, 0, 0, lean, trunkH, 0, 0.62, 0.36, 6, K.wood);
    b.tube(lean * 0.6, trunkH * 0.62, 0, lean + 1.1, trunkH + 0.5, 0.5, 0.2, 0.12, 4, K.woodD);
    const pal = d.look === 'autumn' ? LEAF_AUTUMN : d.look === 'blossom' ? LEAF_BLOSSOM : v < 0.25 ? LEAF_WARM : LEAF;
    const c0 = pal[Math.floor(v2 * pal.length) % pal.length];
    const c1 = pal[(Math.floor(v2 * pal.length) + 1) % pal.length];
    const c2 = pal[(Math.floor(v2 * pal.length) + 2) % pal.length];
    b.push();
    b.translate(lean, trunkH + 1.3, 0);
    if (tall) {
      b.egg(1.7, 2.9, 1.7, c0, 0);
      b.at(0.5, 1.5, 0.3, () => b.egg(1.1, 1.6, 1.1, c1, 0));
      b.at(-0.7, -0.6, -0.4, () => b.egg(1.2, 1.4, 1.2, c2, 0));
    } else {
      b.egg(2.5, 2.1, 2.4, c0, 0);
      b.at(1.5, -0.5, 0.7, () => b.egg(1.6, 1.4, 1.6, c2, 0));
      b.at(-1.3, -0.3, -0.8, () => b.egg(1.8, 1.5, 1.7, c1, 0));
      b.at(0.2, 1.3, -0.2, () => b.egg(1.5, 1.1, 1.5, c1, 0));
      if (v3 < 0.22) {
        const f = FRUIT[Math.floor(v2 * 3) % 3];
        for (let i = 0; i < 4; i++) {
          const a = i * 1.7 + v * 6;
          b.at(Math.cos(a) * 2.1, -0.4 + (i % 2) * 0.9, Math.sin(a) * 2.0, () => b.ball(0.32, f, 0));
        }
      }
    }
    b.pop();
  } else if (d.kind === 'pine') {
    // 针叶树：三层往下垂的伞盖，越往上越小
    b.tube(0, 0, 0, 0, 2.2, 0, 0.48, 0.3, 6, K.woodD);
    const dark = v < 0.5;
    const tier = (y, r, h, col) =>
      b.at(0, y, 0, () => b.lathe([[r, 0], [r * 0.92, 0.25], [r * 0.42, h * 0.55], [0, h]], 7, col, false, true));
    tier(1.3, 2.5, 3.0, dark ? K.pine : K.pineL);
    tier(3.0, 1.9, 2.7, dark ? K.pineL : K.pine);
    tier(4.7, 1.25, 2.4, dark ? K.pine : K.pineL);
    if (d.look === 'snow') {
      // 每层伞盖上积着雪
      tier(2.15, 1.75, 2.0, SNOW_CAP);
      tier(3.85, 1.3, 1.8, SNOW_CAP);
      tier(5.45, 0.85, 1.75, SNOW_CAP);
    }
  } else if (d.kind === 'shrub') {
    // 灌木：三团叶子，有的开花或结浆果
    b.at(-0.6, 0.7, 0, () => b.egg(1.1, 0.95, 1.05, K.greenD, 0));
    b.at(0.6, 0.8, 0.3, () => b.egg(1.25, 1.05, 1.15, K.green, 0));
    b.at(0.05, 1.2, -0.4, () => b.egg(0.9, 0.8, 0.9, K.greenL, 0));
    if (v3 < 0.6) {
      const f = v3 < 0.3 ? K.berry : FRUIT[Math.floor(v2 * 3) % 3];
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + v * 6;
        b.at(Math.cos(a) * 0.9, 1.0 + (i % 2) * 0.4, Math.sin(a) * 0.8, () => b.ball(0.22, f, 0));
      }
    }
  } else {
    // 石头：一大一小两块，顶上亮一些；有的长了苔藓
    const hot = d.look === 'desert';
    const c = hot ? SANDROCK : v < 0.5 ? K.rock : K.rockL;
    b.at(0, 0.55, 0, () => {
      b.rotZ((v2 - 0.5) * 0.5);
      b.egg(1.55, 0.95, 1.25, c, 0);
    });
    b.at(1.1, 0.35, 0.5, () => b.egg(0.8, 0.55, 0.7, hot ? SANDROCK_D : K.rockD, 0));
    b.at(-0.2, 1.05, -0.1, () => b.egg(0.9, 0.4, 0.75, d.look === 'snow' ? SNOW_CAP : hot ? SANDROCK_L : K.rockL, 0));
    if (v3 < 0.35 && !d.look) b.at(-0.5, 0.95, 0.4, () => b.egg(0.6, 0.25, 0.5, MOSS, 0));
  }
  b.pop();
}

// ───── 物品（文物） ─────
export const INTERP_COLORS = { tool: C('#5fd4b8'), toy: C('#7cc4ff'), weapon: C('#ff6b6b'), relic: C('#ffd166') };

const BRASS = C('#c9a45c');
const BRASS_L = C('#e0c36a');
const ROPE_L = C('#d7b25e');
const DUCK = C('#ffd84d');
const DUCK_D = C('#f5c331');
const SCREEN_B = C('#9fe3ff');
const BRONZE = C('#c98a4b');
const BRONZE_M = C('#dba25e');
const BRONZE_D = C('#b9793f');
const BRONZE_L = C('#f3c98a');
const FACE = C('#b9a3ef'); // 自拍屏幕里那张居民的脸

/** 石碑上的一个字：几种简单的笔画，贴在 z = 0 的面上 */
function glyph(b, kind, col) {
  const dab = (x, y, rx, ry) => b.at(x, y, 0, () => b.egg(rx, ry, 0.04, col, 0, true));
  if (kind === 0) {
    dab(0, 0, 0.05, 0.2);
    dab(0, 0.17, 0.17, 0.05);
  } else if (kind === 1) {
    dab(0, 0, 0.18, 0.18);
    b.at(0, 0, 0.02, () => b.egg(0.09, 0.09, 0.04, K.rockL, 0, true));
    b.at(0, 0, -0.02, () => b.egg(0.09, 0.09, 0.04, K.rockL, 0, true));
  } else if (kind === 2) {
    dab(-0.1, 0.08, 0.07, 0.07);
    dab(0.1, -0.08, 0.07, 0.07);
  } else if (kind === 3) {
    b.tube(-0.15, -0.17, 0, 0, 0.18, 0, 0.045, 0.045, 4, col, true);
    b.tube(0.15, -0.17, 0, 0, 0.18, 0, 0.045, 0.045, 4, col, true);
  } else {
    dab(0, 0.13, 0.18, 0.045);
    dab(0, 0, 0.12, 0.045);
    dab(0, -0.13, 0.18, 0.045);
  }
}

/** 一条折线圆管：pts 是 [x, y, z] 列表，拐弯处补一个小球，看起来是弯的 */
function pipe(b, pts, r, sides, col, unlit = false) {
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    b.tube(p[0], p[1], p[2], q[0], q[1], q[2], r, r, sides, col, unlit);
    if (i > 0) b.at(p[0], p[1], p[2], () => b.egg(r, r, r, col, 0, unlit));
  }
}

const ITEMS = {
  rope(b) {
    b.at(0, 0.28, 0, () => b.egg(1.35, 0.3, 1.35, K.straw));
    b.at(0, 0.68, 0, () => b.egg(1.15, 0.28, 1.15, ROPE_L));
    b.at(0, 1.04, 0, () => b.egg(0.9, 0.26, 0.9, K.straw));
    b.at(0, 1.2, 0, () => b.egg(0.45, 0.14, 0.45, K.woodD));
    pipe(b, [[0.7, 1.15, 0.2], [1.3, 0.95, 0.5], [1.75, 0.35, 0.75], [2.1, 0.2, 0.4]], 0.14, 5, ROPE_L);
    b.at(2.1, 0.22, 0.4, () => b.egg(0.24, 0.24, 0.24, K.straw));
  },
  ember(b) {
    // 一圈石头围着
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3;
      b.at(Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.5, () => b.egg(0.42, 0.3, 0.36, i % 2 ? K.rock : K.rockL));
    }
    // 三根柴搭成一个尖
    for (let i = 0; i < 3; i++) {
      const cx = Math.cos((i / 3) * TAU), cz = Math.sin((i / 3) * TAU);
      b.tube(cx * 1.1, 0.15, cz * 1.1, -cx * 0.25, 1.1, -cz * 0.25, 0.2, 0.15, 6, i % 2 ? K.wood : K.woodD);
      b.at(cx * 1.1, 0.15, cz * 1.1, () => b.egg(0.2, 0.2, 0.2, K.orange, 0, true));
    }
    // 三层火苗，外橙、中黄、芯发白
    b.at(0, 0.3, 0, () => {
      b.lathe([[0, 0], [0.8, 0.45], [0.66, 1.1], [0.24, 1.85], [0, 2.3]], 7, K.orange, false, false, true);
      b.lathe([[0, 0.3], [0.44, 0.85], [0.3, 1.75], [0, 2.75]], 6, K.gold, false, false, true);
      b.lathe([[0, 0.55], [0.2, 0.95], [0.12, 1.5], [0, 2.0]], 5, K.lit, false, false, true);
    });
    b.at(0.55, 0.35, 0.3, () => b.lathe([[0, 0], [0.3, 0.3], [0.16, 0.8], [0, 1.2]], 5, K.orange, false, false, true));
    b.at(-0.5, 0.35, -0.35, () => b.lathe([[0, 0], [0.26, 0.26], [0.14, 0.7], [0, 1.0]], 5, K.gold, false, false, true));
    for (const [x, y, z] of [[0.3, 3.2, 0.1], [-0.25, 3.6, -0.15], [0.1, 4.0, 0.25]]) b.at(x, y, z, () => b.egg(0.07, 0.1, 0.07, K.gold, 0, true));
  },
  pot(b) {
    b.lathe([[0.55, 0], [1.1, 0.45], [1.3, 1.05], [1.05, 1.65], [0.72, 2.0], [0.95, 2.3]], 10,
      [K.brickD, K.brick, K.cream, K.brick, K.brick, K.brickD], false);
    b.at(0, 2.22, 0, () => b.egg(0.82, 0.06, 0.82, K.dark));
    for (const s of [-1, 1]) pipe(b, [[s * 0.8, 1.95, 0], [s * 1.3, 1.85, 0], [s * 1.35, 1.35, 0], [s * 1.2, 1.2, 0]], 0.1, 5, K.brickD);
    // 腰上一圈彩绘的点
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      b.at(Math.cos(a) * 1.3, 1.05, Math.sin(a) * 1.3, () => b.egg(0.13, 0.13, 0.13, i % 2 ? K.dark : K.brickD, 0, true));
    }
  },
  fishhook(b) {
    const pts = [[0, 2.9, 0], [0, 1.0, 0]];
    for (let i = 1; i <= 6; i++) {
      const a = PI + (i / 6) * (PI + 0.5);
      pts.push([0.62 + Math.cos(a) * 0.62, 1.0 + Math.sin(a) * 0.62, 0]);
    }
    pipe(b, pts, 0.15, 6, K.iron);
    const tip = pts[pts.length - 1];
    b.tube(tip[0], tip[1], tip[2], tip[0] + 0.1, tip[1] + 0.45, 0, 0.15, 0.02, 5, K.iron);
    b.tube(tip[0], tip[1] + 0.1, 0, tip[0] - 0.3, tip[1] - 0.1, 0, 0.09, 0.02, 4, K.iron);
    b.at(0, 3.05, 0, () => b.egg(0.3, 0.3, 0.14, K.iron));
    b.at(0, 3.05, 0, () => b.egg(0.13, 0.13, 0.16, K.dark));
    pipe(b, [[0, 3.2, 0], [-0.5, 2.6, 0.2], [-0.9, 1.2, 0.3], [-0.7, 0.2, 0.5]], 0.04, 4, K.cream);
  },
  seeds(b) {
    b.lathe([[0.85, 0], [1.25, 0.5], [1.2, 1.2], [0.6, 1.75], [0.45, 1.9], [0.8, 2.3]], 9,
      [K.tan, K.tan, K.tan, K.tan, K.woodD, K.tan], false);
    b.at(0, 2.2, 0, () => b.egg(0.6, 0.12, 0.6, K.gold));
    for (const [x, z] of [[1.5, 0.3], [1.2, -0.8], [-1.4, 0.6], [-1.1, -0.9]]) b.at(x, 0.2, z, () => b.egg(0.24, 0.18, 0.3, K.gold));
    // 已经冒头的一棵芽
    b.tube(1.6, 0.1, -0.2, 1.65, 0.8, -0.2, 0.06, 0.05, 4, K.greenL);
    b.at(1.4, 0.9, -0.2, () => b.egg(0.3, 0.1, 0.18, K.greenL));
    b.at(1.9, 0.95, -0.2, () => b.egg(0.3, 0.1, 0.18, K.green));
  },
  wheel(b) {
    // 立着的石轮，穿着一根木轴，两边用木楔垫住
    b.push();
    b.translate(0, 1.98, 0);
    b.rotX(PI / 2);
    b.lathe([[0.34, -0.34], [1.5, -0.4], [1.95, -0.24], [1.95, 0.24], [1.5, 0.4], [0.34, 0.34]], 14,
      [K.rockL, K.rockL, K.rockD, K.rockD, K.rockL, K.rockL], false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      for (const side of [-1, 1]) b.at(Math.cos(a) * 1.02, side * 0.38, Math.sin(a) * 1.02, () => b.egg(0.24, 0.06, 0.24, K.rockD, 0, true));
    }
    b.egg(0.5, 0.55, 0.5, K.woodD);
    b.tube(0, -1.0, 0, 0, 1.0, 0, 0.2, 0.2, 6, K.wood);
    for (const side of [-1, 1]) b.at(0, side * 1.0, 0, () => b.egg(0.24, 0.12, 0.24, K.woodD));
    b.pop();
    for (const side of [-1, 1]) b.at(side * 1.3, 0, 0, () => b.rbox(0.9, 0.5, 1.2, 0.2, K.wood, 0.7, 0.12));
  },
  bronze(b) {
    // 三块铜锭叠成品字，顶面有一道亮光
    const ingot = (x, y, z, rot, col) =>
      b.at(x, y, z, () => {
        b.rotY(rot);
        b.rbox(2.0, 0.62, 1.0, 0.22, col, 0.78, 0.14);
        b.at(0, 0.6, 0, () => b.rbox(1.2, 0.06, 0.46, 0.12, BRONZE_L, 1, 0.02));
      });
    ingot(-0.3, 0, 0.6, 0.12, BRONZE);
    ingot(0.3, 0, -0.6, -0.1, BRONZE_D);
    ingot(0, 0.6, 0, 0.55, BRONZE_M);
    b.at(0.55, 1.75, 0.25, () => {
      b.egg(0.07, 0.26, 0.07, K.white, 0, true);
      b.egg(0.26, 0.07, 0.07, K.white, 0, true);
    });
  },
  flute(b) {
    // 横放在两个小木叉上，孔朝上
    for (const x of [-1.05, 1.05]) {
      b.at(x, 0.06, 0, () => b.egg(0.32, 0.14, 0.32, K.wood));
      b.tube(x, 0, 0, x, 0.72, 0, 0.13, 0.11, 5, K.woodD);
      for (const side of [-1, 1]) b.tube(x, 0.68, 0, x, 1.08, side * 0.3, 0.09, 0.07, 5, K.woodD);
    }
    b.tube(-1.8, 1.0, 0, 1.75, 1.0, 0, 0.28, 0.25, 8, K.sandL);
    b.at(-1.8, 1.0, 0, () => b.egg(0.28, 0.28, 0.28, K.sandL));
    b.tube(1.65, 1.0, 0, 1.85, 1.0, 0, 0.27, 0.27, 8, K.woodD);
    b.at(1.85, 1.0, 0, () => b.egg(0.19, 0.19, 0.19, K.dark));
    b.at(-1.4, 1.25, 0, () => b.egg(0.16, 0.06, 0.12, K.dark, 0, true));
    for (let i = 0; i < 5; i++) b.at(-0.7 + i * 0.45, 1.24, 0, () => b.egg(0.1, 0.05, 0.1, K.dark, 0, true));
    for (const x of [-1.62, 1.3]) b.tube(x, 1.0, 0, x + 0.14, 1.0, 0, 0.3, 0.3, 8, K.flagRed);
    // 挂着的穗子
    pipe(b, [[1.37, 0.8, 0.22], [1.45, 0.5, 0.36], [1.42, 0.28, 0.4]], 0.04, 4, K.flagRed);
    b.at(1.42, 0.22, 0.4, () => b.lathe([[0.04, 0.3], [0.16, 0.1], [0.12, -0.12]], 5, K.gold));
  },
  alphabet(b) {
    // 一块立着的石碑：圆拱顶，两面都刻着字，每行开头一个上了颜色
    b.rbox(2.7, 0.4, 1.35, 0.3, K.rockD, 1, 0.12);
    b.at(0, 0.35, 0, () => b.rbox(2.1, 2.1, 0.56, 0.25, K.rockL, 1, 0.02));
    b.at(0, 2.42, 0, () => b.vault(2.1, 0.8, 0.56, K.rockL, 2, 6));
    const inks = [K.coral, KX.teal, K.gold];
    for (const side of [-1, 1]) {
      const z = side * 0.3;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const ink = col === 0 ? inks[row] : K.dark;
          b.at((col - 1) * 0.6 * side, 2.25 - row * 0.62, z, () => glyph(b, (row * 3 + col + (side > 0 ? 0 : 2)) % 5, ink));
        }
      }
    }
    b.at(-1.0, 0.42, 0.45, () => b.egg(0.3, 0.14, 0.24, KX.moss));
  },
  abacus(b) {
    for (const x of [-1.3, 1.3]) b.tube(x, 0, 0, x, 2.35, 0, 0.14, 0.14, 6, K.wood);
    for (const y of [0.12, 2.3]) b.tube(-1.3, y, 0, 1.3, y, 0, 0.14, 0.14, 6, K.wood);
    for (const x of [-1.3, 1.3]) for (const y of [0.12, 2.3]) b.at(x, y, 0, () => b.egg(0.18, 0.18, 0.18, K.woodD));
    const cols = [K.flagRed, K.gold, K.skyBlue];
    for (let i = 0; i < 3; i++) {
      const y = 0.7 + i * 0.52;
      b.tube(-1.2, y, 0, 1.2, y, 0, 0.045, 0.045, 4, K.iron);
      for (const x of [-0.95, -0.55, 0.15 + i * 0.22, 0.95]) b.at(x, y, 0, () => b.egg(0.17, 0.24, 0.24, cols[i]));
    }
  },
  compass(b) {
    b.lathe([[1.15, 0], [1.35, 0.15], [1.35, 0.4], [1.2, 0.5]], 12, [BRASS, BRASS_L, BRASS_L, BRASS], false, true);
    b.at(0, 0.47, 0, () => b.disc(1.18, 12, K.cream, true));
    b.at(0, 0.5, 0, () => {
      b.rotZ(-PI / 2);
      b.cyl(0.17, 0, 0.85, 4, K.flagRed, true);
    });
    b.at(0, 0.5, 0, () => {
      b.rotZ(PI / 2);
      b.cyl(0.17, 0, 0.85, 4, K.dark, true);
    });
    b.at(0, 0.55, 0, () => b.egg(0.14, 0.1, 0.14, BRASS));
    b.at(0, 0.25, -1.45, () => b.egg(0.24, 0.24, 0.12, BRASS));
  },
  telescope(b) {
    for (const [x, z] of [[1, 0.6], [-1, 0.6], [0, -1.1]]) b.tube(0, 1.75, 0, x, 0, z, 0.07, 0.09, 5, K.wood);
    b.at(0, 1.75, 0, () => b.egg(0.24, 0.24, 0.24, K.woodD));
    b.tube(-1.3, 1.35, 0, 0.3, 2.15, 0, 0.38, 0.34, 9, BRASS);
    b.tube(0.3, 2.15, 0, 1.5, 2.75, 0, 0.26, 0.24, 8, BRASS_L);
    b.tube(-1.45, 1.27, 0, -1.25, 1.37, 0, 0.44, 0.44, 9, K.woodD);
    b.at(-1.45, 1.27, 0, () => {
      b.rotZ(1.1);
      b.egg(0.36, 0.06, 0.36, K.skyBlue, 0, true);
    });
    b.at(1.5, 2.75, 0, () => b.egg(0.2, 0.2, 0.2, K.dark));
  },
  press(b) {
    b.rbox(2.7, 0.45, 1.7, 0.3, K.wood, 1, 0.15);
    for (const x of [-1.1, 1.1]) b.tube(x, 0.4, 0, x, 2.9, 0, 0.19, 0.19, 6, K.woodD);
    b.at(0, 2.7, 0, () => b.rbox(2.7, 0.5, 1, 0.25, K.wood, 1, 0.15));
    b.tube(0, 1.3, 0, 0, 3.5, 0, 0.14, 0.14, 6, K.iron);
    b.tube(-0.7, 3.5, 0, 0.7, 3.5, 0, 0.09, 0.09, 5, K.iron);
    b.at(-0.7, 3.5, 0, () => b.egg(0.17, 0.17, 0.17, K.flagRed));
    b.at(0.7, 3.5, 0, () => b.egg(0.17, 0.17, 0.17, K.flagRed));
    b.at(0, 1.05, 0, () => b.rbox(1.6, 0.3, 1.2, 0.2, K.iron, 1, 0.1));
    b.at(0, 0.44, 0, () => b.rbox(1.5, 0.12, 1.1, 0.1, K.cream, 1, 0.04));
    b.at(1.9, 0, 0.5, () => b.rbox(0.9, 0.2, 1.1, 0.1, K.cream, 1, 0.05)); // 印好的一叠纸
  },
  gunpowder(b) {
    b.lathe([[0.85, 0], [1.12, 0.55], [1.2, 1], [1.12, 1.45], [0.85, 2.0]], 10, [K.woodD, K.iron, K.wood, K.iron, K.woodD], true);
    b.at(0, 2.0, 0, () => b.egg(0.7, 0.05, 0.7, K.dark));
    // 两面各贴一张红标签
    for (const side of [-1, 1]) {
      b.at(0, 1.0, side * 1.17, () => b.egg(0.42, 0.34, 0.06, K.flagRed, 0, true));
      b.at(0, 1.0, side * 1.21, () => b.egg(0.14, 0.2, 0.04, K.gold, 0, true));
    }
    pipe(b, [[0, 2.0, 0], [0.2, 2.4, 0.1], [0.55, 2.6, 0.2], [0.8, 2.45, 0.2]], 0.05, 4, K.cream);
    b.at(0.8, 2.45, 0.2, () => b.egg(0.2, 0.2, 0.2, K.orange, 0, true));
    b.at(0.8, 2.45, 0.2, () => b.egg(0.1, 0.32, 0.1, K.gold, 0, true));
    // 洒在地上的一小堆
    b.at(-1.35, 0.08, 0.75, () => b.egg(0.5, 0.16, 0.4, K.dark));
    for (const [x, z] of [[-1.8, 0.3], [-0.95, 1.2], [-1.75, 1.05]]) b.at(x, 0.06, z, () => b.egg(0.1, 0.07, 0.1, K.dark));
  },
  clock(b) {
    // 座钟：前后两面都有钟面和钟摆窗，从哪边看都认得出
    b.rbox(2.0, 0.35, 1.4, 0.3, K.woodD, 1, 0.1);
    b.at(0, 0.3, 0, () => b.rbox(1.6, 2.3, 1.05, 0.35, K.wood, 1, 0.06));
    b.at(0, 2.55, 0, () => b.vault(1.85, 0.8, 1.25, K.woodD, 2, 6));
    b.at(0, 3.42, 0, () => b.egg(0.18, 0.26, 0.18, BRASS));
    for (const side of [-1, 1]) {
      const z = (d) => side * (0.53 + d);
      b.at(0, 1.85, z(0), () => b.egg(0.66, 0.66, 0.08, BRASS));
      b.at(0, 1.85, z(0.05), () => b.egg(0.54, 0.54, 0.06, K.cream, 0, true));
      for (const [x, y] of [[0, 0.42], [0, -0.42], [0.42, 0], [-0.42, 0]]) b.at(x, 1.85 + y, z(0.1), () => b.egg(0.05, 0.05, 0.03, K.dark, 0, true));
      b.beam(0, 1.85, z(0.12), 0, 2.24, z(0.12), 0.08, K.dark, true);
      b.beam(0, 1.85, z(0.12), side * 0.28, 1.7, z(0.12), 0.08, K.dark, true);
      b.at(0, 1.85, z(0.14), () => b.egg(0.08, 0.08, 0.04, BRASS, 0, true));
      // 钟摆窗
      b.at(0, 0.82, z(0), () => b.egg(0.36, 0.4, 0.05, K.dark, 0, true));
      b.tube(0, 1.1, z(0.06), side * 0.12, 0.7, z(0.06), 0.03, 0.03, 4, BRASS_L, true);
      b.at(side * 0.12, 0.66, z(0.07), () => b.egg(0.14, 0.14, 0.05, BRASS_L, 0, true));
    }
    for (const x of [-0.82, 0.82]) b.at(x, 1.85, 0, () => b.egg(0.05, 0.3, 0.3, K.woodD));
  },
  steam(b) {
    b.rbox(2.9, 0.45, 1.5, 0.25, K.iron, 1, 0.12);
    // 横着的锅炉
    b.tube(-1.2, 1.2, 0, 0.8, 1.2, 0, 0.72, 0.72, 10, C('#6b6780'));
    b.at(-1.2, 1.2, 0, () => b.egg(0.3, 0.72, 0.72, C('#6b6780')));
    b.at(0.8, 1.2, 0, () => b.egg(0.3, 0.72, 0.72, C('#6b6780')));
    for (const x of [-0.7, 0.3]) b.tube(x, 1.2, 0, x + 0.12, 1.2, 0, 0.76, 0.76, 10, BRASS);
    b.at(-0.2, 1.9, 0, () => b.egg(0.3, 0.26, 0.3, BRASS_L));
    // 烟囱
    b.at(-0.85, 1.7, 0, () => b.lathe([[0.3, 0], [0.26, 0.9], [0.42, 1.25]], 8, K.dark));
    // 飞轮
    b.push();
    b.translate(1.25, 1.05, 0.82);
    b.rotX(PI / 2);
    b.lathe([[0, -0.1], [0.7, -0.14], [0.9, -0.08], [0.9, 0.08], [0.7, 0.14], [0, 0.1]], 10, BRASS, false);
    b.egg(0.2, 0.2, 0.2, K.iron);
    b.pop();
    b.tube(0.4, 0.75, 0.82, 1.25, 1.05, 0.9, 0.07, 0.07, 4, K.iron);
  },
  duck(b) {
    b.at(0, 0.9, 0, () => b.egg(1.15, 0.85, 1.4, DUCK, 1));
    b.at(0, 1.95, 0.75, () => b.egg(0.72, 0.7, 0.72, DUCK, 1));
    b.at(0, 1.3, -1.25, () => {
      b.rotX(-0.6);
      b.egg(0.5, 0.3, 0.55, DUCK);
    });
    for (const s of [-1, 1]) {
      b.at(s * 1.02, 1.0, -0.1, () => b.egg(0.25, 0.48, 0.8, DUCK_D));
      b.at(s * 1.1, 0.95, -0.65, () => b.egg(0.16, 0.26, 0.4, DUCK_D));
    }
    b.at(0, 1.84, 1.45, () => b.egg(0.38, 0.13, 0.44, K.orange));
    b.at(0, 1.68, 1.38, () => b.egg(0.3, 0.1, 0.34, C('#f0722a')));
    for (const x of [-0.3, 0.3]) {
      b.at(x, 2.15, 1.3, () => b.egg(0.11, 0.13, 0.08, K.dark, 0, true));
      b.at(x + 0.03, 2.2, 1.36, () => b.egg(0.04, 0.04, 0.03, K.white, 0, true));
    }
    // 头顶一撮毛，背上一块高光
    for (const [x, y, z] of [[0, 2.68, 0.7], [-0.12, 2.62, 0.55], [0.12, 2.62, 0.55]]) b.at(x, y, z, () => b.egg(0.1, 0.16, 0.1, DUCK_D));
    b.at(-0.35, 1.6, -0.3, () => b.egg(0.3, 0.1, 0.4, C('#fff0a0'), 0, true));
  },
  bulb(b) {
    b.lathe([[0.3, 0], [0.44, 0.12], [0.4, 0.28], [0.46, 0.44], [0.4, 0.6], [0.5, 0.78]], 8, [K.iron, BRASS, K.iron, BRASS, K.iron, BRASS]);
    b.at(0, 1.7, 0, () => b.egg(0.95, 1.08, 0.95, K.lit, 1, true));
    b.at(-0.35, 2.15, 0.7, () => b.egg(0.22, 0.3, 0.1, K.white, 0, true));
    b.at(0.35, 2.15, -0.7, () => b.egg(0.22, 0.3, 0.1, K.white, 0, true));
    // 四周一圈"在发光"的短线，从上面看也认得出是灯
    for (let i = 0; i < 8; i++) {
      const cx = Math.cos((i / 8) * TAU), cz = Math.sin((i / 8) * TAU);
      b.tube(cx * 1.3, 1.75, cz * 1.3, cx * 1.75, 1.85, cz * 1.75, 0.07, 0.04, 4, K.gold, true);
    }
    b.tube(0, 3.05, 0, 0, 3.5, 0, 0.07, 0.04, 4, K.gold, true);
  },
  radio(b) {
    b.rbox(2.5, 1.55, 1.1, 0.4, K.coral, 1, 0.2);
    // 正面：喇叭、调频窗、两个旋钮
    b.at(-0.55, 0.78, 0.55, () => b.egg(0.55, 0.55, 0.08, K.dark, 0, true));
    b.at(-0.55, 0.78, 0.6, () => b.egg(0.32, 0.32, 0.06, K.iron, 0, true));
    b.at(-0.55, 0.78, 0.64, () => b.egg(0.11, 0.11, 0.05, K.dark, 0, true));
    b.at(0.62, 1.05, 0.55, () => b.egg(0.46, 0.2, 0.06, K.cream, 0, true));
    b.at(0.76, 1.05, 0.6, () => b.egg(0.03, 0.16, 0.04, K.flagRed, 0, true));
    for (const x of [0.35, 0.9]) b.at(x, 0.45, 0.57, () => b.egg(0.15, 0.15, 0.12, K.cream));
    // 背面：散热缝
    for (const y of [0.5, 0.8, 1.1]) b.at(0, y, -0.56, () => b.egg(0.8, 0.06, 0.04, K.brickD, 0, true));
    // 顶上：一排按键
    for (let i = 0; i < 4; i++) b.at(-0.6 + i * 0.4, 1.53, 0.18, () => b.egg(0.14, 0.07, 0.2, i === 3 ? K.flagRed : K.cream));
    pipe(b, [[-0.95, 1.5, -0.2], [-0.85, 2.1, -0.2], [0.85, 2.1, -0.2], [0.95, 1.5, -0.2]], 0.08, 5, K.dark);
    b.tube(-1.0, 1.5, -0.35, -1.6, 3.3, -0.35, 0.05, 0.04, 4, K.iron);
    b.at(-1.6, 3.3, -0.35, () => b.egg(0.12, 0.12, 0.12, K.flagRed));
    for (const x of [-0.9, 0.9]) b.at(x, 0.02, 0, () => b.egg(0.2, 0.1, 0.42, K.dark));
  },
  laser(b) {
    // 架在小支架上的激光笔，一道红光打在地上
    b.at(0.3, 0.08, 0, () => b.egg(0.55, 0.18, 0.55, K.iron));
    b.tube(0.3, 0.1, 0, 0.3, 0.72, 0, 0.1, 0.1, 5, K.iron);
    b.tube(1.3, 1.05, 0, -0.6, 0.8, 0, 0.3, 0.27, 8, K.dark);
    b.at(1.3, 1.05, 0, () => b.egg(0.3, 0.3, 0.3, K.dark));
    b.tube(1.0, 1.01, 0, 0.8, 0.985, 0, 0.32, 0.32, 8, BRASS);
    b.tube(-0.45, 0.82, 0, -0.75, 0.78, 0, 0.3, 0.24, 8, K.iron);
    b.at(0.2, 1.2, 0, () => b.egg(0.16, 0.09, 0.13, K.flagRed));
    b.at(-0.78, 0.78, 0, () => b.egg(0.18, 0.18, 0.18, K.flagRed, 0, true));
    b.tube(-0.78, 0.78, 0, -2.0, 0.08, 0, 0.05, 0.05, 4, K.flagRed, true);
    b.at(-2.0, 0.06, 0, () => b.egg(0.36, 0.05, 0.36, K.flagRed, 0, true));
    b.at(-2.0, 0.08, 0, () => b.egg(0.17, 0.06, 0.17, C('#ffd9d9'), 0, true));
  },
  microwave(b) {
    b.rbox(2.7, 1.65, 1.7, 0.34, K.white, 1, 0.18);
    b.rbox(2.74, 0.3, 1.74, 0.35, KX.teal, 1, 0.02);
    // 正面：亮着的门窗，里面转着一盘吃的；右边是面板
    b.at(-0.4, 0.92, 0.85, () => b.egg(0.86, 0.56, 0.06, K.dark, 0, true));
    b.at(-0.4, 0.92, 0.9, () => b.egg(0.7, 0.42, 0.05, K.lit, 0, true));
    b.at(-0.4, 0.7, 0.94, () => b.egg(0.4, 0.06, 0.03, K.white, 0, true));
    b.at(-0.4, 0.86, 0.95, () => b.egg(0.2, 0.14, 0.03, K.coral, 0, true));
    b.tube(0.56, 0.5, 0.9, 0.56, 1.34, 0.9, 0.06, 0.06, 5, K.iron);
    b.at(1.0, 1.25, 0.86, () => b.egg(0.24, 0.13, 0.05, SCREEN_B, 0, true));
    const keys = [KX.teal, K.coral, K.glassD, K.glassD];
    keys.forEach((col, i) => b.at(0.88 + (i % 2) * 0.24, 0.9 - Math.floor(i / 2) * 0.27, 0.86, () => b.egg(0.085, 0.085, 0.05, col, 0, true)));
    // 顶上的散热缝、背后的电线
    for (let i = 0; i < 4; i++) b.at(-0.6 + i * 0.4, 1.66, -0.2, () => b.egg(0.1, 0.03, 0.42, K.glassD, 0, true));
    pipe(b, [[0.6, 0.5, -0.85], [0.9, 0.3, -1.25], [1.3, 0.08, -1.4], [1.75, 0.08, -1.1]], 0.06, 4, K.dark);
    b.at(1.75, 0.1, -1.1, () => b.egg(0.15, 0.1, 0.11, K.cream));
    for (const x of [-1, 1]) for (const z of [-0.55, 0.55]) b.at(x, 0, z, () => b.egg(0.14, 0.1, 0.14, K.iron));
  },
  smartphone(b) {
    // 斜靠在支架上，屏幕朝前上方；背面是彩色的壳和镜头
    b.tube(0, 1.75, -0.72, 0, 0.06, -1.5, 0.08, 0.08, 5, K.iron);
    b.at(0, 0.06, -1.5, () => b.egg(0.45, 0.12, 0.3, K.iron));
    b.push();
    b.translate(0, 0.05, 0.55);
    b.rotX(-0.62);
    b.rbox(1.7, 3.1, 0.36, 0.17, K.coral, 1, 0.3);
    b.at(0, 0.2, 0.17, () => b.rbox(1.44, 2.7, 0.06, 0.02, K.dark, 1, 0, true));
    b.at(0, 0.3, 0.19, () => b.rbox(1.3, 2.5, 0.05, 0.02, SCREEN_B, 1, 0, true));
    const apps = [K.coral, K.gold, KX.teal, K.white, K.flagRed, K.greenL, K.gold, KX.teal, K.coral];
    apps.forEach((col, i) => b.at(-0.4 + (i % 3) * 0.4, 2.35 - Math.floor(i / 3) * 0.48, 0.25, () => b.egg(0.14, 0.14, 0.03, col, 0, true)));
    b.at(0, 0.6, 0.25, () => b.egg(0.5, 0.12, 0.03, K.white, 0, true));
    b.at(-0.4, 2.45, -0.2, () => b.egg(0.32, 0.32, 0.08, K.dark));
    b.at(-0.4, 2.45, -0.27, () => b.egg(0.15, 0.15, 0.04, SCREEN_B, 0, true));
    b.at(0.05, 2.62, -0.2, () => b.egg(0.07, 0.07, 0.04, K.cream, 0, true));
    b.at(0, 1.4, -0.2, () => b.egg(0.22, 0.22, 0.03, K.cream, 0, true));
    b.pop();
  },
  selfie(b) {
    // 支着三脚架立起来的自拍杆，屏幕里是一张居民的脸
    for (let i = 0; i < 3; i++) {
      const cx = Math.cos((i / 3) * TAU + 0.5), cz = Math.sin((i / 3) * TAU + 0.5);
      b.tube(0, 0.9, 0, cx * 0.95, 0.05, cz * 0.95, 0.08, 0.07, 5, K.dark);
      b.at(cx * 0.95, 0.07, cz * 0.95, () => b.egg(0.14, 0.09, 0.14, K.coral));
    }
    b.tube(0, 0.8, 0, 0, 1.5, 0, 0.18, 0.17, 7, K.coral);
    b.at(0, 0.8, 0, () => b.egg(0.18, 0.18, 0.18, K.coral));
    b.at(0, 1.2, 0.17, () => b.egg(0.07, 0.07, 0.05, K.cream));
    b.tube(0, 1.5, 0, 0, 2.95, 0, 0.07, 0.06, 5, K.iron);
    b.at(0, 2.9, 0, () => {
      b.rbox(1.8, 1.0, 0.24, 0.1, K.dark, 1, 0.14);
      b.at(0, 0.1, 0.12, () => b.rbox(1.54, 0.76, 0.05, 0.02, SCREEN_B, 1, 0, true));
      b.at(0, 0.46, 0.17, () => b.egg(0.24, 0.27, 0.03, FACE, 0, true));
      for (const x of [-0.09, 0.09]) b.at(x, 0.5, 0.2, () => b.egg(0.04, 0.05, 0.02, K.dark, 0, true));
      for (const x of [-0.14, 0.14]) b.at(x, 0.8, 0.18, () => b.egg(0.04, 0.04, 0.02, K.gold, 0, true));
      b.at(-0.6, 0.72, -0.13, () => b.egg(0.16, 0.16, 0.05, K.iron));
      b.at(-0.6, 0.72, -0.17, () => b.egg(0.08, 0.08, 0.03, SCREEN_B, 0, true));
    });
    pipe(b, [[0, 0.85, -0.15], [-0.3, 0.5, -0.4], [-0.15, 0.15, -0.6]], 0.04, 4, K.cream);
  },
  lunchbox(b) {
    b.rbox(2.1, 1.1, 1.45, 0.4, KX.teal, 1, 0.1);
    b.at(0, 0.4, 0, () => b.rbox(2.14, 0.22, 1.49, 0.41, K.cream, 1, 0.02));
    b.at(0, 1.05, 0, () => b.rbox(2.2, 0.45, 1.55, 0.42, K.white, 1, 0.22));
    pipe(b, [[-0.55, 1.42, 0], [-0.5, 1.95, 0], [0.5, 1.95, 0], [0.55, 1.42, 0]], 0.08, 5, K.coral);
    for (const side of [-1, 1]) b.at(0, 0.98, side * 0.77, () => b.egg(0.18, 0.22, 0.08, K.gold));
    // 盖子上的贴纸、旁边的一个苹果
    b.at(-0.62, 1.5, 0.32, () => b.egg(0.26, 0.03, 0.26, K.coral, 0, true));
    b.at(-0.62, 1.52, 0.32, () => b.egg(0.12, 0.03, 0.12, K.gold, 0, true));
    b.at(0.6, 1.5, -0.35, () => b.egg(0.2, 0.03, 0.2, K.skyBlue, 0, true));
    b.at(1.5, 0.36, 0.7, () => b.egg(0.38, 0.36, 0.38, K.flagRed, 1));
    b.tube(1.5, 0.68, 0.7, 1.56, 0.92, 0.7, 0.04, 0.03, 4, K.woodD);
    b.at(1.72, 0.9, 0.7, () => b.egg(0.18, 0.06, 0.1, K.greenL));
  },
};

function crate(b) {
  b.rbox(1.9, 1.7, 1.9, 0.35, C('#e39a6b'), 1, 0.2);
  b.at(0, 0.7, 0, () => b.rbox(2, 0.3, 2, 0.38, K.brick, 1, 0.08));
  b.at(0, 1.72, 0, () => b.egg(0.32, 0.08, 0.32, K.gold, 0, true));
}

export function buildItem(b, itemId) {
  b.push();
  b.scale(1.15);
  (ITEMS[itemId] ?? crate)(b);
  b.pop();
}

/** 地面上的文物：物品 + 按解读着色的小旗；神物有底座 */
export function buildArtifact(b, art) {
  if (art.interp === 'relic') {
    b.lathe([[2.0, 0], [1.75, 0.3], [1.6, 0.75], [1.8, 0.92]], 10, [C('#b9b2c8'), C('#cfc8dc'), C('#cfc8dc'), C('#e2dcee')]);
    b.at(0, 0.9, 0, () => buildItem(b, art.itemId));
  } else {
    buildItem(b, art.itemId);
  }
  if (art.interp) {
    b.tube(2.3, 0, 0, 2.3, 4.6, 0, 0.1, 0.08, 5, K.cream);
    b.at(2.3, 4.65, 0, () => b.egg(0.17, 0.17, 0.17, K.cream));
    b.at(3.1, 3.5, 0, () => b.box(1.6, 1, 0.1, INTERP_COLORS[art.interp], 0.6));
    if (art.rediscovered) b.at(2.3, 5, 0, () => b.egg(0.42, 0.42, 0.42, K.gold, 0, true));
  }
}

// ───── 飞船 ─────
// 镜头几乎总在它正上方：从上面看要认得出是飞碟，不能只是白圈里一个蓝点（像只眼睛）。
// 所以盘面分成深浅几圈，灯放在盘面上
export function buildShip(b, t) {
  b.lathe([[0, -0.5], [2.2, -0.2], [5.6, 0.7], [6.0, 1.05], [5.5, 1.35], [3.9, 1.6], [3.6, 1.9], [2.4, 2.2]], 18,
    [KX.lavD, KX.lavD, KX.lavD, KX.lavD, KX.lav, KX.lavD, K.white, K.white], true);
  b.at(0, 2, 0, () => b.egg(2.0, 2.1, 2.0, K.skyBlue, 1));
  b.at(-0.8, 3.3, 1.1, () => b.egg(0.55, 0.4, 0.3, K.white, 0, true));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const on = Math.sin(t * 5 + i * 2.1) > 0;
    b.at(Math.cos(a) * 4.7, 1.5, Math.sin(a) * 4.7, () => b.egg(0.62, 0.36, 0.62, on ? K.gold : K.coral, 0, true));
  }
}

// ───── 居民 ─────
const SKIN = C('#b9a2f5');
const SKIN_KID = C('#cdbcff');
const LIMB = C('#8f79d1');
const LIMB_D = C('#7461b8');
const CHEEK = C('#f29ac0');
const EYE_W = C('#ffffff');
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3]];
const TUNICS = [
  ['#a9744f', '#c08a5b', '#8d6a4f'],
  ['#a9744f', '#c08a5b', '#d9a066'],
  ['#f0dfb8', '#e39a6b', '#d9c28a', '#c97b63'],
  ['#f0dfb8', '#e39a6b', '#d9c28a', '#c97b63'],
  ['#f6efe0', '#e39a6b', '#8fb8d9', '#c97b63'],
  ['#7f8fb0', '#b35c5c', '#e0c36a', '#6fa58a'],
  ['#7f8fb0', '#b35c5c', '#e0c36a', '#8f6fb0'],
  ['#4a4763', '#6b5a52', '#7a3f3f', '#3f5a6b'],
  ['#ff8a5c', '#5fd4b8', '#ffd166', '#7cc4ff', '#f28db2'],
  ['#f4f1ff', '#dfe7ff', '#ffe9c9'],
].map((pal) => pal.map((h) => C(h)));
// 袍子下摆用深一点的同色，肩上用浅一点的，看起来有布料的层次
const TUNICS_D = TUNICS.map((pal) => pal.map((c) => shade(c, 0.78)));
const TUNICS_L = TUNICS.map((pal) => pal.map((c) => [Math.min(1, c[0] * 1.08), Math.min(1, c[1] * 1.08), Math.min(1, c[2] * 1.08), c[3]]));
const HATS = { 1: 'feather', 2: 'straw', 5: 'helmet', 6: 'beret', 7: 'tophat', 8: 'headphones', 9: 'collar' };

export function lookFor(r, era) {
  const pal = TUNICS[era];
  const i = r.hue % pal.length;
  return {
    tunic: pal[i],
    tunicD: TUNICS_D[era][i],
    tunicL: TUNICS_L[era][i],
    skin: r.kid ? SKIN_KID : SKIN,
    hat: !r.kid && r.hatRoll < (era === 9 ? 1 : 0.55) ? (HATS[era] ?? null) : null,
  };
}

// 人种的外形。数值是相对"原始体型"的倍率；外形随时代慢慢显现（由调用方传入显现程度 k）。
// head 头的大小，limb 四肢长度，wide 身体宽度，tall 躯干高度，eye 眼睛，ant 触角，thick 四肢粗细，
// taper 躯干上窄下宽的程度（>1 是倒三角），arm 手臂平时往外张开多少，size 整体个头，speed 走路速度。
// 差异故意做得很夸张：居民在画面上只有几个像素高，不夸张就看不出来。
const PLAIN = { head: 1, limb: 1, wide: 1, tall: 1, eye: 1, ant: 1, thick: 1, taper: 0.78, arm: 0, size: 1, speed: 1 };
const BODY_SHAPES = {
  plain: PLAIN,
  brainy: { ...PLAIN, head: 1.95, limb: 0.5, wide: 0.85, tall: 0.68, eye: 1.25, thick: 0.9, size: 0.94, speed: 0.75 },
  lanky: { ...PLAIN, head: 0.55, limb: 1.9, wide: 0.6, tall: 1.25, thick: 0.7, ant: 0.7, size: 1.06, speed: 1.45 },
  burly: { ...PLAIN, head: 0.85, limb: 1.05, wide: 1.95, tall: 1.3, thick: 1.9, taper: 1.3, arm: 0.34, size: 1.2, speed: 0.95 },
  mystic: { ...PLAIN, head: 1.05, limb: 1.1, wide: 0.58, tall: 1.35, eye: 2.2, ant: 3, thick: 0.7, size: 1.02 },
  plump: { ...PLAIN, head: 1, limb: 0.58, wide: 1.95, tall: 0.92, thick: 1.2, taper: 0.5, arm: 0.2, speed: 0.75 },
};

/** 某个人种显现到 k（0–1）时的体型 */
export function shapeFor(bodyId, k) {
  const target = BODY_SHAPES[bodyId] ?? PLAIN;
  const out = {};
  for (const key of Object.keys(PLAIN)) out[key] = PLAIN[key] + (target[key] - PLAIN[key]) * k;
  return out;
}

const POSE_KEYS = ['legL', 'legR', 'crouch', 'fold', 'lean', 'twist', 'hop', 'armL', 'armR', 'spreadL', 'spreadR', 'headPitch', 'headYaw'];
const REST = { legL: 0, legR: 0, crouch: 0, fold: 0, lean: 0, twist: 0, hop: 0, armL: 0.08, armR: 0.08, spreadL: 0.08, spreadR: 0.08, headPitch: 0, headYaw: 0, prop: null };

const RAISED = new Set(['torch', 'sign', 'flag']); // 走路时要举起来的东西

/**
 * 当前动作对应的目标姿势。角度单位是弧度：
 * armL/armR：0 = 手臂下垂，正值 = 向前向上抬；spread：手臂向外张开；
 * fold：1 = 坐下（腿向前伸），-1 = 跪下（腿向后折）。
 */
function poseTarget(r) {
  const t = r.t + r.seed;
  const p = { ...REST };
  if (r.state === 'walk') {
    const s = Math.sin(r.phase);
    p.legL = s * 0.8;
    p.legR = -s * 0.8;
    p.hop = Math.abs(Math.cos(r.phase)) * 0.14;
    p.lean = 0.08;
    if (r.walkProp === 'load') {
      p.armL = p.armR = 2.75;
      p.spreadL = p.spreadR = 0.3;
    } else if (r.walkProp === 'litter') {
      p.armL = p.armR = 2.35; // 两手扶着肩上的抬杆（杆子和架子在 festival.js 里画）
    } else if (r.walkProp === 'candle') {
      p.armL = p.armR = 1.35;
      p.spreadL = p.spreadR = -0.25;
    } else {
      p.armL = -s * 0.65;
      p.armR = r.walkProp === 'spear' ? 0.95 : RAISED.has(r.walkProp) ? 2.5 : s * 0.65;
    }
    p.prop = r.walkProp;
    return p;
  }
  switch (r.act) {
    case 'talk': {
      const talking = Math.sin(t * 0.9) > 0;
      p.armR = talking ? 1.15 + Math.sin(t * 5.5) * 0.35 : 0.1;
      p.spreadR = talking ? 0.35 : 0.08;
      p.headPitch = Math.sin(t * 3.1) * 0.1;
      p.headYaw = Math.sin(t * 0.7) * 0.2;
      break;
    }
    case 'sit':
      p.crouch = 1;
      p.fold = 1;
      p.lean = 0.12;
      p.armL = p.armR = 0.95 + Math.sin(t * 1.8) * 0.08;
      p.headYaw = Math.sin(t * 0.5) * 0.5;
      break;
    case 'dance': {
      const s = Math.sin(t * 6.5);
      p.hop = Math.abs(s) * 1.1;
      p.armL = p.armR = 2.7;
      p.spreadL = p.spreadR = 0.6 + s * 0.2;
      p.twist = Math.sin(t * 3.25) * 0.6;
      p.legL = s * 0.3;
      p.legR = -s * 0.3;
      break;
    }
    case 'gather': {
      const s = (Math.sin(t * 2.4) + 1) / 2;
      p.lean = 0.3 + s * 0.9;
      p.crouch = s * 0.5;
      p.armL = p.armR = 1 + s * 0.35;
      break;
    }
    case 'swing': {
      const s = (Math.sin(t * 5.2) + 1) / 2;
      p.armR = 2.7 - s * s * 2.1;
      p.armL = 0.35;
      p.lean = 0.1 + s * 0.3;
      p.prop = r.tool;
      break;
    }
    case 'pray': {
      const s = Math.max(0, Math.sin(t * 1.7));
      p.crouch = 1;
      p.fold = -1;
      p.lean = 0.25 + s * 0.95;
      p.armL = p.armR = 2.4 - s * 1.2;
      p.spreadL = p.spreadR = 0.25;
      break;
    }
    case 'read':
      p.armL = p.armR = 1.15;
      p.spreadL = p.spreadR = -0.15;
      p.headPitch = 0.35 + Math.sin(t * 1.6) * 0.05;
      p.prop = 'tablet';
      break;
    case 'guard':
      p.armR = 0.55;
      p.headYaw = Math.sin(t * 0.5) * 0.7;
      p.prop = 'spear';
      break;
    case 'stargaze':
      p.lean = -0.2;
      p.headPitch = -0.6;
      p.armR = 2.25 + Math.sin(t * 0.7) * 0.06;
      p.prop = 'scope';
      break;
    case 'listen':
      p.armR = 2.5;
      p.spreadR = 0.3;
      p.hop = Math.abs(Math.sin(t * 4.2)) * 0.25;
      p.twist = Math.sin(t * 2.1) * 0.3;
      p.prop = 'radio';
      break;
    case 'wave': {
      const s = Math.sin(t * 9);
      p.armR = 2.8 + s * 0.25;
      p.spreadR = 0.5 + s * 0.3;
      p.headPitch = -0.45;
      p.lean = -0.1;
      break;
    }
    case 'spar': {
      const s = Math.sin(t * 7.5);
      p.armR = 1.6 + s * 0.7;
      p.lean = 0.15 + s * 0.12;
      p.hop = Math.max(0, Math.sin(t * 3.75)) * 0.5;
      p.legL = 0.4;
      p.legR = -0.4;
      p.prop = r.tool ?? 'spear';
      break;
    }
    case 'protest':
      p.hop = Math.abs(Math.sin(t * 7)) * 0.7;
      p.armL = p.armR = 2.9;
      p.spreadL = p.spreadR = 0.15;
      p.prop = 'sign';
      break;

    // ── 危机和失败演出里的动作（downfall.js） ──
    case 'lounge': {
      // 四仰八叉地躺着，两手枕在脑后
      p.crouch = 1;
      p.fold = 1;
      p.lean = -1.12 + Math.sin(t * 1.2) * 0.03;
      p.armL = p.armR = 2.9;
      p.spreadL = p.spreadR = 0.55;
      p.headPitch = 0.2;
      break;
    }
    case 'await': {
      // 坐着，仰头看天，隔一阵子指一下
      const point = Math.sin(t * 0.55) > 0.8;
      p.crouch = 1;
      p.fold = 1;
      p.lean = -0.18;
      p.armL = 0.8;
      p.armR = point ? 2.5 : 0.8;
      p.headPitch = -0.62;
      p.headYaw = Math.sin(t * 0.4) * 0.12;
      break;
    }
    case 'bow': {
      // 客客气气地鞠躬
      const s = Math.max(0, Math.sin(t * 1.9));
      p.lean = 0.05 + s * 1.05;
      p.armL = p.armR = 0.25 + s * 0.75;
      p.spreadL = p.spreadR = -0.12;
      p.headPitch = s * 0.25;
      break;
    }
    case 'hurl': {
      // 抡圆了往对面扔
      const s = (Math.sin(t * 6.4) + 1) / 2;
      p.armR = 3.2 - s * 2.3;
      p.armL = 1.3;
      p.lean = -0.25 + s * 0.6;
      p.legL = 0.5;
      p.legR = -0.4;
      p.prop = r.tool;
      break;
    }
    case 'duck':
      // 抱着头蹲下
      p.crouch = 0.95;
      p.lean = 0.55;
      p.armL = p.armR = 2.75;
      p.spreadL = p.spreadR = -0.15;
      p.headPitch = 0.4;
      p.hop = Math.abs(Math.sin(t * 13)) * 0.05;
      break;
    case 'gaze': {
      // 手搭在额头上往天上看
      p.lean = -0.16;
      p.headPitch = -0.6;
      p.headYaw = Math.sin(t * 0.9) * 0.18;
      p.armR = 2.35;
      p.spreadR = -0.2;
      p.armL = 0.12;
      break;
    }
    case 'gape': {
      // 指着天上，一颠一颠地叫旁边的人看
      const s = Math.sin(t * 7);
      p.headPitch = -0.5;
      p.lean = -0.08;
      p.armR = 2.25 + s * 0.12;
      p.spreadR = 0.12;
      p.armL = 0.7 + s * 0.2;
      p.hop = Math.max(0, s) * 0.16;
      break;
    }
    case 'fist': {
      // 冲着天挥拳头
      const s = Math.sin(t * 8);
      p.armR = 2.7 + s * 0.35;
      p.spreadR = 0.1;
      p.armL = 0.5;
      p.headPitch = -0.5;
      p.lean = -0.08;
      p.hop = Math.max(0, s) * 0.3;
      break;
    }

    // ── 下面是围着某件物品时的动作（哪件物品对应哪个动作见 acts.js） ──
    case 'peek': {
      // 还不知道是什么：探着身子凑近看，时不时挠挠头
      const scratch = Math.sin(t * 0.8) > 0.55;
      p.lean = 0.38 + Math.sin(t * 1.9) * 0.14;
      p.headYaw = Math.sin(t * 1.1) * 0.35;
      p.headPitch = 0.2;
      p.armL = 0.3;
      p.armR = scratch ? 2.55 + Math.sin(t * 11) * 0.12 : 0.5;
      p.spreadR = scratch ? -0.1 : 0.1;
      break;
    }
    case 'warm': {
      // 烤火：蹲下来，两只手伸向前面搓一搓
      p.crouch = 0.75;
      p.lean = 0.3;
      p.armL = 1.25 + Math.sin(t * 7) * 0.07;
      p.armR = 1.25 - Math.sin(t * 7) * 0.07;
      p.spreadL = p.spreadR = -0.12;
      p.headPitch = 0.12;
      break;
    }
    case 'tug': {
      // 两手拽着绳子往后拉
      const s = Math.sin(t * 3.2);
      p.lean = -0.32 + s * 0.12;
      p.armL = p.armR = 1.2 - s * 0.15;
      p.spreadL = p.spreadR = -0.2;
      p.legL = 0.45;
      p.legR = -0.3;
      p.crouch = 0.25;
      p.prop = 'rope';
      break;
    }
    case 'skip': {
      // 跳绳
      const s = Math.sin(t * 7.5);
      p.hop = Math.max(0, s) * 0.95;
      p.armL = p.armR = 0.75;
      p.spreadL = p.spreadR = 0.55;
      p.prop = 'skiprope';
      break;
    }
    case 'whip': {
      // 把绳子抡在头顶上转
      p.armR = 2.75;
      p.spreadR = 0.25 + Math.sin(t * 9) * 0.25;
      p.twist = Math.sin(t * 9) * 0.25;
      p.armL = 0.7;
      p.legL = 0.35;
      p.legR = -0.35;
      p.prop = 'lasso';
      break;
    }
    case 'torch': {
      // 举着火把挥
      p.armR = 2.5 + Math.sin(t * 6) * 0.3;
      p.spreadR = 0.3 + Math.sin(t * 3) * 0.25;
      p.hop = Math.max(0, Math.sin(t * 6)) * 0.3;
      p.lean = 0.1;
      p.prop = 'torch';
      break;
    }
    case 'stir': {
      // 弯腰拿勺子在罐子里搅
      p.lean = 0.5;
      p.armR = 1.05 + Math.sin(t * 4) * 0.22;
      p.spreadR = Math.cos(t * 4) * 0.25;
      p.armL = 0.7;
      p.headPitch = 0.3;
      p.prop = 'ladle';
      break;
    }
    case 'drum': {
      // 两只手轮流敲
      const s = Math.sin(t * 10);
      p.lean = 0.38;
      p.crouch = 0.35;
      p.armL = 1.2 + s * 0.45;
      p.armR = 1.2 - s * 0.45;
      p.headPitch = Math.sin(t * 5) * 0.12;
      break;
    }
    case 'fish': {
      // 举着鱼竿等，隔一会儿猛地一提
      const tug = Math.max(0, Math.sin(t * 1.3) - 0.8) * 5;
      p.armR = 1.25 + tug * 0.9;
      p.armL = 0.9 + tug * 0.5;
      p.spreadL = -0.25;
      p.lean = -0.05 - tug * 0.2;
      p.headPitch = 0.1;
      p.prop = 'rod';
      break;
    }
    case 'sow': {
      // 撒种：手臂一下一下往外扬，脚下慢慢挪
      const s = Math.sin(t * 3.4);
      p.armR = 1.1 + s * 0.45;
      p.spreadR = 0.35 + s * 0.45;
      p.armL = 0.9;
      p.spreadL = -0.25;
      p.lean = 0.22;
      p.legL = Math.sin(t * 1.7) * 0.3;
      p.legR = -Math.sin(t * 1.7) * 0.3;
      break;
    }
    case 'toss': {
      // 往上抛，再接住
      const s = Math.max(0, Math.sin(t * 3.2));
      p.armL = p.armR = 1 + s * 1.7;
      p.spreadL = p.spreadR = 0.1;
      p.hop = s * 0.25;
      p.headPitch = -0.35 * s;
      p.prop = 'tossed';
      break;
    }
    case 'push': {
      // 顶着往前推
      const s = Math.sin(t * 5);
      p.lean = 0.55;
      p.armL = p.armR = 1.35;
      p.legL = s * 0.6;
      p.legR = -s * 0.6;
      p.hop = Math.abs(Math.cos(t * 5)) * 0.08;
      break;
    }
    case 'flute': {
      // 吹笛子：两手举到嘴边，身子跟着晃
      p.armL = p.armR = 1.95;
      p.spreadL = -0.5;
      p.spreadR = 0.15;
      p.twist = Math.sin(t * 2) * 0.25;
      p.hop = Math.abs(Math.sin(t * 4)) * 0.12;
      p.headPitch = 0.08;
      p.prop = 'flute';
      break;
    }
    case 'count': {
      // 一只手托着算盘，另一只手拨珠子
      p.armL = 1.1;
      p.armR = 1.12 + Math.sin(t * 8) * 0.18;
      p.spreadL = p.spreadR = -0.18;
      p.headPitch = 0.42;
      p.prop = 'abacus';
      break;
    }
    case 'point': {
      // 举着它转来转去地指
      const sweep = Math.sin(t * 0.9);
      p.armR = 1.55;
      p.spreadR = sweep * 0.55;
      p.headYaw = -sweep * 0.5;
      p.twist = -sweep * 0.2;
      p.armL = r.tool === 'compass' ? 1.0 : 0.2;
      p.prop = r.tool;
      break;
    }
    case 'crank': {
      // 摇把手
      p.lean = 0.25;
      p.armR = 1.3 + Math.sin(t * 5) * 0.5;
      p.spreadR = 0.15 + Math.cos(t * 5) * 0.22;
      p.armL = 0.9;
      break;
    }
    case 'flinch': {
      // 小心地凑上去戳一下，然后吓得往后跳
      const s = Math.sin(t * 1.6);
      if (s > 0) {
        p.lean = 0.45 * s;
        p.crouch = 0.4 * s;
        p.armR = 1.35;
        p.headPitch = 0.2;
      } else {
        p.lean = -0.35;
        p.armL = p.armR = 2.15;
        p.spreadL = p.spreadR = -0.2;
        p.hop = Math.abs(Math.sin(t * 9)) * 0.35;
      }
      break;
    }
    case 'check': {
      // 抬起手腕看一眼，再抬头看看天
      const look = Math.sin(t * 0.9) > 0;
      p.armL = 1.5;
      p.spreadL = -0.45;
      p.headPitch = look ? 0.45 : -0.4;
      p.headYaw = look ? 0.25 : 0;
      p.legR = Math.max(0, Math.sin(t * 6)) * 0.12;
      break;
    }
    case 'shovel': {
      // 一铲一铲地铲
      const s = (Math.sin(t * 4.2) + 1) / 2;
      p.armR = 1.7 - s * 1.0;
      p.armL = 1.2 - s * 0.5;
      p.lean = 0.25 + s * 0.45;
      p.crouch = s * 0.3;
      p.prop = 'shovel';
      break;
    }
    case 'admire': {
      // 仰着头，张开双臂
      p.armL = p.armR = 2.55 + Math.sin(t * 1.4) * 0.12;
      p.spreadL = p.spreadR = 0.55;
      p.headPitch = -0.5;
      p.lean = -0.12;
      break;
    }
    case 'eat': {
      // 坐着，一口一口往嘴里送
      const s = (Math.sin(t * 3) + 1) / 2;
      p.crouch = 1;
      p.fold = 1;
      p.lean = 0.1;
      p.armR = 1.1 + s * 1.15;
      p.spreadR = -0.3;
      p.armL = 0.9;
      p.headPitch = 0.15 - s * 0.1;
      p.prop = 'food';
      break;
    }
    case 'phone': {
      // 两手捧着，低头盯着看
      p.armL = p.armR = 1.45 + Math.sin(t * 9) * 0.03;
      p.spreadL = p.spreadR = -0.3;
      p.headPitch = 0.5;
      p.lean = 0.1;
      p.prop = 'phone';
      break;
    }
    case 'selfie': {
      // 一只手举着杆子，另一只手比划，身子往后仰
      p.armR = 2.0;
      p.spreadR = 0.3;
      p.armL = 2.6 + Math.sin(t * 7) * 0.2;
      p.spreadL = 0.5;
      p.lean = -0.16;
      p.headYaw = 0.2;
      p.hop = Math.max(0, Math.sin(t * 2)) * 0.1;
      p.prop = 'stick';
      break;
    }
    default:
      p.headYaw = Math.sin(t * 0.6) * 0.55;
      p.lean = Math.sin(t * 1.3) * 0.02;
  }
  return p;
}

/** 让当前姿势平滑地靠向目标姿势，动作切换时不会跳变 */
export function updatePose(r, dt) {
  const target = poseTarget(r);
  if (!r.pose) {
    r.pose = target;
    return;
  }
  const k = 1 - Math.exp(-dt * 14);
  for (const key of POSE_KEYS) r.pose[key] += (target[key] - r.pose[key]) * k;
  r.pose.prop = target.prop;
}

const FLAME_O = C('#ff8a3c');
const FLAME_Y = C('#ffe07a');
const LASER = C('#ff3b3b');
const FLAG_SKY = C('#5fb8e8');
const SCREEN = C('#9fe6ff');

/** 右手里的道具。hx/hy/hz 是手的位置，ang 是右臂抬起的角度，t 是这个居民自己的时间 */
function drawProp(b, prop, hx, hy, hz, ang, t) {
  // 手臂方向（y, z）
  const dy = -Math.cos(ang);
  const dz = Math.sin(ang);
  switch (prop) {
    case 'spear':
      b.tube(hx, hy - 2, hz, hx, hy + 4.2, hz, 0.09, 0.08, 5, K.wood);
      b.at(hx, hy + 4.2, hz, () => b.cyl(0.3, 0, 0.9, 5, K.rockL));
      break;
    case 'hoe':
    case 'axe':
    case 'shovel':
    case 'hammer': {
      const len = prop === 'hoe' || prop === 'shovel' ? 2.4 : 1.8;
      const ex = hx, ey = hy + dy * len, ez = hz + dz * len;
      b.tube(hx, hy, hz, ex, ey, ez, 0.09, 0.09, 5, K.wood);
      if (prop === 'hoe') b.beam(ex, ey, ez, ex, ey - dz * 0.9, ez + dy * 0.9, 0.3, K.iron);
      else if (prop === 'axe') b.beam(ex, ey + dz * 0.1, ez - dy * 0.1, ex, ey - dz * 0.8, ez + dy * 0.8, 0.42, K.rockL);
      else if (prop === 'shovel') b.at(ex + dy * 0, ey + dy * 0.35, ez + dz * 0.35, () => b.egg(0.42, 0.5, 0.12, K.iron, 0));
      else b.tube(ex, ey + dz * 0.55, ez - dy * 0.55, ex, ey - dz * 0.55, ez + dy * 0.55, 0.3, 0.3, 6, K.iron);
      break;
    }
    case 'rock':
      b.at(hx, hy + dy * 0.4, hz + dz * 0.4, () => b.ball(0.5, K.rock, 0));
      break;
    case 'tablet':
      b.at(0, hy - 0.2, hz + 0.25, () => b.box(1.3, 1.1, 0.16, K.cream));
      break;
    case 'scope':
      b.tube(hx, hy - dy * 0.4, hz - dz * 0.4, hx, hy + dy * 1.7, hz + dz * 1.7, 0.14, 0.2, 6, BRASS);
      break;
    case 'radio':
      b.at(hx - 0.2, hy - 0.3, hz, () => b.box(0.9, 0.65, 0.45, K.coral));
      b.beam(hx + 0.1, hy + 0.3, hz, hx + 0.4, hy + 1.2, hz, 0.08, K.iron);
      break;
    case 'sign':
      b.beam(hx, hy - 0.4, hz, hx, hy + 2, hz, 0.16, K.wood);
      b.at(0, hy + 1.6, hz, () => b.box(2.4, 1.5, 0.14, K.cream));
      b.at(0, hy + 2.1, hz + 0.08, () => b.box(1.4, 0.3, 0.06, K.flagRed));
      break;
    case 'flag':
      b.tube(hx, hy - 1, hz, hx, hy + 4.4, hz, 0.08, 0.07, 5, K.cream);
      b.at(hx + 0.95, hy + 3, hz, () => b.box(1.8, 1.3, 0.08, FLAG_SKY, 1, true));
      break;
    case 'torch': {
      b.tube(hx, hy - 0.5, hz, hx, hy + 1.5, hz, 0.1, 0.12, 5, K.woodD);
      const f = 0.85 + Math.sin(t * 17) * 0.15;
      b.at(hx, hy + 1.9, hz, () => b.egg(0.42 * f, 0.7 * f, 0.42 * f, FLAME_O, 0, true));
      b.at(hx, hy + 1.8, hz, () => b.egg(0.22, 0.4 * f, 0.22, FLAME_Y, 0, true));
      break;
    }
    case 'candle': {
      const f = 0.85 + Math.sin(t * 13) * 0.15;
      b.tube(hx - 0.3, hy - 0.2, hz + 0.1, hx - 0.3, hy + 0.9, hz + 0.1, 0.16, 0.15, 6, K.cream);
      b.at(hx - 0.3, hy + 1.2, hz + 0.1, () => b.egg(0.17 * f, 0.36 * f, 0.17 * f, FLAME_Y, 0, true));
      break;
    }
    case 'rod': {
      const tx = hx, ty = hy + 3.0, tz = hz + 2.6;
      b.tube(hx, hy - 0.3, hz - 0.2, tx, ty, tz, 0.09, 0.04, 5, K.wood);
      b.beam(tx, ty, tz, tx, hy - 1.6, tz + 0.5, 0.05, K.white);
      b.at(tx, hy - 1.7, tz + 0.5, () => b.ball(0.16, K.flagRed, 0));
      break;
    }
    case 'rope':
      // 一头攥在手里，另一头拉向面前的东西
      b.tube(0, hy, hz, 0, hy - 0.9, hz + 3.2, 0.09, 0.09, 5, K.tan);
      break;
    case 'lasso': {
      const cy = hy + 1.5;
      b.tube(hx, hy, hz, hx, cy, hz, 0.06, 0.06, 4, K.tan);
      const spin = t * 9;
      for (let i = 0; i < 8; i++) {
        const a0 = spin + (i / 8) * TAU;
        const a1 = spin + ((i + 1) / 8) * TAU;
        b.tube(hx + Math.cos(a0) * 1.3, cy, hz + Math.sin(a0) * 1.3, hx + Math.cos(a1) * 1.3, cy, hz + Math.sin(a1) * 1.3, 0.07, 0.07, 4, K.tan);
      }
      break;
    }
    case 'ladle':
      b.tube(hx, hy, hz, hx, hy - 1.3, hz + 0.9, 0.07, 0.07, 5, K.wood);
      b.at(hx, hy - 1.35, hz + 0.95, () => b.egg(0.28, 0.2, 0.28, K.woodD, 0));
      break;
    case 'flute':
      b.tube(hx - 1.9, hy + 0.1, hz + 0.05, hx + 0.35, hy - 0.05, hz, 0.1, 0.1, 6, K.tan);
      break;
    case 'abacus':
      b.at(0, hy - 0.45, hz + 0.2, () => {
        b.box(1.5, 0.12, 0.2, K.wood);
        b.at(0, 0.9, 0, () => b.box(1.5, 0.12, 0.2, K.wood));
        for (const x of [-0.7, 0.7]) b.at(x, 0, 0, () => b.box(0.12, 1.0, 0.2, K.wood));
        for (let row = 0; row < 3; row++) {
          for (let i = 0; i < 3; i++) b.at(-0.4 + i * 0.4 + (row % 2) * 0.1, 0.27 + row * 0.24, 0, () => b.ball(0.11, row === 1 ? K.coral : K.gold, 0));
        }
      });
      break;
    case 'compass':
      b.at(hx, hy + 0.05, hz, () => {
        b.cyl(0.42, 0.42, 0.14, 8, BRASS);
        b.at(0, 0.15, 0, () => {
          b.rotY(t * 2.2);
          b.box(0.1, 0.05, 0.62, K.flagRed);
        });
      });
      break;
    case 'laser':
      b.tube(hx, hy, hz, hx, hy + dy * 0.6, hz + dz * 0.6, 0.11, 0.09, 5, K.dark);
      b.beam(hx, hy + dy * 0.6, hz + dz * 0.6, hx, hy + dy * 0.6 - 2.6, hz + dz * 0.6 + 6.5, 0.07, LASER, true);
      break;
    case 'phone':
      b.at(0, hy - 0.35, hz + 0.15, () => {
        b.box(0.62, 1.0, 0.1, K.dark);
        b.at(0, 0.08, 0.06, () => b.box(0.5, 0.84, 0.02, SCREEN, 1, true));
      });
      break;
    case 'stick': {
      const ex = hx + 0.25, ey = hy + 1.5, ez = hz + 1.7;
      b.tube(hx, hy, hz, ex, ey, ez, 0.06, 0.06, 4, K.iron);
      b.at(ex, ey - 0.3, ez, () => {
        b.box(0.5, 0.8, 0.1, K.dark);
        b.at(0, 0.06, -0.06, () => b.box(0.4, 0.66, 0.02, SCREEN, 1, true));
      });
      break;
    }
    case 'food':
      b.at(hx, hy + 0.1, hz + 0.1, () => b.egg(0.32, 0.26, 0.32, K.tan, 0));
      break;
    default:
  }
}

function drawHat(b, hat) {
  switch (hat) {
    case 'feather':
      b.tube(-0.3, 0.85, -0.2, -0.5, 2, -0.5, 0.16, 0.03, 4, K.flagRed);
      break;
    case 'straw':
      b.at(0, 0.45, 0, () => b.lathe([[1.95, 0], [1.1, 0.25], [0.75, 0.75], [0, 1.0]], 9, C('#f2d27a'), false));
      break;
    case 'helmet':
      b.at(0, 0.25, 0, () => b.lathe([[1.12, 0], [1.05, 0.45], [0.7, 0.85], [0, 1.02]], 8, C('#9aa3b5'), false));
      b.at(0, 1.15, 0, () => b.egg(0.12, 0.38, 0.5, K.flagRed, 0));
      break;
    case 'beret':
      b.at(0.1, 0.72, 0, () => {
        b.rotZ(0.2);
        b.egg(1.05, 0.3, 1.0, C('#3f5a8f'), 0);
      });
      break;
    case 'tophat':
      b.at(0, 0.68, 0, () => b.cyl(1.35, 1.35, 0.14, 10, K.dark));
      b.at(0, 0.8, 0, () => b.cyl(0.8, 0.8, 1.1, 10, K.dark));
      b.at(0, 0.85, 0, () => b.cyl(0.84, 0.84, 0.25, 10, K.flagRed));
      break;
    case 'headphones':
      b.tube(-1, 0.2, 0, -0.6, 1, 0, 0.08, 0.08, 4, K.dark);
      b.tube(-0.6, 1, 0, 0.6, 1, 0, 0.08, 0.08, 4, K.dark);
      b.tube(0.6, 1, 0, 1, 0.2, 0, 0.08, 0.08, 4, K.dark);
      for (const x of [-1.05, 1.05]) b.at(x, 0, 0, () => b.egg(0.18, 0.36, 0.36, K.coral, 0));
      break;
    case 'collar':
      b.at(0, -0.95, 0, () => b.lathe([[1.2, 0], [1.3, 0.2], [1.1, 0.4]], 8, K.white, true, true));
      break;
    default:
  }
}

/**
 * 画一个居民。调用前坐标系在脚下，z 正方向 = 面朝的方向。
 * lod：0 = 很远（省掉手脚、眼睛和触角尖），1 = 中等，2 = 拉近（头更圆，有眼白、嘴和腮红）。
 * 身体是一件旋转出来的袍子，四肢是圆管，不再用方块拼。
 */
export function drawResident(b, r, look, lod) {
  const p = r.pose;
  const S = r.shape ?? PLAIN;
  const sides = lod >= 2 ? 8 : lod === 1 ? 6 : 5;
  const legLen = 1.35 * S.limb;
  const hipY = legLen * (1 - 0.5 * p.crouch);
  const HX = 0.42 * S.wide;
  const legRad = 0.25 * S.thick;
  const t = r.t + r.seed;
  b.push();
  b.translate(0, p.hop, 0);

  // 腿和脚
  const leg = (x, fy, fz) => {
    b.tube(x, hipY + 0.2, 0, x, fy + 0.15, fz, legRad, legRad * 0.82, sides, LIMB);
    if (lod >= 1) b.at(x, fy + 0.17, fz + legRad * 0.7, () => b.egg(legRad * 1.2, 0.19, legRad * 1.9, LIMB_D, 0));
  };
  if (p.fold > 0.5) {
    for (const x of [-HX, HX]) leg(x, 0.1, 1.3 * S.limb);
  } else if (p.fold < -0.5) {
    for (const x of [-HX, HX]) leg(x, 0.05, -1.15 * S.limb);
  } else {
    leg(-HX, Math.max(0, hipY * (1 - Math.cos(p.legL))), Math.sin(p.legL) * hipY);
    leg(HX, Math.max(0, hipY * (1 - Math.cos(p.legR))), Math.sin(p.legR) * hipY);
  }

  // 上半身绕髋部前倾、扭转
  b.translate(0, hipY, 0);
  b.rotX(p.lean);
  b.rotY(p.twist);
  const TH = 1.9 * S.tall;
  const TW = 1.75 * S.wide;
  const rb = TW / 2; // 下摆的半径
  const rt = (TW * S.taper) / 2; // 肩膀的半径
  const flat = clamp01((1.3 * (0.55 + 0.45 * S.wide)) / TW, 0.55, 1); // 身体前后比左右薄一点
  b.push();
  b.scale(1, 1, flat);
  b.lathe(
    [[rb * 1.1, -0.3], [rb * 1.02, 0.15], [(rb + rt) * 0.53, TH * 0.48], [rt * 1.02, TH * 0.8], [rt * 0.62, TH * 0.97], [0.3, TH + 0.12]],
    sides + 1,
    [look.tunicD, look.tunic, look.tunic, look.tunicL, look.tunicL, look.skin],
    false,
    lod >= 2
  );
  b.pop();

  // 手臂：上半截是袖子，下半截露出皮肤，末端一只圆手
  const SH = TH * 0.82;
  const SX = rt + 0.12;
  const L = 1.5 * S.limb;
  const armRad = 0.21 * S.thick;
  const hand = (side, a, spread) => [
    side * (SX + Math.sin(spread) * L),
    SH - Math.cos(a) * Math.cos(spread) * L,
    Math.sin(a) * Math.cos(spread) * L,
  ];
  const hl = hand(-1, p.armL, p.spreadL + S.arm);
  const hr = hand(1, p.armR, p.spreadR + S.arm);
  const arm = (sx, h) => {
    if (lod === 0) {
      b.tube(sx, SH, 0, h[0], h[1], h[2], armRad, armRad * 0.8, sides, LIMB);
      return;
    }
    const mx = sx + (h[0] - sx) * 0.45, my = SH + (h[1] - SH) * 0.45, mz = h[2] * 0.45;
    b.tube(sx, SH, 0, mx, my, mz, armRad * 1.15, armRad * 1.05, sides, look.tunic);
    b.tube(mx, my, mz, h[0], h[1], h[2], armRad * 0.9, armRad * 0.78, sides, LIMB);
    b.at(h[0], h[1], h[2], () => b.ball(armRad * 1.25, look.skin, 0));
  };
  arm(-SX, hl);
  arm(SX, hr);
  if (p.prop === 'skiprope') {
    // 跳绳：从左手到右手的一道弧，绕着身体转
    const a = t * 7.5 + Math.PI / 2;
    const cy = (hl[1] + hr[1]) / 2 + Math.cos(a) * 3.1;
    const cz = Math.sin(a) * 3.1;
    let px = hl[0], py = hl[1], pz = hl[2];
    for (let i = 1; i <= 6; i++) {
      const u = i / 6;
      const w = 4 * u * (1 - u);
      const x = hl[0] + (hr[0] - hl[0]) * u;
      const y = hl[1] + (hr[1] - hl[1]) * u + (cy - hl[1]) * w;
      const z = hl[2] + (hr[2] - hl[2]) * u + cz * w;
      b.tube(px, py, pz, x, y, z, 0.06, 0.06, 4, K.tan);
      px = x; py = y; pz = z;
    }
  } else if (p.prop && p.prop !== 'load' && p.prop !== 'tossed') {
    drawProp(b, p.prop, hr[0], hr[1], hr[2], p.armR, t);
  }

  // 头
  const headY = TH + 0.9 * S.head;
  b.push();
  b.translate(0, headY, 0);
  b.rotX(p.headPitch);
  b.rotY(p.headYaw);
  b.scale(S.head);
  b.egg(1.05, 0.95, 1, look.skin, lod >= 2 ? 1 : 0);
  if (lod >= 2) {
    // 眼白 + 瞳孔、腮红、一张小嘴
    for (const x of [-0.36, 0.36]) {
      b.at(x, 0.06, 0.86, () => b.egg(0.21 * S.eye, 0.25 * S.eye, 0.12, EYE_W, 0));
      b.at(x * 0.96, 0.04, 0.95, () => b.egg(0.11 * S.eye, 0.14 * S.eye, 0.07, K.dark, 0));
      b.at(x * 1.75, -0.24, 0.72, () => b.egg(0.15, 0.1, 0.06, CHEEK, 0));
    }
    b.tube(-0.14, -0.4, 0.92, 0.14, -0.4, 0.92, 0.045, 0.045, 4, K.dark);
  } else if (lod >= 1) {
    for (const x of [-0.36, 0.36]) b.at(x, 0.04, 0.88, () => b.egg(0.15 * S.eye, 0.19 * S.eye, 0.1, K.dark, 0));
  }
  // 触角：两节，稍微往后弯，顶上一颗小球
  for (const x of [-1, 1]) {
    const tx = x * (0.4 + 0.32 * S.ant);
    const ty = 0.8 + 0.9 * S.ant;
    const mx = x * (0.4 + 0.1 * S.ant);
    const my = 0.8 + 0.5 * S.ant;
    b.tube(x * 0.4, 0.78, 0, mx, my, -0.12 * S.ant, 0.09, 0.075, 4, LIMB);
    b.tube(mx, my, -0.12 * S.ant, tx, ty, 0, 0.075, 0.06, 4, LIMB);
    if (lod >= 1) b.at(tx, ty + 0.05, 0, () => b.ball(0.25, K.gold, 0));
  }
  drawHat(b, look.hat);
  b.pop();

  if (p.prop === 'load') b.at(0, TH + 1.85 * S.head, 0.1, () => b.egg(1.15, 0.8, 0.95, K.sand, 0));
  if (p.prop === 'tossed') {
    // 抛起来的小东西：手举得越高，它飞得越高
    const up = Math.max(0, p.armR - 1);
    b.at(0, SH + 1.2 + up * 2.6, 1.1, () => b.ball(0.38, K.gold, 0));
  }
  b.pop();
}

function clamp01(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
