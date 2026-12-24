// 动物：纯装饰，不影响结算。
// 野外成群的食草兽、兔子似的小跳兽、绕圈飞的鸟、池塘里跳出水面的鱼、在村子外围游荡的猛兽，
// 以及农耕时代以后养在村边的家畜。随机走独立的随机流（seed + '/fauna'）。
import { makeRng, next } from '../../rng.js';
import { TAU, C, clamp, dot, cross, anyPerp, tangentToward, moveAlong, angleBetween } from './glkit.js';
import { PLANET_R, U, VILLAGE_RADIUS, polar, rnd, randomDir } from './scale.js';
import { pushOut } from './sim.js';

const R = PLANET_R;
const SCARE_COS = Math.cos(7 * U); // 居民走到这么近，野生动物就跑开

/** c 附近、距离 dist（长度单位）的随机一点 */
function spotNear(rng, c, dist) {
  const e1 = anyPerp(c);
  return polar(c, e1, cross(c, e1), next(rng) * TAU, dist * U);
}

const KINDS = {
  grazer: { size: [0.62, 0.8], speed: [1.6, 2.3], gait: 1.5, range: 16 },
  hopper: { size: [0.5, 0.66], speed: [3.2, 4.4], gait: 1.9, range: 11 },
  prowler: { size: [0.66, 0.78], speed: [2.4, 3.1], gait: 1.4, range: 12 },
};

function makeAnimal(rng, kind, home, extra = {}) {
  const k = KINDS[kind];
  const p = spotNear(rng, home, next(rng) * k.range);
  const a = {
    kind, home, range: k.range, p, h: anyPerp(p),
    size: rnd(rng, k.size[0], k.size[1]),
    speed: rnd(rng, k.speed[0], k.speed[1]),
    gait: k.gait,
    side: next(rng) < 0.5 ? -1 : 1,
    seed: next(rng) * 100,
    phase: next(rng) * TAU,
    state: 'idle', // idle / walk / run
    act: 'graze',
    head: 0, // 低头吃草的程度（0–1）
    target: null,
    t: next(rng) * 10,
    until: 0,
    giveUp: 0,
    check: next(rng) * 0.4,
    fleeFrom: null,
    fleeUntil: 0,
    alarm: 0, // 头顶惊叹号还剩多久
    gone: false,
    goneAt: 0,
    backAt: 0, // 被采走之后，什么时候（fauna.time）回来
    scale: 1,
    tame: false,
    village: null,
    ...extra,
  };
  a.until = a.t + next(rng) * 5;
  return a;
}

export function createFauna(world) {
  const rng = makeRng(world.seed + '/fauna');
  const f = { rng, animals: [], flocks: [], fish: [], time: 0, era: -1, prowlersAway: false };
  const awayFromVillages = (p, extra) => world.villages.every((v) => angleBetween(p, v.c) > (VILLAGE_RADIUS + extra) * U);
  // 能不能安家：离水、离山都够远
  const dry = (p, margin) =>
    world.ponds.every((pond) => angleBetween(p, pond.c) > pond.r + margin * U) && world.peaks.every((m) => angleBetween(p, m.p) > (m.r + margin) * U);

  // 食草兽：一群一群的，离村子远一些
  for (let tries = 0, herds = 0; tries < 500 && herds < 13; tries++) {
    const c = randomDir(rng);
    if (!awayFromVillages(c, 26) || !dry(c, 18)) continue;
    herds++;
    const n = 3 + Math.floor(next(rng) * 3);
    for (let i = 0; i < n; i++) f.animals.push(makeAnimal(rng, 'grazer', c));
  }
  // 小跳兽：到处都有，包括村子边上
  for (let tries = 0, n = 0; tries < 500 && n < 34; tries++) {
    const c = randomDir(rng);
    if (!awayFromVillages(c, 8) || !dry(c, 13)) continue;
    n++;
    f.animals.push(makeAnimal(rng, 'hopper', c));
  }
  // 猛兽：每个村子外围都有一小群在转悠
  for (const v of world.villages) {
    for (let tries = 0; tries < 8; tries++) {
      const c = polar(v.c, v.e1, v.e2, next(rng) * TAU, (VILLAGE_RADIUS + 22) * U);
      if (!dry(c, 14)) continue;
      for (let i = 0; i < 2; i++) f.animals.push(makeAnimal(rng, 'prowler', c, { village: v }));
      break;
    }
  }
  // 鸟：一小群绕着某个地方盘旋
  for (let i = 0; i < 10; i++) {
    const c = randomDir(rng);
    const e1 = anyPerp(c);
    const flock = {
      c, e1, e2: cross(c, e1),
      radius: rnd(rng, 14, 32), height: rnd(rng, 15, 26),
      w: rnd(rng, 0.22, 0.4) * (next(rng) < 0.5 ? -1 : 1),
      hue: Math.floor(next(rng) * 3),
      birds: [],
    };
    const n = 3 + Math.floor(next(rng) * 3);
    for (let j = 0; j < n; j++) {
      flock.birds.push({ ph: j * 0.42 + rnd(rng, -0.1, 0.1), dr: rnd(rng, -3, 3), dh: rnd(rng, -2, 2), flap: next(rng) * TAU });
    }
    f.flocks.push(flock);
  }
  // 鱼：海里和大一点的池塘里有，时不时跳出水面
  for (const pond of world.ponds) {
    if (pond.r < 12 * U) continue;
    const e1 = anyPerp(pond.c);
    const n = pond.sea ? 5 : 1;
    for (let i = 0; i < n; i++) f.fish.push({ pond, e1, e2: cross(pond.c, e1), next: rnd(rng, 1, 9), jump: null });
  }
  return f;
}

/** 村边的家畜：有了农耕（第 2 时代）之后才出现，时代越往后养得越多 */
function syncLivestock(world, f) {
  if (f.era === world.era) return;
  const instant = f.era < 0;
  f.era = world.era;
  for (const v of world.villages) {
    const want = world.era >= Math.max(2, v.founded + 1) ? clamp(world.era, 2, 5) : 0;
    const mine = f.animals.filter((a) => a.tame && a.village === v);
    if (!v.pasture) {
      // 牧场放在村子边缘、不靠水的地方
      for (let i = 0; i < 8 && !v.pasture; i++) {
        const c = polar(v.c, v.e1, v.e2, v.rot + 1.3 + i * 0.8, (VILLAGE_RADIUS + 9) * U);
        if (world.ponds.every((pond) => angleBetween(c, pond.c) > pond.r + 12 * U)) v.pasture = c;
      }
      v.pasture = v.pasture ?? polar(v.c, v.e1, v.e2, v.rot + 1.3, (VILLAGE_RADIUS + 9) * U);
    }
    for (let i = mine.length; i < want; i++) {
      f.animals.push(makeAnimal(f.rng, 'grazer', v.pasture, { tame: true, village: v, range: 7, scale: instant ? 1 : 0 }));
    }
    mine.slice(want).forEach((a) => (a.gone = true));
  }
}

function startFlee(a, from, seconds) {
  a.fleeFrom = from;
  a.fleeUntil = a.t + seconds;
  a.state = 'run';
}

/** 神迹"驱赶野兽"：猛兽吓一跳，掉头跑远，然后不见了 */
export function scareProwlers(world) {
  const f = world.fauna;
  if (!f) return;
  f.prowlersAway = true;
  for (const a of f.animals) {
    if (a.kind !== 'prowler' || a.gone) continue;
    startFlee(a, a.village.c, 3);
    a.alarm = 1.2;
    a.goneAt = a.t + 2.4;
  }
}

/** 猛兽在不在（刚被赶走的那一阵里不在）。index.js 每秒查一次，时间一到就叫回来 */
export function setProwlers(world, present) {
  const f = world.fauna;
  if (!f || present !== f.prowlersAway) return;
  f.prowlersAway = !present;
  for (const a of f.animals) {
    if (a.kind !== 'prowler') continue;
    if (present) {
      if (a.backAt) continue; // 被采集带走的那只按自己的时间回来
      a.gone = false;
      a.goneAt = 0;
      a.fleeFrom = null;
      a.state = 'idle';
      a.p = spotNear(f.rng, a.home, next(f.rng) * a.range);
    } else if (!a.goneAt) {
      a.gone = true;
    }
  }
}

function chooseAct(a, rng) {
  const roll = next(rng);
  if (a.kind === 'grazer') return roll < 0.72 ? 'graze' : 'look';
  if (a.kind === 'prowler') return roll < 0.25 ? 'howl' : 'look';
  return roll < 0.5 ? 'nibble' : 'look';
}

export function stepFauna(world, dt) {
  const f = world.fauna;
  if (!f) return;
  f.time += dt;
  syncLivestock(world, f);
  const turn = 1 - Math.exp(-dt * 8);
  const grow = 1 - Math.exp(-dt * 5);

  for (const a of f.animals) {
    a.t += dt;
    // 被采集光束带走的，过一阵会有新的补上来
    if (a.backAt && f.time > a.backAt) {
      a.backAt = 0;
      a.gone = a.kind === 'prowler' && f.prowlersAway; // 驱赶期间补上来的猛兽也先不露面
      a.state = 'idle';
      a.fleeFrom = null;
      a.p = spotNear(f.rng, a.home, next(f.rng) * a.range);
    }
    if (a.goneAt && a.t > a.goneAt) {
      a.gone = true;
      a.goneAt = 0;
    }
    a.scale += ((a.gone ? 0 : 1) - a.scale) * grow;
    if (a.gone && a.scale < 0.03) continue;
    a.alarm = Math.max(0, a.alarm - dt);
    let facing = null;

    // 野生的怕人：居民走近了就跑开
    a.check -= dt;
    if (a.check <= 0 && !a.tame && a.kind !== 'prowler' && a.state !== 'run') {
      a.check = 0.3 + (a.seed % 0.2);
      for (const r of world.residents) {
        if (dot(r.p, a.p) > SCARE_COS) {
          startFlee(a, r.p, 1.4);
          break;
        }
      }
    }

    if (a.state === 'run') {
      if (a.t < a.fleeUntil) {
        const toward = tangentToward(a.p, a.fleeFrom);
        const dir = [-toward[0], -toward[1], -toward[2]];
        const sp = a.speed * 3.4;
        a.p = moveAlong(a.p, dir, sp * dt * U);
        a.phase += sp * dt * a.gait * 0.7;
        facing = dir;
      } else {
        a.state = 'idle';
        a.act = 'look';
        a.until = a.t + 1 + next(f.rng) * 2;
        a.fleeFrom = null;
        if (!a.tame && !a.gone && a.kind !== 'prowler') a.home = a.p; // 跑到哪就在哪安顿下来
      }
    } else if (a.state === 'walk') {
      const remain = angleBetween(a.p, a.target);
      const step = a.speed * dt * U;
      if (remain <= step * 1.5 || a.t > a.giveUp) {
        a.state = 'idle';
        a.act = chooseAct(a, f.rng);
        a.until = a.t + rnd(f.rng, 2.5, 8);
      } else {
        const dir = tangentToward(a.p, a.target);
        a.p = moveAlong(a.p, dir, step);
        a.phase += a.speed * dt * a.gait;
        facing = dir;
      }
    } else if (a.t > a.until) {
      a.target = spotNear(f.rng, a.home, next(f.rng) * a.range);
      a.state = 'walk';
      a.giveUp = a.t + 18;
    }

    if (a.state !== 'idle') {
      for (const pond of world.ponds) pushOut(a, pond.c, pond.r + 2.5 * U);
      if (!a.tame) {
        const keep = (a.kind === 'prowler' ? VILLAGE_RADIUS + 8 : a.kind === 'grazer' ? VILLAGE_RADIUS : VILLAGE_RADIUS - 14) * U;
        for (const v of world.villages) if (world.era >= v.founded) pushOut(a, v.c, keep);
      }
    }
    const wantHead = a.state === 'idle' && (a.act === 'graze' || a.act === 'nibble') ? 0.5 + 0.5 * Math.sin(a.t * 0.9 + a.seed) : 0;
    a.head += (Math.max(0, wantHead) - a.head) * (1 - Math.exp(-dt * 6));

    if (facing) a.h = [a.h[0] + (facing[0] - a.h[0]) * turn, a.h[1] + (facing[1] - a.h[1]) * turn, a.h[2] + (facing[2] - a.h[2]) * turn];
    const hd = dot(a.h, a.p);
    const hx = a.h[0] - a.p[0] * hd, hy = a.h[1] - a.p[1] * hd, hz = a.h[2] - a.p[2] * hd;
    const hl = Math.hypot(hx, hy, hz) || 1;
    a.h = [hx / hl, hy / hl, hz / hl];
  }

  for (const fish of f.fish) {
    if (fish.jump) {
      fish.jump.t += dt;
      if (fish.jump.t > 1.1) {
        fish.jump = null;
        fish.next = f.time + rnd(f.rng, 4, 14);
      }
    } else if (f.time > fish.next) {
      // 海中心有小岛，鱼在岛和岸之间跳
      const rho = fish.pond.sea ? 0.3 + next(f.rng) * 0.35 : next(f.rng) * 0.4;
      fish.jump = { t: 0, b: next(f.rng) * TAU, rho, dir: next(f.rng) * TAU };
    }
  }
}

// ───── 模型 ─────
const COL = {
  wool: C('#f0b27a'), woolD: C('#d99561'), woolL: C('#f7c898'), tame: C('#fff3dc'), tameD: C('#ecdcbd'), tameL: C('#fffaf0'),
  hoof: C('#8a5a3c'), face: C('#6e4530'), horn: C('#fff4dc'), collar: C('#ff6b6b'), bell: C('#ffd166'),
  fur: C('#ffe3ec'), furD: C('#f5b8cc'), white: C('#ffffff'), pink: C('#ff9ab5'),
  dark: C('#4b4468'), darker: C('#352f52'), belly: C('#6a628c'), eye: C('#ffd166'), ink: C('#2b2540'),
  fish: C('#ff8a3c'), fishD: C('#e0662a'), fishL: C('#ffc27a'), alarm: C('#ff5a5a'),
};
const BIRDS = [[C('#ffffff'), C('#dfe7ff')], [C('#ffd166'), C('#f2a93b')], [C('#ff8a8a'), C('#e06a6a')]];
const SHADOW = C('#1a1440', 0.2);

/** 四条腿：圆管做腿，末端一个小蹄子（或爪子）。swing 是前后摆动的角度 */
function quadLegs(b, hipY, hx, hz, swing, rad, col, footCol, lod) {
  const leg = (x, z, ang) => {
    const fy = Math.max(0.02, hipY * (1 - Math.cos(ang)));
    const fz = z + Math.sin(ang) * hipY;
    b.tube(x, hipY + 0.25, z, x, fy + 0.12, fz, rad, rad * 0.72, 5, col);
    if (lod >= 1) b.at(x, fy + 0.14, fz + rad * 0.3, () => b.egg(rad * 1.05, 0.16, rad * 1.3, footCol, 0));
  };
  leg(-hx, hz, swing);
  leg(hx, hz, -swing);
  leg(-hx, -hz, -swing);
  leg(hx, -hz, swing);
}

const DRAW = {
  // 食草兽：一团蓬松的毛，细腿，长脸，两只弯角
  grazer(b, a, lod) {
    const moving = a.state !== 'idle';
    const run = a.state === 'run';
    const s = moving ? Math.sin(a.phase) : 0;
    const body = a.tame ? COL.tame : COL.wool;
    const bodyD = a.tame ? COL.tameD : COL.woolD;
    const bodyL = a.tame ? COL.tameL : COL.woolL;
    b.translate(0, run ? Math.abs(s) * 0.5 : 0, 0);
    quadLegs(b, 1.5, 0.55, 1.0, s * (run ? 0.95 : 0.5), 0.24, COL.hoof, COL.face, lod);
    // 身体：一个大椭球，背上和屁股上再鼓出几团毛
    b.at(0, 2.15, 0, () => b.egg(1.05, 1.0, 1.75, body, lod >= 2 ? 1 : 0));
    b.at(0, 2.75, -0.5, () => b.egg(0.85, 0.6, 1.1, bodyL, 0));
    b.at(0, 2.3, -1.2, () => b.egg(0.9, 0.85, 0.8, bodyD, 0));
    if (lod >= 1) b.at(0, 2.6, 0.85, () => b.egg(0.8, 0.65, 0.7, bodyL, 0));
    const hy = 3.3 - a.head * 2.5;
    const hz = 1.9 + a.head * 0.45;
    b.tube(0, 2.4, 1.2, 0, hy - 0.1, hz, 0.5, 0.36, 6, body);
    b.at(0, hy, hz + 0.3, () => {
      b.rotX(0.25 + a.head * 0.5);
      b.egg(0.5, 0.52, 0.8, COL.face, 0);
      b.at(0, -0.12, 0.62, () => b.egg(0.3, 0.26, 0.3, COL.hoof, 0));
      if (lod >= 1) {
        for (const x of [-0.42, 0.42]) {
          b.at(x, 0.16, 0.2, () => b.ball(0.11, COL.white, 0));
          b.at(x * 1.4, 0.35, -0.35, () => b.egg(0.3, 0.12, 0.2, bodyD, 0)); // 耳朵
        }
      }
      // 弯角：先往上，再往后勾
      for (const x of [-0.26, 0.26]) {
        b.tube(x, 0.4, -0.2, x * 1.7, 0.95, -0.4, 0.13, 0.1, 4, COL.horn);
        b.tube(x * 1.7, 0.95, -0.4, x * 2.1, 0.95, -0.9, 0.1, 0.03, 4, COL.horn);
      }
    });
    b.at(0, 2.5, -1.9, () => b.ball(0.42, COL.white, 0));
    if (a.tame) {
      b.tube(0, 2.25, 1.3, 0, 2.95, 1.65, 0.56, 0.5, 6, COL.collar);
      if (lod >= 1) b.at(0, 2.05, 1.75, () => b.ball(0.2, COL.bell, 0));
    }
  },

  // 小跳兽：圆身子，长耳朵，大后脚，一团白尾巴
  hopper(b, a, lod) {
    const moving = a.state !== 'idle';
    b.translate(0, moving ? Math.abs(Math.sin(a.phase)) * (a.state === 'run' ? 1.8 : 1.2) : 0, 0);
    b.at(0, 0.78 - a.head * 0.1, 0, () => b.egg(0.82, 0.76, 1.05, COL.fur, lod >= 2 ? 1 : 0));
    b.at(0, 0.55, 0.3, () => b.egg(0.5, 0.4, 0.5, COL.white, 0)); // 白肚皮
    const hy = 1.45 - a.head * 0.55;
    b.at(0, hy, 0.8, () => b.egg(0.56, 0.52, 0.58, COL.fur, 0));
    const back = moving ? 0.7 : 0.15;
    for (const x of [-0.24, 0.24]) {
      b.tube(x, hy + 0.35, 0.75, x * 1.7, hy + 1.45, 0.75 - back, 0.17, 0.1, 5, COL.furD);
      if (lod >= 1) b.at(x * 2.6, 0.14, 0.25 - (moving ? 0.5 : 0), () => b.egg(0.2, 0.14, 0.42, COL.furD, 0)); // 后脚
    }
    b.at(0, 0.85, -1.05, () => b.ball(0.32, COL.white, 0));
    if (lod >= 1) {
      for (const x of [-0.26, 0.26]) b.at(x, hy + 0.1, 1.28, () => b.ball(0.09, COL.ink, 0));
      b.at(0, hy - 0.08, 1.36, () => b.ball(0.08, COL.pink, 0));
    }
  },

  // 猛兽：修长的身子，尖耳朵，尖嘴，一条粗尾巴，眼睛发亮
  prowler(b, a, lod) {
    const moving = a.state !== 'idle';
    const run = a.state === 'run';
    const s = moving ? Math.sin(a.phase) : 0;
    const howl = !moving && a.act === 'howl' ? 0.5 + 0.5 * Math.sin(a.t * 1.3) : 0;
    b.translate(0, run ? Math.abs(s) * 0.6 : 0, 0);
    quadLegs(b, 1.15, 0.45, 1.1, s * (run ? 1 : 0.5), 0.22, COL.darker, COL.ink, lod);
    b.at(0, 1.6, -0.1, () => b.egg(0.72, 0.68, 1.75, COL.dark, lod >= 2 ? 1 : 0));
    b.at(0, 1.7, 0.95, () => b.egg(0.8, 0.8, 0.85, COL.dark, 0)); // 胸
    b.at(0, 1.3, 0.2, () => b.egg(0.5, 0.4, 1.2, COL.belly, 0)); // 肚皮颜色浅一点
    b.at(0, 2.2 + howl * 0.5, 1.75, () => {
      b.rotX(-howl * 0.9);
      b.egg(0.6, 0.56, 0.62, COL.dark, 0);
      // 尖嘴
      b.at(0, -0.12, 0.45, () => {
        b.rotX(Math.PI / 2);
        b.lathe([[0.36, 0], [0.24, 0.5], [0.1, 0.85], [0, 0.95]], 6, COL.darker, false);
      });
      if (lod >= 1) b.at(0, -0.02, 1.38, () => b.ball(0.1, COL.ink, 0));
      for (const x of [-0.34, 0.34]) b.at(x, 0.42, -0.15, () => b.lathe([[0.22, 0], [0.12, 0.35], [0, 0.62]], 4, COL.darker, false));
      if (lod >= 1) for (const x of [-0.27, 0.27]) b.at(x, 0.12, 0.5, () => b.egg(0.12, 0.09, 0.06, COL.eye, 0, true));
    });
    // 尾巴：三节，越往后越粗一点再收尖，会摆
    const wag = Math.sin(a.t * 2.2 + a.seed);
    b.tube(0, 1.75, -1.7, wag * 0.2, 1.75, -2.4, 0.2, 0.3, 5, COL.darker);
    b.tube(wag * 0.2, 1.75, -2.4, wag * 0.5, 1.6 + wag * 0.15, -3.1, 0.3, 0.26, 5, COL.darker);
    b.tube(wag * 0.5, 1.6 + wag * 0.15, -3.1, wag * 0.7, 1.55 + wag * 0.25, -3.6, 0.26, 0.04, 5, COL.dark);
    if (a.alarm > 0) {
      b.at(0, 4.6, 1.2, () => b.egg(0.24, 0.7, 0.24, COL.alarm, 0, true));
      b.at(0, 3.6, 1.2, () => b.ball(0.24, COL.alarm, 0, true));
    }
  },
};

const frame = (mesh, p, fwd, height, scale) =>
  mesh.setFrame(cross(p, fwd), p, fwd, [p[0] * height, p[1] * height, p[2] * height], scale);

/** 一片翅膀或尾羽：局部坐标里的一个三角形（两面都看得见） */
function fin(b, ax, ay, az, bx, by, bz, cx, cy, cz, col) {
  b._ensure(3);
  b._tri(
    b._wx(ax, ay, az), b._wy(ax, ay, az), b._wz(ax, ay, az),
    b._wx(bx, by, bz), b._wy(bx, by, bz), b._wz(bx, by, bz),
    b._wx(cx, cy, cz), b._wy(cx, cy, cz), b._wz(cx, cy, cz),
    b._wx(ax, ay - 1, az), b._wy(ax, ay - 1, az), b._wz(ax, ay - 1, az),
    col, false
  );
}

/** 画所有动物。facing(p, margin)：这个方向现在朝着镜头吗；inView(p, pad)：在不在画面里；lod：0 远 / 1 中 / 2 近 */
export function drawFauna(dyn, alpha, world, { facing, inView, time, lod }) {
  const f = world.fauna;
  if (!f) return;

  for (const a of f.animals) {
    if (a.scale < 0.03 || !facing(a.p, 0.06) || !inView(a.p, 9)) continue;
    frame(dyn, a.p, a.h, R, a.size * a.scale);
    DRAW[a.kind](dyn, a, lod);
    frame(alpha, a.p, a.h, R * 1.0006, a.size * a.scale);
    alpha.disc(a.kind === 'hopper' ? 1.1 : 1.9, 8, SHADOW, true);
  }

  for (const flock of f.flocks) {
    if (!facing(flock.c, 0.45)) continue;
    const [body, wing] = BIRDS[flock.hue];
    for (const bird of flock.birds) {
      const ang = time * flock.w + bird.ph;
      const p = polar(flock.c, flock.e1, flock.e2, ang, (flock.radius + bird.dr) * U);
      if (!facing(p, 0.1) || !inView(p, 40)) continue; // 鸟飞在离地二三十个单位高的地方，余量多留一些
      const ahead = polar(flock.c, flock.e1, flock.e2, ang + Math.sign(flock.w) * 0.1, (flock.radius + bird.dr) * U);
      const fwd = tangentToward(p, ahead);
      const flap = Math.sin(time * 9 + bird.flap) * 0.75;
      frame(dyn, p, fwd, R + flock.height + bird.dh + Math.sin(time * 1.3 + bird.flap) * 0.8, 0.85);
      dyn.rotZ(Math.sign(flock.w) * -0.3); // 转弯时往里侧倾
      // 身子、头、嘴
      dyn.egg(0.46, 0.4, 0.95, body, 0);
      dyn.at(0, 0.18, 0.8, () => dyn.ball(0.34, body, 0));
      dyn.at(0, 0.14, 1.08, () => {
        dyn.rotX(Math.PI / 2);
        dyn.cyl(0.13, 0, 0.42, 5, COL.eye);
      });
      // 翅膀：两节，外面一节跟着扇动多折一点；尾羽是一把小扇子
      for (const side of [-1, 1]) {
        dyn.push();
        dyn.translate(side * 0.3, 0.12, 0.1);
        dyn.rotZ(side * flap);
        fin(dyn, 0, 0, 0.5, 0, 0, -0.45, side * 1.1, 0, 0.1, wing);
        dyn.translate(side * 1.1, 0, 0.1);
        dyn.rotZ(side * flap * 0.7);
        fin(dyn, 0, 0, 0.35, -side * 0.02, 0, -0.5, side * 1.15, 0, -0.35, body);
        dyn.pop();
      }
      fin(dyn, 0, 0.05, -0.8, -0.38, 0.05, -1.5, 0.38, 0.05, -1.5, wing);
      frame(alpha, p, fwd, R * 1.0006, 1);
      alpha.disc(0.9, 6, SHADOW, true);
    }
  }

  for (const fish of f.fish) {
    const j = fish.jump;
    if (!j || !facing(fish.pond.c, 0.2)) continue;
    const k = j.t / 1.1;
    const start = polar(fish.pond.c, fish.e1, fish.e2, j.b, fish.pond.r * j.rho);
    const dirE = anyPerp(start);
    const dir = [
      dirE[0] * Math.cos(j.dir) + cross(start, dirE)[0] * Math.sin(j.dir),
      dirE[1] * Math.cos(j.dir) + cross(start, dirE)[1] * Math.sin(j.dir),
      dirE[2] * Math.cos(j.dir) + cross(start, dirE)[2] * Math.sin(j.dir),
    ];
    const p = moveAlong(start, dir, k * 5 * U);
    const fwd = tangentToward(p, moveAlong(start, dir, 8 * U));
    frame(dyn, p, fwd, R + Math.sin(k * Math.PI) * 3.4 - 0.4, 0.8);
    dyn.rotX(-Math.cos(k * Math.PI) * 1.1);
    // 鱼：纺锤形的身子，浅色肚皮，尾鳍和背鳍
    dyn.egg(0.3, 0.5, 1.05, COL.fish, 0);
    dyn.at(0, -0.18, 0.1, () => dyn.egg(0.24, 0.3, 0.8, COL.fishL, 0));
    fin(dyn, 0, 0, -0.85, 0, 0.6, -1.6, 0, -0.6, -1.6, COL.fishD);
    fin(dyn, 0, 0.42, 0.3, 0, 0.85, -0.2, 0, 0.42, -0.45, COL.fishD);
    dyn.at(0.24, 0.1, 0.7, () => dyn.ball(0.07, COL.ink, 0));
    dyn.at(-0.24, 0.1, 0.7, () => dyn.ball(0.07, COL.ink, 0));
    // 出水和入水的水花
    for (const [at, kk] of [[start, k / 0.45], [moveAlong(start, dir, 5 * U), (k - 0.8) / 0.45]]) {
      if (kk <= 0 || kk >= 1) continue;
      frame(alpha, at, anyPerp(at), R + 0.15, 1);
      alpha.disc(0.8 + kk * 2.6, 10, C('#ffffff', (1 - kk) * 0.55), true);
    }
  }
}
