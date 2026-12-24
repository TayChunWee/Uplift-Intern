// 海上的船和天上的热气球：纯布景，让人从远处就看得出时代在往前走。
// 独木舟（部落）→ 帆船（青铜）→ 汽船（工业）；文艺复兴以后有热气球在村落之间飘。
import { makeRng, next } from '../../rng.js';
import { TAU, C, cross, norm, tangentToward, moveAlong, angleBetween } from './glkit.js';
import { PLANET_R, U, rnd, polar } from './scale.js';

const R = PLANET_R;
const HULL = C('#a8683c'), HULL_D = C('#7d4a2b'), DECK = C('#e0b582'), MAST = C('#6b4630');
const SAILS = ['#fff6e2', '#ff8a5c', '#7fd4c8'].map((h) => C(h));
const IRON = C('#4a5070'), IRON_L = C('#e9ecf6'), FUNNEL = C('#e8554d'), GLASS = C('#9be3f2'), SOOT = C('#2b2440');
const ROWER = C('#a58bf0'), CLOAK = C('#f0c56a');
const BASKET = C('#b07a48');
const STRIPES = [['#ff6b5e', '#fff1d6'], ['#4fb8d8', '#fff1d6'], ['#ffc24a', '#e8554d'], ['#8f6fe0', '#ffd6ec']].map((p) => p.map((h) => C(h)));
const SAIL_ERA = 3, STEAM_ERA = 7;
const DECK_LOW = 0.62; // 水面比地面低这么多，船和水痕要跟着低下去

export function createTraffic(world) {
  const rng = makeRng(`${world.seed}/traffic`);
  const boats = [];
  for (const sea of world.ponds) {
    if (!sea.sea) continue;
    for (let i = 0; i < 2; i++) {
      boats.push({
        sea, from: i ? 5 : 1, // 第几个时代起出现
        a: next(rng) * TAU, dir: next(rng) < 0.5 ? -1 : 1, lane: 0.56 + i * 0.12, // 绕着海中心的小岛转圈，lane 是航线离岸的比例
        ph: next(rng) * TAU, sail: SAILS[Math.floor(next(rng) * SAILS.length)],
      });
    }
  }
  const vs = world.villages;
  const balloons = STRIPES.map((colors, i) => {
    const a = vs[i].c;
    const others = vs.filter((v) => v.c !== a && angleBetween(v.c, a) < 2); // 不挑星球正对面的村，那样路线会不稳定
    return {
      a, b: others[Math.floor(next(rng) * others.length)].c, from: 6 + (i >> 1), colors,
      t: next(rng), w: rnd(rng, 0.006, 0.01), h: rnd(rng, 23, 30), ph: next(rng) * TAU,
    };
  });
  return { boats, balloons };
}

const frameAt = (mesh, p, fwd, height, scale) => mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);

function buildBoat(b, era, boat, time) {
  b.translate(0, Math.sin(time * 1.3 + boat.ph) * 0.12, 0);
  b.rotZ(Math.sin(time * 1.1 + boat.ph) * 0.05);
  const hull = (w, h, len, col) => b.at(0, 0.45, 0, () => b.egg(w, h, len, col, 1));
  if (era < SAIL_ERA) {
    b.scale(1.5);
    hull(0.62, 0.5, 1.9, HULL);
    b.at(0, 0.62, -0.1, () => b.egg(0.4, 0.16, 1.35, HULL_D, 0));
    b.at(0, 0.8, 0.1, () => b.egg(0.24, 0.34, 0.24, CLOAK, 0));
    b.at(0, 1.25, 0.1, () => b.ball(0.24, ROWER, 1));
    b.tube(0.55, 0.3, 0.5, -0.1, 1.35, 0.35, 0.05, 0.05, 4, MAST);
  } else if (era < STEAM_ERA) {
    b.scale(1.7);
    hull(0.95, 0.8, 2.2, HULL);
    b.at(0, 0.78, 0, () => b.egg(0.72, 0.2, 1.75, DECK, 0));
    b.tube(0, 0.6, 0.1, 0, 4.4, 0.1, 0.11, 0.07, 5, MAST);
    // 帆：鼓起来的一片，被风吹得一胀一缩
    const P = (x, y, z) => [b._wx(x, y, z), b._wy(x, y, z), b._wz(x, y, z)];
    const back = P(0, 2.4, -3);
    const mid = P(0, 2.2, 0.85 + Math.sin(time * 0.9 + boat.ph) * 0.12);
    const edge = [P(0, 4.1, 0.1), P(-1.35, 1.25, 0.1), P(1.35, 1.25, 0.1)];
    b._ensure(9);
    for (let i = 0; i < 3; i++) {
      const p = edge[i], q = edge[(i + 1) % 3];
      b._tri(p[0], p[1], p[2], q[0], q[1], q[2], mid[0], mid[1], mid[2], back[0], back[1], back[2], boat.sail, false);
    }
    b.at(0, 4.4, 0.1, () => b.ball(0.13, FUNNEL, 0));
  } else {
    b.scale(1.8);
    hull(1.0, 0.85, 2.5, IRON);
    b.at(0, 0.85, 0, () => b.egg(0.8, 0.22, 2.0, IRON_L, 0));
    b.at(0, 0.95, 0.35, () => b.rbox(1.0, 0.8, 1.3, 0.2, IRON_L));
    b.at(0, 1.35, 1.02, () => b.egg(0.36, 0.2, 0.08, GLASS, 0));
    b.tube(0, 1.0, -0.55, 0, 2.5, -0.6, 0.3, 0.3, 8, FUNNEL);
    b.at(0, 2.5, -0.6, () => b.disc(0.3, 8, SOOT));
  }
}

function drawBoat(dyn, alpha, world, boat, { facing, time, era }) {
  const { sea } = boat;
  const turn = (0.018 * boat.dir * (era >= STEAM_ERA ? 1.4 : 1) * 0.4) / sea.r;
  // 航线跟着海岸线弯：先看这个方位上岸在哪，再取它的几成
  const at = (t) => {
    const b = boat.a + t * turn;
    return polar(sea.c, sea.e1, sea.e2, b, world.coastAt(sea, polar(sea.c, sea.e1, sea.e2, b, sea.r)) * boat.lane);
  };
  const p = at(time);
  if (!facing(p, 0.05)) return;
  const fwd = tangentToward(p, at(time + 0.6));
  frameAt(dyn, p, fwd, R - DECK_LOW, 1);
  buildBoat(dyn, era, boat, time);
  for (let i = 1; i <= 5; i++) {
    const q = at(time - i * 0.9);
    frameAt(alpha, q, tangentToward(q, p), R - DECK_LOW, 1);
    alpha.disc(0.7 + i * 0.3, 8, [1, 1, 1, 0.34 * (1 - i / 6)], true);
  }
  if (era < STEAM_ERA) return;
  for (let i = 0; i < 4; i++) {
    const k = (time * 0.35 + i / 4 + boat.ph) % 1;
    frameAt(alpha, at(time - k * 3), fwd, R + 4.4 + k * 4, 1);
    alpha.ball(0.45 + k * 0.9, [0.93, 0.92, 0.97, 0.5 * (1 - k)], 1, true);
  }
}

// 气球的轮廓 [半径, 高度]：下面收口，中间最鼓
const ENVELOPE = [[0.55, 0], [2.1, 1.7], [3.05, 3.6], [2.85, 5.2], [1.7, 6.5], [0, 7.0]];

function drawBalloon(dyn, bl, { facing, time }) {
  // 在两个村之间来回飘，两头不飞到村子正上方
  const k = 0.5 - 0.5 * Math.cos((bl.t + time * bl.w) * TAU);
  const p = moveAlong(bl.a, tangentToward(bl.a, bl.b), angleBetween(bl.a, bl.b) * (0.12 + 0.76 * k));
  if (!facing(p, 0.25)) return;
  frameAt(dyn, p, tangentToward(p, bl.b), R + bl.h + Math.sin(time * 0.5 + bl.ph) * 1.2, 1.15);
  buildBalloon(dyn, bl.colors);
}

/** 画一个热气球：坐标系在球的底口。k 是鼓起来几成（村里自己做气球时从瘪的开始，见 festival.js） */
export function buildBalloon(dyn, colors, k = 1) {
  dyn.push();
  dyn.scale(0.35 + 0.65 * k, k, 0.35 + 0.65 * k);
  const segs = 10;
  dyn._ensure(segs * (ENVELOPE.length - 1) * 6);
  const at = (x, y, z) => [dyn._wx(x, y, z), dyn._wy(x, y, z), dyn._wz(x, y, z)];
  const c = at(0, 3.6, 0);
  const put = (q, col) => {
    const n = norm([q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
    dyn._vert(q[0], q[1], q[2], n[0], n[1], n[2], col);
  };
  const rings = ENVELOPE.map(([r, y]) => Array.from({ length: segs + 1 }, (_, i) => at(Math.cos((i / segs) * TAU) * r, y, Math.sin((i / segs) * TAU) * r)));
  for (let i = 0; i < segs; i++) {
    const col = colors[i % 2];
    for (let j = 0; j + 1 < rings.length; j++) {
      const a = rings[j][i], b = rings[j][i + 1], d = rings[j + 1][i + 1], e = rings[j + 1][i];
      for (const q of [a, b, d, a, d, e]) put(q, col);
    }
  }
  dyn.pop();
  for (const [x, z] of [[0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) dyn.tube(x, -1.3, z, x * 1.1, 0.1, z * 1.1, 0.04, 0.04, 3, MAST);
  dyn.at(0, -2.0, 0, () => dyn.cyl(0.55, 0.68, 0.8, 8, BASKET));
}

/** ctx = { facing, time, era } */
export function drawTraffic(dyn, alpha, world, ctx) {
  for (const boat of world.traffic.boats) if (ctx.era >= boat.from) drawBoat(dyn, alpha, world, boat, ctx);
  for (const bl of world.traffic.balloons) if (ctx.era >= bl.from) drawBalloon(dyn, bl, ctx);
}
