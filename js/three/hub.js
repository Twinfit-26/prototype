/* 집 문을 나서면 나오는 광장. 홈 방의 창문과 문 너머로 보이는 풍경도 이 장면이에요 (shot). 홈 방처럼 카메라 각도는 그대로 두고 동물을 따라다녀요.
   바닥을 누르면 그리로 걸어가고, 입구(건물 · 말풍선)를 누르면 걸어가서 그 탭으로 들어가요.
   섬의 모양은 Blender로 만든 assets/hub.glb, 놓인 자리는 같은 스크립트가 만든 hubmap.js에서 와요 */
import { T, G, CURVE, canvasTex, clamp, cloud, curved, damp, lerp, glow, ringTex, skyDome } from './core.js';
import { mix } from './nature.js';
import { makeActor } from './actors.js';
import { MapScene } from './map.js';
import { THEME } from '../data.js';
import { HUB } from './hubmap.js';
import { height, route, snap } from './hubway.js';

const bend = m => curved(m, 1), PI = Math.PI, C = HUB.cam, W = HUB.water, TAN = Math.tan(C.fov * PI / 360), AREA = { x: 14.2, z0: -13.2, z1: 13.4 };
export const SPOT = Object.fromEntries(Object.entries(HUB.spots).map(([k, p]) => [k, new T.Vector3(...p)]));
const COL = { story: 0x5fa8e0, challenge: 0xd96a48, mini: 0xf28f7c, gacha: 0xe9a93a, home: 0x55b98c };
/* 말풍선이 떠 있는 자리 · 눌렀을 때 그 건물로 치는 상자 [x0, x1, y0, y1, z0, z1] */
const TAG = { story: [0, 3.75, -14.2], challenge: [-13, 3.35, -4.8], mini: [13, 3.0, -3.4] }; { const [x, , z] = HUB.big.shop; TAG.gacha = [x, 3.4, z + .2]; }
const HIT = [['challenge', -16.6, -9.4, 0, 2.9, -8, -3.7], ['mini', 10.4, 15.6, 0, 4.5, -5.5, -3.4], ['mini', 13.6, 17.4, .4, 4.8, -9.3, -9.3], ['story', -2.1, 2.1, 2.1, 5.8, -14.5, -14.5]];
const CAST = new Set(['conifer', 'tree', 'fruit', 'blossom', 'palm', 'bush', 'bushp', 'bushw', 'lamp', 'bench', 'fence', 'barrel', 'cart', 'sign', 'easel', 'mailbox', 'statue', 'log', 'rock', 'shroom']);
/* 우리 집 문: 자리 [DX, DZ] · 문이 보는 방향 [FX, FZ]. 홈 방의 뒷벽이 이 집의 앞벽이라, 방을 TURN만큼 돌려 문끼리 맞추면 방에서 내다본 광장이 돼요 */
const [DX, DZ, DA] = HUB.door, FX = Math.sin(DA), FZ = Math.cos(DA), TURN = DA + PI, QT = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), TURN);
const toHub = (x, z) => [DX - x * FZ - z * FX, DZ + x * FX - z * FZ], toRoom = (x, z) => [(DZ - z) * -FX - (x - DX) * FZ, (DX - x) * FX + (DZ - z) * FZ];   // 방 자리(문 가운데가 0, 방 안쪽이 +z) ↔ 광장 자리
TAG.home = [DX - FX * .3, 3.75, DZ - FZ * .3]; { const [x, , z] = HUB.big.house; const [a, , b] = HUB.big.shop; HIT.push(['gacha', a - 1.2, a + 1.2, 0, 3.15, b - .6, b + .8]); HIT.unshift(['home', x - 2.1, DX + .1, 0, 3.9, z - 1.2, z + 1.5]); }
/* 집 앞 첫 자리에 섰을 때 광장 카메라의 자리와 보는 곳 (방 좌표). 문을 드나드는 장면이 여기서 시작하고 끝나요 */
const at = (x, y, z) => { const q = toRoom(HUB.start[0] + HUB.nook + x, HUB.start[1] + z); return [q[0], .05 + y, q[1]]; };
export const GATE = { out: Math.hypot(HUB.start[0] - DX, HUB.start[1] - DZ), eye: at(...C.off), look: at(...C.look), fov: C.fov, turn: TURN, toRoom };
const VIEW = toHub(-2.2, -7.5);                                                                             // 창밖을 볼 때 햇빛 그림자를 그릴 가운데 자리
const M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), B = new T.Vector3(), PL = new T.Vector4(), E3 = new T.Vector3(0, 1, 0), ONE = new T.Vector3(1, 1, 1);

/* 섬 모델 파일. 앱을 켠 뒤 뒤에서 미리 받고, 못 받으면 다음에 광장에 올 때 다시 받아요 */
let src = null;
export const loadHub = () => src || (src = new T.GLTFLoader().loadAsync('assets/hub.glb?v=4').then(g => { const m = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) m[o.userData.name || o.name] = { geo: o.geometry, mat: o.matrixWorld.clone() }; }); return m; }, e => { src = null; throw e; }));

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

/* ---------- 가운데 분수 ----------
   위 그릇 가장자리에서 물줄기 여덟 개가 포물선으로 떨어져요. 물줄기 겉에는 흐르는 무늬, 그 위로 물방울이 따라 흐르고, 떨어진 자리에는 물보라와 물결이 퍼져요 */
const JETS = 8, DROPS = 9, TOP = [.5, 1.21], LOW = [.9, .43];   // [가운데에서 거리, 높이]
const streakTex = () => tile(canvasTex(64, 128, (x, w, h) => {
  x.fillStyle = 'rgba(176,228,240,.62)'; x.fillRect(0, 0, w, h); x.lineCap = 'round';
  for (let i = 0; i < 20; i++) { const a = rand(0, w), b = rand(0, h), l = rand(14, 44); x.strokeStyle = i % 4 ? `rgba(255,255,255,${rand(.6, 1)})` : 'rgba(96,190,216,.7)'; x.lineWidth = rand(3, 8); wrap(x, w, h, () => { x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + l); x.stroke(); }); }
}));
class Fountain {
  constructor(scene, [x, y, z], water) {
    const g = this.g = new T.Group(); g.position.set(x, y, z); scene.add(g); const arc = this.arc = u => [TOP[0] + (LOW[0] - TOP[0]) * u, TOP[1] + .34 * u - (TOP[1] - LOW[1] + .34) * u * u];   // 살짝 솟았다가 떨어지는 길 (u 0~1)
    /* 물줄기 */
    const N = 12, K = 6, pos = [], uv = [], idx = []; for (let i = 0; i <= N; i++) { const u = i / N, [r, h] = arc(u), [r2, h2] = arc(u + .01), l = Math.hypot(r2 - r, h2 - h), nr = (h - h2) / l, nh = (r2 - r) / l, w = .03 + u * .022; for (let j = 0; j <= K; j++) { const a = j / K * PI * 2, c = Math.cos(a) * w; pos.push(Math.sin(a) * w * 1.25, h + nh * c, r + nr * c); uv.push(j / K, 1 - u * 1.3); if (i && j) { const q = i * (K + 1) + j; idx.push(q - K - 2, q - 1, q - K - 1, q - K - 1, q - 1, q); } } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    this.tex = streakTex(); const inst = (a, m, n) => { const o = new T.InstancedMesh(a, bend(m), n); o.frustumCulled = false; g.add(o); return o; };
    this.jets = inst(geo, new T.MeshLambertMaterial({ map: this.tex, transparent: true, emissive: 0x9fdcea, emissiveIntensity: .22, depthWrite: false, side: T.DoubleSide }), JETS);
    /* 물방울 · 물보라 · 물결 · 꼭대기에서 솟는 물 */
    const wet = () => new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xbfe6f0, emissiveIntensity: .35 }); this.drops = inst(G.sph(6, 5), wet(), JETS * DROPS); this.foam = inst(G.sph(6, 5), wet(), JETS * 4); this.spout = inst(G.sph(6, 5), wet(), 14);
    this.waves = [...Array(JETS * 2 + 3)].map(() => { const m = new T.Mesh(G.plane(), bend(new T.MeshBasicMaterial({ map: ringTex(), transparent: true, opacity: 0, depthWrite: false, color: 0xffffff }))); m.rotation.x = -PI / 2; g.add(m); return m; });
    /* 두 그릇의 물 위에 흐르는 물 무늬 */
    this.pool = water.clone(); this.pool.repeat.set(.8, .8); this.pool.needsUpdate = true; const pm = bend(new T.MeshLambertMaterial({ map: this.pool })); for (const [r, h] of [[.985, .443], [.49, 1.218]]) { const m = new T.Mesh(new T.CircleGeometry(r, 28).rotateX(-PI / 2), pm); m.position.y = h; m.receiveShadow = true; g.add(m); }
    this.update(0);
  }
  update(t) {
    const set = (o, i, x, y, z, sx, sy = sx, sz = sx, q = Q.identity()) => o.setMatrixAt(i, M.compose(A.set(x, y, z), q, B.set(sx, Math.max(sy, 1e-4), sz))), push = 1 + Math.sin(t * 1.3) * .07;   // push = 물이 세졌다 약해졌다 해요
    this.tex.offset.y = t * 1.5 % 1; this.pool.offset.set(Math.sin(t * .5) * .05, t * .07 % 1);
    for (let j = 0; j < JETS; j++) {
      const a = j * PI / 4 + .2, s = Math.sin(a), c = Math.cos(a), reach = push + Math.sin(t * 2.1 + j * 1.9) * .025; set(this.jets, j, 0, 0, 0, reach, 1, reach, Q.setFromAxisAngle(E3, a));
      for (let i = 0; i < DROPS; i++) { const u = (t * 1.25 + i / DROPS + j * .17) % 1, [r, h] = this.arc(u), w = Math.sin(i * 5.3 + j * 2.1) * .035, z = (.018 + (i * 7 + j) % 4 * .006) * Math.min(1, u * 8), R = r * reach + Math.cos(i * 3.7 + j) * .03; set(this.drops, j * DROPS + i, s * R + c * w, h + .02 + Math.cos(i * 4.1) * .02, c * R - s * w, z, z * (1.2 + u), z); }
      const R = LOW[0] * reach; for (let i = 0; i < 4; i++) { const u = (t * 2.3 + i * .25 + j * .13) % 1, q = i * 1.7 + j + Math.floor(t * 2.3 + i * .25 + j * .13) * 2.4, z = .034 * (1 - u * .7); set(this.foam, j * 4 + i, s * R + Math.cos(q) * u * .1, LOW[1] + .02 + Math.sin(u * PI) * .12, c * R + Math.sin(q) * u * .1, z); }
      for (let i = 0; i < 2; i++) this.wave(j * 2 + i, s * R * .93, LOW[1] + .022 + i * .002, c * R * .93, (t * .9 + i * .5 + j * .21) % 1, .06, .24);
    }
    for (let i = 0; i < 14; i++) { const u = (t * 1.1 + i / 14) % 1, a = i * 2.4, r = u * (.12 + i % 3 * .06); set(this.spout, i, Math.sin(a) * r, 1.22 + Math.sin(u * PI) * (.2 + i % 4 * .05), Math.cos(a) * r, .03 * (1 - u * .4)); }
    for (let i = 0; i < 3; i++) this.wave(JETS * 2 + i, 0, 1.228 + i * .002, 0, (t * .6 + i / 3) % 1, .14, .62);
    for (const o of [this.jets, this.drops, this.foam, this.spout]) o.instanceMatrix.needsUpdate = true;
  }
  wave(i, x, y, z, u, a, b) { const m = this.waves[i]; m.position.set(x, y, z); m.scale.setScalar(a + (b - a) * u); m.material.opacity = Math.sin(Math.min(1, u * 1.15) * PI) * .75; }
}

/* 하늘빛: [위, 지평선, 아래, 안개색, 안개 시작, 안개 끝] · 카메라가 내려다봐서 화면 위쪽에 보이는 건 지평선 바로 아래예요 */
const SKY = { d: [0x5cb9ee, 0x8fd3f6, 0xe6f8f4, 0xd8f1ec, 24, 72], r: [0x7f95a5, 0x9fb2bd, 0xc6d3d6, 0xb9c9cc, 19, 54], s: [0xb5cbdd, 0xd2e0ea, 0xf2f7fa, 0xe9f1f5, 18, 50], n: [0x0d1836, 0x1b2a58, 0x33508a, 0x24386a, 20, 58] };

export class HubScene extends MapScene {
  constructor() {
    super(); const c = this.camera; c.fov = C.fov; c.near = .5; c.far = 220; c.updateProjectionMatrix(); this.state = 'wait'; this.pos = new T.Vector3(HUB.start[0], 0, HUB.start[1]); this.f = this.pos.clone(); this.look = { x: 0, z: 0 }; this.lookT = 0; this.path = []; this.v = 4.6; this.ry = 0; this.pt = null; this.ray = new T.Raycaster(); this.inst = []; this.seen = null; this.leafA = 0; this.by = {}; this.indoor = false; this.cut = false; this.frame = 0;
    this.scene.add(this.dome = skyDome(0x5cb9ee, 0x8fd3f6, 0xe6f8f4)); this.lamps.forEach(({ l, g }) => { g.visible = false; l.distance = 7.5; l.userData = { i: -1, k: 0 }; });
    const s = this.L.d.shadow; s.mapSize.set(1536, 1536); Object.assign(s.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 46 }); s.camera.updateProjectionMatrix(); this.sun = new T.Vector3(5, 10, 4.5).normalize();
    this.mat = bend(new T.MeshLambertMaterial({ vertexColors: true })); this.glass = bend(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc46a, emissiveIntensity: 0 }));
    /* 모델이 오기 전에도 걸어 다닐 수 있게 바닥을 먼저 깔아 둬요 */
    this.tmp = new T.Mesh(new T.PlaneGeometry(60, 60, 1, 40).rotateX(-PI / 2), bend(new T.MeshLambertMaterial({ color: 0x79c552 }))); this.tmp.position.z = -6; this.tmp.receiveShadow = true; this.scene.add(this.tmp);
    const flat = (col, size, op) => { const m = new T.Mesh(G.plane(), bend(new T.MeshBasicMaterial({ map: ringTex(), color: col, transparent: true, opacity: op, depthWrite: false }))); m.rotation.x = -PI / 2; m.scale.setScalar(size); m.renderOrder = 2; this.scene.add(m); return m; };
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
    this.house = {}; this.walls = []; for (const k of ['base', 'wall', 'trim', 'door', 'roof', 'glass', 'leaf']) { const mt = k === 'base' || k === 'leaf' ? this.mat : k === 'glass' ? this.glass : bend(new T.MeshLambertMaterial({ vertexColors: true })); const o = put('house_' + k, HUB.big.house, mt); this.house[k] = o.material; this.walls.push(o); if (k === 'door' || k === 'leaf') o.userData.shut = o.matrix.clone(); } this.paint(); this.swing(this.leafA);
    /* 물 · 폭포 · 분수 */
    const wt = this.wt = waterTex(), ft = this.ft = fallTex(); wt.repeat.set(22, 22); const water = new T.Mesh(new T.PlaneGeometry(66, 66, 1, 60).rotateX(-PI / 2), bend(new T.MeshLambertMaterial({ map: wt }))); water.position.set(0, W, 12); water.receiveShadow = true; S.add(water);
    const fm = bend(new T.MeshLambertMaterial({ map: ft, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: .12, side: T.DoubleSide })); this.fm = fm; for (const f of HUB.falls) { const o = new T.Mesh(fallGeo(...f), fm); o.receiveShadow = true; o.frustumCulled = false; S.add(o); }
    this.foam = new T.InstancedMesh(G.sph(8, 6), bend(new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xbfe6f0, emissiveIntensity: .25 })), HUB.falls.length * 8); this.foam.frustumCulled = false; S.add(this.foam);
    const sf = this.surf = new T.Mesh(new T.PlaneGeometry(52, 1.1, 1, 1).rotateX(-PI / 2), bend(new T.MeshBasicMaterial({ map: foamTex(), transparent: true, depthWrite: false, opacity: .9 }))); sf.material.map.repeat.set(13, 1); S.add(sf);
    this.fount = new Fountain(S, HUB.big.fountain, wt);
    /* 관람차 */
    const w = new T.Group(), q = m.wheel, o = new T.Mesh(q.geo, this.mat); w.position.set(...HUB.wheel); o.applyMatrix4(q.mat); o.castShadow = true; w.add(o); S.add(this.wheel = w); const cb = this.cabs = new T.InstancedMesh(m.cabin.geo, this.mat, 8); this.cabM = m.cabin.mat; for (let i = 0; i < 8; i++) cb.setColorAt(i, new T.Color([0xec8b78, 0xebb84a, 0x8cc0b0, 0x8fbbd9][i % 4])); cb.castShadow = true; cb.frustumCulled = false; S.add(cb);
    /* 가로등 불빛 · 나비 */
    this.posts = HUB.put.lamp.map(p => { const g = glow(0xffd58a, 1.9, 0); g.visible = false; S.add(g); return { x: p[0], y: p[1] + 1.78 * p[4], z: p[2], g }; });
    const fl = this.fly = new T.InstancedMesh(new T.PlaneGeometry(.13, .16).rotateX(-PI / 2).translate(.065, 0, 0), bend(new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: .12 })), 12); fl.frustumCulled = false; S.add(fl); this.bf = Array.from({ length: 6 }, (_, i) => { const c = new T.Color([0xfff3c4, 0xffc2d4, 0xbfe0ff][i % 3]); fl.setColorAt(i * 2, c); fl.setColorAt(i * 2 + 1, c); return { x: 99, z: 99, y: 0, p: Math.random() * 9 }; });
    /* 구름: 집 창문이나 문에서 내다볼 때처럼 낮은 눈높이에서만 보여요. 창문으로는 아래쪽 하늘만 보여서 낮은 구름도 둬요 */
    this.sail = [[-9, -1.2], [-2, 12], [5, .2], [12, 14], [19, -.6], [27, 11], [34, 15]].map(([a, y], i) => { const c = cloud(i + 4), u = DA + a * PI / 90; c.position.set(DX + Math.sin(u) * 50, y, DZ + Math.cos(u) * 50); c.rotation.y = u + PI; c.scale.setScalar(.9 + i % 3 * .25); c.userData.u = u; S.add(c); return c; });
    this.beds = ['hyaw', 'hyav', 'hyap', 'tulipy', 'tulipc', 'daisyw', 'daisyc'].flatMap(n => HUB.put[n] || []); this.tmp.visible = false; this.seen = null; if (this.o) this.sky(this.o.weather, this.o.night);
  }
  /* 집 문짝: 오른쪽(강 쪽) 경첩을 축으로 집 안쪽으로 열려요 */
  swing(a) { if (!this.walls) return; for (const o of this.walls) if (o.userData.shut) { const [x, , z] = HUB.big.house, q = [x + .44 * FZ + 1.54 * FX, z - .44 * FX + 1.54 * FZ]; o.matrix.makeTranslation(q[0], 0, q[1]).multiply(M2.makeRotationY(-a)).multiply(M2.makeTranslation(-q[0], 0, -q[1])).multiply(o.userData.shut); o.matrixWorldNeedsUpdate = true; } }
  /* 방 테마나 날씨가 바뀌었을 때 */
  tint(theme, weather, night) { this.theme = theme; this.paint(); this.sky(weather, night); }
  paint() { const h = THEME[this.theme] || THEME.wood, q = this.house; if (!q) return; q.wall.color.set(mix(h.wall, 0xffffff, .3)); q.trim.color.set(h.trim); q.door.color.set(h.door); q.roof.color.set(mix(h.wall2, 0x5a6470, .45)); }
  sky(weather = 'clear', night = false) {
    night = night || this.theme === 'night';   // 별밤 다락방은 창밖이 늘 밤이라 문밖도 밤이에요
    super.sky(weather, night); const q = SKY[night ? 'n' : weather === 'clear' ? 'd' : weather === 'rain' ? 'r' : 's'], F = this.scene.fog; this.dome.set(q[0], q[1], q[2]); F.color.set(q[3]); F.near = q[4]; F.far = q[5]; if (this.o) { this.o.weather = weather; this.o.night = night; }
    this.glass.emissiveIntensity = night ? 1.5 : 0; if (this.fm) this.fm.emissiveIntensity = night ? .05 : .12; if (this.posts) this.posts.forEach(p => { p.g.visible = night; }); if (this.fly) { this.fly.visible = !night && weather === 'clear'; this.sail.forEach(c => { c.visible = !night; }); }
  }
  /* o: {animal, skin, body, theme, weather, night, from, at} · at = 다른 탭이나 콘텐츠에 가기 전에 서 있던 자리(그대로 이어져요) · 집에서 나오면 문 앞에서 걸어 나와요 */
  enter(o) {
    const led = this.led && o.from === 'home', back = o.from !== 'home' && (o.at || SPOT[o.from]), door = toHub(0, -1.1), p = led ? { x: HUB.start[0], z: HUB.start[1] } : back || { x: door[0], z: door[1] }; if (led) { this.o = o; this.led = false; } else this.dress(o);
    const c = this.camera; c.clearViewOffset(); c.fov = C.fov; c.updateProjectionMatrix(); this.indoor = this.cut = false; this.win = null; this.seen = null; this.L.d.shadow.autoUpdate = true; if (this.walls) this.walls.forEach(w => { w.visible = true; });
    this.was = this.actor.root.visible = true; this.pos.set(p.x, height(p.x, p.z), p.z); this.f.copy(this.aim()); this.ry = led || back ? .15 : DA; if (!led) this.actor.root.rotation.y = this.ry; if (led || back) this.actor.play('wave'); else this.walk(...HUB.start);
  }
  /* 내 동물과 하늘, 친구들을 준비해요 */
  dress(o) {
    const g = this.was && this.actor ? this.aim() : null; this.left = g ? { at: [this.f.x, this.f.z], to: [g.x - this.look.x, g.z - this.look.z], ry: this.actor.root.rotation.y } : null;   // 광장을 떠날 때의 모습 (집에 들어오는 장면이 이어받아요)
    this.o = o; this.led = false; this.then = this.place = this.pt = null; this.by = {}; this.theme = o.theme; this.build(); this.paint(); if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.scene.add(this.actor.root); this.path = []; this.look.x = this.look.z = this.lookT = this.ringT = 0; this.sky(o.weather, !!o.night); this.friends(o.animal); this.seen = null;
  }
  /* 홈 방(room.js)에서 내다본 광장: 방이 정한 카메라 · 동물 자리를 그대로 광장 자리로 옮겨서 움직여요.
     a = 방에 있는 동물. 문턱을 넘는 동안 방과 광장에 같은 모습으로 겹쳐 있어야 해서 자리 · 방향 · 동작을 맞춰요
     q: x · z 방에서 문의 자리 · cut 벽보다 안쪽에 있는 것은 잘라내기 · pane 화면에서 그릴 칸 · k 0 방 안 ~ 1 광장 화면 · door 문이 열린 만큼 · trip 드나드는 중 */
  shot(dt, t, cam, a, q) {
    const c = this.camera, p = this.pos, b = this.actor, r = a.root, v = q.pane, d = q.z - r.position.z, k = clamp(d / .5, 0, 1), [cx, cz] = toHub(cam.position.x - q.x, cam.position.z - q.z), [x, z] = toHub(r.position.x - q.x, -d);
    c.aspect = cam.aspect; c.fov = cam.fov; c.position.set(cx, cam.position.y, cz); c.quaternion.copy(QT).multiply(cam.quaternion); if (v) c.setViewOffset(q.w, q.h, ...v); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); if (q.cut) this.slice(); this.dome.position.copy(c.position);
    const ty = Math.tan(c.fov * PI / 360), tx = ty * c.aspect, e = (n, m) => n / m * 2 - 1; this.win = v ? [e(v[0], q.w) * tx, e(v[0] + v[2], q.w) * tx, -e(v[1] + v[3], q.h) * ty, -e(v[1], q.h) * ty] : null; this.cut = q.cut; this.indoor = !q.trip; if (this.walls) this.walls.forEach(w => { w.visible = !q.cut; });
    p.set(x, height(x, z) * k, z); const y = p.y - this.drop(x, z) * k; if (k) r.position.y = y; b.root.position.set(x, y, z); b.root.rotation.y = r.rotation.y + TURN; b.root.visible = d > -.6; if (b.root.visible) { b.play(a.name, { speed: a.speed }); b.update(dt); }
    const g = this.aim(); this.f.set(lerp(VIEW[0], g.x, q.k), g.y, lerp(VIEW[1], g.z, q.k)); const s = this.L.d.shadow; s.autoUpdate = !!q.trip; if (!q.trip && this.frame++ % 4 === 0) s.needsUpdate = true;   // 창밖 그림자는 네 번에 한 번만 새로 그려도 충분해요
    this.swing(this.leafA = q.door); this.live(dt, t); this.was = false;   // 다음에 광장으로 오면 집 앞에서 시작해요
  }
  /* 집 앞벽보다 안쪽(카메라 쪽)에 있는 것이 창문 안에 떠 보이지 않게, 카메라의 가까운 면을 벽에 맞춰 기울여요 */
  slice() {
    const c = this.camera, P = c.projectionMatrix, e = P.elements, n = PL.set(FX, 0, FZ, -(DX * FX + DZ * FZ) - .02).applyMatrix4(M.copy(c.matrixWorld).transpose()), x = (Math.sign(n.x) + e[8]) / e[0], y = (Math.sign(n.y) + e[9]) / e[5], k = 2 / (n.x * x + n.y * y - n.z + n.w * (1 + e[10]) / e[14]);
    if (n.w > -.5) return; e[2] = n.x * k; e[6] = n.y * k; e[10] = n.z * k + 1; e[14] = n.w * k; c.projectionMatrixInverse.copy(P).invert();
  }
  /* 광장에 나와 있는 다른 동물 친구들: 쉬는 친구 · 몸 푸는 친구 · 달리는 친구 */
  friends(me) {
    if (this.pals && this.pals.me === me) return; if (this.pals) this.pals.forEach(q => q.a.dispose()); const ids = ['turtle', 'dog', 'cat', 'wolf'].filter(i => i !== me);
    this.pals = [['sit', HUB.npc[0], .5], ['jack', HUB.npc[1], -.2], ['run', HUB.jog[0], 0]].map(([n, [x, z], ry], i) => { const a = makeActor(ids[i]); a.root.scale.multiplyScalar(.94); a.root.rotation.y = ry; a.play(n, { speed: i === 2 ? .95 : 1 }); this.scene.add(a.root); return { a, x, z, y: height(x, z), ry, way: i === 2 ? [HUB.jog[1]] : null }; }); this.pals.me = me;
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
    const p = this.pt; this.pt = null; if (!p || cancel || p.moved > 9 || !this.actor) return; const R = this.cast(p), hit = (x, y, z) => R.distanceToPoint(A.set(x, y + .55 - this.drop(x, z), z)) < .48;
    if (!this.path.length && hit(this.pos.x, this.pos.y, this.pos.z)) { this.actor.play('happy', { once: true, dur: .9, then: () => this.actor.play('wave') }); return; } const pal = this.pals.find(q => hit(q.x, q.y, q.z)); if (pal) { this.hello(pal); return; }
    const id = this.pick(p.x, p.y), g = id ? null : this.ground(R), near = g && Object.keys(SPOT).find(i => Math.hypot(SPOT[i].x - g[0], SPOT[i].z - g[1]) < 1.1); if (id || near) { if (this.onPlace) this.onPlace(id || near); return; } if (g) { this.call(...g); if (this.onFloor) this.onFloor(); }
  }
  hello(q) { if (q.way) return; const n = q.a.name; q.a.play('wave', { once: true, dur: 1.6, then: () => q.a.play(n === 'wave' ? 'idle' : n) }); this.burst.emit(A.set(q.x, q.y + 1.2, q.z), { n: 8, colors: [0xffd65c, 0xffffff, 0xff9fb5], speed: 1.2, up: 2, size: .1 }); }
  cast(p) { this.ray.setFromCamera(new T.Vector2(p.x / p.w * 2 - 1, 1 - p.y / p.h * 2), this.camera); return this.ray.ray; }
  /* 멀수록 땅이 아래로 휘어 보여서, 누른 자리도 같은 만큼 휘어진 땅에서 찾아요 */
  drop(x, z) { const c = this.camera, e = c.matrixWorld.elements, d = Math.max(0, ((c.position.x - x) * e[8] + (c.position.z - z) * e[10]) / (Math.hypot(e[8], e[10]) || 1) - 6); return +CURVE * d * d; }
  ground({ origin: o, direction: d }) { for (let s = 4; s < 70; s += .16) { const x = o.x + d.x * s, z = o.z + d.z * s, y = o.y + d.y * s + this.drop(x, z); if (y < 2.3 && y <= height(x, z)) return [x, z]; } return null; }
  pick(x, y) {
    for (const [id, x0, x1, y0, y1, z0, z1] of HIT) {
      if (this.camera.position.z - z1 < 3) continue; let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
      for (const px of [x0, x1]) for (const py of [y0, y1]) for (const pz of [z0, z1]) { const q = this.screen(A.set(px, py - this.drop(px, pz), pz)); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } if (x > a && x < b && y > c && y < d) return id;
    } return null;
  }
  /* 동물이 그 입구 가까이에 있는지. 경계에서 깜빡이지 않게 켜지는 거리와 꺼지는 거리를 다르게 둬요 */
  near(id) { const s = SPOT[id]; return this.by[id] = Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < (this.by[id] ? 3.5 : 2.8); }
  /* 말풍선 자리. 화면 밖이면 어느 쪽에 있는지(l 왼쪽 · r 오른쪽 · d 아래쪽) 같이 알려 줘요 */
  mark(id, w, h) {
    const [x, y, z] = TAG[id], d = this.camera.position.z - z, q = this.screen(A.set(x, y - this.drop(x, z), z)), dx = x - this.f.x, dz = z - this.f.z, lo = h - 168;
    if (d > 3 && q.x > 24 && q.x < w - 24 && q.y < lo) return { x: clamp(q.x, 62, w - 62), y: Math.max(q.y, 148), side: '' };
    if (d <= 3 || q.y >= lo) if (Math.abs(dx) < Math.max(3, dz * .7)) return { x: clamp(w / 2 + dx * 24, 74, w - 74), y: lo, side: 'd' };
    return { x: dx < 0 ? 8 : w - 8, y: clamp(h * .52 + dz * 17, 190, lo - 40), side: dx < 0 ? 'l' : 'r' };
  }
  /* ---------- 매 순간 ---------- */
  /* 집 앞에서는 집이 같이 보이게 왼쪽으로 조금 비켜 봐요 */
  aim() { const p = this.pos, u = 1 - clamp((Math.hypot(p.x - HUB.start[0], p.z - HUB.start[1]) - .25) / 3.6, 0, 1), n = HUB.nook * u * u * (3 - 2 * u); return B.set(clamp(p.x + n + this.look.x, -AREA.x, AREA.x), p.y, clamp(p.z + this.look.z, AREA.z0, AREA.z1)); }
  update(dt, t) {
    const c = this.camera, p = this.pos, L = this.look, a = this.actor; if (!a) return;
    if (this.path.length) {
      let st = this.v * dt; while (st > 0 && this.path.length) { const q = this.path[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); if (d > .02) this.ry = Math.atan2(dx, dz); if (d <= st) { p.x = q[0]; p.z = q[1]; st -= d; this.path.shift(); } else { p.x += dx / d * st; p.z += dz / d * st; st = 0; } }
      if (!this.path.length) { const f = this.then; this.then = null; if (f) { this.ry = this.place === 'home' ? DA + PI : PI; a.play('idle'); f(); } else { this.ry = .15; a.play('idle'); } }
    } else if (Math.random() < dt * .1 && (a.name === 'wave' || a.name === 'idle')) a.play(a.name === 'wave' ? 'idle' : 'wave');
    p.y = damp(p.y, height(p.x, p.z), 18, dt); const turn = (this.ry - a.root.rotation.y + PI * 3) % (PI * 2) - PI; a.root.rotation.y += turn * Math.min(1, dt * 11); a.update(dt);
    /* 카메라: 각도는 그대로, 동물을 가운데에 두고 따라가요. 끌어서 둘러본 뒤에는 잠시 있다가 돌아와요 */
    if (!this.pt && (this.lookT -= dt) <= 0) { L.x = damp(L.x, 0, 3.5, dt); L.z = damp(L.z, 0, 3.5, dt); } const f = this.f, g = this.aim(), k = this.pt ? 14 : 5.5; f.x = damp(f.x, g.x, k, dt); f.y = damp(f.y, g.y, 4, dt); f.z = damp(f.z, g.z, k, dt);
    c.position.set(f.x + C.off[0], f.y + C.off[1] + Math.sin(t * .4) * .03, f.z + C.off[2]); c.lookAt(f.x, f.y + C.look[1], f.z + C.look[2]); c.updateMatrixWorld(); this.dome.position.copy(c.position); const to = this.place === 'home' && Math.hypot(p.x - HUB.start[0], p.z - HUB.start[1]) < 1.6 ? 1.24 : 0; if (Math.abs(this.leafA - to) > .002) this.swing(this.leafA = damp(this.leafA, to, 5, dt));
    a.root.position.set(p.x, p.y - this.drop(p.x, p.z) + (this.path.length ? Math.abs(Math.sin(t * 13)) * .03 : 0), p.z); this.live(dt, t);
  }
  /* 달리는 친구의 다음 길: 경기장 길을 오가다가, 집에서 창밖을 볼 때는 다리를 건너 집 앞까지 다녀가요 */
  lap(q) { const R = HUB.run, n = Math.hypot(q.x - R[0][0], q.z - R[0][1]) < 1; if (Math.hypot(q.x - R.at(-1)[0], q.z - R.at(-1)[1]) < 1) return R.slice(0, -1).reverse(); return n ? this.indoor ? R.slice(1) : [HUB.jog[1]] : [HUB.jog[0]]; }
  /* 동물과 카메라 말고 움직이는 것들: 햇빛 · 친구 · 발판 · 물 · 날씨 */
  live(dt, t) {
    const f = this.f, p = this.pos; this.light(f);
    for (const q of this.pals) {
      if (q.way) { const to = q.way[0], dx = to[0] - q.x, dz = to[1] - q.z, d = Math.hypot(dx, dz), st = 2.5 * dt; if (d < .3) { q.way.shift(); if (!q.way.length) q.way = this.lap(q); } else { q.x += dx / d * st; q.z += dz / d * st; q.ry = Math.atan2(dx, dz); q.y = height(q.x, q.z); } }
      q.a.root.visible = Math.abs(q.x - f.x) < 9 && q.z < f.z + 8 && q.z > f.z - 17 || this.indoor; if (!q.a.root.visible) continue; q.a.root.rotation.y += ((q.ry - q.a.root.rotation.y + PI * 3) % (PI * 2) - PI) * Math.min(1, dt * 8); q.a.root.position.set(q.x, q.y - this.drop(q.x, q.z), q.z); q.a.update(dt); }
    this.rings.forEach((m, i) => { const u = (t * .55 + i * .27) % 1; m.scale.setScalar(1.5 + u * .95); m.material.opacity = Math.sin(u * PI) * .85; }); this.ringT = Math.max(0, this.ringT - dt * 1.5); this.ring.material.opacity = this.ringT; this.ring.scale.setScalar(.75 + (1 - this.ringT) * .9);
    if (this.state === 'ok') this.alive(dt, t); this.air(dt, t, p.z); if (this.night) this.dark(dt, t); this.burst.update(dt);
  }
  /* 햇빛 그림자는 보고 있는 곳만 그려요. 그림자 한 칸만큼씩 옮겨서 가장자리가 떨리지 않아요 */
  light(f) { const d = this.L.d, s = this.sun, u = 22 / 1536, x = A.set(0, 1, 0).cross(s).normalize(), y = B.copy(s).cross(x), q = new T.Vector3(f.x, f.y, f.z - 3.5), a = q.dot(x), b = q.dot(y); q.addScaledVector(x, Math.round(a / u) * u - a).addScaledVector(y, Math.round(b / u) * u - b); d.target.position.copy(q); d.position.copy(q).addScaledVector(s, 22); }
  /* 보이는 소품만 골라 그려요. win = 화면 일부(창문 칸)만 그릴 때 그 칸의 [왼쪽, 오른쪽, 아래, 위] */
  cull() {
    const c = this.camera, p = c.position, o = this.seen, h = c.quaternion, ty = Math.tan(c.fov * PI / 360), tx = ty * c.aspect, w = this.win || [-tx, tx, -ty, ty];
    if (o && o.p.distanceTo(p) + o.h.angleTo(h) * 6 < .3 && o.cut === this.cut && o.w.every((n, i) => Math.abs(n - w[i]) < .012)) return; this.seen = { p: p.clone(), h: h.clone(), w, cut: this.cut }; const e = c.matrixWorldInverse.elements;
    for (const { im, all, L, r } of this.inst) { let n = 0; const O = im.instanceMatrix.array; for (let i = 0; i < L.length; i++) { const [a, g, b, , k] = L[i], R = r * k + 1.1, y = g - this.drop(a, b), vx = e[0] * a + e[4] * y + e[8] * b + e[12], vy = e[1] * a + e[5] * y + e[9] * b + e[13], d = -(e[2] * a + e[6] * y + e[10] * b + e[14]); if (d < -R || vx < w[0] * d - R * 1.25 || vx > w[1] * d + R * 1.25 || vy < w[2] * d - R * 1.2 || vy > w[3] * d + R * 1.2 || this.cut && (a - DX) * FX + (b - DZ) * FZ < -R) continue; for (let j = 0; j < 16; j++) O[n * 16 + j] = all[i * 16 + j]; n++; } im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; }
  }
  alive(dt, t) {
    this.cull(); this.wt.offset.set(Math.sin(t * .12) * .06 + t * .006, t * .016); this.ft.offset.y = (t * .85) % 1; const sf = this.surf; sf.position.set(Math.sin(t * .2) * .3, W + .035, 16.15 + Math.sin(t * .8) * .13); sf.material.opacity = .7 + Math.sin(t * .8 + 1) * .2; if (Math.hypot(this.f.x, this.f.z + 2.8) < 19 || this.indoor) this.fount.update(t);
    let i = 0; HUB.falls.forEach(([x, z, w], n) => { for (let j = 0; j < 8; j++) { const u = (t * .8 + j * .37 + n * .2) % 1, s = (.1 + (j % 3) * .045) * Math.sin(u * PI); this.foam.setMatrixAt(i++, M.compose(A.set(x + (j / 7 - .5) * w * 1.15, W + .02, z + .24 + u * .26 + (j % 2) * .08), Q.identity(), B.set(s * 1.3, s * .8, s))); } }); this.foam.instanceMatrix.needsUpdate = true;
    for (const c of this.sail) { const d = c.userData; d.u += dt * .004; if (d.u > DA + 1.4) d.u = DA - .5; c.position.x = DX + Math.sin(d.u) * 50; c.position.z = DZ + Math.cos(d.u) * 50; }
    const w = this.wheel; w.rotation.z = -t * .16; for (let j = 0; j < 8; j++) { const a = j * PI / 4 - t * .16; this.cabs.setMatrixAt(j, M.makeTranslation(HUB.wheel[0] + Math.sin(a) * -2, HUB.wheel[1] + Math.cos(a) * 2, HUB.wheel[2]).multiply(this.cabM)); } this.cabs.instanceMatrix.needsUpdate = true;
    if (this.fly.visible) { const f = this.f; this.bf.forEach((b, n) => { if (Math.abs(b.x - f.x) > 8 || b.z > f.z + 7 || b.z < f.z - 13) { for (let k = 0; k < 12; k++) { const q = this.beds[Math.floor(Math.random() * this.beds.length)]; if (Math.abs(q[0] - f.x) < 7 && q[2] < f.z + 6 && q[2] > f.z - 12) { b.x = q[0]; b.y = q[1]; b.z = q[2]; break; } } } const u = t * .5 + b.p, x = b.x + Math.sin(u) * .9 + Math.sin(u * 2.3) * .3, z = b.z + Math.cos(u * .8) * .7, y = b.y + .85 + Math.sin(u * 2.7) * .25, ry = Math.atan2(Math.cos(u) * .9, -Math.sin(u * .8) * .56), fl = .25 + Math.abs(Math.sin(t * 11 + b.p)) * 1.05; for (const s of [0, 1]) { M.compose(A.set(x, y, z), Q.setFromEuler(E.set(0, ry + (s ? PI : 0), 0)), ONE); this.fly.setMatrixAt(n * 2 + s, M.multiply(M2.makeRotationZ(fl))); } }); this.fly.instanceMatrix.needsUpdate = true; }
  }
  /* 밤: 가까운 가로등 네 개만 진짜 빛을 내고, 멀어지면 어두워졌다가 다음 가로등으로 옮겨 가요. 반딧불도 따라와요 */
  dark(dt, t) {
    this.flies.forEach(g => { g.position.x += this.f.x; g.position.y += this.f.y; }); if (!this.posts) { this.lamps.forEach(({ l }) => { l.intensity = 0; }); return; } const f = this.f;
    const near = this.posts.map((p, i) => [Math.hypot(p.x - f.x, p.z - f.z + 2) - (this.lamps.some(q => q.l.userData.i === i) ? .8 : 0), i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1]);
    this.posts.forEach((p, i) => { p.g.position.set(p.x, p.y - this.drop(p.x, p.z), p.z); p.g.material.opacity = .62 + Math.sin(t * 3 + i * 1.7) * .05; });
    for (const { l } of this.lamps) { const u = l.userData, keep = near.includes(u.i); u.k = clamp(u.k + (keep ? dt : -dt) * 2.6, 0, 1); if (!keep && u.k <= 0) { const n = near.find(i => !this.lamps.some(q => q.l.userData.i === i)); if (n !== undefined) { u.i = n; const p = this.posts[n]; l.position.set(p.x, p.y, p.z + .1); } } l.intensity = u.k * (13 + Math.sin(t * 5 + u.i) * .8); }
  }
}
