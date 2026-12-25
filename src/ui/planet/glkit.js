// 迷你 3D 工具箱：向量/四元数、网格构建器（用基础形体拼模型）、WebGL 渲染器。
// 不依赖任何第三方库。
// 顶点格式：一个顶点 6 个 32 位的格子（24 字节）。0–2 是位置（float）；3 是法线，压成 3 个有符号字节；
// 4–5 是颜色和透明度，压成 4 个 16 位整数，存的是数值的四分之一（透明度最大到 4，见片元着色器里的水面）。
// 以前全用 float，要 40 字节：每帧往显卡传、显卡再读一遍的量多出六成多，画面看不出差别。
// 法线为 (0,0,0) 的顶点不受光照影响（火焰、灯光、窗户用）。

export const WORDS = 6; // 一个顶点占几格
const BYTES = WORDS * 4;
const packNormal = (x, y, z) => (Math.round(x * 127) & 255) | ((Math.round(y * 127) & 255) << 8) | ((Math.round(z * 127) & 255) << 16);
const short = (v) => (v <= 0 ? 0 : v >= 4 ? 65535 : (v * 16383.75 + 0.5) | 0);
/** 颜色的两个分量压进一格：红绿一格、蓝和透明度一格 */
export const packPair = (a, b) => short(a) | (short(b) << 16);

export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ───── 向量（长度 3 的数组） ─────
/** 向量长度。不用 Math.hypot：它为了防溢出慢好几倍，还会在堆上留垃圾，而这里一帧要算几万次 */
export const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => {
  const l = len3(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const angleBetween = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));

/** 任取一个和 p 垂直的单位向量 */
export function anyPerp(p) {
  const ref = Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  return norm(cross(p, ref));
}

/** 球面上 p 点处、指向 t 的切线方向（单位向量） */
export function tangentToward(p, t) {
  const d = dot(p, t);
  const v = [t[0] - p[0] * d, t[1] - p[1] * d, t[2] - p[2] * d];
  const l = len3(v[0], v[1], v[2]);
  if (l < 1e-6) return anyPerp(p);
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** 从 p 出发沿切线方向 dir 走过弧度 ang，返回新的单位向量 */
export function moveAlong(p, dir, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return norm([p[0] * c + dir[0] * s, p[1] * c + dir[1] * s, p[2] * c + dir[2] * s]);
}

// ───── 四元数 [x, y, z, w] ─────
export function qAxisAngle(axis, ang) {
  const s = Math.sin(ang / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(ang / 2)];
}
export function qMul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}
export function qNorm(q) {
  const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
/** 四元数 → 3×3 旋转矩阵（列主序 Float32Array(9)） */
export function qToMat3(q, out = new Float32Array(9)) {
  const [x, y, z, w] = q;
  out[0] = 1 - 2 * (y * y + z * z);
  out[1] = 2 * (x * y + z * w);
  out[2] = 2 * (x * z - y * w);
  out[3] = 2 * (x * y - z * w);
  out[4] = 1 - 2 * (x * x + z * z);
  out[5] = 2 * (y * z + x * w);
  out[6] = 2 * (x * z + y * w);
  out[7] = 2 * (y * z - x * w);
  out[8] = 1 - 2 * (x * x + y * y);
  return out;
}
export const mat3Apply = (m, v) => [
  m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
  m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
  m[2] * v[0] + m[5] * v[1] + m[8] * v[2],
];

export function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const out = new Float32Array(16);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) / (near - far);
  out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
  return out;
}

// ───── 颜色 ─────
const colorCache = new Map();
/** '#rrggbb' → [r, g, b, a]（0–1）。结果会缓存，不要修改返回的数组。 */
export function C(hex, a = 1) {
  a = Math.round(a * 64) / 64; // 透明度取整到 1/64，免得连续变化的透明度把缓存撑大
  const key = hex + a;
  let c = colorCache.get(key);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a];
    colorCache.set(key, c);
  }
  return c;
}

// ───── 二十面体球 ─────
function icoTris(detail) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(norm);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let d = 0; d < detail; d++) {
    const cache = new Map();
    const mid = (a, b) => {
      const key = a < b ? a * 100000 + b : b * 100000 + a;
      let i = cache.get(key);
      if (i == null) {
        i = verts.length;
        verts.push(norm([verts[a][0] + verts[b][0], verts[a][1] + verts[b][1], verts[a][2] + verts[b][2]]));
        cache.set(key, i);
      }
      return i;
    };
    const next = [];
    for (const [a, b, c] of faces) {
      const ab = mid(a, b);
      const bc = mid(b, c);
      const ca = mid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  const out = new Float32Array(faces.length * 9);
  faces.forEach((f, i) => {
    for (let k = 0; k < 3; k++) out.set(verts[f[k]], i * 9 + k * 3);
  });
  return out;
}
/** 球的三角形里同一个点会出现五六次：先找出不重复的点 pts，再记每个三角形顶点是第几个（idx，已经乘好 6），变换和开方就只做一遍 */
export function icoIndexed(detail) {
  const src = icoTris(detail);
  const seen = new Map();
  const pts = [];
  const idx = new Uint16Array(src.length / 3);
  for (let i = 0; i < idx.length; i++) {
    const key = `${src[i * 3]},${src[i * 3 + 1]},${src[i * 3 + 2]}`;
    let k = seen.get(key);
    if (k == null) {
      k = pts.length / 3;
      seen.set(key, k);
      pts.push(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]);
    }
    idx[i] = k * 6;
  }
  return { pts: new Float64Array(pts), idx };
}
const ICO = [icoIndexed(0), icoIndexed(1), icoIndexed(2)];

/** 把一圈分成 n 份时每个分点的 cos、sin（第 0 到第 n 个）。边数就那么几种，算一次记下来 */
const RINGS = [];
function ringOf(n) {
  let t = RINGS[n];
  if (!t) {
    t = RINGS[n] = new Float64Array((n + 1) * 2);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      t[i * 2] = Math.cos(a);
      t[i * 2 + 1] = Math.sin(a);
    }
  }
  return t;
}
/** 给星球本体用的高细分球：返回单位球上的三角形顶点数组 */
export const icoSphere = (detail) => icoTris(detail);

/** 圆管侧面的顶点编号：每条边两个三角形。第 i 个分点占 12 个数，前 6 个是下圈，后 6 个是上圈 */
const TUBES = [];
function tubeIndex(sides) {
  let t = TUBES[sides];
  if (!t) {
    t = TUBES[sides] = new Uint16Array(sides * 6);
    for (let i = 0; i < sides; i++) {
      const a = i * 12, b = a + 12;
      t.set([a, b, b + 6, a, b + 6, a + 6], i * 6);
    }
  }
  return t;
}

// ───── 网格构建器 ─────
// 当前变换是一个 3×4 仿射矩阵：列 X、Y、Z（m[0..8]）和平移 T（m[9..11]）。
// 约定模型局部坐标：x 右、y 上、z 前；大多数形体的原点在底面中心。
export class Mesh {
  constructor(capVerts = 4096) {
    this._hold(new Float32Array(capVerts * WORDS));
    this.n = 0; // 顶点数
    this.m = new Float64Array(12);
    this.stack = [];
    this.sp = 0;
    this.identity();
  }

  reset() {
    this.n = 0;
    this.sp = 0;
    this.identity();
  }

  identity() {
    this.m.fill(0);
    this.m[0] = this.m[4] = this.m[8] = 1;
  }

  /** 直接设置坐标系：三个轴向量 + 原点，再整体缩放 s */
  setFrame(X, Y, Z, T, s = 1) {
    const m = this.m;
    m[0] = X[0] * s; m[1] = X[1] * s; m[2] = X[2] * s;
    m[3] = Y[0] * s; m[4] = Y[1] * s; m[5] = Y[2] * s;
    m[6] = Z[0] * s; m[7] = Z[1] * s; m[8] = Z[2] * s;
    m[9] = T[0]; m[10] = T[1]; m[11] = T[2];
  }

  push() {
    if (this.sp >= this.stack.length) this.stack.push(new Float64Array(12));
    this.stack[this.sp++].set(this.m);
  }

  pop() {
    this.m.set(this.stack[--this.sp]);
  }

  translate(x, y, z) {
    const m = this.m;
    m[9] += m[0] * x + m[3] * y + m[6] * z;
    m[10] += m[1] * x + m[4] * y + m[7] * z;
    m[11] += m[2] * x + m[5] * y + m[8] * z;
  }

  rotX(a) {
    const m = this.m;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 0; i < 3; i++) {
      const y = m[3 + i];
      const z = m[6 + i];
      m[3 + i] = y * c + z * s;
      m[6 + i] = z * c - y * s;
    }
  }

  rotY(a) {
    const m = this.m;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 0; i < 3; i++) {
      const x = m[i];
      const z = m[6 + i];
      m[i] = x * c - z * s;
      m[6 + i] = z * c + x * s;
    }
  }

  rotZ(a) {
    const m = this.m;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 0; i < 3; i++) {
      const x = m[i];
      const y = m[3 + i];
      m[i] = x * c + y * s;
      m[3 + i] = y * c - x * s;
    }
  }

  scale(sx, sy = sx, sz = sx) {
    const m = this.m;
    for (let i = 0; i < 3; i++) {
      m[i] *= sx;
      m[3 + i] *= sy;
      m[6 + i] *= sz;
    }
  }

  /** 在平移 (x,y,z) 后的坐标系里执行 fn，然后恢复 */
  at(x, y, z, fn) {
    this.push();
    this.translate(x, y, z);
    fn();
    this.pop();
  }

  /** 同一块内存的两种看法：data 按 float 写位置，bits 按整数写法线和颜色 */
  _hold(data) {
    this.data = data;
    this.bits = new Uint32Array(data.buffer);
  }

  _ensure(extraVerts) {
    const need = (this.n + extraVerts) * WORDS;
    if (need > this.data.length) {
      const old = this.bits;
      this._hold(new Float32Array(Math.max(need, this.data.length * 2)));
      this.bits.set(old.subarray(0, this.n * WORDS)); // 按整数搬：压过的格子当成 float 搬可能会变样
    }
  }

  // 局部坐标 → 世界坐标
  _wx(x, y, z) { return this.m[9] + this.m[0] * x + this.m[3] * y + this.m[6] * z; }
  _wy(x, y, z) { return this.m[10] + this.m[1] * x + this.m[4] * y + this.m[7] * z; }
  _wz(x, y, z) { return this.m[11] + this.m[2] * x + this.m[5] * y + this.m[8] * z; }

  _vert(px, py, pz, nx, ny, nz, col) {
    this._put(px, py, pz, packNormal(nx, ny, nz), packPair(col[0], col[1]), packPair(col[2], col[3]));
  }

  /** 写一个顶点。n、rg、ba 是已经压好的法线和颜色 */
  _put(x, y, z, n, rg, ba) {
    const o = this.n++ * WORDS;
    const d = this.data, b = this.bits;
    d[o] = x; d[o + 1] = y; d[o + 2] = z;
    b[o + 3] = n; b[o + 4] = rg; b[o + 5] = ba;
  }

  /**
   * 放一个平面三角形（世界坐标）。法线取面法线，并保证朝向背离 (cx,cy,cz)。
   * unlit = true 时法线写 0，表示不受光照。
   */
  _tri(ax, ay, az, bx, by, bz, qx, qy, qz, cx, cy, cz, col, unlit) {
    let nx = 0;
    let ny = 0;
    let nz = 0;
    if (!unlit) {
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = qx - ax, vy = qy - ay, vz = qz - az;
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const l = len3(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const mx = (ax + bx + qx) / 3 - cx;
      const my = (ay + by + qy) / 3 - cy;
      const mz = (az + bz + qz) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    }
    const n = packNormal(nx, ny, nz), rg = packPair(col[0], col[1]), ba = packPair(col[2], col[3]);
    this._put(ax, ay, az, n, rg, ba);
    this._put(bx, by, bz, n, rg, ba);
    this._put(qx, qy, qz, n, rg, ba);
  }

  /** 四边形（局部坐标的四个角，按环绕顺序），center 为局部坐标里的"内部点" */
  _quadL(p, i0, i1, i2, i3, c, col, unlit) {
    this._tri(p[i0], p[i0 + 1], p[i0 + 2], p[i1], p[i1 + 1], p[i1 + 2], p[i2], p[i2 + 1], p[i2 + 2], c[0], c[1], c[2], col, unlit);
    this._tri(p[i0], p[i0 + 1], p[i0 + 2], p[i2], p[i2 + 1], p[i2 + 2], p[i3], p[i3 + 1], p[i3 + 2], c[0], c[1], c[2], col, unlit);
  }

  /**
   * 长方体：底面中心在原点，宽 w（x）、高 h（y）、深 d（z）。
   * taper < 1 时顶面收窄（做梯形墙、身体）。
   */
  box(w, h, d, col, taper = 1, unlit = false) {
    this._ensure(36);
    const p = Mesh._tmp;
    const hw = w / 2;
    const hd = d / 2;
    let o = 0;
    for (let top = 0; top < 2; top++) {
      const k = top ? taper : 1;
      const y = top ? h : 0;
      for (let i = 0; i < 4; i++) {
        const x = (i === 1 || i === 2 ? hw : -hw) * k;
        const z = (i > 1 ? hd : -hd) * k;
        p[o++] = this._wx(x, y, z);
        p[o++] = this._wy(x, y, z);
        p[o++] = this._wz(x, y, z);
      }
    }
    const c = [this._wx(0, h / 2, 0), this._wy(0, h / 2, 0), this._wz(0, h / 2, 0)];
    this._quadL(p, 0, 3, 6, 9, c, col, unlit); // 底
    this._quadL(p, 12, 15, 18, 21, c, col, unlit); // 顶
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this._quadL(p, i * 3, j * 3, 12 + j * 3, 12 + i * 3, c, col, unlit);
    }
  }

  /** 圆台/圆柱/圆锥：底半径 rb、顶半径 rt（0 = 圆锥）、高 h、sides 条边 */
  cyl(rb, rt, h, sides, col, unlit = false) {
    this._ensure(sides * 9);
    const cx = this._wx(0, h / 2, 0), cy = this._wy(0, h / 2, 0), cz = this._wz(0, h / 2, 0);
    const tx = this._wx(0, h, 0), ty = this._wy(0, h, 0), tz = this._wz(0, h, 0);
    const cs = ringOf(sides);
    // 相邻两条边共用一个分点：上一条边的终点就是下一条边的起点
    let b0x = this._wx(rb, 0, 0), b0y = this._wy(rb, 0, 0), b0z = this._wz(rb, 0, 0);
    let t0x = this._wx(rt, h, 0), t0y = this._wy(rt, h, 0), t0z = this._wz(rt, h, 0);
    for (let i = 1; i <= sides; i++) {
      const c = cs[i * 2], s = cs[i * 2 + 1];
      const b1x = this._wx(c * rb, 0, s * rb), b1y = this._wy(c * rb, 0, s * rb), b1z = this._wz(c * rb, 0, s * rb);
      if (rt <= 0) {
        this._tri(b0x, b0y, b0z, b1x, b1y, b1z, tx, ty, tz, cx, cy, cz, col, unlit);
      } else {
        const t1x = this._wx(c * rt, h, s * rt), t1y = this._wy(c * rt, h, s * rt), t1z = this._wz(c * rt, h, s * rt);
        this._tri(b0x, b0y, b0z, b1x, b1y, b1z, t1x, t1y, t1z, cx, cy, cz, col, unlit);
        this._tri(b0x, b0y, b0z, t1x, t1y, t1z, t0x, t0y, t0z, cx, cy, cz, col, unlit);
        this._tri(t0x, t0y, t0z, t1x, t1y, t1z, tx, ty, tz, cx, cy, cz, col, unlit); // 顶盖
        t0x = t1x; t0y = t1y; t0z = t1z;
      }
      b0x = b1x; b0y = b1y; b0z = b1z;
    }
  }

  /** 贴地圆片（法线朝上），做田地、阴影、广场 */
  disc(r, sides, col, unlit = false) {
    this._ensure(sides * 3);
    const m = this.m;
    const ox = m[9], oy = m[10], oz = m[11];
    // 整片在一个平面上，法线只算一次：z 轴 × x 轴，朝着 y 轴那一面
    let nx = 0, ny = 0, nz = 0;
    if (!unlit) {
      nx = m[7] * m[2] - m[8] * m[1];
      ny = m[8] * m[0] - m[6] * m[2];
      nz = m[6] * m[1] - m[7] * m[0];
      const l = (len3(nx, ny, nz) || 1) * (nx * m[3] + ny * m[4] + nz * m[5] < 0 ? -1 : 1);
      nx /= l; ny /= l; nz /= l;
    }
    const cs = ringOf(sides);
    let x0 = ox + m[0] * r, y0 = oy + m[1] * r, z0 = oz + m[2] * r;
    for (let i = 1; i <= sides; i++) {
      const c = cs[i * 2] * r, s = cs[i * 2 + 1] * r;
      const x1 = ox + m[0] * c + m[6] * s, y1 = oy + m[1] * c + m[7] * s, z1 = oz + m[2] * c + m[8] * s;
      this._vert(ox, oy, oz, nx, ny, nz, col);
      this._vert(x0, y0, z0, nx, ny, nz, col);
      this._vert(x1, y1, z1, nx, ny, nz, col);
      x0 = x1; y0 = y1; z0 = z1;
    }
  }

  /** 低多边形球，球心在原点。detail 0 = 20 面，1 = 80 面。法线取径向，看起来更圆。 */
  ball(r, col, detail = 0, unlit = false) {
    this.egg(r, r, r, col, detail, unlit);
  }

  /** 人字形屋顶：屋脊沿 z 方向，底面在 y = 0 */
  roof(w, h, d, col) {
    this._ensure(18);
    const hw = w / 2;
    const hd = d / 2;
    const P = (x, y, z) => [this._wx(x, y, z), this._wy(x, y, z), this._wz(x, y, z)];
    const A = P(-hw, 0, -hd), B = P(hw, 0, -hd), Cc = P(0, h, -hd);
    const A2 = P(-hw, 0, hd), B2 = P(hw, 0, hd), C2 = P(0, h, hd);
    const c = P(0, h * 0.3, 0);
    const T = (a, b, q) => this._tri(a[0], a[1], a[2], b[0], b[1], b[2], q[0], q[1], q[2], c[0], c[1], c[2], col, false);
    T(A, A2, C2); T(A, C2, Cc); // 左坡
    T(B, Cc, C2); T(B, C2, B2); // 右坡
    T(A, B, Cc); T(A2, B2, C2); // 两端山墙
  }

  /** 从局部点 1 到点 2 的一根方柱（粗细 th），做四肢、杆子、支架 */
  beam(x1, y1, z1, x2, y2, z2, th, col, unlit = false) {
    let dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = len3(dx, dy, dz);
    if (len < 1e-6) return;
    dx /= len; dy /= len; dz /= len;
    // 找两个和方向垂直的轴
    let ux, uy, uz;
    if (Math.abs(dz) < 0.9) { ux = dy; uy = -dx; uz = 0; } // d × (0,0,1)
    else { ux = 0; uy = dz; uz = -dy; } // d × (1,0,0)
    const ul = len3(ux, uy, uz);
    ux /= ul; uy /= ul; uz /= ul;
    const wx = uy * dz - uz * dy, wy = uz * dx - ux * dz, wz = ux * dy - uy * dx;
    this.push();
    this.translate(x1, y1, z1);
    const m = this.m;
    const X = [m[0], m[1], m[2]], Y = [m[3], m[4], m[5]], Z = [m[6], m[7], m[8]];
    for (let i = 0; i < 3; i++) {
      m[i] = X[i] * ux + Y[i] * uy + Z[i] * uz;
      m[3 + i] = X[i] * dx + Y[i] * dy + Z[i] * dz;
      m[6 + i] = X[i] * wx + Y[i] * wy + Z[i] * wz;
    }
    this.box(th, len, th, col, 1, unlit);
    this.pop();
  }

  /** 椭球：中心在原点，三个方向的半径分别是 rx、ry、rz。做身体、头、树冠、石头 */
  egg(rx, ry, rz, col, detail = 0, unlit = false) {
    const { pts, idx } = ICO[detail];
    const count = idx.length;
    this._ensure(count);
    const m = this.m;
    const xx = m[0] * rx, xy = m[1] * rx, xz = m[2] * rx;
    const yx = m[3] * ry, yy = m[4] * ry, yz = m[5] * ry;
    const zx = m[6] * rz, zy = m[7] * rz, zz = m[8] * rz;
    const ox = m[9], oy = m[10], oz = m[11];
    const g = Mesh._ico; // 每个不重复的点占 6 个数：位置 3、压好的法线 1，后两个空着
    for (let i = 0, o = 0; i < pts.length; i += 3, o += 6) {
      const x = pts[i], y = pts[i + 1], z = pts[i + 2];
      const nx = xx * x + yx * y + zx * z, ny = xy * x + yy * y + zy * z, nz = xz * x + yz * y + zz * z;
      g[o] = ox + nx; g[o + 1] = oy + ny; g[o + 2] = oz + nz;
      const k = unlit ? 0 : 1 / (len3(nx, ny, nz) || 1);
      g[o + 3] = packNormal(nx * k, ny * k, nz * k);
    }
    this._write(g, idx, count, col);
  }

  /** 按编号把算好的点（位置 3 + 压好的法线 1）写进顶点数组，整段同一个颜色 */
  _write(g, idx, count, col) {
    const d = this.data, b = this.bits;
    const rg = packPair(col[0], col[1]), ba = packPair(col[2], col[3]);
    let o = this.n * WORDS;
    for (let i = 0; i < count; i++) {
      const p = idx[i];
      d[o] = g[p]; d[o + 1] = g[p + 1]; d[o + 2] = g[p + 2];
      b[o + 3] = g[p + 3]; b[o + 4] = rg; b[o + 5] = ba;
      o += WORDS;
    }
    this.n += count;
  }

  /**
   * 从局部点 1 到点 2 的一根圆管，两头半径 r1、r2 可以不一样粗。
   * 法线取径向，所以看起来是圆的而不是方的。两头不封口（接在身体或关节的球上）。做四肢、脖子、尾巴、树干。
   */
  tube(x1, y1, z1, x2, y2, z2, r1, r2, sides, col, unlit = false) {
    let dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = len3(dx, dy, dz);
    if (len < 1e-6) return;
    dx /= len; dy /= len; dz /= len;
    let ux, uy, uz;
    if (Math.abs(dz) < 0.9) { ux = dy; uy = -dx; uz = 0; }
    else { ux = 0; uy = dz; uz = -dy; }
    const ul = len3(ux, uy, uz);
    ux /= ul; uy /= ul; uz /= ul;
    const wx = uy * dz - uz * dy, wy = uz * dx - ux * dz, wz = ux * dy - uy * dx;
    if (sides > 16) sides = 16;
    this._ensure(sides * 6);
    // 先把两个端点和圆管的两条横轴变到世界坐标，一圈上的点就只剩几次乘加
    const m = this.m;
    const p1x = this._wx(x1, y1, z1), p1y = this._wy(x1, y1, z1), p1z = this._wz(x1, y1, z1);
    const p2x = this._wx(x2, y2, z2), p2y = this._wy(x2, y2, z2), p2z = this._wz(x2, y2, z2);
    const ax = m[0] * ux + m[3] * uy + m[6] * uz, ay = m[1] * ux + m[4] * uy + m[7] * uz, az = m[2] * ux + m[5] * uy + m[8] * uz;
    const bx = m[0] * wx + m[3] * wy + m[6] * wz, by = m[1] * wx + m[4] * wy + m[7] * wz, bz = m[2] * wx + m[5] * wy + m[8] * wz;
    const cs = ringOf(sides);
    const g = Mesh._ring;
    for (let i = 0, o = 0; i <= sides; i++, o += 12) {
      const ca = cs[i * 2], sa = cs[i * 2 + 1];
      const ox = ax * ca + bx * sa, oy = ay * ca + by * sa, oz = az * ca + bz * sa;
      const k = unlit ? 0 : 1 / (len3(ox, oy, oz) || 1);
      g[o] = p1x + ox * r1; g[o + 1] = p1y + oy * r1; g[o + 2] = p1z + oz * r1;
      g[o + 6] = p2x + ox * r2; g[o + 7] = p2y + oy * r2; g[o + 8] = p2z + oz * r2;
      g[o + 3] = g[o + 9] = packNormal(ox * k, oy * k, oz * k);
    }
    this._write(g, tubeIndex(sides), sides * 6, col);
  }

  /**
   * 旋转体：profile 是从下到上的 [半径, 高度] 列表，绕 y 轴转一圈；半径为 0 的一头自然收成尖。
   * 法线平滑。col 可以是一个颜色，也可以是每一圈各一个颜色的列表（做雪顶、渐变）。
   * 做袍子、罐子、树冠、山。capTop / capBottom：两头是平的时候要不要封口。
   */
  lathe(profile, sides, col, capTop = true, capBottom = false, unlit = false) {
    const n = profile.length;
    if (n < 2) return;
    if (sides > 16) sides = 16;
    const perRing = Array.isArray(col[0]);
    this._ensure((n - 1) * sides * 6 + sides * 6);
    const g = Mesh._grid;
    const W = sides + 1;
    const m = this.m;
    const cs = ringOf(sides);
    for (let k = 0, o = 0; k < n; k++) {
      const r = profile[k][0], y = profile[k][1];
      const lo = profile[Math.max(0, k - 1)], hi = profile[Math.min(n - 1, k + 1)];
      // 轮廓线的切线 (dr, dy) → 法线 (dy, -dr)
      const nr = hi[1] - lo[1], ny = -(hi[0] - lo[0]);
      // 这一圈的圆心，和法线里不随角度变的那一份
      const ox = m[9] + m[3] * y, oy = m[10] + m[4] * y, oz = m[11] + m[5] * y;
      const hx = m[3] * ny, hy = m[4] * ny, hz = m[5] * ny;
      for (let i = 0; i < W; i++, o += 6) {
        const ca = cs[i * 2], sa = cs[i * 2 + 1];
        const ex = m[0] * ca + m[6] * sa, ey = m[1] * ca + m[7] * sa, ez = m[2] * ca + m[8] * sa;
        const qx = ex * nr + hx, qy = ey * nr + hy, qz = ez * nr + hz;
        const q = unlit ? 0 : 1 / (len3(qx, qy, qz) || 1);
        g[o] = ox + ex * r; g[o + 1] = oy + ey * r; g[o + 2] = oz + ez * r;
        g[o + 3] = packNormal(qx * q, qy * q, qz * q);
      }
    }
    for (let k = 0; k < n - 1; k++) {
      const c0 = perRing ? col[k] : col;
      const c1 = perRing ? col[k + 1] : col;
      const rg0 = packPair(c0[0], c0[1]), ba0 = packPair(c0[2], c0[3]);
      const rg1 = packPair(c1[0], c1[1]), ba1 = packPair(c1[2], c1[3]);
      const down = profile[k][0] > 1e-5, up = profile[k + 1][0] > 1e-5; // 收成尖的那一头少一个三角形
      for (let i = 0; i < sides; i++) {
        const a = (k * W + i) * 6, b = a + 6, c = a + W * 6, d = c + 6;
        if (down) {
          this._put(g[a], g[a + 1], g[a + 2], g[a + 3], rg0, ba0);
          this._put(g[b], g[b + 1], g[b + 2], g[b + 3], rg0, ba0);
          this._put(g[d], g[d + 1], g[d + 2], g[d + 3], rg1, ba1);
        }
        if (up) {
          this._put(g[a], g[a + 1], g[a + 2], g[a + 3], rg0, ba0);
          this._put(g[d], g[d + 1], g[d + 2], g[d + 3], rg1, ba1);
          this._put(g[c], g[c + 1], g[c + 2], g[c + 3], rg1, ba1);
        }
      }
    }
    const cap = (k, dirY) => {
      const r = profile[k][0], y = profile[k][1];
      if (r <= 1e-5) return;
      const c = perRing ? col[k] : col;
      const ox = this._wx(0, y, 0), oy = this._wy(0, y, 0), oz = this._wz(0, y, 0);
      const ix = this._wx(0, y - dirY, 0), iy = this._wy(0, y - dirY, 0), iz = this._wz(0, y - dirY, 0);
      for (let i = 0; i < sides; i++) {
        const a = (k * W + i) * 6, b = a + 6;
        this._tri(ox, oy, oz, g[a], g[a + 1], g[a + 2], g[b], g[b + 1], g[b + 2], ix, iy, iz, c, unlit);
      }
    };
    if (capTop) cap(n - 1, 1);
    if (capBottom) cap(0, -1);
  }

  /**
   * 圆角方块：底面中心在原点，宽 w、高 h、深 d。四条竖棱是半径 r 的圆角，顶边收一圈（bev），
   * 看起来像捏出来的而不是切出来的。taper < 1 时顶面收窄。做墙、箱子、机器、石碑。
   */
  rbox(w, h, d, r, col, taper = 1, bev = -1, unlit = false) {
    const hw = w / 2, hd = d / 2;
    r = Math.max(0.001, Math.min(r, hw, hd));
    if (bev < 0) bev = Math.min(r * 0.7, h * 0.35);
    bev = Math.min(bev, r, h);
    const SEG = 2;
    const N = 4 * (SEG + 1);
    this._ensure(N * 15);
    const g = Mesh._rb; // 每个点：下沿、上沿、顶面边缘三个位置，加侧面法线和顶边法线
    const m = this.m;
    for (let q = 0; q < 4; q++) {
      const cx = (q === 0 || q === 3 ? 1 : -1) * (hw - r);
      const cz = (q < 2 ? 1 : -1) * (hd - r);
      for (let s = 0; s <= SEG; s++) {
        const a = (q + s / SEG) * (Math.PI / 2);
        const ca = Math.cos(a), sa = Math.sin(a);
        const x = cx + ca * r, z = cz + sa * r;
        const o = (q * (SEG + 1) + s) * 15;
        g[o] = this._wx(x, 0, z); g[o + 1] = this._wy(x, 0, z); g[o + 2] = this._wz(x, 0, z);
        const xt = x * taper, zt = z * taper, yu = h - bev;
        g[o + 3] = this._wx(xt, yu, zt); g[o + 4] = this._wy(xt, yu, zt); g[o + 5] = this._wz(xt, yu, zt);
        const xc = (x - ca * bev) * taper, zc = (z - sa * bev) * taper;
        g[o + 6] = this._wx(xc, h, zc); g[o + 7] = this._wy(xc, h, zc); g[o + 8] = this._wz(xc, h, zc);
        if (unlit) {
          for (let i = 9; i < 15; i++) g[o + i] = 0;
        } else {
          let nx = m[0] * ca + m[6] * sa, ny = m[1] * ca + m[7] * sa, nz = m[2] * ca + m[8] * sa;
          let l = len3(nx, ny, nz) || 1;
          g[o + 9] = nx / l; g[o + 10] = ny / l; g[o + 11] = nz / l;
          nx = m[0] * ca * 0.45 + m[3] + m[6] * sa * 0.45;
          ny = m[1] * ca * 0.45 + m[4] + m[7] * sa * 0.45;
          nz = m[2] * ca * 0.45 + m[5] + m[8] * sa * 0.45;
          l = len3(nx, ny, nz) || 1;
          g[o + 12] = nx / l; g[o + 13] = ny / l; g[o + 14] = nz / l;
        }
      }
    }
    const tx = this._wx(0, h, 0), ty = this._wy(0, h, 0), tz = this._wz(0, h, 0);
    const ix = this._wx(0, h - 1, 0), iy = this._wy(0, h - 1, 0), iz = this._wz(0, h - 1, 0);
    for (let i = 0; i < N; i++) {
      const a = i * 15, b = ((i + 1) % N) * 15;
      // 侧面
      this._vert(g[a], g[a + 1], g[a + 2], g[a + 9], g[a + 10], g[a + 11], col);
      this._vert(g[b], g[b + 1], g[b + 2], g[b + 9], g[b + 10], g[b + 11], col);
      this._vert(g[b + 3], g[b + 4], g[b + 5], g[b + 9], g[b + 10], g[b + 11], col);
      this._vert(g[a], g[a + 1], g[a + 2], g[a + 9], g[a + 10], g[a + 11], col);
      this._vert(g[b + 3], g[b + 4], g[b + 5], g[b + 9], g[b + 10], g[b + 11], col);
      this._vert(g[a + 3], g[a + 4], g[a + 5], g[a + 9], g[a + 10], g[a + 11], col);
      // 顶边的一圈
      this._vert(g[a + 3], g[a + 4], g[a + 5], g[a + 9], g[a + 10], g[a + 11], col);
      this._vert(g[b + 3], g[b + 4], g[b + 5], g[b + 9], g[b + 10], g[b + 11], col);
      this._vert(g[b + 6], g[b + 7], g[b + 8], g[b + 12], g[b + 13], g[b + 14], col);
      this._vert(g[a + 3], g[a + 4], g[a + 5], g[a + 9], g[a + 10], g[a + 11], col);
      this._vert(g[b + 6], g[b + 7], g[b + 8], g[b + 12], g[b + 13], g[b + 14], col);
      this._vert(g[a + 6], g[a + 7], g[a + 8], g[a + 12], g[a + 13], g[a + 14], col);
      // 顶面
      this._tri(tx, ty, tz, g[a + 6], g[a + 7], g[a + 8], g[b + 6], g[b + 7], g[b + 8], ix, iy, iz, col, unlit);
    }
  }

  /**
   * 拱形屋顶：屋脊沿 z 方向，底面在 y = 0，宽 w、高 h、深 d。
   * pow 决定鼓不鼓：1 接近人字顶，2 是圆鼓鼓的拱。法线平滑，看起来是软的。
   */
  vault(w, h, d, col, pow = 1.5, segs = 6) {
    if (segs > 10) segs = 10;
    const hw = w / 2, hd = d / 2;
    this._ensure(segs * 6 + segs * 6);
    const g = Mesh._vl; // 每个轮廓点：前后两个位置 + 法线
    const m = this.m;
    const prof = (k) => {
      const u = (k / segs) * 2 - 1;
      return [u * hw, h * (1 - Math.pow(Math.abs(u), pow))];
    };
    for (let k = 0; k <= segs; k++) {
      const [x, y] = prof(k);
      const lo = prof(Math.max(0, k - 1)), hi = prof(Math.min(segs, k + 1));
      const nxL = -(hi[1] - lo[1]), nyL = hi[0] - lo[0];
      let nx = m[0] * nxL + m[3] * nyL, ny = m[1] * nxL + m[4] * nyL, nz = m[2] * nxL + m[5] * nyL;
      const l = len3(nx, ny, nz) || 1;
      const o = k * 9;
      g[o] = this._wx(x, y, -hd); g[o + 1] = this._wy(x, y, -hd); g[o + 2] = this._wz(x, y, -hd);
      g[o + 3] = this._wx(x, y, hd); g[o + 4] = this._wy(x, y, hd); g[o + 5] = this._wz(x, y, hd);
      g[o + 6] = nx / l; g[o + 7] = ny / l; g[o + 8] = nz / l;
    }
    const cx = this._wx(0, h * 0.3, 0), cy = this._wy(0, h * 0.3, 0), cz = this._wz(0, h * 0.3, 0);
    const bx = this._wx(0, 0, -hd), by = this._wy(0, 0, -hd), bz = this._wz(0, 0, -hd);
    const fx = this._wx(0, 0, hd), fy = this._wy(0, 0, hd), fz = this._wz(0, 0, hd);
    for (let k = 0; k < segs; k++) {
      const a = k * 9, b = a + 9;
      this._vert(g[a], g[a + 1], g[a + 2], g[a + 6], g[a + 7], g[a + 8], col);
      this._vert(g[b], g[b + 1], g[b + 2], g[b + 6], g[b + 7], g[b + 8], col);
      this._vert(g[b + 3], g[b + 4], g[b + 5], g[b + 6], g[b + 7], g[b + 8], col);
      this._vert(g[a], g[a + 1], g[a + 2], g[a + 6], g[a + 7], g[a + 8], col);
      this._vert(g[b + 3], g[b + 4], g[b + 5], g[b + 6], g[b + 7], g[b + 8], col);
      this._vert(g[a + 3], g[a + 4], g[a + 5], g[a + 6], g[a + 7], g[a + 8], col);
      // 两端的山墙
      this._tri(bx, by, bz, g[a], g[a + 1], g[a + 2], g[b], g[b + 1], g[b + 2], cx, cy, cz, col, false);
      this._tri(fx, fy, fz, g[a + 3], g[a + 4], g[a + 5], g[b + 3], g[b + 4], g[b + 5], cx, cy, cz, col, false);
    }
  }
}
Mesh._rb = new Float64Array(12 * 15);
Mesh._vl = new Float64Array(11 * 9);
Mesh._ring = new Float64Array(17 * 12);
Mesh._ico = new Float64Array(162 * 6); // 细分两次的球有 162 个不重复的点
Mesh._grid = new Float64Array(20 * 17 * 6);
Mesh._tmp = new Float64Array(24);

// ───── WebGL 渲染器 ─────
// 坐标以星球球心为原点。uRot 把星球转到镜头前（含俯仰），uShift 再把球心挪到镜头坐标系里的位置。
const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec4 aCol;
uniform mat4 uProj;
uniform mat3 uRot;
uniform vec3 uShift;
uniform vec2 uOff;
uniform vec4 uWave; // 换时代的光波：xyz = 从哪个方向扫出来，w = 已经扫到多远（弧度）；w < 0 = 没有
uniform vec2 uSwell; // x = 光波还剩几成力气，y = 星球半径
uniform vec4 uSun; // xyz = 光从哪边来（星球坐标系）；w = 1 表示这一遍画影子：把每个顶点顺着光压到地面上
uniform float uPop; // 1 = 新房子，光波扫过才长出来；-1 = 旧房子，光波一到就沉下去；0 = 只跟着起伏一下
varying vec4 vCol;
varying vec3 vNor;
varying vec3 vPos;
varying vec3 vEye;
varying float vHaze;
varying float vGlow;
void main() {
  vec3 pos = aPos;
  vGlow = 0.0;
  if (uWave.w >= 0.0) {
    float len = length(aPos);
    vec3 dir = aPos / len;
    float past = uWave.w - acos(clamp(dot(dir, uWave.xyz), -1.0, 1.0)); // 大于 0 = 已经扫过去了
    float crest = exp(-past * past * 380.0) * uSwell.x;
    float h = len - uSwell.y;
    if (uPop > 0.5) {
      float k = clamp(past / 0.16, 0.0, 1.0);
      h = mix(-1.5, h, k < 0.6 ? k * 1.967 : 1.18 - (k - 0.6) * 0.45); // 长过头一点再落回来
    } else if (uPop < -0.5) {
      h = mix(h, -1.5, smoothstep(-0.05, 0.03, past));
    }
    vGlow = crest;
    pos = dir * (uSwell.y + h + crest * 2.6);
  }
  vNor = uRot * aNor;
  vCol = aCol * 4.0; // 存的时候除过 4
  if (uSun.w > 0.5) {
    float len = length(pos);
    float s = dot(pos, uSun.xyz) / len;
    float h = max(len - uSwell.y, 0.0);
    pos = normalize(pos - uSun.xyz * (h / max(s, 0.34))) * (uSwell.y + 0.13);
    // 星球背光的那一侧没有影子；很高的东西影子淡掉
    vCol = vec4(0.09, 0.10, 0.34, 0.32 * smoothstep(0.05, 0.35, s) * (1.0 - smoothstep(16.0, 34.0, h)));
    vNor = vec3(0.0);
  }
  vec3 p = uRot * pos;
  vPos = aPos;
  vec3 c = p + uShift;
  vEye = -c;
  // 越靠近星球轮廓（近看就是地平线）的东西，蒙上越厚的一层蓝白空气
  float up = clamp(dot(normalize(p), normalize(vEye)), 0.0, 1.0);
  vHaze = pow(1.0 - up, 3.0) * (1.0 - smoothstep(12.0, 34.0, length(aPos) - uSwell.y)); // 高处的飞船不在雾里
  vec4 clip = uProj * vec4(c, 1.0);
  clip.xy += uOff * clip.w;
  gl_Position = clip;
}`;

// 法线是 0 的面不受光（光晕、标记、云）。
// 透明度大于 1.5 的是星球表面，数值 = 3 + s：s > 0 是水、离岸多深；s < 0 是陆地、离岸多远（见 terrain.js）。
// 岸线、沙滩和浪花在这里按 s 画，所以不受三角面大小的限制，近看也是顺滑的弧线。
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uLight;
uniform vec3 uTint;
uniform float uTime;
varying vec4 vCol;
varying vec3 vNor;
varying vec3 vPos;
varying vec3 vEye;
varying float vHaze;
varying float vGlow;

vec3 surface(vec3 land, float s, vec3 n, out float glint) {
  vec3 q = vPos * 0.42;
  s += sin(q.x * 1.9 + q.z * 1.3) * sin(q.y * 2.3 - q.x * 0.7) * 0.018; // 岸线再加一点细碎的弯曲
  float cold = smoothstep(0.80, 0.92, land.b); // 雪原里的水，岸边是冰不是沙
  vec3 sand = mix(vec3(0.96, 0.88, 0.66), vec3(0.86, 0.93, 1.0), cold);
  glint = 0.0;
  if (s <= 0.0) {
    // 陆地：很淡的草色斑驳，近看不是一整片平涂
    float m = sin(vPos.x * 1.1 + sin(vPos.z * 0.9) * 1.4) * sin(vPos.y * 1.2 + sin(vPos.x * 0.7) * 1.3);
    vec3 col = mix(sand, land * (1.0 + m * 0.018), smoothstep(0.16, 0.34, -s));
    return mix(sand * 0.9, col, smoothstep(0.0, 0.10, -s));
  }
  float r = sin(q.x * 1.3 + uTime * 0.8 + sin(q.z * 1.7 + uTime * 0.5)) * sin(q.y * 1.5 - uTime * 0.6 + sin(q.x * 1.1 + q.z));
  vec3 col = mix(vec3(0.62, 0.90, 0.95), vec3(0.37, 0.74, 0.94), smoothstep(0.0, 0.38, s));
  col = mix(col, vec3(0.24, 0.60, 0.88), smoothstep(0.3, 1.0, s));
  col += smoothstep(0.62, 0.98, r) * 0.09 * smoothstep(0.25, 0.7, s); // 水面上的波纹
  float edge = 0.13 + 0.04 * sin(uTime * 0.9 + r * 1.6);
  col = mix(col, vec3(0.96, 0.99, 1.0), (1.0 - smoothstep(0.0, 0.07, abs(s - edge))) * 0.6); // 慢慢涨落的一圈白浪
  col = mix(col, vec3(0.93, 0.97, 0.94), 1.0 - smoothstep(0.0, 0.05, s));
  glint = pow(max(dot(n, normalize(uLight + normalize(vEye))), 0.0), 60.0) * 0.4 * smoothstep(0.2, 0.6, s); // 反光
  return col;
}

void main() {
  vec3 col = vCol.rgb;
  float nl = dot(vNor, vNor);
  if (nl > 0.01) {
    vec3 n = vNor * inversesqrt(nl);
    float glint = 0.0;
    if (vCol.a > 1.5) col = surface(col, vCol.a - 3.0, n, glint);
    // 亮面偏暖，暗面偏蓝紫，不是单纯变黑
    col *= mix(vec3(0.60, 0.63, 0.86), vec3(1.08, 1.05, 0.99), smoothstep(-0.35, 0.85, dot(n, uLight)));
    col += vec3(1.0, 0.97, 0.88) * glint;
    col = mix(col, vec3(0.66, 0.85, 1.0), vHaze * 0.62);
    col += vec3(1.0, 0.80, 0.42) * vGlow * 0.62;
  }
  gl_FragColor = vec4(col * uTint, min(vCol.a, 1.0));
}`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, stencil: true });
  if (!gl) return null;
  let loc; // 着色器里各个变量的位置
  let sun = [0, 1, 0]; // 光在星球坐标系里的方向
  let popNow = 0; // uPop 现在是几（省得每次都传）
  let cull = null; // 这一帧的镜头看得见哪些块（cells.js）
  const made = []; // makeBuffer 建过的缓冲区：显卡上下文恢复后要一个个重建

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  /** 编译着色器、设好固定状态。开场调一次，显卡上下文恢复后再调一次 */
  function setup() {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNor: gl.getAttribLocation(prog, 'aNor'),
      aCol: gl.getAttribLocation(prog, 'aCol'),
      uProj: gl.getUniformLocation(prog, 'uProj'),
      uRot: gl.getUniformLocation(prog, 'uRot'),
      uShift: gl.getUniformLocation(prog, 'uShift'),
      uOff: gl.getUniformLocation(prog, 'uOff'),
      uLight: gl.getUniformLocation(prog, 'uLight'),
      uTint: gl.getUniformLocation(prog, 'uTint'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uWave: gl.getUniformLocation(prog, 'uWave'),
      uSwell: gl.getUniformLocation(prog, 'uSwell'),
      uPop: gl.getUniformLocation(prog, 'uPop'),
      uSun: gl.getUniformLocation(prog, 'uSun'),
    };
    gl.enableVertexAttribArray(loc.aPos);
    gl.enableVertexAttribArray(loc.aNor);
    gl.enableVertexAttribArray(loc.aCol);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }
  try {
    setup();
  } catch (err) {
    // 有 WebGL 但着色器建不起来：按"没有 WebGL"处理，界面上给一句说明
    console.error(err);
    return null;
  }

  function makeBuffer() {
    const b = { buf: gl.createBuffer(), count: 0, cap: 0 };
    made.push(b);
    return b;
  }

  /** 上下文丢失后所有显存里的东西都没了：重建着色器和空缓冲区，数据由调用方重新 upload */
  function restore() {
    setup();
    for (const b of made) {
      b.buf = gl.createBuffer();
      b.count = 0;
      b.cap = 0;
    }
  }

  /** 只改缓冲区里的一小段：data 写到第 first 个顶点起的位置 */
  function patch(b, data, first) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, first * BYTES, data);
  }

  /** 把网格数据传到显存。dynamic = 每帧都会变的网格 */
  function upload(b, mesh, dynamic = false) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    const bytes = mesh.n * BYTES;
    const view = mesh.data.subarray(0, mesh.n * WORDS);
    if (dynamic && bytes <= b.cap) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, view);
    } else {
      gl.bufferData(gl.ARRAY_BUFFER, view, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      b.cap = bytes;
    }
    b.count = mesh.n;
  }

  /** pop：换时代的光波经过时怎么动，见着色器里的 uPop。缓冲区带着分块的表（cells.js）时，只画看得见的那些块 */
  function draw(b, pop = 0) {
    if (!b.count) return;
    if (pop !== popNow) gl.uniform1f(loc.uPop, (popNow = pop));
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, BYTES, 0);
    gl.vertexAttribPointer(loc.aNor, 4, gl.BYTE, true, BYTES, 12); // 写成 4 个：3 个字节的格式有的显卡不直接支持，会绕慢路
    gl.vertexAttribPointer(loc.aCol, 4, gl.UNSIGNED_SHORT, true, BYTES, 16);
    if (!b.cells || !cull) {
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
      return;
    }
    const seen = cull(b.cells);
    const at = b.cells.starts;
    const n = seen.length;
    for (let i = 0; i < n; i++) {
      if (!seen[i]) continue;
      const from = at[i];
      while (i + 1 < n && seen[i + 1]) i++; // 挨着的几块合成一次画
      if (at[i + 1] > from) gl.drawArrays(gl.TRIANGLES, from, at[i + 1] - from);
    }
    if (b.count > at[n]) gl.drawArrays(gl.TRIANGLES, at[n], b.count - at[n]); // 排在最后、不分块的（山）总是画
  }

  /** cull：cells.js 的 cullFor 算出来的函数，不给就整个星球都画。clear：给了颜色就只清左下角 w×h 这一块（画中画用），否则把整张画布清成透明。time：水面的波浪走到哪了 */
  function begin(w, h, { proj, rot, shift, off, light, tint = [1, 1, 1], clear = null, time = 0, wave = null, radius = 160, cull: seenBy = null }) {
    cull = seenBy;
    gl.viewport(0, 0, w, h);
    if (clear) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, w, h);
      gl.clearColor(clear[0], clear[1], clear[2], 1);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (clear) {
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
    }
    gl.uniformMatrix4fv(loc.uProj, false, proj);
    gl.uniformMatrix3fv(loc.uRot, false, rot);
    gl.uniform3f(loc.uShift, shift[0], shift[1], shift[2]);
    gl.uniform2f(loc.uOff, off[0], off[1]);
    gl.uniform3f(loc.uLight, light[0], light[1], light[2]);
    sun = [0, 3, 6].map((k) => rot[k] * light[0] + rot[k + 1] * light[1] + rot[k + 2] * light[2]); // 旋转矩阵的转置 × 光
    gl.uniform4f(loc.uSun, sun[0], sun[1], sun[2], 0);
    gl.uniform1f(loc.uTime, time);
    if (wave) gl.uniform4f(loc.uWave, wave.p[0], wave.p[1], wave.p[2], wave.front);
    else gl.uniform4f(loc.uWave, 0, 1, 0, -1);
    gl.uniform2f(loc.uSwell, wave ? wave.amp : 0, radius);
    gl.uniform1f(loc.uPop, (popNow = 0));
    gl.uniform3f(loc.uTint, tint[0], tint[1], tint[2]); // 整体染色：日食变暗、闪电发白
  }

  /** 半透明物体：开混合、不写深度 */
  function transparent(on) {
    if (on) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
    } else {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
  }

  /** 影子：把这些替身（shadows.js）压扁在地面上画一遍，用模板缓冲保证每个像素只变暗一次。list：[缓冲区, pop]。要在混合打开时调 */
  function shadows(list) {
    if (!gl.getContextAttributes()?.stencil) return;
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, 0, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.uniform4f(loc.uSun, sun[0], sun[1], sun[2], 1);
    for (const [b, pop] of list) draw(b, pop);
    gl.uniform4f(loc.uSun, sun[0], sun[1], sun[2], 0);
    gl.disable(gl.STENCIL_TEST);
  }

  return { gl, shadows, makeBuffer, upload, patch, restore, draw, begin, transparent };
}
