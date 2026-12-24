// 村子的风气：一个村总把礼物认成某一类，村子的样子就跟着变。纯布景，不影响结算。
//   第一档（认成同一类 2 次）：中心地标周围立起一圈东西：战旗 / 金盘立石 / 彩旗和气球 / 吊架和路灯
//   第二档（4 次）：家家房顶上也挂出来，村外再添上栅栏 / 立石 / 木箱
// 一个村只显出最常见的那一类。和房子、树、地上的礼物撞上的位置就空着；新礼物落在上面时，它让开。
import { TAU, WORDS, C, Mesh, cross, norm, tangentToward, angleBetween } from './glkit.js';
import { PLANET_R, U, polar } from './scale.js';
import { FOOTPRINT } from './sim.js';
import { buildBuilding } from './models.js';

const R = PLANET_R;
const STEPS = [2, 4];
const POLE = 8.4; // 彩旗杆的高度
// 中心一圈：内环五座房子之间的五个空当
const CORE = { r: 12.3, n: 5, gap: 0.2, solid: 1.1 };
// 村外一圈（第二档才有）。r：离村中心多远；n：几处；gap：离别的东西至少多远；solid：居民要绕开多大一圈
const EDGE = {
  tool: { r: 31.8, n: 8, gap: 1.4, solid: 1.8 },
  weapon: { r: 45.5, n: 12, gap: 2.6, solid: 2.2 },
  relic: { r: 47, n: 12, gap: 1.2, solid: 1.3 },
};
const ROOFED = new Set(['tent', 'hut', 'house', 'townhouse', 'tower', 'forge', 'factory']);

const post = C('#8a5a3c'), postD = C('#75492f'), tip = C('#e0b582'), rail = C('#5f3d28');
const war = C('#e8443c'), warD = C('#c9353b'), warL = C('#ffd166');
const stone = C('#b3adc2'), stoneD = C('#968fa6'), gold = C('#ffcf4d'), goldD = C('#e0a52e'), wax = C('#fff4dc'), flame = C('#ff9b3c');
const crate = C('#d39a5e'), crateD = C('#a9713f'), barrel = C('#9a6534'), hoop = C('#55506a'), steel = C('#7d84a8'), lit = C('#ffe58a');
const CANDY = ['#ff6b6b', '#ffd166', '#5fd4b8', '#7cc4ff', '#c9a6ff', '#ff9ab5'].map((h) => C(h));
const string = C('#f6efe0');

const bone = C('#f3ead6'), boneD = C('#d9cbb0'), hide = C('#d09a62'), hideL = C('#e8bd88'), hideD = C('#a06f42'), berry = C('#e8485a');

const hash = (i, salt) => {
  const x = Math.sin(i * 91.7 + salt * 47.3) * 43758.5453;
  return x - Math.floor(x);
};

/** 房顶正中有多高。直接拿模型量，建筑改了样子也不用跟着改数 */
const roofs = new Map();
let ruler = null;
export function roofTop(plot, era) {
  const key = `${plot.type}/${plot.v}/${era}`;
  if (roofs.has(key)) return roofs.get(key);
  ruler = ruler ?? new Mesh(20000);
  ruler.reset();
  ruler.identity();
  buildBuilding(ruler, plot.type, plot.v, era);
  const d = ruler.data;
  let top = 0;
  for (let i = 0; i < ruler.n; i += 3) {
    // 这个三角形被中轴线（x = z = 0，错开一点免得正好压在边上）穿过的话，交点有多高
    const a = i * WORDS, b = a + WORDS, c = b + WORDS, x = 0.01, z = 0.013;
    const area = (d[b + 2] - d[c + 2]) * (d[a] - d[c]) + (d[c] - d[b]) * (d[a + 2] - d[c + 2]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((d[b + 2] - d[c + 2]) * (x - d[c]) + (d[c] - d[b]) * (z - d[c + 2])) / area;
    const w = ((d[c + 2] - d[a + 2]) * (x - d[c]) + (d[a] - d[c]) * (z - d[c + 2])) / area;
    if (u >= 0 && w >= 0 && u + w <= 1) top = Math.max(top, u * d[a + 1] + w * d[b + 1] + (1 - u - w) * d[c + 1]);
  }
  roofs.set(key, top);
  return top;
}

/** 数一数每个村把礼物认成各类各几次。artifacts 是引擎的完整记录（地上只留得下最近几件） */
export function tallyReadings(world, artifacts) {
  for (const v of world.villages) v.readings = { tool: 0, toy: 0, weapon: 0, relic: 0 };
  for (const a of artifacts) world.villages[a.village ?? 0].readings[a.interp]++;
}

/** 这个村是什么风气：{ kind, level }，还看不出来是 null。次数一样多时保持原来的，免得来回换 */
function cultureOf(v) {
  let kind = v.culture?.kind ?? null;
  for (const id of Object.keys(v.readings ?? {})) if (!kind || v.readings[id] > v.readings[kind]) kind = id;
  const level = kind ? STEPS.filter((n) => v.readings[kind] >= n).length : 0;
  return level ? { kind, level } : null;
}

/** p 这里放得下东西吗：和房子、树、地上的礼物至少隔开 gap */
const clash = (world, v, p, gap) =>
  v.plots.some((pl) => pl.type && angleBetween(p, pl.p) < (FOOTPRINT[pl.type] + gap) * U) ||
  v.deco.some((d) => !d.gone && angleBetween(p, d.p) < (1.8 * d.s + gap) * U) ||
  world.artifacts.some((a) => a.village === v && !a.hidden && angleBetween(p, a.p) < (3.2 + gap) * U);

/**
 * 最早的两个时代，村里只有一两个山洞和帐篷。还没盖房子的空地上先摆着营地的东西：象牙门、晾兽皮的架子、坐人的木头……
 * 以后那块地盖起房子，它们就没了。和村子的风气一样是纯布景。
 */
const CAMP = ['tusks', 'rack', 'seats', 'furs', 'baskets', 'cairn'];
export function campSpots(world, v) {
  if (world.era > 1) return [];
  const free = v.plots.filter((pl) => !pl.type).slice(0, CAMP.length);
  return free
    .map((pl, i) => ({ key: `${v.index}:camp:${i}`, kind: 'camp', where: CAMP[(i + v.index) % CAMP.length], p: pl.p, i, r: 2.4, y: 0 }))
    .filter((s) => !clash(world, v, s.p, 0.6));
}

/** 重新决定这个村该摆什么：[{ key, kind, where, p, i, r }]，where = core / roof / edge */
export function cultureSpots(world, v) {
  v.culture = cultureOf(v);
  if (!v.culture) return [];
  const { kind, level } = v.culture;
  const spots = [];
  const add = (where, i, p, r, y = 0) => spots.push({ key: `${v.index}:${kind}:${where}${i}`, kind, where, p, i, r, y });
  const ring = ({ r, n, gap, solid }, where, turn) => {
    for (let i = 0; i < n; i++) {
      const p = polar(v.c, v.e1, v.e2, turn + (i / n) * TAU, r * U);
      if (!clash(world, v, p, gap)) add(where, i, p, solid);
    }
  };
  ring(CORE, 'core', v.rot + TAU / 10);
  if (level < 2) return spots;
  v.plots.forEach((pl, i) => {
    if (ROOFED.has(pl.type) && pl.pop >= 1) add('roof', i, pl.p, 0, roofTop(pl, world.era) - 0.2);
  });
  if (EDGE[kind]) ring(EDGE[kind], 'edge', v.rot + EDGE[kind].r);
  return spots;
}

// 画法。本地坐标：+y 朝上，+z 朝村中心，x 沿着环
const DRAW = {
  camp: {
    tusks(m) {
      // 两根大象牙搭成的门，中间挂一串羽毛
      for (const k of [-1, 1]) {
        const at = [[2.7, 0, 0.62], [3.3, 2.2, 0.54], [2.8, 4.3, 0.4], [1.2, 5.7, 0.16]];
        for (let i = 0; i < 3; i++) m.tube(k * at[i][0], at[i][1], 0, k * at[i + 1][0], at[i + 1][1], 0, at[i][2], at[i + 1][2], 8, i ? bone : boneD);
        m.at(k * 2.7, 0.15, 0, () => m.egg(0.95, 0.4, 0.95, stoneD));
      }
      m.tube(-1.3, 5.55, 0, 1.3, 5.55, 0, 0.12, 0.12, 5, hideD);
      for (const [x, c] of [[-0.6, warL], [0, berry], [0.6, bone]]) m.at(x, 4.85, 0, () => m.egg(0.16, 0.62, 0.08, c));
    },
    rack(m) {
      // 晾兽皮的架子
      for (const x of [-2.5, 2.5]) for (const z of [-0.9, 0.9]) m.tube(x, 0, z, x, 4.1, 0, 0.18, 0.13, 5, post);
      m.tube(-3, 3.95, 0, 3, 3.95, 0, 0.15, 0.15, 5, postD);
      // 皮子斜搭在横杆两边，从上面看也看得见
      for (const [x, k, c] of [[-1.5, 1, hide], [0.05, 1, hideL], [1.6, 1, hideD], [-0.7, -1, hideL], [0.9, -1, hide]]) {
        m.at(x, 2.5, k * 0.85, () => {
          m.rotX(k * -0.5);
          m.egg(0.74, 1.6, 0.14, c);
        });
      }
    },
    seats(m) {
      // 围着坐的木头和木墩，中间一块烤肉用的平石头（火还没有：火种是实习生带来的）
      m.at(0, 0.12, 0, () => m.egg(1.3, 0.3, 1.1, stone));
      m.at(0.2, 0.42, 0, () => m.egg(0.5, 0.26, 0.34, berry));
      for (const [a, long] of [[0.4, 1.7], [2.5, 1.5], [4.5, 1.6]]) {
        const x = Math.cos(a) * 2.7, z = Math.sin(a) * 2.7, dx = -Math.sin(a) * long, dz = Math.cos(a) * long;
        m.tube(x - dx, 0.45, z - dz, x + dx, 0.45, z + dz, 0.5, 0.46, 8, postD);
        m.at(x + dx, 0.45, z + dz, () => m.egg(0.4, 0.4, 0.4, tip));
      }
    },
    furs(m) {
      // 铺在地上睡觉的皮子
      for (const [x, z, c, d] of [[-1.5, 0.3, hide, hideD], [1.6, -0.5, hideL, hide]]) {
        m.at(x, 0.1, z, () => m.egg(1.35, 0.2, 2, c));
        m.at(x, 0.24, z - 1.5, () => m.egg(0.62, 0.3, 0.4, bone));
        for (const [u, w] of [[-0.4, 0.3], [0.45, 0.8], [0.2, -0.4]]) m.at(x + u, 0.26, z + w, () => m.egg(0.26, 0.06, 0.2, d));
      }
    },
    baskets(m) {
      for (const [x, z, k] of [[-1.1, 0, 1], [1.2, 0.7, 0.8], [0.7, -1.3, 0.65]]) {
        m.at(x, 0, z, () => m.lathe([[0.75 * k, 0.1], [1.1 * k, 0.8 * k], [0.95 * k, 1.5 * k]], 9, [crateD, crate, tip]));
        for (let i = 0; i < 4; i++) m.at(x + Math.cos(i * 1.7) * 0.42 * k, 1.55 * k, z + Math.sin(i * 1.7) * 0.42 * k, () => m.egg(0.34 * k, 0.3 * k, 0.34 * k, k === 1 ? berry : warL));
      }
    },
    cairn(m, s) {
      // 垒起来的石头，不知道是谁先开始的
      let y = 0;
      [1.35, 1.1, 0.85, 0.6, 0.38].forEach((r, i) => {
        m.at((hash(i, s.i) - 0.5) * 0.35, y + r * 0.6, (hash(i, s.i + 3) - 0.5) * 0.35, () => m.egg(r, r * 0.66, r * 0.92, i % 2 ? stoneD : stone, 1));
        y += r * 1.12;
      });
    },
  },
  weapon: {
    core(m, s) {
      // 竖着的长战旗，旗脚交叉插着两根长矛
      m.tube(0, 0, 0, 0, 10.4, 0, 0.26, 0.2, 6, rail);
      m.tube(-1.5, 9.3, 0, 1.5, 9.3, 0, 0.17, 0.17, 5, rail);
      m.at(0, 3.9, 0.12, () => m.box(2.5, 5.4, 0.14, s.i % 2 ? warD : war, 1, true)); // 旗面不受光：背着光也是鲜红的
      m.at(0, 6.9, 0.16, () => m.egg(0.7, 0.7, 0.16, warL, 1));
      m.at(0, 10.6, 0, () => m.ball(0.36, warL, 0));
      for (const k of [-1, 1]) {
        m.tube(k * 1.5, 0, 0.7, -k * 0.9, 4.6, 0.5, 0.12, 0.1, 5, post);
        m.tube(-k * 0.9, 4.6, 0.5, -k * 1.25, 5.5, 0.46, 0.26, 0.02, 5, steel);
      }
    },
    roof(m) {
      m.tube(0, 0, 0, 0, 3.6, 0, 0.13, 0.1, 5, rail);
      m.at(1.05, 2.0, 0, () => m.box(2.0, 1.5, 0.12, war, 0.7, true));
    },
    edge(m, s) {
      for (let k = -3; k <= 3; k++) {
        const x = k * 1.35;
        const h = 3.3 + hash(s.i * 7 + k, 1) * 1.1;
        m.tube(x, -0.2, 0, x, h, -0.7, 0.5, 0.45, 6, k % 2 ? post : postD);
        m.tube(x, h, -0.7, x, h + 1.0, -0.92, 0.45, 0.03, 6, tip);
      }
      m.tube(-4.7, 1.6, 0.1, 4.7, 1.9, 0.05, 0.2, 0.2, 5, rail);
    },
  },
  relic: {
    core(m, s) {
      m.rbox(2.3, 5.2, 1.5, 0.6, s.i % 2 ? stone : stoneD, 0.74);
      m.at(0, 2.5, 0, () => m.rbox(2.1, 0.5, 1.45, 0.5, gold, 1, 0.1));
      sun(m, 6.4, 1.6);
      candles(m, 1.7);
    },
    roof(m) {
      m.tube(0, 0, 0, 0, 1.6, 0, 0.13, 0.1, 5, goldD);
      sun(m, 2.3, 1.05);
    },
    edge(m, s) {
      m.rotZ((hash(s.i, 4) - 0.5) * 0.14);
      m.rbox(1.8, 3.6 + hash(s.i, 2) * 1.6, 1.2, 0.5, s.i % 2 ? stone : stoneD, 0.76);
      candles(m, 1.5);
    },
  },
  tool: {
    core(m, s) {
      if (s.i % 2) return lamp(m, 6.6);
      // 吊架：立柱、横臂、斜撑，吊着一只木箱
      m.tube(0, 0, 0, 0, 8.2, 0, 0.36, 0.28, 6, post);
      m.tube(-1.2, 7.7, 0, 3.3, 7.7, 0, 0.26, 0.2, 6, postD);
      m.tube(0, 5.4, 0, 2.0, 7.6, 0, 0.16, 0.16, 5, postD);
      m.tube(3.0, 7.6, 0, 3.0, 5.0, 0, 0.07, 0.07, 4, hoop);
      m.at(3.0, 3.5, 0, () => m.rbox(1.6, 1.5, 1.6, 0.16, crate));
      m.at(-1.2, 6.6, 0, () => m.rbox(1.0, 1.1, 1.0, 0.2, steel));
    },
    roof(m) {
      m.tube(0, 0, 0, 0, 1.5, 0, 0.14, 0.1, 5, steel);
      m.at(0, 2.0, 0, () => m.egg(0.55, 0.62, 0.55, lit, 1, true));
      m.at(0, 2.45, 0, () => m.cyl(0.72, 0.15, 0.42, 7, hoop));
    },
    edge(m, s) {
      m.push();
      m.rotY(hash(s.i, 5) * 1.4);
      m.rbox(2.0, 1.8, 2.0, 0.2, crate);
      m.at(0, 0.75, 0, () => m.rbox(2.1, 0.32, 2.1, 0.2, crateD));
      m.translate(0.2, 1.8, -0.1);
      m.rotY(0.6);
      m.rbox(1.4, 1.3, 1.4, 0.16, crateD);
      m.pop();
      m.at(-2.0, 0, 0.9, () => {
        m.lathe([[0.66, 0], [0.86, 0.85], [0.66, 1.7]], 8, barrel);
        m.at(0, 0.8, 0, () => m.cyl(0.88, 0.88, 0.2, 8, hoop));
      });
    },
  },
  toy: {
    core(m, s) {
      // 彩色的旗杆，一截白一截彩；顶上拴着三只气球。杆子之间的彩旗见 bunting
      const col = CANDY[s.i % CANDY.length];
      for (let k = 0; k < 5; k++) m.tube(0, (k * POLE) / 5, 0, 0, ((k + 1) * POLE) / 5, 0, 0.32, 0.32, 7, k % 2 ? string : col);
      balloons(m, s.i, POLE, 3);
    },
    roof(m, s) {
      balloons(m, s.i, 0, 2);
    },
  },
};

/** 一面金盘：朝着村中心，再往天上仰一点，从轨道上也看得见正面 */
function sun(m, y, r) {
  m.push();
  m.translate(0, y, 0);
  m.rotX(-0.75);
  m.egg(r, r, r * 0.2, goldD, 1);
  m.at(0, 0, r * 0.1, () => m.egg(r * 0.74, r * 0.74, r * 0.19, gold, 1));
  m.pop();
}

function candles(m, reach) {
  for (const [x, z, k] of [[-0.95, 0.75, 0.9], [0.1, 1, 0.6], [0.95, 0.7, 1.15]]) {
    m.tube(x * reach, 0, z * reach, x * reach, k, z * reach, 0.25, 0.22, 6, wax);
    m.at(x * reach, k + 0.32, z * reach, () => m.egg(0.18, 0.38, 0.18, flame, 0, true));
  }
}

function lamp(m, h) {
  m.tube(0, 0, 0, 0, h, 0, 0.27, 0.18, 6, steel);
  m.tube(0, h - 0.1, 0, 0, h + 0.4, 1.3, 0.14, 0.14, 5, steel);
  m.at(0, h - 0.25, 1.35, () => m.egg(0.5, 0.62, 0.5, lit, 1, true));
  m.at(0, h + 0.25, 1.35, () => m.cyl(0.75, 0.16, 0.45, 7, hoop));
}

function balloons(m, seed, base, count) {
  for (let k = 0; k < count; k++) {
    const x = Math.cos(k * 2.1 + seed) * 1.0, z = Math.sin(k * 2.1 + seed) * 1.0, y = base + 2.7 + k * 0.8;
    m.tube(0, base, 0, x, y - 1, z, 0.05, 0.05, 3, string);
    m.at(x, y, z, () => m.egg(0.95, 1.15, 0.95, CANDY[(seed + k * 2 + 1) % CANDY.length], 1));
  }
}

/** 相邻两根杆子之间拉一条下垂的绳，挂满小三角旗 */
function bunting(m, a, b, salt) {
  const n = 8;
  const at = (t) => {
    const p = norm([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t));
    const h = R + POLE - 0.3 - 1.7 * 4 * t * (1 - t);
    return [p, [p[0] * h, p[1] * h, p[2] * h]];
  };
  m.identity();
  let from = at(0)[1];
  for (let i = 1; i <= n; i++) {
    const [p, to] = at(i / n);
    m.tube(from[0], from[1], from[2], to[0], to[1], to[2], 0.07, 0.07, 3, string);
    // 旗子挂在这一段下面，尖朝下
    const mid = [0, 1, 2].map((k) => (from[k] + to[k]) / 2);
    const along = norm([0, 1, 2].map((k) => to[k] - from[k]));
    const q = (s, d) => [0, 1, 2].map((k) => mid[k] + along[k] * s - p[k] * d);
    const l = q(-0.72, 0), r = q(0.72, 0), t = q(0, 1.6);
    const out = cross(along, p);
    m._ensure(3);
    m._tri(l[0], l[1], l[2], r[0], r[1], r[2], t[0], t[1], t[2], mid[0] - out[0] * 9, mid[1] - out[1] * 9, mid[2] - out[2] * 9, CANDY[(i + salt) % CANDY.length], false);
    from = to;
  }
}

/** 把一个村的风气烤进网格里（和地上的礼物同一块，一起重建）。each(spot, from)：每搭好一处叫一次，from 是它的第一个顶点 */
export function buildCulture(mesh, v, spots, each = null) {
  for (const s of spots) {
    const { p } = s;
    const fwd = tangentToward(p, v.c);
    const h = R + s.y;
    mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * h, p[1] * h, p[2] * h], 1);
    const from = mesh.n;
    DRAW[s.kind][s.where](mesh, s);
    each?.(s, from);
  }
  // 彩旗：两根杆子相邻才拉得起来，中间缺了一根就断开
  const poles = spots.filter((s) => s.kind === 'toy' && s.where === 'core');
  for (const s of poles) {
    const next = poles.find((o) => o.i === (s.i + 1) % CORE.n);
    if (next) bunting(mesh, s.p, next.p, s.i);
  }
}
