// 迷你 3D 工具箱：向量/四元数、网格构建器（用基础形体拼模型）、WebGL 渲染器。
// 不依赖任何第三方库。顶点格式：位置 3 + 法线 3 + 颜色 4 = 10 个 float。
// 法线为 (0,0,0) 的顶点不受光照影响（火焰、灯光、窗户用）。

export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ───── 向量（长度 3 的数组） ─────
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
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
  const l = Math.hypot(v[0], v[1], v[2]);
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
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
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
const ICO = [icoTris(0), icoTris(1), icoTris(2)];
/** 给星球本体用的高细分球：返回单位球上的三角形顶点数组 */
export const icoSphere = (detail) => icoTris(detail);

// ───── 网格构建器 ─────
// 当前变换是一个 3×4 仿射矩阵：列 X、Y、Z（m[0..8]）和平移 T（m[9..11]）。
// 约定模型局部坐标：x 右、y 上、z 前；大多数形体的原点在底面中心。
export class Mesh {
  constructor(capVerts = 4096) {
    this.data = new Float32Array(capVerts * 10);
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

  _ensure(extraVerts) {
    const need = (this.n + extraVerts) * 10;
    if (need > this.data.length) {
      const bigger = new Float32Array(Math.max(need, this.data.length * 2));
      bigger.set(this.data.subarray(0, this.n * 10));
      this.data = bigger;
    }
  }

  // 局部坐标 → 世界坐标
  _wx(x, y, z) { return this.m[9] + this.m[0] * x + this.m[3] * y + this.m[6] * z; }
  _wy(x, y, z) { return this.m[10] + this.m[1] * x + this.m[4] * y + this.m[7] * z; }
  _wz(x, y, z) { return this.m[11] + this.m[2] * x + this.m[5] * y + this.m[8] * z; }

  _vert(px, py, pz, nx, ny, nz, col) {
    const d = this.data;
    let o = this.n * 10;
    d[o++] = px; d[o++] = py; d[o++] = pz;
    d[o++] = nx; d[o++] = ny; d[o++] = nz;
    d[o++] = col[0]; d[o++] = col[1]; d[o++] = col[2]; d[o] = col[3];
    this.n++;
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
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const mx = (ax + bx + qx) / 3 - cx;
      const my = (ay + by + qy) / 3 - cy;
      const mz = (az + bz + qz) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    }
    this._vert(ax, ay, az, nx, ny, nz, col);
    this._vert(bx, by, bz, nx, ny, nz, col);
    this._vert(qx, qy, qz, nx, ny, nz, col);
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
      for (const [sx, sz] of Mesh._corners) {
        const x = sx * hw * k;
        const z = sz * hd * k;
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
    const c = [this._wx(0, h / 2, 0), this._wy(0, h / 2, 0), this._wz(0, h / 2, 0)];
    const tx = this._wx(0, h, 0);
    const ty = this._wy(0, h, 0);
    const tz = this._wz(0, h, 0);
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * TAU;
      const a1 = ((i + 1) / sides) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0x = this._wx(c0 * rb, 0, s0 * rb), b0y = this._wy(c0 * rb, 0, s0 * rb), b0z = this._wz(c0 * rb, 0, s0 * rb);
      const b1x = this._wx(c1 * rb, 0, s1 * rb), b1y = this._wy(c1 * rb, 0, s1 * rb), b1z = this._wz(c1 * rb, 0, s1 * rb);
      if (rt <= 0) {
        this._tri(b0x, b0y, b0z, b1x, b1y, b1z, tx, ty, tz, c[0], c[1], c[2], col, unlit);
      } else {
        const t0x = this._wx(c0 * rt, h, s0 * rt), t0y = this._wy(c0 * rt, h, s0 * rt), t0z = this._wz(c0 * rt, h, s0 * rt);
        const t1x = this._wx(c1 * rt, h, s1 * rt), t1y = this._wy(c1 * rt, h, s1 * rt), t1z = this._wz(c1 * rt, h, s1 * rt);
        this._tri(b0x, b0y, b0z, b1x, b1y, b1z, t1x, t1y, t1z, c[0], c[1], c[2], col, unlit);
        this._tri(b0x, b0y, b0z, t1x, t1y, t1z, t0x, t0y, t0z, c[0], c[1], c[2], col, unlit);
        this._tri(t0x, t0y, t0z, t1x, t1y, t1z, tx, ty, tz, c[0], c[1], c[2], col, unlit); // 顶盖
      }
    }
  }

  /** 贴地圆片（法线朝上），做田地、阴影、广场 */
  disc(r, sides, col, unlit = false) {
    this._ensure(sides * 3);
    const below = [this._wx(0, -1, 0), this._wy(0, -1, 0), this._wz(0, -1, 0)];
    const ox = this._wx(0, 0, 0), oy = this._wy(0, 0, 0), oz = this._wz(0, 0, 0);
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * TAU;
      const a1 = ((i + 1) / sides) * TAU;
      const x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r, x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
      this._tri(ox, oy, oz, this._wx(x0, 0, z0), this._wy(x0, 0, z0), this._wz(x0, 0, z0), this._wx(x1, 0, z1), this._wy(x1, 0, z1), this._wz(x1, 0, z1), below[0], below[1], below[2], col, unlit);
    }
  }

  /** 低多边形球，球心在原点。detail 0 = 20 面，1 = 80 面。法线取径向，看起来更圆。 */
  ball(r, col, detail = 0, unlit = false) {
    const src = ICO[detail];
    const count = src.length / 3;
    this._ensure(count);
    const cx = this._wx(0, 0, 0), cy = this._wy(0, 0, 0), cz = this._wz(0, 0, 0);
    for (let i = 0; i < count; i++) {
      const x = src[i * 3] * r, y = src[i * 3 + 1] * r, z = src[i * 3 + 2] * r;
      const px = this._wx(x, y, z), py = this._wy(x, y, z), pz = this._wz(x, y, z);
      let nx = 0, ny = 0, nz = 0;
      if (!unlit) {
        nx = px - cx; ny = py - cy; nz = pz - cz;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
      }
      this._vert(px, py, pz, nx, ny, nz, col);
    }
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
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    dx /= len; dy /= len; dz /= len;
    // 找两个和方向垂直的轴
    let ux, uy, uz;
    if (Math.abs(dz) < 0.9) { ux = dy; uy = -dx; uz = 0; } // d × (0,0,1)
    else { ux = 0; uy = dz; uz = -dy; } // d × (1,0,0)
    const ul = Math.hypot(ux, uy, uz);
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
}
Mesh._tmp = new Float64Array(24);
Mesh._corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

// ───── WebGL 渲染器 ─────
const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec4 aCol;
uniform mat4 uProj;
uniform mat3 uRot;
uniform vec3 uShift;
uniform vec2 uOff;
varying vec4 vCol;
varying vec3 vNor;
void main() {
  vec3 p = uRot * aPos;
  vNor = uRot * aNor;
  vCol = aCol;
  vec4 clip = uProj * vec4(p + uShift, 1.0);
  clip.xy += uOff * clip.w;
  gl_Position = clip;
}`;

const FRAG = `
precision mediump float;
uniform vec3 uLight;
uniform vec3 uTint;
varying vec4 vCol;
varying vec3 vNor;
void main() {
  float lit = 1.0;
  float nl = dot(vNor, vNor);
  if (nl > 0.01) {
    float d = dot(vNor * inversesqrt(nl), uLight);
    lit = 0.64 + 0.42 * smoothstep(-0.3, 0.8, d);
  }
  gl_FragColor = vec4(vCol.rgb * lit * uTint, vCol.a);
}`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const loc = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aNor: gl.getAttribLocation(prog, 'aNor'),
    aCol: gl.getAttribLocation(prog, 'aCol'),
    uProj: gl.getUniformLocation(prog, 'uProj'),
    uRot: gl.getUniformLocation(prog, 'uRot'),
    uShift: gl.getUniformLocation(prog, 'uShift'),
    uOff: gl.getUniformLocation(prog, 'uOff'),
    uLight: gl.getUniformLocation(prog, 'uLight'),
    uTint: gl.getUniformLocation(prog, 'uTint'),
  };
  gl.enableVertexAttribArray(loc.aPos);
  gl.enableVertexAttribArray(loc.aNor);
  gl.enableVertexAttribArray(loc.aCol);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  function makeBuffer() {
    return { buf: gl.createBuffer(), count: 0, cap: 0 };
  }

  /** 把网格数据传到显存。dynamic = 每帧都会变的网格 */
  function upload(b, mesh, dynamic = false) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    const bytes = mesh.n * 40;
    const view = mesh.data.subarray(0, mesh.n * 10);
    if (dynamic && bytes <= b.cap) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, view);
    } else {
      gl.bufferData(gl.ARRAY_BUFFER, view, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      b.cap = bytes;
    }
    b.count = mesh.n;
  }

  function draw(b) {
    if (!b.count) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(loc.aNor, 3, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(loc.aCol, 4, gl.FLOAT, false, 40, 24);
    gl.drawArrays(gl.TRIANGLES, 0, b.count);
  }

  function begin(w, h, { proj, rot, shift, off, light, tint = [1, 1, 1] }) {
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(loc.uProj, false, proj);
    gl.uniformMatrix3fv(loc.uRot, false, rot);
    gl.uniform3f(loc.uShift, shift[0], shift[1], shift[2]);
    gl.uniform2f(loc.uOff, off[0], off[1]);
    gl.uniform3f(loc.uLight, light[0], light[1], light[2]);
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

  return { gl, makeBuffer, upload, draw, begin, transparent };
}
