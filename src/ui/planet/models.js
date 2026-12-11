// 3D 模型：全部用基础形体（方块、圆柱、圆锥、球、屋顶、方柱）在代码里拼出来，没有外部素材。
// 约定：b 是 Mesh，调用前坐标系已经放在物体脚下（x 右、y 上、z 前）。
// 尺寸单位：星球半径 = 100，成年居民身高 ≈ 5。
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
const BUILD = {
  cave(b) {
    b.at(0, -0.8, 0, () => {
      b.scale(1, 0.8, 0.95);
      b.ball(5, K.rock, 1);
    });
    b.at(0, 0, 3.5, () => {
      b.scale(1, 1.15, 0.7);
      b.ball(2.1, K.dark, 0);
    });
    b.at(-4, 0.2, 2.6, () => b.ball(1.3, K.rockD, 0));
    b.at(3.6, 0.1, -2.8, () => b.ball(1.6, K.rockL, 0));
  },

  tent(b) {
    b.cyl(3.6, 0, 5.6, 7, K.tan);
    b.at(0, 0, 1.9, () => b.cyl(1.5, 0, 3.2, 5, K.dark));
    b.beam(-0.5, 5, 0, 0.6, 6.6, 0, 0.2, K.wood);
    b.beam(0.5, 5, 0, -0.6, 6.6, 0, 0.2, K.wood);
  },

  hut(b, v) {
    b.cyl(3.3, 3.1, 3, 8, K.wall);
    b.at(0, 2.8, 0, () => b.cyl(4.3, 0, 3.6, 8, v < 0.5 ? K.thatch : K.straw));
    b.at(0, 0, 3, () => b.box(1.3, 2.1, 0.5, K.woodD));
  },

  house(b, v) {
    b.box(6, 3.8, 5, pickV(HOUSE_WALLS, v));
    b.at(0, 3.8, 0, () => b.roof(6.9, 2.8, 5.7, pickV(ROOFS, (v * 7.3) % 1)));
    b.at(-1.3, 0, 2.5, () => b.box(1.2, 2.2, 0.3, K.woodD));
    b.at(1.4, 1.5, 2.5, () => b.box(1.3, 1.2, 0.25, K.skyBlue));
    b.at(1.8, 4.3, -1, () => b.box(0.9, 2.4, 0.9, K.stone));
  },

  townhouse(b, v, era) {
    const h = 8 + Math.floor(v * 3) * 2.4;
    b.box(5.6, h, 5.4, pickV(TOWN, v));
    b.at(0, h, 0, () => b.box(6.2, 0.5, 6, K.iron));
    let row = 0;
    for (let y = 2.5; y + 1.6 < h; y += 2.4, row++) {
      for (const x of [-1.4, 1.4]) {
        const lit = (Math.floor(v * 97) + row * 3 + (x > 0 ? 1 : 0)) % 3 !== 0;
        b.at(x, y, 2.7, () => b.box(1.2, 1.3, 0.2, lit ? K.lit : K.skyBlue, 1, lit));
        b.at(x, y, -2.7, () => b.box(1.2, 1.3, 0.2, lit ? K.skyBlue : K.lit, 1, !lit));
      }
      b.at(2.8, y, 0, () => b.box(0.2, 1.3, 1.5, K.skyBlue));
      b.at(-2.8, y, 0, () => b.box(0.2, 1.3, 1.5, K.skyBlue));
    }
    b.at(0, 0, 2.7, () => b.box(1.3, 2.1, 0.25, K.woodD));
    if (era >= 8) {
      b.beam(1.5, h + 0.5, 1, 1.5, h + 3.4, 1, 0.16, K.iron);
      b.beam(0.7, h + 2.8, 1, 2.3, h + 2.8, 1, 0.14, K.iron);
      b.beam(1, h + 2.1, 1, 2, h + 2.1, 1, 0.14, K.iron);
    }
  },

  tower(b, v) {
    const h = 15 + Math.floor(v * 3) * 4;
    b.box(6.2, h, 6.2, K.glass);
    let i = 0;
    for (let y = 2.2; y < h - 1; y += 2.6, i++) {
      const lit = (Math.floor(v * 50) + i) % 3 === 0;
      b.at(0, y, 0, () => b.box(6.5, 0.9, 6.5, lit ? K.lit : K.white, 1, lit));
    }
    b.at(0, h, 0, () => b.box(4, 1.6, 4, K.glassD));
    b.beam(0, h + 1.6, 0, 0, h + 4.6, 0, 0.18, K.iron);
  },

  bush(b) {
    b.at(-0.9, 1, 0, () => b.ball(1.5, K.greenD, 0));
    b.at(0.9, 1.2, 0.4, () => b.ball(1.7, K.greenL, 0));
    for (const [x, y, z] of [[-0.6, 2.1, 0.9], [1.4, 2.5, 1], [0.4, 1.4, 1.9], [-1.7, 1.2, 0.8]]) {
      b.at(x, y, z, () => b.box(0.42, 0.42, 0.42, K.berry));
    }
  },

  field(b) {
    b.box(11.5, 0.22, 9.5, K.soil);
    let i = 0;
    for (let x = -4.4; x <= 4.4; x += 2.2) {
      for (let z = -3.6; z <= 3.6; z += 1.8, i++) {
        const h = 1 + ((i * 37) % 7) * 0.09;
        b.at(x, 0.22, z, () => b.cyl(0.36, 0, h, 4, i % 3 ? K.greenL : K.gold));
      }
    }
  },

  windmill(b) {
    b.box(3.6, 9, 3.6, K.cream, 0.66);
    b.at(0, 9, 0, () => b.cyl(2, 0, 2.2, 6, K.red));
    b.at(0, 0, 1.8, () => b.box(1.1, 2, 0.3, K.wood));
    b.beam(0, 8.2, 1.1, 0, 8.2, 2.1, 0.5, K.woodD);
  },

  flint(b) {
    b.at(-1, 0.5, 0, () => {
      b.scale(1, 0.8, 1);
      b.ball(1.4, K.rockL, 0);
    });
    b.at(1, 0.7, 0.5, () => {
      b.scale(1.1, 0.75, 0.9);
      b.ball(1.6, K.rock, 0);
    });
    b.at(0.3, 0.3, -1.2, () => b.ball(0.9, K.rockD, 0));
  },

  campfire(b) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      b.at(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15, () => b.box(0.55, 0.35, 0.55, K.rock));
    }
    b.beam(-0.9, 0.2, -0.3, 0.9, 0.5, 0.3, 0.3, K.woodD);
    b.beam(-0.3, 0.2, 0.9, 0.3, 0.5, -0.9, 0.3, K.wood);
  },

  forge(b) {
    b.box(6, 3.6, 5, K.stone);
    b.at(0, 3.6, 0, () => b.box(6.6, 0.5, 5.6, K.stoneD));
    b.at(1.8, 3.9, -1.2, () => b.box(1.4, 3.6, 1.4, K.stoneD));
    b.at(-0.8, 0, 2.5, () => b.box(2, 2.2, 0.3, K.dark));
    b.at(-4, 0, 2.6, () => b.box(0.6, 0.9, 0.6, K.dark));
    b.at(-4, 0.9, 2.6, () => b.box(1.5, 0.5, 0.7, K.iron));
  },

  factory(b) {
    b.box(11, 5.2, 7, K.brick);
    for (const x of [-3.65, 0, 3.65]) b.at(x, 5.2, 0, () => b.roof(3.65, 1.8, 7, K.brickD));
    b.at(-4.2, 5, -1.5, () => b.cyl(0.9, 0.7, 7, 8, K.stoneD));
    b.at(-4.2, 12, -1.5, () => b.cyl(0.95, 0.95, 0.5, 8, K.iron));
    for (const x of [-3.7, -0.9]) b.at(x, 1.8, 3.5, () => b.box(1.9, 1.6, 0.2, K.lit, 1, true));
    b.at(3, 0, 3.5, () => b.box(2.4, 3, 0.25, K.woodD));
  },

  stone(b) {
    b.box(1.9, 6.5, 1.4, K.rockL, 0.75);
    b.at(-2.3, 0, 0.6, () => {
      b.rotY(0.4);
      b.box(1.5, 4, 1.2, K.rock, 0.8);
    });
    b.at(2.2, 0, -0.5, () => b.box(1.4, 3, 1.2, K.rockD, 0.8));
  },

  totem(b) {
    b.box(1.9, 2.3, 1.9, K.red);
    b.at(0, 2.3, 0, () => b.box(1.9, 2.1, 1.9, K.totemY));
    b.at(0, 4.4, 0, () => b.box(1.9, 2.1, 1.9, K.totemT));
    b.at(0, 4.9, 0, () => b.box(5, 0.9, 0.5, K.totemY));
    for (const y of [5.4, 3.2]) {
      for (const x of [-0.45, 0.45]) b.at(x, y, 0.96, () => b.box(0.35, 0.35, 0.1, K.dark));
    }
    b.at(0, 6.5, 0, () => b.cyl(0.9, 0, 1.4, 4, K.red));
  },

  granary(b) {
    for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) b.beam(x, 0, z, x, 1.5, z, 0.36, K.wood);
    b.at(0, 1.4, 0, () => b.cyl(2.6, 2.6, 3.6, 8, C('#e0b877')));
    b.at(0, 5, 0, () => b.cyl(3.1, 0, 2.6, 8, K.thatch));
    b.at(0, 2, 2.5, () => b.box(1, 1.6, 0.3, K.wood));
  },

  ziggurat(b) {
    b.box(12, 3, 12, K.sand);
    b.at(0, 3, 0, () => b.box(8.6, 2.8, 8.6, K.sandD));
    b.at(0, 5.8, 0, () => b.box(5.2, 2.6, 5.2, K.sandDD));
    b.at(0, 0, 4.8, () => b.box(2.4, 3.05, 3, K.sandL));
    b.at(0, 3, 3.3, () => b.box(2.4, 2.85, 2.6, K.sandL));
    b.at(0, 5.8, 2, () => b.box(2.4, 2.65, 1.6, K.sandL));
    b.at(0, 8.4, 0, () => b.box(1.8, 1.1, 1.8, K.coral));
  },

  temple(b) {
    b.box(12.5, 0.9, 8.5, K.marbleD);
    for (const x of [-5, -1.7, 1.7, 5]) {
      for (const z of [3.4, -3.4]) b.at(x, 0.9, z, () => b.cyl(0.6, 0.55, 4.8, 6, K.marble));
    }
    b.at(0, 0.9, 0, () => b.box(7.4, 4.8, 4.8, C('#ece4d2')));
    b.at(0, 5.7, 0, () => b.box(12.5, 0.8, 8.5, K.marbleD));
    b.at(0, 6.5, 0, () => b.roof(12.5, 2.4, 8.5, K.marble));
    b.at(0, 7.4, 4.3, () => b.ball(0.5, K.gold, 0));
  },

  castle(b) {
    b.box(4.6, 8, 4.6, K.castle);
    b.at(0, 8, 0, () => {
      b.rotY(PI / 4);
      b.cyl(3.8, 0, 3, 4, K.red);
    });
    for (const z of [5, -5]) b.at(0, 0, z, () => b.box(10, 4.2, 0.9, K.castleD));
    for (const x of [5, -5]) b.at(x, 0, 0, () => b.box(0.9, 4.2, 10, K.castleD));
    for (const x of [5, -5]) {
      for (const z of [5, -5]) {
        b.at(x, 0, z, () => b.cyl(1.4, 1.4, 6.4, 8, K.castle));
        b.at(x, 6.4, z, () => b.cyl(1.8, 0, 2.3, 8, K.slate));
      }
    }
    b.at(0, 0, 5.5, () => b.box(2.2, 3, 0.2, K.dark));
    b.beam(0, 11, 0, 0, 13.2, 0, 0.16, K.iron);
  },

  observatory(b) {
    b.cyl(3.6, 3.6, 3.4, 10, C('#ece6f5'));
    b.at(0, 3.4, 0, () => b.ball(3.6, K.glass, 1));
    b.beam(0, 4.6, 1, 0, 7.6, 3.4, 0.8, K.iron);
    b.beam(0, 7.4, 3.25, 0, 7.9, 3.65, 1, K.gold);
    b.at(0, 0, 3.5, () => b.box(1.2, 2.1, 0.3, C('#7a6b9a')));
  },

  clocktower(b) {
    b.box(3.4, 12, 3.4, C('#d9c7a3'));
    b.at(0, 7.5, 0, () => b.box(3.9, 0.5, 3.9, C('#b9a47c')));
    b.at(0, 12, 0, () => {
      b.rotY(PI / 4);
      b.cyl(3, 0, 3.2, 4, K.slate);
    });
    for (let i = 0; i < 4; i++) {
      b.push();
      b.rotY((i * PI) / 2);
      b.at(0, 8.85, 1.72, () => b.box(1.9, 1.9, 0.15, K.cream));
      b.at(0, 9.75, 1.82, () => b.box(0.2, 0.85, 0.08, K.dark));
      b.beam(0, 9.8, 1.86, 0.55, 9.8, 1.86, 0.18, K.dark);
      b.pop();
    }
    b.at(0, 0, 1.7, () => b.box(1.2, 2.1, 0.25, K.woodD));
  },

  radiotower(b) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(sx * 2.2, 0, sz * 2.2, sx * 0.25, 15, sz * 0.25, 0.36, K.flagRed);
    for (const y of [4, 8, 12]) {
      const hw = 2.2 - (1.95 * y) / 15;
      b.beam(-hw, y, -hw, hw, y, -hw, 0.24, K.cream);
      b.beam(hw, y, -hw, hw, y, hw, 0.24, K.cream);
      b.beam(hw, y, hw, -hw, y, hw, 0.24, K.cream);
      b.beam(-hw, y, hw, -hw, y, -hw, 0.24, K.cream);
    }
    b.beam(0, 15, 0, 0, 18, 0, 0.24, K.cream);
  },

  rocket(b) {
    b.cyl(4.4, 4.4, 0.5, 10, C('#8a8798'));
    b.at(0.8, 0.5, 0, () => {
      b.cyl(1.3, 1.3, 7, 8, K.white);
      b.at(0, 7, 0, () => b.cyl(1.3, 0, 2.4, 8, K.flagRed));
      b.at(0, 3, 0, () => b.cyl(1.36, 1.36, 0.5, 8, K.flagRed));
      for (let i = 0; i < 3; i++) {
        b.push();
        b.rotY((i / 3) * TAU);
        b.at(1.7, 0, 0, () => b.box(1.3, 2.2, 0.25, K.flagRed, 0.4));
        b.pop();
      }
      b.at(0, 5.3, 1.25, () => b.ball(0.45, K.skyBlue, 0));
    });
    b.beam(-2.2, 0.5, 0, -2.2, 8.5, 0, 0.6, K.coral);
    b.beam(-2.2, 6, 0, -0.5, 6, 0, 0.35, K.coral);
    b.beam(-2.2, 3, 0, -0.5, 3, 0, 0.35, K.coral);
  },
};

export function buildBuilding(b, type, v, era) {
  b.push();
  b.translate(0, -0.25, 0); // 稍微埋进地里一点，免得在球面上悬空
  BUILD[type]?.(b, v, era);
  b.pop();
}

// ───── 建筑的动态部分（每帧重画）：火焰、风车叶片、旗子、灯 ─────
function flame(b, t, s) {
  const f = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 15.3) * 0.08;
  b.push();
  b.scale(s, s * f, s);
  b.cyl(0.75, 0, 2, 5, K.orange, true);
  b.at(0, 0, 0, () => b.cyl(0.42, 0, 2.6, 5, K.gold, true));
  b.pop();
}

const FX = {
  campfire(b, t) {
    b.at(0, 0.2, 0, () => flame(b, t, 1));
  },
  forge(b, t) {
    const f = 0.8 + Math.sin(t * 8) * 0.15;
    b.at(-0.8, 0, 2.62, () => b.box(1.4, 1.3 * f, 0.12, K.orange, 1, true));
  },
  windmill(b, t) {
    b.push();
    b.translate(0, 7.95, 2.1);
    b.rotZ(t * 0.8);
    for (let i = 0; i < 4; i++) {
      b.rotZ(TAU / 4);
      b.at(0, 0.3, 0, () => b.box(0.9, 5, 0.14, K.white));
    }
    b.pop();
  },
  castle(b, t) {
    const w = Math.sin(t * 5) * 0.25;
    b.push();
    b.translate(0, 12, 0);
    b.rotY(w);
    b.at(0.9, 0, 0, () => b.box(1.8, 1.1, 0.1, K.flagRed));
    b.pop();
  },
  radiotower(b, t) {
    b.at(0, 18.3, 0, () => b.ball(0.5, Math.sin(t * 4) > 0 ? K.gold : K.flagRed, 0, true));
  },
  ziggurat(b, t) {
    b.at(0, 9.2, 0, () => flame(b, t, 0.7));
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
export const SMOKE_AT = { forge: [1.8, 7.4, -1.2], factory: [-4.2, 12.4, -1.5], rocket: [1.6, 0.6, 1] };

export function buildSmoke(b, t, seed) {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.28 + i / 3 + seed) % 1;
    b.at(Math.sin(p * 5 + i) * 0.8, p * 6.5, Math.cos(p * 4 + i) * 0.5, () =>
      b.ball(0.7 + p * 1.3, C('#ece8f5', (1 - p) * 0.5), 0, true)
    );
  }
}

// ───── 树、灌木、石头 ─────
export function buildDeco(b, d) {
  b.push();
  b.translate(0, -0.2, 0);
  b.rotY(d.yaw);
  b.scale(d.s);
  if (d.kind === 'tree') {
    b.cyl(0.55, 0.4, 2.8, 5, K.wood);
    b.at(0, 4.3, 0, () => b.ball(2.4, d.v < 0.5 ? K.green : K.greenL, 0));
    b.at(1.2, 3.4, 0.6, () => b.ball(1.6, K.greenD, 0));
    b.at(-1, 3.5, -0.6, () => b.ball(1.7, K.greenL, 0));
  } else if (d.kind === 'pine') {
    b.cyl(0.45, 0.35, 1.7, 5, K.woodD);
    b.at(0, 1.4, 0, () => b.cyl(2.3, 0, 3.2, 6, K.pine));
    b.at(0, 3.2, 0, () => b.cyl(1.7, 0, 2.8, 6, K.pineL));
    b.at(0, 4.9, 0, () => b.cyl(1.1, 0, 2.2, 6, K.pine));
  } else if (d.kind === 'shrub') {
    b.at(-0.5, 0.7, 0, () => b.ball(1.1, K.greenD, 0));
    b.at(0.6, 0.8, 0.3, () => b.ball(1.2, K.green, 0));
  } else {
    b.scale(1.2, 0.7, 1);
    b.at(0, 0.7, 0, () => b.ball(1.3, d.v < 0.5 ? K.rock : K.rockL, 0));
  }
  b.pop();
}

// ───── 物品（文物） ─────
export const INTERP_COLORS = { tool: C('#5fd4b8'), toy: C('#7cc4ff'), weapon: C('#ff6b6b'), relic: C('#ffd166') };

const BRASS = C('#c9a45c');
const ITEMS = {
  rope(b) {
    b.cyl(1.3, 1.3, 0.45, 8, K.straw);
    b.at(0, 0.45, 0, () => b.cyl(1.05, 1.05, 0.4, 8, C('#d7b25e')));
    b.at(0, 0.85, 0, () => b.cyl(0.75, 0.6, 0.35, 8, K.straw));
    b.beam(0.6, 1.1, 0, 1.7, 0.2, 0.6, 0.22, K.straw);
  },
  ember(b) {
    b.beam(-0.9, 0.2, -0.3, 0.9, 0.45, 0.3, 0.32, K.woodD);
    b.beam(-0.3, 0.2, 0.9, 0.3, 0.45, -0.9, 0.32, K.wood);
    b.at(0, 0.3, 0, () => {
      b.cyl(0.8, 0, 2.1, 5, K.orange, true);
      b.cyl(0.45, 0, 2.7, 5, K.gold, true);
    });
  },
  pot(b) {
    b.cyl(0.7, 1.25, 1, 8, K.brick);
    b.at(0, 1, 0, () => b.cyl(1.25, 0.8, 0.9, 8, K.brick));
    b.at(0, 1.9, 0, () => b.cyl(0.95, 0.95, 0.25, 8, K.brickD));
  },
  fishhook(b) {
    b.beam(0, 0.5, 0, 0, 2.7, 0, 0.22, K.iron);
    b.beam(0, 0.5, 0, 0.8, 0.3, 0, 0.22, K.iron);
    b.beam(0.8, 0.3, 0, 1.05, 1.2, 0, 0.22, K.iron);
    b.at(0, 2.8, 0, () => b.ball(0.32, K.iron, 0));
  },
  seeds(b) {
    b.at(0, 0.9, 0, () => {
      b.scale(1, 0.85, 0.9);
      b.ball(1.2, K.tan, 0);
    });
    b.at(0, 1.75, 0, () => b.cyl(0.35, 0.65, 0.5, 6, K.thatch));
    for (const [x, z] of [[1.5, 0.3], [1.2, -0.8], [-1.4, 0.6]]) b.at(x, 0.2, z, () => b.ball(0.22, K.gold, 0));
  },
  wheel(b) {
    b.push();
    b.translate(0, 1.9, 0);
    b.rotX(PI / 2);
    b.at(0, -0.35, 0, () => b.cyl(1.9, 1.9, 0.7, 10, K.rockL));
    b.at(0, -0.5, 0, () => b.cyl(0.55, 0.55, 1, 6, K.rockD));
    b.pop();
  },
  bronze(b) {
    b.box(2.4, 0.7, 1.2, C('#c98a4b'), 0.75);
    b.at(0.2, 0.7, 0.1, () => {
      b.rotY(0.5);
      b.box(2.2, 0.65, 1.1, C('#dba25e'), 0.75);
    });
  },
  flute(b) {
    b.beam(-1.4, 0.5, 0, 1.4, 1.7, 0, 0.32, K.sandL);
    for (const k of [0.25, 0.45, 0.65]) b.at(-1.4 + 2.8 * k, 0.5 + 1.2 * k + 0.2, 0, () => b.box(0.16, 0.08, 0.16, K.dark, 1, true));
  },
  alphabet(b) {
    b.push();
    b.rotX(-0.2);
    b.box(2.2, 2.8, 0.4, K.rockL);
    for (let i = 0; i < 4; i++) b.at(0, 0.5 + i * 0.6, 0.21, () => b.box(1.5 - (i % 2) * 0.4, 0.16, 0.05, K.dark, 1, true));
    b.pop();
  },
  abacus(b) {
    b.box(2.7, 0.22, 0.5, K.wood);
    b.at(0, 2.1, 0, () => b.box(2.7, 0.22, 0.5, K.wood));
    for (const x of [-1.25, 1.25]) b.beam(x, 0, 0, x, 2.3, 0, 0.22, K.wood);
    const cols = [K.flagRed, K.gold, K.skyBlue];
    for (let i = 0; i < 3; i++) {
      const y = 0.65 + i * 0.5;
      b.beam(-1.2, y, 0, 1.2, y, 0, 0.08, K.iron);
      for (const x of [-0.9, -0.5, 0.2 + i * 0.2, 0.9]) b.at(x, y, 0, () => b.ball(0.22, cols[i], 0));
    }
  },
  compass(b) {
    b.cyl(1.3, 1.3, 0.4, 10, BRASS);
    b.at(0, 0.4, 0, () => b.cyl(1.1, 1.1, 0.08, 10, K.cream, true));
    b.beam(-0.8, 0.55, 0, 0, 0.55, 0, 0.2, K.flagRed, true);
    b.beam(0, 0.55, 0, 0.8, 0.55, 0, 0.2, K.dark, true);
  },
  telescope(b) {
    for (const [x, z] of [[1, 0.6], [-1, 0.6], [0, -1.1]]) b.beam(0, 1.7, 0, x, 0, z, 0.14, K.wood);
    b.beam(-1.3, 1.3, 0, 0.3, 2.1, 0, 0.5, BRASS);
    b.beam(0.3, 2.1, 0, 1.5, 2.7, 0, 0.36, C('#e0c36a'));
  },
  press(b) {
    b.box(2.6, 0.4, 1.6, K.wood);
    for (const x of [-1.1, 1.1]) b.beam(x, 0.4, 0, x, 2.9, 0, 0.3, K.woodD);
    b.at(0, 2.7, 0, () => b.box(2.6, 0.4, 0.9, K.wood));
    b.beam(0, 1.3, 0, 0, 2.7, 0, 0.26, K.iron);
    b.at(0, 1.05, 0, () => b.box(1.6, 0.25, 1.2, K.iron));
    b.at(0, 0.4, 0, () => b.box(1.5, 0.12, 1.1, K.cream));
  },
  gunpowder(b) {
    b.cyl(0.9, 1.15, 0.95, 8, K.woodD);
    b.at(0, 0.95, 0, () => b.cyl(1.15, 0.9, 0.95, 8, K.woodD));
    b.at(0, 0.85, 0, () => b.cyl(1.2, 1.2, 0.2, 8, K.iron));
    b.beam(0, 1.9, 0, 0.5, 2.6, 0.2, 0.1, K.cream);
    b.at(0.5, 2.65, 0.2, () => b.ball(0.22, K.orange, 0, true));
  },
  clock(b) {
    b.box(1.6, 2.6, 1, K.wood);
    b.at(0, 2.6, 0, () => b.roof(1.9, 0.8, 1.2, K.woodD));
    b.at(0, 1.3, 0.51, () => b.box(1.1, 1.1, 0.05, K.cream, 1, true));
    b.beam(0, 1.85, 0.56, 0, 2.25, 0.56, 0.1, K.dark, true);
    b.beam(0, 1.85, 0.56, 0.3, 1.7, 0.56, 0.1, K.dark, true);
  },
  steam(b) {
    b.box(2.8, 0.45, 1.5, K.iron);
    b.at(-0.2, 0.45, 0, () => b.box(2, 1.2, 1.1, C('#6b6780')));
    b.at(-0.8, 1.65, 0, () => b.cyl(0.35, 0.45, 1.3, 6, K.dark));
    b.push();
    b.translate(1.25, 1, 0.75);
    b.rotX(PI / 2);
    b.cyl(0.85, 0.85, 0.22, 8, BRASS);
    b.pop();
  },
  duck(b) {
    const Y = C('#ffd84d');
    b.at(0, 0.9, 0, () => {
      b.scale(1.15, 0.85, 1.4);
      b.ball(1, Y, 1);
    });
    b.at(0, 1.9, 0.75, () => b.ball(0.7, Y, 1));
    b.at(0, 1.8, 1.45, () => b.box(0.5, 0.2, 0.5, K.orange));
    for (const x of [-0.3, 0.3]) b.at(x, 2.1, 1.25, () => b.box(0.14, 0.14, 0.14, K.dark, 1, true));
  },
  bulb(b) {
    b.cyl(0.45, 0.45, 0.7, 6, K.iron);
    b.at(0, 1.6, 0, () => b.ball(1, K.lit, 1, true));
  },
  radio(b) {
    b.box(2.4, 1.5, 1, K.coral);
    b.at(-0.5, 0.3, 0.51, () => b.box(0.9, 0.9, 0.05, K.dark, 1, true));
    b.at(0.65, 0.85, 0.51, () => b.box(0.5, 0.3, 0.05, K.cream, 1, true));
    b.beam(0.9, 1.5, 0, 1.4, 3, 0, 0.1, K.iron);
  },
  laser(b) {
    b.beam(-1.1, 0.4, 0, 0.9, 0.9, 0, 0.36, K.dark);
    b.at(0.95, 0.92, 0, () => b.ball(0.2, K.flagRed, 0, true));
    b.beam(0.95, 0.92, 0, 3.2, 1.5, 0, 0.06, K.flagRed, true);
  },
  microwave(b) {
    b.box(2.6, 1.6, 1.6, K.white);
    b.at(-0.4, 0.25, 0.81, () => b.box(1.5, 1.1, 0.05, K.dark, 1, true));
    b.at(0.9, 0.25, 0.81, () => b.box(0.5, 1.1, 0.05, K.glass, 1, true));
  },
  smartphone(b) {
    b.push();
    b.rotX(-0.22);
    b.box(1.6, 3.1, 0.32, K.dark);
    b.at(0, 0.35, 0.17, () => b.box(1.25, 2.4, 0.06, C('#9fe3ff'), 1, true));
    b.pop();
  },
  selfie(b) {
    b.beam(-0.9, 0.2, 0, 0.9, 2.8, 0, 0.14, K.iron);
    b.beam(-1.05, 0, 0, -0.75, 0.45, 0, 0.3, K.coral);
    b.at(1, 2.8, 0, () => b.box(1, 0.55, 0.14, K.dark));
  },
  lunchbox(b) {
    b.box(2, 1.1, 1.4, C('#5fd4b8'));
    b.at(0, 1.1, 0, () => b.box(2.1, 0.3, 1.5, K.white));
    b.beam(-0.5, 1.4, 0, -0.5, 1.8, 0, 0.12, K.iron);
    b.beam(0.5, 1.4, 0, 0.5, 1.8, 0, 0.12, K.iron);
    b.beam(-0.5, 1.8, 0, 0.5, 1.8, 0, 0.12, K.iron);
  },
};

function crate(b) {
  b.box(1.9, 1.7, 1.9, C('#e39a6b'));
  b.at(0, 0.7, 0, () => b.box(2, 0.3, 2, K.brick));
  b.at(0, 1.7, 0, () => b.box(0.6, 0.12, 0.6, K.gold, 1, true));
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
    b.cyl(1.9, 1.6, 0.9, 8, C('#cfc8dc'));
    b.at(0, 0.9, 0, () => buildItem(b, art.itemId));
  } else {
    buildItem(b, art.itemId);
  }
  if (art.interp) {
    b.beam(2.3, 0, 0, 2.3, 4.6, 0, 0.16, K.cream);
    b.at(3.1, 3.5, 0, () => b.box(1.6, 1, 0.1, INTERP_COLORS[art.interp]));
    if (art.rediscovered) b.at(2.3, 4.9, 0, () => b.ball(0.45, K.gold, 0, true));
  }
}

export function buildParachute(b) {
  b.at(0, 6, 0, () => {
    b.scale(1, 0.55, 1);
    b.ball(2.9, K.cream, 1);
  });
  for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) b.beam(x, 5.6, z, 0, 2.6, 0, 0.1, K.cream);
}

// ───── 飞船 ─────
export function buildShip(b, t) {
  b.cyl(2.2, 5.6, 1, 12, C('#c9c3e0'));
  b.at(0, 1, 0, () => b.cyl(5.6, 2.6, 1.1, 12, K.white));
  b.at(0, 2, 0, () => b.ball(2.3, K.skyBlue, 1));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const on = Math.sin(t * 5 + i * 2.1) > 0;
    b.at(Math.cos(a) * 4.7, 0.75, Math.sin(a) * 4.7, () => b.box(0.7, 0.5, 0.7, on ? K.gold : K.coral, 1, true));
  }
}

// ───── 居民 ─────
const SKIN = C('#b9a2f5');
const SKIN_KID = C('#cdbcff');
const LIMB = C('#8f79d1');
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
const HATS = { 1: 'feather', 2: 'straw', 5: 'helmet', 6: 'beret', 7: 'tophat', 8: 'headphones', 9: 'collar' };

export function lookFor(r, era) {
  const pal = TUNICS[era];
  return {
    tunic: pal[r.hue % pal.length],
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
    } else {
      p.armL = -s * 0.65;
      p.armR = r.walkProp === 'spear' ? 0.95 : s * 0.65;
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
      p.prop = 'spear';
      break;
    }
    case 'protest':
      p.hop = Math.abs(Math.sin(t * 7)) * 0.7;
      p.armL = p.armR = 2.9;
      p.spreadL = p.spreadR = 0.15;
      p.prop = 'sign';
      break;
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

function drawProp(b, prop, hx, hy, hz, ang) {
  // 手臂方向（y, z）
  const dy = -Math.cos(ang);
  const dz = Math.sin(ang);
  switch (prop) {
    case 'spear':
      b.beam(hx, hy - 2, hz, hx, hy + 4.2, hz, 0.16, K.wood);
      b.at(hx, hy + 4.2, hz, () => b.cyl(0.3, 0, 0.9, 4, K.rockL));
      break;
    case 'hoe':
    case 'axe':
    case 'hammer': {
      const len = prop === 'hoe' ? 2.4 : 1.8;
      const ex = hx, ey = hy + dy * len, ez = hz + dz * len;
      b.beam(hx, hy, hz, ex, ey, ez, 0.16, K.wood);
      if (prop === 'hoe') b.beam(ex, ey, ez, ex, ey - dz * 0.9, ez + dy * 0.9, 0.3, K.iron);
      else if (prop === 'axe') b.beam(ex, ey + dz * 0.1, ez - dy * 0.1, ex, ey - dz * 0.8, ez + dy * 0.8, 0.42, K.rockL);
      else b.beam(ex, ey + dz * 0.55, ez - dy * 0.55, ex, ey - dz * 0.55, ez + dy * 0.55, 0.55, K.iron);
      break;
    }
    case 'rock':
      b.at(hx, hy + dy * 0.4, hz + dz * 0.4, () => b.ball(0.5, K.rock, 0));
      break;
    case 'tablet':
      b.at(0, hy - 0.2, hz + 0.25, () => b.box(1.3, 1.1, 0.16, K.cream));
      break;
    case 'scope':
      b.beam(hx, hy - dy * 0.4, hz - dz * 0.4, hx, hy + dy * 1.7, hz + dz * 1.7, 0.32, C('#c9a45c'));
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
    default:
  }
}

function drawHat(b, hat) {
  switch (hat) {
    case 'feather':
      b.beam(-0.3, 0.85, -0.2, -0.5, 2, -0.5, 0.2, K.flagRed);
      break;
    case 'straw':
      b.at(0, 0.5, 0, () => b.cyl(1.9, 0, 0.95, 8, C('#f2d27a')));
      break;
    case 'helmet':
      b.at(0, 0.3, 0, () => b.cyl(1.1, 0.5, 0.85, 6, C('#9aa3b5')));
      b.at(0, 1.1, 0, () => b.box(0.2, 0.5, 0.9, K.flagRed));
      break;
    case 'beret':
      b.at(0.1, 0.72, 0, () => {
        b.rotZ(0.2);
        b.cyl(1, 0.9, 0.32, 8, C('#3f5a8f'));
      });
      break;
    case 'tophat':
      b.at(0, 0.68, 0, () => b.cyl(1.35, 1.35, 0.14, 8, K.dark));
      b.at(0, 0.8, 0, () => b.cyl(0.8, 0.8, 1.1, 8, K.dark));
      b.at(0, 0.85, 0, () => b.cyl(0.84, 0.84, 0.25, 8, K.flagRed));
      break;
    case 'headphones':
      b.beam(-1, 0.2, 0, -0.6, 1, 0, 0.16, K.dark);
      b.beam(-0.6, 1, 0, 0.6, 1, 0, 0.16, K.dark);
      b.beam(0.6, 1, 0, 1, 0.2, 0, 0.16, K.dark);
      for (const x of [-1.05, 1.05]) b.at(x, -0.3, 0, () => b.box(0.3, 0.6, 0.6, K.coral));
      break;
    case 'collar':
      b.at(0, -0.95, 0, () => b.cyl(1.15, 1.2, 0.4, 8, K.white));
      break;
    default:
  }
}

/**
 * 画一个居民。调用前坐标系在脚下，z 正方向 = 面朝的方向。
 * lod：0 = 很远（省掉眼睛和触角尖），1 = 中等，2 = 拉近（头部更圆）。
 */
export function drawResident(b, r, look, lod) {
  const p = r.pose;
  const S = r.shape ?? PLAIN;
  const legLen = 1.35 * S.limb;
  const hipY = legLen * (1 - 0.5 * p.crouch);
  const HX = 0.45 * S.wide;
  const legT = 0.5 * S.thick;
  b.push();
  b.translate(0, p.hop, 0);

  // 腿
  if (p.fold > 0.5) {
    for (const x of [-HX, HX]) b.beam(x, hipY, 0, x, 0.25, 1.3 * S.limb, legT, LIMB);
  } else if (p.fold < -0.5) {
    for (const x of [-HX, HX]) b.beam(x, hipY, 0, x, 0.2, -1.15 * S.limb, legT, LIMB);
  } else {
    b.beam(-HX, hipY, 0, -HX, Math.max(0, hipY * (1 - Math.cos(p.legL))), Math.sin(p.legL) * hipY, legT, LIMB);
    b.beam(HX, hipY, 0, HX, Math.max(0, hipY * (1 - Math.cos(p.legR))), Math.sin(p.legR) * hipY, legT, LIMB);
  }

  // 上半身绕髋部前倾、扭转
  b.translate(0, hipY, 0);
  b.rotX(p.lean);
  b.rotY(p.twist);
  const TH = 1.9 * S.tall;
  const TW = 1.75 * S.wide;
  b.box(TW, TH, 1.15 * (0.55 + 0.45 * S.wide), look.tunic, S.taper);

  const SH = TH - 0.3;
  const SX = (TW * S.taper) / 2 + 0.27; // 肩膀的位置
  const L = 1.5 * S.limb;
  const hand = (side, a, spread) => [
    side * (SX + Math.sin(spread) * L),
    SH - Math.cos(a) * Math.cos(spread) * L,
    Math.sin(a) * Math.cos(spread) * L,
  ];
  const hl = hand(-1, p.armL, p.spreadL + S.arm);
  const hr = hand(1, p.armR, p.spreadR + S.arm);
  b.beam(-SX, SH, 0, hl[0], hl[1], hl[2], 0.42 * S.thick, LIMB);
  b.beam(SX, SH, 0, hr[0], hr[1], hr[2], 0.42 * S.thick, LIMB);
  if (p.prop && p.prop !== 'load') drawProp(b, p.prop, hr[0], hr[1], hr[2], p.armR);

  // 头
  b.push();
  b.translate(0, TH + 0.9 * S.head, 0);
  b.rotX(p.headPitch);
  b.rotY(p.headYaw);
  b.scale(S.head);
  b.push();
  b.scale(1.05, 0.95, 1);
  b.ball(1, look.skin, lod >= 2 ? 1 : 0);
  b.pop();
  if (lod >= 1) {
    for (const x of [-0.36, 0.36]) b.at(x, 0.02, 0.88, () => b.box(0.26 * S.eye, 0.32 * S.eye, 0.14, K.dark));
  }
  for (const x of [-1, 1]) {
    const tx = x * (0.4 + 0.32 * S.ant);
    const ty = 0.8 + 0.9 * S.ant;
    b.beam(x * 0.4, 0.8, 0, tx, ty, 0, 0.15, LIMB);
    if (lod >= 1) b.at(tx, ty + 0.05, 0, () => b.ball(0.25, K.gold, 0));
  }
  drawHat(b, look.hat);
  b.pop();

  if (p.prop === 'load') b.at(0, TH + 1.85 * S.head, 0.1, () => b.box(1.9, 1.2, 1.5, K.sand));
  b.pop();
}
