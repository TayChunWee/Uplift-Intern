// "地面镜头"：居民认定一件礼物时，舞台底部那张卡片的左半边近看那件东西和围着它的人（右半边是他们说的话）。
// 画法：用同一个 WebGL 画布，在左下角开一块小视口把近景画一遍，马上拷进外框里的 2D 画布，
// 然后照常清空整张画布画主场景。这样不用第二个 WebGL 上下文，外框的圆角和淡出交给 CSS 就行。
// 只是画面：不抢主镜头、不改规则。卡片什么时候收由 app.js 管（closeCard）。
import { C, TAU, cross, dot, norm, anyPerp, tangentToward, perspective, Mesh } from './glkit.js';
import { cullFor } from './cells.js';
import { PLANET_R, FOOTPRINT } from './sim.js';
import { drawFauna } from './fauna.js';
import { buildingFx, buildBuilding, SMOKE_AT, buildSmoke, lookFor, drawResident } from './models.js';
import { uiScale } from '../uiscale.js';

const R = PLANET_R;
const U = 1 / PLANET_R;
const FOV = (34 * Math.PI) / 180;
const DIST = 20; // 镜头到礼物的距离
const ELEV = (38 * Math.PI) / 180; // 俯视角
const NEAR = Math.cos(13 * U); // 这个范围内的居民和动物要单独按近景精度画
const SKY = [0.58, 0.72, 0.9]; // 贴着地面看，天是亮的
const SHADOW = C('#1a1440', 0.2);
// 挑机位时估计遮挡用的高度（没列的按占地大小算）
const PROP_HEIGHT = { weapon: 10, toy: 9, tool: 8, relic: 6, camp: 4 }; // 村里的摆设（culture.js）
const HEIGHT = { tower: 24, townhouse: 14, radiotower: 18, rocket: 10, clocktower: 16, castle: 13, factory: 12, windmill: 12, ziggurat: 10, temple: 10, observatory: 8 };

/** host：装它的那张卡片（app.js 的 #quote） */
export function createPip(host) {
  if (!host) return null;
  const el = document.createElement('div');
  el.className = 'groundcam'; // 不叫 pip：能量点已经用了这个类名
  el.hidden = true;
  el.innerHTML = '<canvas class="groundcam-view" aria-hidden="true"></canvas>';
  host.prepend(el);
  const view = el.querySelector('canvas');
  const ctx = view.getContext('2d');
  const dyn = new Mesh(40000);
  const alpha = new Mesh(2000);
  let art = null;
  let cam = null; // { rot, pos, shift }
  let camFor = null; // 机位是按文物的哪个位置算的（换时代时它可能被建筑挤开）
  let tick = 0;
  let fresh = false; // 刚开或刚换目标：下一帧一定要画

  function close() {
    art = null;
    el.hidden = true;
  }

  /** 机位：绕着礼物转一圈挑一个不被房子和树挡住、又尽量从村子中心这一侧看过去的方向 */
  function aim(a) {
    const toCenter = tangentToward(a.p, a.village.c);
    const side = cross(a.p, toCenter);
    const flat = Math.cos(ELEV) * DIST;
    let best = toCenter;
    let bestScore = -Infinity;
    for (let i = 0; i < 16; i++) {
      const g = (i / 16) * TAU;
      const d = [0, 1, 2].map((k) => toCenter[k] * Math.cos(g) + side[k] * Math.sin(g));
      let score = Math.cos(g); // 物品的正面朝着村子中心
      const block = (p, radius, height) => {
        const along = dot(p, d) * R;
        const off = [0, 1, 2].map((k) => p[k] - a.p[k] * dot(p, a.p) - d[k] * dot(p, d));
        const across = Math.hypot(off[0], off[1], off[2]) * R;
        if (dot(p, a.p) < 0.9 || along < 1 || along > flat + radius || across > radius) return;
        // 视线在这个距离上有多高；东西比视线高才挡得住
        if (height > Math.min(along, flat) * Math.tan(ELEV) - 1) score -= 3;
      };
      for (const plot of a.village.plots) {
        if (!plot.type || plot.type === 'field') continue;
        const f = FOOTPRINT[plot.type] ?? 4;
        block(plot.p, f, HEIGHT[plot.type] ?? f * 1.6);
      }
      for (const prop of a.village.props ?? []) if (prop.where !== 'roof') block(prop.p, 2, PROP_HEIGHT[prop.kind]);
      for (const deco of a.village.deco) if (!deco.gone) block(deco.p, 2.4 * deco.s, deco.kind === 'rock' ? 2 : 6 * deco.s);
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    const target = [0, 1, 2].map((k) => a.p[k] * (R + 1.6));
    const pos = [0, 1, 2].map((k) => target[k] + (a.p[k] * Math.sin(ELEV) + best[k] * Math.cos(ELEV)) * DIST);
    const z = norm([pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]]);
    const x = norm(cross(a.p, z));
    const y = cross(z, x);
    cam = {
      pos,
      rot: new Float32Array([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]),
      shift: [-dot(x, pos), -dot(y, pos), -dot(z, pos)],
    };
    camFor = a.p;
  }

  function open(a) {
    art = a;
    fresh = true;
    camFor = null;
    el.hidden = false;
  }

  /** 每帧：那件东西已经不在地上了就收掉 */
  function update(world) {
    if (art && !world.artifacts.includes(art)) close();
  }

  /** 近处会动的东西：居民、动物、建筑的火焰和风车。主场景那份是按远景精度和主镜头裁剪的，不能直接用 */
  function build(world, time) {
    dyn.reset();
    alpha.reset();
    const near = (p) => dot(p, art.p) > NEAR;
    for (const plot of world.plots) {
      if (!plot.type || dot(plot.p, art.p) < Math.cos(34 * U)) continue;
      const frame = (mesh, scale) => {
        const p = plot.p;
        mesh.setFrame(cross(p, plot.fwd), p, plot.fwd, [p[0] * R, p[1] * R, p[2] * R], scale);
      };
      if (plot.pop < 1) {
        frame(dyn, Math.max(0.01, plot.pop));
        buildBuilding(dyn, plot.type, plot.v, world.era);
        continue;
      }
      frame(dyn, 1);
      buildingFx(dyn, plot.type, time);
      const smoke = SMOKE_AT[plot.type];
      if (smoke) {
        frame(alpha, 1);
        alpha.translate(smoke[0], smoke[1], smoke[2]);
        buildSmoke(alpha, time, plot.v);
      }
    }
    const folk = world.residents
      .filter((r) => r.pose && near(r.p))
      .sort((a, b) => dot(b.p, art.p) - dot(a.p, art.p))
      .slice(0, 18);
    for (const r of folk) {
      const T = [r.p[0] * R, r.p[1] * R, r.p[2] * R];
      const size = r.size * (r.shape?.size ?? 1);
      dyn.setFrame(cross(r.p, r.h), r.p, r.h, T, size);
      drawResident(dyn, r, lookFor(r, world.era), 2);
      alpha.setFrame(cross(r.p, r.h), r.p, r.h, [T[0] * 1.0006, T[1] * 1.0006, T[2] * 1.0006], size);
      alpha.disc(1.2 * (r.shape?.wide ?? 1), 10, SHADOW, true);
    }
    drawFauna(dyn, alpha, world, { facing: near, inView: near, time, lod: 2 });
    if (art.interp === 'relic') {
      const p = art.p;
      const h = R + 2.2;
      alpha.setFrame(cross(p, anyPerp(p)), p, anyPerp(p), [p[0] * h, p[1] * h, p[2] * h], 1);
      alpha.ball(3.6 + Math.sin(time * 2) * 0.3, C('#ffd166', 0.16), 1, true);
    }
  }

  /**
   * 主场景开画之前调用。隔一帧画一次（小窗口 30 帧足够了），外框里的画布会留着上一次的内容。
   * glCanvas：WebGL 画布；buffers：主场景的缓冲区，另外用到 pipDyn、pipAlpha
   */
  function render({ renderer, glCanvas, buffers, world, time, waves, tint, light, dpr, culled }) {
    if (!art) return;
    tick++;
    if (!fresh && tick % 2) return;
    // 主页面开着时整个游戏区是隐藏的
    if (getComputedStyle(el).visibility === 'hidden') return;
    const sharp = dpr * uiScale(); // 界面放大几倍，这个小窗口就多画几倍的点，不然会糊
    const w = Math.min(glCanvas.width, Math.round(view.clientWidth * sharp));
    const h = Math.min(glCanvas.height, Math.round(view.clientHeight * sharp));
    if (w < 2 || h < 2) return;
    if (view.width !== w || view.height !== h) {
      view.width = w;
      view.height = h;
    }
    fresh = false;
    if (camFor !== art.p) aim(art);
    build(world, time);
    renderer.upload(buffers.pipDyn, dyn, true);
    renderer.upload(buffers.pipAlpha, alpha, true);
    const lens = { proj: perspective(FOV, w / h, 1, 400), rot: cam.rot, shift: cam.shift, off: [0, 0] };
    renderer.begin(w, h, { ...lens, cull: culled ? cullFor(lens) : null, light, tint, clear: SKY, time: waves, radius: R });
    for (const b of [buffers.planet, buffers.flora, buffers.floraNear]) renderer.draw(b);
    renderer.transparent(true);
    renderer.draw(buffers.shade);
    renderer.draw(buffers.ground);
    renderer.shadows([[buffers.castDeco, 0], [buffers.castFixed, 0], [buffers.castArt, 0]]);
    renderer.transparent(false);
    for (const b of [buffers.deco, buffers.fixed, buffers.art, buffers.pipDyn]) renderer.draw(b);
    renderer.transparent(true);
    renderer.draw(buffers.pipAlpha);
    renderer.transparent(false);
    ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
  }

  return {
    open,
    close,
    update,
    render,
    /** 卡片现在占着屏幕上哪一块（没亮着是 null）：村名牌和弹出标签要让开 */
    rect: () => (host.classList.contains('on') ? host.getBoundingClientRect() : null),
    debug: () => ({ art, cam, verts: dyn.n }),
  };
}
