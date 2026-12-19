/* 집 문을 나서면 나오는 운동 광장. 홈 방처럼 카메라 각도는 그대로 두고 동물을 따라다녀요.
   바닥을 누르면 그리로 걸어가고, 입구(건물 · 이름표)를 누르면 걸어가서 그 탭으로 들어가요.
   섬의 모양은 Blender로 만든 assets/hub.glb, 놓인 자리는 같은 스크립트가 만든 hubmap.js에서 와요 */
import { T, G, CURVE, canvasTex, clamp, cloud, curved, damp, glow, ringTex, skyDome } from './core.js';
import { mix } from './nature.js';
import { makeActor } from './actors.js';
import { MapScene } from './map.js';
import { THEME } from '../data.js';
import { HUB } from './hubmap.js';
import { height, route, snap } from './hubway.js';

const PI = Math.PI, C = HUB.cam, W = HUB.water, TAN = Math.tan(C.fov * PI / 360), AREA = { x: 14.2, z0: -13.2, z1: 13.4 };
export const SPOT = Object.fromEntries(Object.entries(HUB.spots).map(([k, p]) => [k, new T.Vector3(...p)]));
const COL = { story: 0x5fa8e0, challenge: 0xd96a48, mini: 0xf28f7c, home: 0x55b98c };
/* 이름표가 떠 있는 자리 · 눌렀을 때 그 건물로 치는 상자 [x0, x1, y0, y1, z0, z1] */
const TAG = { story: [0, 3.75, -14.2], challenge: [-13, 3.35, -4.8], mini: [13, 3.0, -3.4], home: [-6.9, 4.15, 11.2] };
const HIT = [['home', -9.2, -4.6, 0, 4.2, 10.2, 11.7], ['challenge', -16.6, -9.4, 0, 2.9, -8, -3.7], ['mini', 10.4, 15.6, 0, 4.5, -5.5, -3.4], ['mini', 13.6, 17.4, .4, 4.8, -9.3, -9.3], ['story', -2.1, 2.1, 2.1, 5.8, -14.5, -14.5]];
const CAST = new Set(['conifer', 'tree', 'fruit', 'blossom', 'palm', 'bush', 'bushp', 'bushw', 'lamp', 'bench', 'fence', 'barrel', 'cart', 'sign', 'easel', 'mailbox', 'statue', 'log', 'rock', 'shroom']);
const M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), B = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);

/* 섬 모델 파일. 앱을 켠 뒤 뒤에서 미리 받고, 못 받으면 다음에 광장에 올 때 다시 받아요 */
let src = null;
export const loadHub = () => src || (src = new T.GLTFLoader().loadAsync('assets/hub.glb?v=2').then(g => { const m = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) m[o.userData.name || o.name] = { geo: o.geometry, mat: o.matrixWorld.clone() }; }); return m; }, e => { src = null; throw e; }));

/* ---------- 물 ---------- */
const wrap = (x, w, h, f) => { for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) { x.save(); x.translate(a, b); f(); x.restore(); } };
const tile = t => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; }, rand = (a, b) => a + Math.random() * (b - a);
const waterTex = () => tile(canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#46b4cd'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const a = rand(0, w), b = rand(0, h), r = rand(26, 52); wrap(x, w, h, () => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(120,220,228,.55)'); g.addColorStop(1, 'rgba(120,220,228,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); }
  x.lineCap = 'round'; for (let i = 0; i < 15; i++) { const a = rand(0, w), b = rand(0, h), l = rand(14, 34), k = rand(-5, 5); x.strokeStyle = `rgba(255,255,255,${rand(.35, .75)})`; x.lineWidth = rand(2.5, 4.5); wrap(x, w, h, () => { x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b + k * 2, a + l, b + k * .4); x.stroke(); }); }
}));
const fallTex = () => tile(canvasTex(128, 256, (x, w, h) => {
  x.fillStyle = '#9edcea'; x.fillRect(0, 0, w, h); x.lineCap = 'round';
  for (let i = 0; i < 34; i++) { const a = rand(0, w), b = rand(0, h), l = rand(26, 90); x.strokeStyle = i % 3 ? `rgba(255,255,255,${rand(.4, .95)})` : 'rgba(84,180,208,.55)'; x.lineWidth = rand(3, 9); wrap(x, w, h, () => { x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + l); x.stroke(); }); }
}));
const foamTex = () => tile(canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#fff'; x.globalAlpha = .85; for (let i = 0; i < 16; i++) wrap(x, w, h * 9, () => { x.beginPath(); x.ellipse(i * 16 + 8, 16 + Math.sin(i * 2.4) * 5, 13, 11 + Math.sin(i * 1.7) * 3, 0, 0, 7); x.fill(); }); x.globalAlpha = .4; for (let i = 0; i < 8; i++) wrap(x, w, h * 9, () => { x.beginPath(); x.ellipse(i * 32 + 12, 44 + Math.sin(i * 1.9) * 6, 12, 4, 0, 0, 7); x.fill(); }); }));
/* 폭포 한 줄기: 절벽 위 물길에서 둥글게 꺾여 떨어져요 */
function fallGeo(x, z, w, y) {
  const back = y > 2 ? 2.1 : 2.8, P = [[z - back, y], [z - .3, y], [z - .08, y - .03], [z + .07, y - .2], [z + .14, y - .7], [z + .17, (y + W) / 2], [z + .2, W - .05]], pos = [], uv = [], idx = []; let l = 0;
  P.forEach(([c, d], i) => { if (i) l += Math.hypot(c - P[i - 1][0], d - P[i - 1][1]); const v = w / 2 * (i > 3 ? 1.06 : 1); pos.push(x - v, d, c, x + v, d, c); uv.push(0, -l / 1.7, w / 1.1, -l / 1.7); if (i) { const a = i * 2; idx.push(a - 2, a, a - 1, a - 1, a, a + 1); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* 하늘빛: [위, 지평선, 아래, 안개색, 안개 시작, 안개 끝] · 카메라가 내려다봐서 화면 위쪽에 보이는 건 지평선 바로 아래예요 */
const SKY = { d: [0x5cb9ee, 0x8fd3f6, 0xe6f8f4, 0xd8f1ec, 24, 72], r: [0x7f95a5, 0x9fb2bd, 0xc6d3d6, 0xb9c9cc, 19, 54], s: [0xb5cbdd, 0xd2e0ea, 0xf2f7fa, 0xe9f1f5, 18, 50], n: [0x0d1836, 0x1b2a58, 0x33508a, 0x24386a, 20, 58] };

export class HubScene extends MapScene {
  constructor() {
    super(); const c = this.camera; c.fov = C.fov; c.near = .5; c.far = 220; c.updateProjectionMatrix(); this.state = 'wait'; this.pos = new T.Vector3(HUB.start[0], 0, HUB.start[1]); this.f = this.pos.clone(); this.look = { x: 0, z: 0 }; this.lookT = 0; this.path = []; this.v = 4.6; this.ry = 0; this.pt = null; this.ray = new T.Raycaster(); this.inst = []; this.seen = null;
    this.scene.add(this.dome = skyDome(0x5cb9ee, 0x8fd3f6, 0xe6f8f4)); this.lamps.forEach(({ l, g }) => { g.visible = false; l.distance = 7.5; l.userData = { i: -1, k: 0 }; });
    const s = this.L.d.shadow; s.mapSize.set(1536, 1536); Object.assign(s.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 46 }); s.camera.updateProjectionMatrix(); this.sun = new T.Vector3(5, 10, 4.5).normalize();
    this.mat = curved(new T.MeshLambertMaterial({ vertexColors: true })); this.glass = curved(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc46a, emissiveIntensity: 0 }));
    /* 모델이 오기 전에도 걸어 다닐 수 있게 바닥을 먼저 깔아 둬요 */
    this.tmp = new T.Mesh(new T.PlaneGeometry(60, 60, 1, 40).rotateX(-PI / 2), curved(new T.MeshLambertMaterial({ color: 0x79c552 }))); this.tmp.position.z = -6; this.tmp.receiveShadow = true; this.scene.add(this.tmp);
    const flat = (col, size, op) => { const m = new T.Mesh(G.plane(), curved(new T.MeshBasicMaterial({ map: ringTex(), color: col, transparent: true, opacity: op, depthWrite: false }))); m.rotation.x = -PI / 2; m.scale.setScalar(size); m.renderOrder = 2; this.scene.add(m); return m; };
    this.rings = Object.entries(SPOT).map(([id, p]) => { const m = flat(COL[id], 2, .8); m.position.set(p.x, p.y + .12, p.z); return m; }); this.ring = flat(0xffffff, 1, 0); this.ringT = 0;
  }
  build() {
    if (this.state === 'ok' || this.busy) return; this.busy = true; this.state = 'wait';
    loadHub().then(m => { this.fill(m); this.state = 'ok'; }, e => { console.warn('광장 모델', e); this.state = 'fail'; }).finally(() => { this.busy = false; });
  }
  /* 모델을 자리에 놓아요. 나무 · 꽃처럼 여러 번 나오는 것은 한 번에 그려요 */
  fill(m) {
    const S = this.scene, put = (n, at = [0, 0, 0], mat = this.mat, cast = true) => { const q = m[n], o = new T.Mesh(q.geo, mat); o.matrixAutoUpdate = false; o.matrix.makeRotationY(at[3] || 0).setPosition(at[0], at[1], at[2]).multiply(q.mat); o.castShadow = cast; o.receiveShadow = true; q.geo.computeBoundingSphere(); q.geo.boundingSphere.radius *= 1.35; S.add(o); return o; };   // 먼 땅이 아래로 휘는 만큼 보이는 범위를 넉넉하게
    for (const n in m) if (/^(grass|cliff|path)_/.test(n)) put(n, undefined, this.mat, n[0] === 'c'); for (const n in HUB.big) if (m[n]) put(n, HUB.big[n]);
    const add = (n, L, mat) => { const q = m[n], im = new T.InstancedMesh(q.geo, mat, L.length), all = new Float32Array(L.length * 16); q.geo.computeBoundingSphere(); const b = q.geo.boundingSphere, r = (A.copy(b.center).applyMatrix4(q.mat).length() + b.radius * q.mat.getMaxScaleOnAxis()); L.forEach((p, i) => M.compose(A.set(p[0], p[1], p[2]), Q.setFromEuler(E.set(0, p[3], 0)), B.setScalar(p[4])).multiply(q.mat).toArray(all, i * 16)); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = CAST.has(n); im.receiveShadow = true; S.add(im); this.inst.push({ im, all, L, r }); };
    for (const n in HUB.put) if (m[n]) add(n, HUB.put[n], this.mat); add('lampg', HUB.put.lamp, this.glass);
    /* 우리 집: 벽 · 지붕 · 문 색은 지금 쓰는 방 테마를 따라가요 */
    this.house = {}; for (const k of ['base', 'wall', 'trim', 'door', 'roof', 'glass']) { const mt = k === 'base' ? this.mat : k === 'glass' ? this.glass : curved(new T.MeshLambertMaterial({ vertexColors: true })); this.house[k] = put('house_' + k, HUB.big.house, mt).material; } this.paint();
    /* 물 · 폭포 · 분수 */
    const wt = this.wt = waterTex(), ft = this.ft = fallTex(); wt.repeat.set(22, 22); const water = new T.Mesh(new T.PlaneGeometry(66, 66, 1, 60).rotateX(-PI / 2), curved(new T.MeshLambertMaterial({ map: wt }))); water.position.set(0, W, 12); water.receiveShadow = true; S.add(water);
    const fm = curved(new T.MeshLambertMaterial({ map: ft, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: .12, side: T.DoubleSide })); this.fm = fm; for (const f of HUB.falls) { const o = new T.Mesh(fallGeo(...f), fm); o.receiveShadow = true; o.frustumCulled = false; S.add(o); }
    this.foam = new T.InstancedMesh(G.sph(8, 6), curved(new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xbfe6f0, emissiveIntensity: .25 })), HUB.falls.length * 8); this.foam.frustumCulled = false; S.add(this.foam);
    const sf = this.surf = new T.Mesh(new T.PlaneGeometry(52, 1.1, 1, 1).rotateX(-PI / 2), curved(new T.MeshBasicMaterial({ map: foamTex(), transparent: true, depthWrite: false, opacity: .9 }))); sf.material.map.repeat.set(13, 1); S.add(sf);
    const jm = curved(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .82, emissive: 0x9fdcea, emissiveIntensity: .2 })); this.jets = put('jets', HUB.big.fountain, jm, false);
    /* 관람차 */
    const w = new T.Group(), q = m.wheel, o = new T.Mesh(q.geo, this.mat); w.position.set(...HUB.wheel); o.applyMatrix4(q.mat); o.castShadow = true; w.add(o); S.add(this.wheel = w); const cb = this.cabs = new T.InstancedMesh(m.cabin.geo, this.mat, 8); this.cabM = m.cabin.mat; for (let i = 0; i < 8; i++) cb.setColorAt(i, new T.Color([0xec8b78, 0xebb84a, 0x8cc0b0, 0x8fbbd9][i % 4])); cb.castShadow = true; cb.frustumCulled = false; S.add(cb);
    /* 가로등 불빛 · 나비 */
    this.posts = HUB.put.lamp.map(p => { const g = glow(0xffd58a, 1.9, 0); g.visible = false; S.add(g); return { x: p[0], y: p[1] + 1.78 * p[4], z: p[2], g }; });
    const fl = this.fly = new T.InstancedMesh(new T.PlaneGeometry(.13, .16).rotateX(-PI / 2).translate(.065, 0, 0), curved(new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: .12 })), 12); fl.frustumCulled = false; S.add(fl); this.bf = Array.from({ length: 6 }, (_, i) => { const c = new T.Color([0xfff3c4, 0xffc2d4, 0xbfe0ff][i % 3]); fl.setColorAt(i * 2, c); fl.setColorAt(i * 2 + 1, c); return { x: 99, z: 99, y: 0, p: Math.random() * 9 }; });
    /* 구름: 집 문을 나설 때처럼 낮은 눈높이에서만 보여요 */
    this.sail = [[-13, 12.5], [-3, 16], [8, 13.5], [18, 16.5]].map(([x, y], i) => { const c = cloud(i + 4); c.position.set(x, y, -46 - i * 2); c.scale.setScalar(1 + i % 2 * .35); S.add(c); return c; });
    this.beds = ['hyaw', 'hyav', 'hyap', 'tulipy', 'tulipc', 'daisyw', 'daisyc'].flatMap(n => HUB.put[n] || []); this.tmp.visible = false; this.seen = null; if (this.o) this.sky(this.o.weather, this.o.night);
  }
  paint() { const h = THEME[this.theme] || THEME.wood, q = this.house; if (!q) return; q.wall.color.set(mix(h.wall, 0xffffff, .3)); q.trim.color.set(h.trim); q.door.color.set(h.door); q.roof.color.set(mix(h.wall2, 0x5a6470, .45)); }
  sky(weather = 'clear', night = false) {
    night = night || this.theme === 'night';   // 별밤 다락방은 창밖이 늘 밤이라 문밖도 밤이에요
    super.sky(weather, night); const q = SKY[night ? 'n' : weather === 'clear' ? 'd' : weather === 'rain' ? 'r' : 's'], F = this.scene.fog; this.dome.set(q[0], q[1], q[2]); F.color.set(q[3]); F.near = q[4]; F.far = q[5]; if (this.o) { this.o.weather = weather; this.o.night = night; }
    this.glass.emissiveIntensity = night ? 1.5 : 0; if (this.fm) this.fm.emissiveIntensity = night ? .05 : .12; if (this.posts) this.posts.forEach(p => { p.g.visible = night; }); if (this.fly) { this.fly.visible = !night && weather === 'clear'; this.sail.forEach(c => { c.visible = !night; }); }
  }
  /* o: {animal, skin, body, theme, weather, night, from} · 콘텐츠에서 돌아오면 그 입구 앞에서, 집에서 나오면 문 앞에서 다리 쪽으로 걸어 나오고, 다른 탭에 다녀오면 있던 자리에 그대로 있어요 */
  enter(o) {
    const led = this.led && o.from === 'home', back = o.from !== 'home' && SPOT[o.from], stay = !back && o.from !== 'home' && this.was, p = led ? { x: HUB.start[0], z: HUB.start[1] } : back || (stay ? this.pos : SPOT.home); if (led) { this.o = o; this.led = false; } else this.dress(o);
    this.camera.fov = C.fov; this.camera.updateProjectionMatrix(); this.was = this.actor.root.visible = true; this.pos.set(p.x, height(p.x, p.z), p.z); this.f.copy(this.aim()); this.ry = this.actor.root.rotation.y = led || back || stay ? .15 : .9; if (led || back || stay) this.actor.play('wave'); else this.walk(...HUB.start);
  }
  /* 내 동물과 하늘, 친구들을 준비해요 */
  dress(o) {
    this.o = o; this.led = false; this.then = this.place = this.pt = null; this.theme = o.theme; this.build(); this.paint(); if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.scene.add(this.actor.root); this.path = []; this.look.x = this.look.z = this.lookT = this.ringT = 0; this.sky(o.weather, !!o.night); this.friends(o.animal); this.seen = null;
  }
  /* 집 문이 열려 있는 동안: 홈 방(room.js)이 정한 카메라 · 동물 자리 그대로 광장을 움직여요. (dx, dz)를 더하면 방 자리가 광장 자리가 돼요.
     a = 방에 있는 동물. 문턱을 넘는 동안 방과 광장에 같은 모습으로 겹쳐 있어야 해서 자리 · 방향 · 동작을 맞춰요 */
  shot(dt, t, cam, a, dx, dz) {
    const c = this.camera, p = this.pos, b = this.actor, r = a.root, d = HUB.door[1] - r.position.z - dz, k = clamp(d / .5, 0, 1); c.aspect = cam.aspect; c.fov = cam.fov; c.position.set(cam.position.x + dx, cam.position.y, cam.position.z + dz); c.quaternion.copy(cam.quaternion); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.dome.position.copy(c.position);
    p.set(r.position.x + dx, 0, r.position.z + dz); p.y = height(p.x, p.z) * k; this.f.copy(p); this.f.z = Math.min(p.z, HUB.door[1]); const y = p.y - this.drop(p.z) * k; if (k) r.position.y = y; b.root.position.set(p.x, y, p.z); b.root.rotation.y = r.rotation.y; b.root.visible = d > -.6; b.play(a.name, { speed: a.speed }); b.update(dt); this.live(dt, t); this.was = false;   // 다음에 광장으로 오면 집 앞에서 시작해요
  }
  /* 광장에 나와 있는 다른 동물 친구들: 쉬는 친구 · 몸 푸는 친구 · 달리는 친구 */
  friends(me) {
    if (this.pals && this.pals.me === me) return; if (this.pals) this.pals.forEach(q => q.a.dispose()); const ids = ['turtle', 'dog', 'cat', 'wolf'].filter(i => i !== me);
    this.pals = [['sit', HUB.npc[0], .5], ['jack', HUB.npc[1], -.2], ['run', HUB.jog[0], 0]].map(([n, [x, z], ry], i) => { const a = makeActor(ids[i]); a.root.scale.multiplyScalar(.94); a.root.rotation.y = ry; a.play(n, { speed: i === 2 ? .95 : 1 }); this.scene.add(a.root); return { a, x, z, y: height(x, z), ry, to: i === 2 ? 1 : -1 }; }); this.pals.me = me;
  }
  /* ---------- 걷기 ---------- */
  walk(x, z) { const p = this.pos, way = route(p.x, p.z, x, z); let d = 0, a = [p.x, p.z]; for (const b of way) { d += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } this.path = way; this.v = clamp(d / 3.4, 4.4, 8.6); this.lookT = 0; this.actor.play('run', { speed: .55 + this.v * .11 }); return d; }
  walkPlace(id, then) { this.place = id; this.then = then; this.ringT = 0; this.walk(SPOT[id].x, SPOT[id].z); }
  /* 바닥을 눌렀을 때. 못 가는 곳이면 가장 가까운 자리로 가요 */
  call(x, z) { this.place = this.then = null; [x, z] = snap(x, z); this.ring.position.set(x, height(x, z) + .07, z); this.ringT = 1; this.walk(x, z); }
  /* ---------- 손가락 ---------- */
  down(x, y, w, h) { this.pt = { x, y, w, h, moved: 0 }; }
  move(x, y) {
    const p = this.pt; if (!p) return; const dx = x - p.x, dy = y - p.y, k = 2 * Math.hypot(C.off[1], C.off[2]) * TAN / p.h; p.moved += Math.abs(dx) + Math.abs(dy); p.x = x; p.y = y; if (p.moved <= 9) return;
    const L = this.look, q = this.pos; L.x = clamp(L.x - dx * k, -9, 9); L.z = clamp(L.z - dy * k * 1.5, -10, 10); L.x = clamp(q.x + L.x, -AREA.x, AREA.x) - q.x; L.z = clamp(q.z + L.z, AREA.z0, AREA.z1) - q.z; this.lookT = 3.5;
  }
  up(cancel) {
    const p = this.pt; this.pt = null; if (!p || cancel || p.moved > 9 || !this.actor) return; const R = this.cast(p), hit = (x, y, z) => R.distanceToPoint(A.set(x, y + .55 - this.drop(z), z)) < .48;
    if (!this.path.length && hit(this.pos.x, this.pos.y, this.pos.z)) { this.actor.play('happy', { once: true, dur: .9, then: () => this.actor.play('wave') }); return; } const pal = this.pals.find(q => hit(q.x, q.y, q.z)); if (pal) { this.hello(pal); return; }
    const id = this.pick(p.x, p.y), g = id ? null : this.ground(R), near = g && Object.keys(SPOT).find(i => Math.hypot(SPOT[i].x - g[0], SPOT[i].z - g[1]) < 1.1); if (id || near) { if (this.onPlace) this.onPlace(id || near); return; } if (g) { this.call(...g); if (this.onFloor) this.onFloor(); }
  }
  hello(q) { if (q.to >= 0) return; const n = q.a.name; q.a.play('wave', { once: true, dur: 1.6, then: () => q.a.play(n === 'wave' ? 'idle' : n) }); this.burst.emit(A.set(q.x, q.y + 1.2, q.z), { n: 8, colors: [0xffd65c, 0xffffff, 0xff9fb5], speed: 1.2, up: 2, size: .1 }); }
  cast(p) { this.ray.setFromCamera(new T.Vector2(p.x / p.w * 2 - 1, 1 - p.y / p.h * 2), this.camera); return this.ray.ray; }
  /* 멀수록 땅이 아래로 휘어 보여서, 누른 자리도 같은 만큼 휘어진 땅에서 찾아요 */
  drop(z) { const d = Math.max(0, this.camera.position.z - z - 6); return +CURVE * d * d; }
  ground({ origin: o, direction: d }) { for (let s = 4; s < 70; s += .16) { const x = o.x + d.x * s, z = o.z + d.z * s, y = o.y + d.y * s + this.drop(z); if (y < 2.3 && y <= height(x, z)) return [x, z]; } return null; }
  pick(x, y) {
    for (const [id, x0, x1, y0, y1, z0, z1] of HIT) {
      if (this.camera.position.z - z1 < 3) continue; let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
      for (const px of [x0, x1]) for (const py of [y0, y1]) for (const pz of [z0, z1]) { const q = this.screen(A.set(px, py - this.drop(pz), pz)); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } if (x > a && x < b && y > c && y < d) return id;
    } return null;
  }
  /* 이름표 자리. 화면 밖이면 어느 쪽에 있는지(l 왼쪽 · r 오른쪽 · d 아래쪽) 같이 알려 줘요 */
  mark(id, w, h) {
    const [x, y, z] = TAG[id], d = this.camera.position.z - z, q = this.screen(A.set(x, y - this.drop(z), z)), dx = x - this.f.x, dz = z - this.f.z, lo = h - 168;
    if (d > 3 && q.x > 52 && q.x < w - 52 && q.y < lo) return { x: q.x, y: Math.max(q.y, 148), side: '' };
    if (d <= 3 || q.y >= lo) if (Math.abs(dx) < Math.max(3, dz * .7)) return { x: clamp(w / 2 + dx * 24, 74, w - 74), y: lo, side: 'd' };
    return { x: dx < 0 ? 8 : w - 8, y: clamp(h * .52 + dz * 17, 190, lo - 40), side: dx < 0 ? 'l' : 'r' };
  }
  /* ---------- 매 순간 ---------- */
  aim() { const p = this.pos; return B.set(clamp(p.x + this.look.x, -AREA.x, AREA.x), p.y, clamp(p.z + this.look.z, AREA.z0, AREA.z1)); }
  update(dt, t) {
    const c = this.camera, p = this.pos, L = this.look, a = this.actor; if (!a) return;
    if (this.path.length) {
      let st = this.v * dt; while (st > 0 && this.path.length) { const q = this.path[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); if (d > .02) this.ry = Math.atan2(dx, dz); if (d <= st) { p.x = q[0]; p.z = q[1]; st -= d; this.path.shift(); } else { p.x += dx / d * st; p.z += dz / d * st; st = 0; } }
      if (!this.path.length) { const f = this.then; this.then = null; if (f) { this.ry = PI; a.play('idle'); f(); } else { this.ry = .15; a.play('idle'); } }
    } else if (Math.random() < dt * .1 && (a.name === 'wave' || a.name === 'idle')) a.play(a.name === 'wave' ? 'idle' : 'wave');
    p.y = damp(p.y, height(p.x, p.z), 18, dt); const turn = (this.ry - a.root.rotation.y + PI * 3) % (PI * 2) - PI; a.root.rotation.y += turn * Math.min(1, dt * 11); a.update(dt);
    /* 카메라: 각도는 그대로, 동물을 가운데에 두고 따라가요. 끌어서 둘러본 뒤에는 잠시 있다가 돌아와요 */
    if (!this.pt && (this.lookT -= dt) <= 0) { L.x = damp(L.x, 0, 3.5, dt); L.z = damp(L.z, 0, 3.5, dt); } const f = this.f, g = this.aim(), k = this.pt ? 14 : 5.5; f.x = damp(f.x, g.x, k, dt); f.y = damp(f.y, g.y, 4, dt); f.z = damp(f.z, g.z, k, dt);
    c.position.set(f.x + C.off[0], f.y + C.off[1] + Math.sin(t * .4) * .03, f.z + C.off[2]); c.lookAt(f.x, f.y + C.look[1], f.z + C.look[2]); c.updateMatrixWorld(); this.dome.position.copy(c.position);
    a.root.position.set(p.x, p.y - this.drop(p.z) + (this.path.length ? Math.abs(Math.sin(t * 13)) * .03 : 0), p.z); this.live(dt, t);
  }
  /* 동물과 카메라 말고 움직이는 것들: 햇빛 · 친구 · 발판 · 물 · 날씨 */
  live(dt, t) {
    const f = this.f, p = this.pos; this.light(f);
    for (const q of this.pals) { if (q.to >= 0) { const to = HUB.jog[q.to], dx = to[0] - q.x, dz = to[1] - q.z, d = Math.hypot(dx, dz), st = 2.5 * dt; if (d < .3) q.to = 1 - q.to; else { q.x += dx / d * st; q.z += dz / d * st; q.ry = Math.atan2(dx, dz); } } q.a.root.visible = Math.abs(q.x - f.x) < 9 && q.z < f.z + 8 && q.z > f.z - 17; if (!q.a.root.visible) continue; q.a.root.rotation.y += ((q.ry - q.a.root.rotation.y + PI * 3) % (PI * 2) - PI) * Math.min(1, dt * 8); q.a.root.position.set(q.x, q.y - this.drop(q.z), q.z); q.a.update(dt); }
    this.rings.forEach((m, i) => { const u = (t * .55 + i * .27) % 1; m.scale.setScalar(1.5 + u * .95); m.material.opacity = Math.sin(u * PI) * .85; }); this.ringT = Math.max(0, this.ringT - dt * 1.5); this.ring.material.opacity = this.ringT; this.ring.scale.setScalar(.75 + (1 - this.ringT) * .9);
    if (this.state === 'ok') this.alive(dt, t); this.air(dt, t, p.z); if (this.night) this.dark(dt, t); this.burst.update(dt);
  }
  /* 햇빛 그림자는 보고 있는 곳만 그려요. 그림자 한 칸만큼씩 옮겨서 가장자리가 떨리지 않아요 */
  light(f) { const d = this.L.d, s = this.sun, u = 22 / 1536, x = A.set(0, 1, 0).cross(s).normalize(), y = B.copy(s).cross(x), q = new T.Vector3(f.x, f.y, f.z - 3.5), a = q.dot(x), b = q.dot(y); q.addScaledVector(x, Math.round(a / u) * u - a).addScaledVector(y, Math.round(b / u) * u - b); d.target.position.copy(q); d.position.copy(q).addScaledVector(s, 22); }
  /* 보이는 소품만 골라 그려요 */
  cull() {
    const c = this.camera, p = c.position, s = this.seen, e = c.matrixWorld.elements, sn = e[9], cs = e[10], ty = Math.tan(c.fov * PI / 360); if (s && Math.hypot(s.x - p.x, s.z - p.z) + Math.abs(s.y - p.y) + Math.abs(s.sn - sn) * 6 + Math.abs(s.ty - ty) * 8 < .3 && s.a === c.aspect) return; this.seen = { x: p.x, y: p.y, z: p.z, a: c.aspect, sn, ty }; const tx = ty * c.aspect;
    for (const { im, all, L, r } of this.inst) { let n = 0; const O = im.instanceMatrix.array; for (let i = 0; i < L.length; i++) { const q = L[i], R = r * q[4] + 1.1, x = q[0] - p.x, y = q[1] - this.drop(q[2]) - p.y, z = p.z - q[2], d = z * cs - y * sn, v = y * cs + z * sn; if (d < -R || Math.abs(x) > d * tx + R * 1.25 || Math.abs(v) > d * ty + R * 1.2) continue; for (let j = 0; j < 16; j++) O[n * 16 + j] = all[i * 16 + j]; n++; } im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; }
  }
  alive(dt, t) {
    this.cull(); this.wt.offset.set(Math.sin(t * .12) * .06 + t * .006, t * .016); this.ft.offset.y = (t * .85) % 1; const sf = this.surf; sf.position.set(Math.sin(t * .2) * .3, W + .035, 16.15 + Math.sin(t * .8) * .13); sf.material.opacity = .7 + Math.sin(t * .8 + 1) * .2; this.jets.material.opacity = .78 + Math.sin(t * 9) * .06;
    let i = 0; HUB.falls.forEach(([x, z, w], n) => { for (let j = 0; j < 8; j++) { const u = (t * .8 + j * .37 + n * .2) % 1, s = (.1 + (j % 3) * .045) * Math.sin(u * PI); this.foam.setMatrixAt(i++, M.compose(A.set(x + (j / 7 - .5) * w * 1.15, W + .02, z + .24 + u * .26 + (j % 2) * .08), Q.identity(), B.set(s * 1.3, s * .8, s))); } }); this.foam.instanceMatrix.needsUpdate = true;
    for (const c of this.sail) { c.position.x += dt * .22; if (c.position.x > 24) c.position.x = -24; }
    const w = this.wheel; w.rotation.z = -t * .16; for (let j = 0; j < 8; j++) { const a = j * PI / 4 - t * .16; this.cabs.setMatrixAt(j, M.makeTranslation(HUB.wheel[0] + Math.sin(a) * -2, HUB.wheel[1] + Math.cos(a) * 2, HUB.wheel[2]).multiply(this.cabM)); } this.cabs.instanceMatrix.needsUpdate = true;
    if (this.fly.visible) { const f = this.f; this.bf.forEach((b, n) => { if (Math.abs(b.x - f.x) > 8 || b.z > f.z + 7 || b.z < f.z - 13) { for (let k = 0; k < 12; k++) { const q = this.beds[Math.floor(Math.random() * this.beds.length)]; if (Math.abs(q[0] - f.x) < 7 && q[2] < f.z + 6 && q[2] > f.z - 12) { b.x = q[0]; b.y = q[1]; b.z = q[2]; break; } } } const u = t * .5 + b.p, x = b.x + Math.sin(u) * .9 + Math.sin(u * 2.3) * .3, z = b.z + Math.cos(u * .8) * .7, y = b.y + .85 + Math.sin(u * 2.7) * .25, ry = Math.atan2(Math.cos(u) * .9, -Math.sin(u * .8) * .56), fl = .25 + Math.abs(Math.sin(t * 11 + b.p)) * 1.05; for (const s of [0, 1]) { M.compose(A.set(x, y, z), Q.setFromEuler(E.set(0, ry + (s ? PI : 0), 0)), ONE); this.fly.setMatrixAt(n * 2 + s, M.multiply(M2.makeRotationZ(fl))); } }); this.fly.instanceMatrix.needsUpdate = true; }
  }
  /* 밤: 가까운 가로등 네 개만 진짜 빛을 내고, 멀어지면 어두워졌다가 다음 가로등으로 옮겨 가요. 반딧불도 따라와요 */
  dark(dt, t) {
    this.flies.forEach(g => { g.position.x += this.f.x; g.position.y += this.f.y; }); if (!this.posts) { this.lamps.forEach(({ l }) => { l.intensity = 0; }); return; } const f = this.f;
    const near = this.posts.map((p, i) => [Math.hypot(p.x - f.x, p.z - f.z + 2) - (this.lamps.some(q => q.l.userData.i === i) ? .8 : 0), i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1]);
    this.posts.forEach((p, i) => { p.g.position.set(p.x, p.y - this.drop(p.z), p.z); p.g.material.opacity = .62 + Math.sin(t * 3 + i * 1.7) * .05; });
    for (const { l } of this.lamps) { const u = l.userData, keep = near.includes(u.i); u.k = clamp(u.k + (keep ? dt : -dt) * 2.6, 0, 1); if (!keep && u.k <= 0) { const n = near.find(i => !this.lamps.some(q => q.l.userData.i === i)); if (n !== undefined) { u.i = n; const p = this.posts[n]; l.position.set(p.x, p.y, p.z + .1); } } l.intensity = u.k * (13 + Math.sin(t * 5 + u.i) * .8); }
  }
}
