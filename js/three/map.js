/* 스토리 발판 길: 아래로 스크롤하면 카메라가 길을 따라 내려가요 (1-1 → 1-10 보스 → 트로피 → 챕터 2)
   발판을 고르면 동물이 그 자리로 뛰어가고, 밖의 날씨(맑음·비·눈)와 낮·밤이 그대로 보여요 */
import { T, G, Kit, VC, VCS, Burst, clay, damp, glow, jitter, lights, mesh, rnd, toScreen } from './core.js';
import { worldReady, geo, mapLand, fallMat, flow } from './world.js';
import { THEMES3D, tree, pine, palm, rock, bush, tuft, flower, mushroom, lantern, catStatue, parasol, campfire, arch, mix, sea } from './nature.js';
import { makeActor } from './actors.js';
import { Monster } from './monsters.js';
import { itemMesh } from './furniture.js';
import { STAGES } from '../data.js';

export const GAP = 3.3, PX = 60;
export const padPos = k => { const c = Math.floor(k / 10), i = k % 10; return new T.Vector3(i === 9 ? 0 : Math.sin(i * 1.2 + c) * 1.4, 0, c * 43 + i * GAP); };
export const TROPHY = c => new T.Vector3(0, 0, c * 43 + 9 * GAP + 4.1), CHEST = c => new T.Vector3(-padPos(c * 10 + 4).x * .9, 0, c * 43 + 4.5 * GAP), MAP_LEN = 43 + 9 * GAP + 5;

function land(c) {
  /* 새 세계 모델: 땅(물 포함) 한 덩어리 + 14m 띠로 나눈 소품 + 폭포. 아직 못 받았으면 아래의 예전 모양으로 그려요 */
  if (worldReady()) { const q = mapLand(c), a = new T.Mesh(q.ground, VC), out = [a]; a.receiveShadow = true; for (const g of q.props) { const m = new T.Mesh(g, VC); m.castShadow = m.receiveShadow = true; out.push(m); } if (q.falls) out.push(new T.Mesh(q.falls, fallMat())); return out; }
  const id = c ? 'beach' : 'forest', th = THEMES3D[id], r = rnd(11 + c), g = new Kit(), p = new Kit(), z0 = c * 43 - (c ? 3.6 : 9), z1 = c * 43 + (c ? 46 : 39.4), L = z1 - z0, mid = (z0 + z1) / 2;
  g.add(G.box(), th.grass[0], { p: [0, -.25, mid], s: [16, .5, L], top: mix(th.grass[0], th.grass[1], c ? .85 : .62) });
  for (let i = 0; i < 60; i++) g.add(G.cyl(1, 1, .02, 9), mix(th.grass[0], th.grass[1], .5 + r() * .5), { p: [(r() - .5) * 12, .005 + i * .0002, z0 + r() * L], s: [.4 + r() * .9, 1, .3 + r() * .7], top: mix(th.grass[0], th.grass[1], c ? .95 : .78) });
  /* 길 */
  for (let k = c * 10; k < c * 10 + 10; k++) { const a = padPos(k), b = k % 10 === 9 ? TROPHY(c) : padPos(k + 1); for (let j = 0; j < 7; j++) { const t = (j + .5) / 7, x = a.x + (b.x - a.x) * t + (r() - .5) * .16, z = a.z + (b.z - a.z) * t, q = c ? 0xd8ad75 : th.slab[Math.floor(r() * 4)]; g.add(jitter(G.cyl(1, 1.05, .1, 7), .2, r() * 50), q, { p: [x, .03, z], r: [0, r() * 6, 0], s: [.36 + r() * .09, 1, .25], flat: true, top: mix(q, 0xffffff, .22) }); } }
  const free = (x, z) => { const i = (z - c * 43) / GAP; if (i < -1 || i > 11.6) return Math.abs(x) > 1.3; const k = Math.max(0, Math.min(8, Math.floor(i))), a = padPos(c * 10 + k), b = padPos(c * 10 + Math.min(9, k + 1)), u = Math.max(0, Math.min(1, i - k)); return Math.abs(x - (a.x + (b.x - a.x) * u)) > 1.05; };
  for (let z = z0 + 1; z < z1 - 1; z += 1.55) for (const s of [-1, 1]) {
    const x = s * (2.5 + r() * 2.6), w = r(); if (c ? w < .5 : w < .78) (c ? palm : r() > .3 ? tree : pine)(p, x, z + r(), c ? .62 + r() * .25 : .6 + r() * .3, th, r); else rock(p, x, z, .4 + r() * .6, th, r);
    const x2 = s * (1.4 + r() * 1.6); if (free(x2, z)) { const q = r(); if (q < .3) bush(p, x2, z, .26 + r() * .14, th, r); else if (q < .5) mushroom(p, x2, z, 1 + r() * .7, r); else if (q < .62) rock(p, x2, z, .24 + r() * .2, th, r); }
    for (let i = 0; i < 4; i++) { const a = (r() - .5) * 7, b = z + r() * 1.5; if (free(a, b)) (r() > .5 && !c ? flower(p, a, b, .9 + r() * .4, r) : tuft(p, a, b, .6 + r() * .5, c ? { grass: [0x5f9a4a, 0xb9dc6a] } : th, r)); }
  }
  if (!c) { // 시냇물과 다리
    const z = 2 * GAP + GAP / 2; g.add(G.box(), 0x2f9fd0, { p: [0, .012, z], s: [16, .03, 1.15], top: 0x6fd3f2 }); for (let i = 0; i < 12; i++) g.add(G.cap(.02, .3 + r() * .3, 4), 0xffffff, { p: [(r() - .5) * 10, .035, z + (r() - .5) * .8], r: [0, 0, Math.PI / 2], s: [1, 1, .6] }); const a = padPos(2), b = padPos(3), x = (a.x + b.x) / 2, ry = Math.atan2(b.x - a.x, GAP); p.push([x, 0, z], ry); for (let i = 0; i < 9; i++) p.add(G.rbox(1.1, .09, .19, .03), i % 2 ? 0xb98552 : 0xa8764c, { p: [0, .14 + Math.sin((i + .5) / 9 * 3.14) * .16, -.9 + i * .225] }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.add(G.cyl(.045, .05, .5, 6), 0x7a5236, { p: [s * .54, .36 + (i === 1 ? .14 : 0), -.85 + i * .85] }); p.add(G.cap(.03, 1.6, 6), 0x8a5f3f, { p: [s * .54, .6, 0], r: [Math.PI / 2, 0, 0] }); } p.pop();
    catStatue(p, -1.9, 9 * GAP - 1.4, .62, th, 1); catStatue(p, 1.9, 9 * GAP - 1.4, .62, th, -1); lantern(p, -1.9, 1.6, .62, 0, 1); lantern(p, 1.95, 17, .62, 0, -1);
  } else { parasol(p, -2.1, 43 + 4, .62, 0xff6b5a); parasol(p, 2.2, 43 + 15, .62, 0x35b58a); campfire(p, 1.9, 43 + 9, .9); campfire(p, -1.7, 43 + 24, .9); }
  p.push([0, 0, TROPHY(c).z + .9], 0, .62); arch(p, th, 0, 2.3, 3, 'wood'); p.pop();
  return [g.mesh(VC, false, true), p.mesh(VC, true, true)];
}

export class MapScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(32, .5, 2, 90); this.scene.background = new T.Color(0x9bd456); this.scene.fog = new T.Fog(0xcdeedd, 26, 50); this.L = lights(this.scene, { sunI: 2.7, hemiI: 1.6, sky: 0xdff2ff, ground: 0x8aa85a, pos: [4, 11, 3], area: 8 }); this.z = 0; this.zT = 0; this.burst = new Burst(this.scene, 40); this.pads = []; this.ready = false; this.at = 0; this.path = []; this.ry = .15;
    /* 비·눈: 카메라 앞에 붙어서 떨어져요 */
    this.scene.add(this.camera); this.fall = new T.InstancedMesh(G.plane(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false, fog: false }), 90); this.fall.frustumCulled = false; this.fall.visible = false; this.fall.renderOrder = 5; this.camera.add(this.fall); this.fp = Array.from({ length: 90 }, () => [Math.random() * 2 - 1, Math.random(), Math.random(), .7 + Math.random() * .6]); this.o3 = new T.Object3D();
    /* 밤: 등불 빛 · 반딧불 */
    this.lamps = [[-1.9, 1.6], [1.95, 17], [1.9, 52], [-1.7, 67]].map(([x, z]) => { const l = new T.PointLight(0xffc878, 0, 9, 1.4); l.position.set(x, 1.5, z); const g = glow(0xffd58a, 2.6, 0); g.position.set(x, 1.3, z); this.scene.add(l, g); return { l, g }; });
    this.flies = Array.from({ length: 16 }, (_, i) => { const g = glow(0xe8ff9a, .34, 0); g.userData = { x: (Math.random() * 2 - 1) * 3.4, z: Math.random(), p: Math.random() * 6 + i }; this.scene.add(g); return g; });
  }
  /* 날씨와 낮·밤에 맞춰 하늘빛 · 안개 · 햇빛을 바꿔요 */
  sky(weather = 'clear', night = false) {
    const k = night ? 'n' : weather === 'clear' ? 'd' : weather === 'rain' ? 'r' : 's';
    const q = { d: [0x9bd456, 0xcdeedd, 26, 50, 0xfff1d6, 2.7, 0xdff2ff, 0x8aa85a, 1.6], r: [0x7fa468, 0xa9bcc2, 18, 40, 0xdce6ee, 1.35, 0xc3d2dc, 0x6f8a5a, 1.45], s: [0xb4cfa6, 0xe4edf2, 17, 38, 0xf2f6ff, 1.7, 0xeef4ff, 0x9ab08a, 1.75], n: [0x16233f, 0x1c2c52, 16, 40, 0x93a8ff, 1.15, 0x5a6cc4, 0x1d2a44, 1.05] }[k];
    this.scene.background.set(q[0]); this.scene.fog.color.set(q[1]); this.scene.fog.near = q[2]; this.scene.fog.far = q[3]; this.L.d.color.set(q[4]); this.L.d.intensity = q[5] * (night && weather !== 'clear' ? .85 : 1); this.L.h.color.set(q[6]); this.L.h.groundColor.set(q[7]); this.L.h.intensity = q[8];
    this.weather = weather; this.night = night; this.fall.visible = weather !== 'clear'; this.fall.material.opacity = weather === 'rain' ? .5 : .9;
    this.lamps.forEach(({ l, g }) => { l.intensity = night ? 16 : 0; g.material.opacity = night ? .55 : 0; }); this.flies.forEach(g => { g.visible = night && weather === 'clear'; });
  }
  /* 고른 발판까지 길을 따라 뛰어가요 */
  walkTo(k) {
    if (!this.actor || k === this.at) return; const s = k > this.at ? 1 : -1, path = []; for (let i = this.at + s; i !== k + s; i += s) path.push(padPos(i));
    this.path = path; this.spd = Math.max(6.5, path.length * GAP / 1.25); this.at = k; this.actor.play('run', { speed: 1.25 });
  }
  build() {
    if (this.ready) return; this.ready = true; for (const c of [0, 1]) this.scene.add(...land(c));
    const rimG = worldReady() && geo('padrim'), tone = c => { const m = VCS.clone(); m.color.set(c); return m; };   // 발판 테두리: 돌 고리 (잠긴 발판은 조금 어둡게)
    this.mt = { done: clay(0xff9a4c), now: new T.MeshStandardMaterial({ color: 0x3f9bff, emissive: 0x1f6fe0, emissiveIntensity: .5, roughness: .6 }), lock: clay(0xa9aaa6), boss: clay(0xe2533f), rim: rimG ? tone(0xffffff) : clay(0xfff4e2), rimL: rimG ? tone(0xb4b4ae) : clay(0xd2d2cc) };
    STAGES.forEach(s => { const g = new T.Group(), b = s.boss ? 1.35 : 1, top = mesh(G.cyl(.5 * b, .56 * b, .2, 30), this.mt.lock, { p: [0, .17, 0], recv: true }), rim = rimG ? mesh(rimG, this.mt.rim, { s: b, recv: true }) : mesh(G.cyl(.62 * b, .68 * b, .12, 30), this.mt.rim, { p: [0, .06, 0], recv: true }); g.add(top, rim); g.position.copy(padPos(s.k)); this.scene.add(g); this.pads.push({ g, top, rim, s }); });
    this.kings = [0, 1].map(c => { const m = new Monster('blanketKing', .62); m.root.position.copy(padPos(c * 10 + 9)); m.root.position.z -= 1.5; this.scene.add(m.root); return m; });
    this.mons = [['slime', 1], ['pillow', 5], ['slime', 7], ['frog', 11], ['snack', 14], ['frog', 17]].map(([k, i]) => { const m = new Monster(k, .62), p = padPos(i); m.root.position.set(-Math.sign(p.x || 1) * 1.25, 0, p.z + .4); m.root.rotation.y = Math.sign(p.x || 1) * .6; this.scene.add(m.root); return m; });
    this.tr = [0, 1].map(c => { const m = itemMesh('trophy'); m.scale.setScalar(1.9); m.position.copy(TROPHY(c)); this.scene.add(m); return m; });
    this.chests = [0, 1].map(c => { const k = new Kit(), g = new T.Group(), w = worldReady() && geo('chest'); if (w) { const m = new T.Mesh(w, VC); m.castShadow = true; g.add(m); g.position.copy(CHEST(c)); this.scene.add(g); return g; } k.add(G.rbox(.62, .3, .42, .05), 0x9a5a30, { p: [0, .16, 0] }).add(G.cyl(.21, .21, .62, 16), 0xb9703c, { p: [0, .31, 0], r: [0, 0, Math.PI / 2] }); for (const x of [-.2, .2]) k.add(G.rbox(.07, .32, .45, .02), 0xffc93d, { p: [x, .17, 0] }).add(G.cyl(.222, .222, .07, 16), 0xffc93d, { p: [x, .31, 0], r: [0, 0, Math.PI / 2] }); k.add(G.rbox(.12, .14, .05, .02), 0xffe07a, { p: [0, .29, .22] }); g.add(k.mesh(VC)); g.position.copy(CHEST(c)); this.scene.add(g); return g; });
    this.halo = glow(0x8fd0ff, 2.6, .55); this.scene.add(this.halo);
  }
  /* o: {stars:{}, now:번호, at:서 있을 발판, chest:[열림여부], animal, skin, body, weather, night} */
  enter(o) {
    this.build(); this.o = o; this.pads.forEach(p => { const st = o.stars[p.s.id] || 0, now = p.s.k === o.now; p.top.material = now ? this.mt.now : st ? this.mt.done : p.s.boss ? this.mt.boss : this.mt.lock; p.rim.material = now || st || p.s.boss ? this.mt.rim : this.mt.rimL; });
    this.kings.forEach((m, c) => { m.root.visible = !o.stars[`${c + 1}-10`]; }); if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.actor.root.scale.multiplyScalar(.92); this.at = o.at ?? o.now; this.path = []; this.ry = .15; const p = padPos(this.at), n = padPos(o.now); this.actor.root.position.set(p.x, .27, p.z); this.actor.root.rotation.y = .15; this.actor.play('wave'); this.scene.add(this.actor.root); this.halo.position.set(n.x, .5, n.z - .2); this.sky(o.weather, !!o.night);
  }
  scrollTo(z, snap) { this.zT = z; if (snap) this.z = z; }
  screen(v) { return toScreen(v, this.camera); }
  /* 비 · 눈 · 밤 등불 · 반딧불이 (중간 공간에서도 써요) */
  air(dt, t, z) {
    if (this.fall.visible) { const rain = this.weather === 'rain'; this.fp.forEach((q, i) => { q[1] -= dt * (rain ? 1.5 : .2) * q[3]; if (q[1] < 0) { q[1] = 1; q[0] = Math.random() * 2 - 1; } this.o3.position.set(q[0] * 5 + (rain ? (1 - q[1]) * .6 : Math.sin(t * 1.3 + i) * .18), (q[1] - .5) * 9, -9 - q[2] * 6); this.o3.rotation.z = rain ? .07 : 0; this.o3.scale.set(rain ? .016 : .075, rain ? .5 : .075, 1); this.o3.updateMatrix(); this.fall.setMatrixAt(i, this.o3.matrix); }); this.fall.instanceMatrix.needsUpdate = true; }
    if (this.night) { this.lamps.forEach(({ l }, i) => { l.intensity = 16 + Math.sin(t * 7 + i * 2) * 2.5; }); this.flies.forEach(g => { const u = g.userData; g.position.set(u.x + Math.sin(t * .6 + u.p) * .8, .7 + Math.sin(t * .9 + u.p * 2) * .35, z - 7 + u.z * 13 + Math.cos(t * .5 + u.p) * .6); g.material.opacity = g.visible ? .35 + Math.sin(t * 2.4 + u.p * 3) * .35 : 0; }); }
  }
  update(dt, t) {
    this.z = damp(this.z, this.zT, 14, dt); const z = this.z, c = this.camera; c.position.set(Math.sin(t * .25) * .08, 17.8, z + 12.6); c.lookAt(0, 0, z - .5); this.L.d.position.set(4, 11, z + 3); this.L.d.target.position.set(0, 0, z - 1);
    if (this.actor) {
      const A = this.actor, p = A.root.position;
      if (this.path.length) { const q = this.path[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), st = this.spd * dt; if (d > .001) this.ry = Math.atan2(dx, dz); if (d <= st) { p.x = q.x; p.z = q.z; this.path.shift(); if (!this.path.length) { this.ry = .15; A.play('happy', { once: true, dur: .9, then: () => A.play('wave') }); this.burst.emit(p.clone().setY(.5), { n: 12, colors: [0xffffff, 0xffe58a, 0x9fd0ff], speed: 2.2, up: 2.4, size: .1, life: .6 }); } } else { p.x += dx / d * st; p.z += dz / d * st; } }
      else if (Math.random() < dt * .1 && (A.name === 'wave' || A.name === 'idle')) A.play(A.name === 'wave' ? 'idle' : 'wave');
      const w = (this.ry - A.root.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI; A.root.rotation.y += w * Math.min(1, dt * 12); A.update(dt);
    }
    this.air(dt, t, z); flow(dt);
    [...this.mons, ...this.kings].forEach(m => { m.root.visible && Math.abs(m.root.position.z - z) < 12 && m.update(dt); }); this.chests.forEach((g, i) => { g.rotation.y = .3 + Math.sin(t * 2 + i) * .06; g.scale.setScalar(this.o && this.o.chest[i] === 'ready' ? 1 + Math.abs(Math.sin(t * 3)) * .12 : 1); }); this.tr.forEach(m => { m.rotation.y = t * .6; });
    this.halo.material.opacity = .4 + Math.sin(t * 3) * .18; this.pads.forEach(p => { if (p.s.k === (this.o && this.o.now)) p.g.position.y = Math.abs(Math.sin(t * 2.2)) * .05; else p.g.position.y = 0; }); if (this.actor) this.actor.root.position.y = .27 + (this.path.length ? Math.abs(Math.sin(t * 13)) * .16 : this.at === (this.o && this.o.now) ? Math.abs(Math.sin(t * 2.2)) * .05 : 0); this.burst.update(dt);
  }
}
