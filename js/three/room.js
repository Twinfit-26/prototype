/* 홈 3D 방: 창밖 날씨 · 동물 생활 · 터치해서 부르기 · 손님 · 꾸미기(놓기·옮기기·돌리기). 친구 방 구경도 같은 장면이에요 */
import { T, G, Kit, VCS, Burst, canvasTex, clay, flatMat, glow, mesh, damp, clamp, toScreen } from './core.js';
import { makeActor } from './actors.js';
import { itemMesh, itemGeo, FLAT } from './furniture.js';
import { ITEM, THEME } from '../data.js';

const W = 2.05, BZ = -2.75, FZ = 5.2, H = 4.9;            // 방 크기: x -2.05~2.05, 뒷벽 z -2.75
export const AREA = { x: 1.72, z0: -2.3, z1: 1.75 };       // 물건을 놓고 동물이 다니는 범위

function outside(theme, weather, night) { // 창밖 그림
  return canvasTex(512, 384, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h), dark = night || theme === 'night', gray = weather !== 'clear';
    const c = dark ? ['#141a44', '#3c3f86', '#8a76b8'] : gray ? ['#8ba3b8', '#b4c6d3', '#d9e4ea'] : ['#4aa6ee', '#9ed8f8', '#f3f8e4']; c.forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    if (dark) { x.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { x.globalAlpha = .4 + r() * .6; x.beginPath(); x.arc(r() * w, r() * h * .6, 1 + r() * 2, 0, 7); x.fill(); } x.globalAlpha = 1; x.fillStyle = '#ffefb8'; x.beginPath(); x.arc(400, 80, 34, 0, 7); x.fill(); x.fillStyle = '#1d2350'; x.beginPath(); x.arc(386, 72, 30, 0, 7); x.fill(); }
    else if (!gray) { const s = x.createRadialGradient(420, 70, 8, 420, 70, 110); s.addColorStop(0, 'rgba(255,250,214,1)'); s.addColorStop(.3, 'rgba(255,240,170,.75)'); s.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = s; x.fillRect(250, 0, 262, 240); }
    const puff = (cx, cy, s, col) => { x.fillStyle = col; for (const [a, b, q] of [[-1, .2, .6], [-.4, -.2, .85], [.35, -.1, .75], [1, .2, .5]]) { x.beginPath(); x.ellipse(cx + a * 42 * s, cy + b * 24 * s, 40 * q * s, 25 * q * s, 0, 0, 7); x.fill(); } };
    const cc = dark ? 'rgba(120,118,178,.55)' : gray ? 'rgba(112,130,148,.75)' : 'rgba(255,255,255,.95)'; puff(110, 86, 1.1, cc); puff(290, 60, .8, cc); if (gray) { puff(420, 96, 1.2, cc); puff(200, 130, 1.2, cc); }
    const hill = (y, a, col, f = 1) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, y + Math.sin(i / 70 * f + a) * 18 + Math.sin(i / 31 + a) * 6); x.lineTo(w, h); x.fill(); };
    if (theme === 'beach') { x.fillStyle = dark ? '#2a4a7a' : '#2fb0cc'; x.fillRect(0, 226, w, 158); x.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 24; i++) x.fillRect(r() * w, 236 + r() * 90, 16 + r() * 26, 3); hill(338, 2, dark ? '#7a6a86' : '#f3dca6', .7); }
    else if (theme === 'city') { for (let i = 0; i < 14; i++) { const bh = 70 + r() * 130, bx = i * 40 - 10; x.fillStyle = dark ? ['#2b3163', '#343b74'][i % 2] : ['#8fb4c9', '#a4c6d6', '#7fa6bf'][i % 3]; x.fillRect(bx, 330 - bh, 36, bh + 60); x.fillStyle = dark ? '#ffe08a' : 'rgba(255,255,255,.55)'; for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) if (r() > .35) x.fillRect(bx + 7 + b * 14, 342 - bh + a * 24, 8, 12); } hill(336, 1, dark ? '#2c5a4e' : '#7fc46a'); }
    else { hill(262, 1, dark ? '#2d4a68' : '#8cc7a4'); hill(296, 3, dark ? '#25503f' : '#72bb5c', 1.3); x.fillStyle = dark ? '#1b3f33' : '#4f9a45'; for (let i = 0; i < 16; i++) { const a = r() * w, b = 300 + r() * 40, s = 14 + r() * 16; x.beginPath(); x.moveTo(a, b - s * 2.1); x.lineTo(a + s, b + s * .4); x.lineTo(a - s, b + s * .4); x.fill(); } hill(350, 5, dark ? '#1f4a38' : '#9bd65f', .8); }
  });
}
const flagTex = () => canvasTex(256, 160, (x, w, h) => { x.fillStyle = '#e2652c'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9521f'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff6ec'; x.font = '700 46px Jua, sans-serif'; x.textAlign = 'center'; x.fillText('TWINFIT', w / 2, 76); x.font = '700 24px Jua, sans-serif'; x.fillText('오늘도 한 판!', w / 2, 112); });

export class RoomScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(40, .5, .1, 80); this.scene.background = new T.Color(0x3a2a22); this.burst = new Burst(this.scene, 60);
    this.h = new T.HemisphereLight(0xfff4e4, 0xb98a62, 1.55); this.d = new T.DirectionalLight(0xfff0d2, 2.2); this.d.position.set(3.2, 6.4, 5.4); this.d.castShadow = true; this.d.shadow.mapSize.set(1024, 1024); this.d.shadow.normalBias = .025; this.d.shadow.bias = -.0006; Object.assign(this.d.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, near: .5, far: 18 }); this.p = new T.PointLight(0xffc98a, 0, 6, 1.6); this.p.position.set(-1.6, 1.5, -.4); this.scene.add(this.h, this.d, this.p);
    this.shell = new T.Group(); this.scene.add(this.shell); this.items = []; this.yaw = 0; this.yawT = 0; this.ray = new T.Raycaster(); this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0); this.actor = null; this.guest = null; this.edit = false; this.sel = null; this.zoom = 0;
    this.ring = new T.Mesh(new T.RingGeometry(.2, .26, 30), flatMat(0xffffff, { transparent: true, opacity: 0, depthWrite: false })); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = .03; this.scene.add(this.ring);
    this.plate = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ color: 0x57d9a3, transparent: true, opacity: .45, depthWrite: false })); this.plate.rotation.x = -Math.PI / 2; this.plate.position.y = .016; this.plate.visible = false; this.scene.add(this.plate);
    this.drops = new T.InstancedMesh(G.plane(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), 46); this.drops.visible = false; this.dp = Array.from({ length: 46 }, () => [Math.random(), Math.random(), .6 + Math.random() * .6]); this.scene.add(this.drops); this.o3 = new T.Object3D();
    this.bowl = itemMesh('bowl'); this.bowl.visible = false; this.scene.add(this.bowl); this.onTap = null;
  }
  build(theme, weather, night) {
    const key = theme + weather + night; if (this.key === key) return; this.key = key; this.night = night || theme === 'night';
    while (this.shell.children.length) { const c = this.shell.children.pop(); c.parent = null; if (c.userData.own) { c.geometry.dispose(); if (c.material.map) c.material.map.dispose(); c.material.dispose(); } }
    const th = THEME[theme], k = new Kit(), f = new Kit(), hex = c => c; const R = G.rbox;
    for (let i = 0; i < 12; i++) { const x = -W + (i + .5) * (2 * W / 12); f.add(G.box(), i % 2 ? th.floor : th.floor2, { p: [x, -.05, (BZ + FZ) / 2], s: [2 * W / 12 - .012, .1, FZ - BZ], top: i % 2 ? th.floor : th.floor2 }); for (let j = 0; j < 4; j++) f.add(G.box(), th.trim === 0xffffff ? 0xc9a878 : 0x6b3f24, { p: [x, .0005, BZ + 1 + j * 2 + (i % 3) * .6], s: [2 * W / 12 - .02, .004, .014] }); }
    /* 뒷벽 (창 구멍) + 옆벽 */
    const wx = .95, wy0 = 1.5, wy1 = 2.95;
    for (const s of [-1, 1]) k.add(G.box(), th.wall, { p: [s * (W + wx) / 2, H / 2, BZ - .06], s: [W - wx, H, .12], top: hex(th.wall) });
    k.add(G.box(), th.wall, { p: [0, wy0 / 2, BZ - .06], s: [wx * 2, wy0, .12], top: th.wall }).add(G.box(), th.wall, { p: [0, (H + wy1) / 2, BZ - .06], s: [wx * 2, H - wy1, .12], top: th.wall });
    for (const s of [-1, 1]) k.add(G.box(), th.wall, { p: [s * (W + .06), H / 2, (BZ + FZ) / 2], s: [.12, H, FZ - BZ], top: th.wall });
    const pan = (x, z, ry, w) => k.push([x, 0, z], ry).add(R(w - .05, .78, .05, .02), th.wall2, { p: [0, .52, 0] }).add(R(w - .2, .54, .05, .02), th.wall2, { p: [0, .52, .022] }).pop();
    for (let i = 0; i < 6; i++) pan(-W + (i + .5) * (2 * W / 6), BZ + .02, 0, 2 * W / 6);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pan(s * (W - .02), BZ + .42 + i * .84, -s * Math.PI / 2, .84);
    k.add(R(2 * W, .1, .12, .03), th.trim, { p: [0, .97, BZ + .05] }).add(R(2 * W, .12, .1, .03), th.trim, { p: [0, .06, BZ + .05] }).add(R(2 * W, .14, .16, .04), th.trim, { p: [0, 3.5, BZ + .07] });
    for (const s of [-1, 1]) k.add(R(.12, .1, FZ - BZ, .03), th.trim, { p: [s * (W - .05), .97, (BZ + FZ) / 2] }).add(R(.1, .12, FZ - BZ, .03), th.trim, { p: [s * (W - .05), .06, (BZ + FZ) / 2] }).add(R(.16, .14, FZ - BZ, .04), th.trim, { p: [s * (W - .07), 3.5, (BZ + FZ) / 2] });
    /* 창틀 · 커튼 · 선반 */
    const wc = (wy0 + wy1) / 2, wh = wy1 - wy0; k.add(R(wx * 2 + .26, .13, .16, .03), th.trim, { p: [0, wy1 + .04, BZ + .04] }).add(R(wx * 2 + .34, .11, .26, .03), th.trim, { p: [0, wy0 - .03, BZ + .08] }); for (const s of [-1, 1]) k.add(R(.12, wh + .1, .14, .03), th.trim, { p: [s * (wx + .03), wc, BZ + .04] }); k.add(R(.07, wh, .07, .02), th.trim, { p: [0, wc, BZ + .01] }).add(R(wx * 2, .07, .07, .02), th.trim, { p: [0, wc + .1, BZ + .01] });
    const cu = { wood: 0xf0805a, mint: 0xfff2c9, sea: 0x8fd3f0, night: 0xffb3c9 }[theme]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(G.cap(.075, wh + .18, 8), cu, { p: [s * (wx + .3 - i * .095), wc - .02, BZ + .16 + (i % 2) * .035], s: [1, 1, .6] }); k.add(G.cap(.025, wx * 2 + .9, 8), 0xd9a441, { p: [0, wy1 + .2, BZ + .18], r: [0, 0, Math.PI / 2] });
    /* 옆벽 선반·액자 */
    k.push([-W + .03, 0, -.5], Math.PI / 2).add(R(1.2, .06, .26, .02), th.trim === 0xffffff ? 0xd9b98a : th.trim, { p: [0, 1.75, .14] }); [0xe2533f, 0xffc93d, 0x3f86d8, 0x35b58a, 0xff9bb5].forEach((c, i) => k.add(R(.07, .3 + (i % 2) * .05, .18, .01), c, { p: [-.45 + i * .085, 1.94 + (i % 2) * .025, .14] })); k.add(G.cyl(.08, .06, .14, 12), 0xffffff, { p: [.15, 1.85, .14] }).add(G.ico(1), 0x3f8f3a, { p: [.15, 2.0, .14], s: .13, flat: true, top: 0x9bd456 }).add(R(.26, .24, .05, .03), 0xffc93d, { p: [.42, 1.91, .12], r: [0, -.2, 0] }).pop();
    k.push([W - .03, 0, -.9], -Math.PI / 2); for (const [x, y, c, d] of [[-.35, 2.35, 0x7fd0b8, 0xfff2dd], [.3, 2.15, 0xffb37a, 0x3f86d8]]) k.add(R(.5, .5, .05, .02), 0xfff6e8, { p: [x, y, .02] }).add(R(.4, .4, .02, .01), c, { p: [x, y, .05] }).add(G.sph(12, 8), d, { p: [x, y - .03, .06], s: [.12, .1, .012] }).add(G.sph(8, 6), d, { p: [x - .09, y + .09, .06], s: [.04, .045, .012] }).add(G.sph(8, 6), d, { p: [x + .09, y + .09, .06], s: [.04, .045, .012] }); k.pop();
    /* 벽시계 */
    k.add(G.cyl(.25, .25, .06, 28), 0xe2652c, { p: [-1.5, 2.75, BZ + .05], r: [Math.PI / 2, 0, 0] }).add(G.cyl(.2, .2, .03, 28), 0xfffaf0, { p: [-1.5, 2.75, BZ + .08], r: [Math.PI / 2, 0, 0], top: 0xfffaf0 }).add(R(.02, .14, .01, .004), 0x3a2a22, { p: [-1.5, 2.81, BZ + .1] }).add(R(.1, .02, .01, .004), 0x3a2a22, { p: [-1.46, 2.75, BZ + .1] });
    const own = (m, r) => { m.userData.own = 1; m.receiveShadow = !!r; this.shell.add(m); return m; };
    own(new T.Mesh(f.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 })), 1); own(new T.Mesh(k.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 })), 1);
    const out = own(new T.Mesh(new T.PlaneGeometry(3, 2.3), new T.MeshBasicMaterial({ map: outside(th.out === 'night' ? 'forest' : th.out, weather, this.night), toneMapped: false }))); out.position.set(0, wc, BZ - .5);
    const fl = own(new T.Mesh(new T.PlaneGeometry(.78, .5), new T.MeshStandardMaterial({ map: flagTex(), roughness: .9 })), 1); fl.position.set(1.5, 2.72, BZ + .04); fl.rotation.z = -.05;
    if (!this.night && weather === 'clear') for (let i = 0; i < 2; i++) { const s = own(new T.Mesh(new T.PlaneGeometry(.72, 1.1), new T.MeshBasicMaterial({ color: 0xffe3a6, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false }))); s.rotation.set(-Math.PI / 2, 0, .22); s.position.set(-.62 + i * .82, .012, -.55 + i * .12); }
    this.h.intensity = this.night ? 1.2 : weather === 'clear' ? 1.55 : 1.25; this.h.color.set(this.night ? 0xb9b4ff : 0xfff4e4); this.d.intensity = this.night ? 1.25 : weather === 'clear' ? 2.2 : 1.3; this.d.color.set(this.night ? 0xbfc4ff : 0xfff0d2); this.p.intensity = this.night ? 9 : 0;
    this.weather = weather; this.drops.visible = weather !== 'clear'; this.wbox = [-wx, wx, wy0 + .05, wy1 - .02];
  }
  /* o: {theme, weather, night, items, animal, skin, body, guest, friend, pose} */
  enter(o) {
    this.o = o; this.build(o.theme, o.weather || 'clear', !!o.night); this.setItems(o.items || []); if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.scale(this.actor, .98); this.actor.root.position.set(.1, 0, .7); this.scene.add(this.actor.root);
    this.ai = { mode: 'idle', t: 1.5, tx: 0, tz: 0, stuck: 0 }; this.setGuest(o.guest); this.setEdit(false); this.bowl.visible = false; this.yaw = this.yawT = 0; if (o.pose) { this.actor.play(o.pose); this.ai.t = 3; }
  }
  scale(a, s) { a.root.scale.multiplyScalar(s); }
  setGuest(id) { if (this.guest) { this.guest.dispose(); this.guest = null; } if (id) { this.guest = makeActor(id); this.scale(this.guest, .9); this.guest.root.position.set(-1, 0, 1.3); this.guest.root.rotation.y = .5; this.guest.play('wave'); this.scene.add(this.guest.root); } }
  setItems(list) { this.items.forEach(i => i.m.removeFromParent()); this.items = list.map(d => this.mk(d)); this.lampOn(); }
  mk(d) { const m = itemMesh(d.id); m.position.set(d.x, FLAT.has(d.id) ? .002 : 0, d.z); m.rotation.y = d.r || 0; this.scene.add(m); return { d, m }; }
  lampOn() { const l = this.items.find(i => i.d.id === 'lamp') || this.items.find(i => i.d.id === 'campfire'); if (l) { this.p.position.set(l.d.x, 1.2, l.d.z + .1); this.p.intensity = this.night ? 10 : 1.6; } else this.p.intensity = this.night ? 6 : 0; }
  /* ---------- 꾸미기 ---------- */
  setEdit(v) { this.edit = v; this.sel = null; this.plate.visible = false; if (v) this.yawT = 0; }
  add(d) { const it = this.mk(d); this.items.push(it); this.select(it); for (let i = 0; i < 80 && !this.valid(it); i++) { d.x = (Math.random() * 2 - 1) * (AREA.x - .3); d.z = AREA.z0 + .4 + Math.random() * (AREA.z1 - AREA.z0 - .6); } this.sync(it); this.lampOn(); return this.valid(it); }
  remove(it) { it.m.removeFromParent(); this.items = this.items.filter(x => x !== it); this.select(null); this.lampOn(); }
  select(it) { this.sel = it; this.sync(it); if (this.onSelect) this.onSelect(it); }
  half(it) { const [w, d] = ITEM[it.d.id].size, c = Math.abs(Math.cos(it.d.r || 0)), s = Math.abs(Math.sin(it.d.r || 0)); return [(w * c + d * s) / 2, (w * s + d * c) / 2]; }
  valid(it) { if (FLAT.has(it.d.id)) return true; const [a, b] = this.half(it); return !this.items.some(o => { if (o === it || FLAT.has(o.d.id)) return false; const [c, d] = this.half(o); return Math.abs(o.d.x - it.d.x) < (a + c) * .86 && Math.abs(o.d.z - it.d.z) < (b + d) * .86; }); }
  sync(it) { this.plate.visible = !!it; if (!it) return; const [a, b] = this.half(it); it.d.x = clamp(it.d.x, -W + a + .05, W - a - .05); it.d.z = clamp(it.d.z, BZ + b + .08, AREA.z1 + .4); it.m.position.x = it.d.x; it.m.position.z = it.d.z; it.m.rotation.y = it.d.r || 0; this.plate.position.set(it.d.x, .016, it.d.z); this.plate.scale.set(a * 2 + .12, b * 2 + .12, 1); this.plate.material.color.set(this.valid(it) ? 0x57d9a3 : 0xff5a5a); }
  turnSel() { if (!this.sel) return; this.sel.d.r = ((this.sel.d.r || 0) + Math.PI / 4) % (Math.PI * 2); this.sync(this.sel); }
  /* ---------- 손가락 ---------- */
  cast(x, y, w, h) { this.ray.setFromCamera(new T.Vector2(x / w * 2 - 1, -(y / h) * 2 + 1), this.camera); return this.ray; }
  ground(x, y, w, h) { const p = new T.Vector3(); return this.cast(x, y, w, h).ray.intersectPlane(this.floor, p) ? p : null; }
  down(x, y, w, h) {
    this.pt = { x, y, moved: 0, w, h }; if (!this.edit) return;
    const hit = this.cast(x, y, w, h).intersectObjects(this.items.map(i => i.m), false)[0]; const it = hit && this.items.find(i => i.m === hit.object);
    if (it) { this.prev = { x: it.d.x, z: it.d.z }; if (it !== this.sel) this.select(it); const p = this.ground(x, y, w, h); this.grab = p ? { dx: it.d.x - p.x, dz: it.d.z - p.z } : null; } else { this.grab = null; }
  }
  move(x, y) { const p = this.pt; if (!p) return; const dx = x - p.x; p.moved += Math.abs(dx) + Math.abs(y - p.y); p.x = x; p.y = y; if (this.edit && this.grab && this.sel) { const g = this.ground(x, y, p.w, p.h); if (g) { this.sel.d.x = g.x + this.grab.dx; this.sel.d.z = g.z + this.grab.dz; this.sync(this.sel); } } else this.yawT = clamp(this.yawT - dx * .0032, -.36, .36); }
  up() {
    const p = this.pt; this.pt = null; if (!p) return; if (this.edit) { if (this.grab && this.sel) { if (!this.valid(this.sel)) { Object.assign(this.sel.d, this.prev); this.sync(this.sel); if (this.onBlocked) this.onBlocked(); } if (this.onMoved) this.onMoved(); } this.grab = null; return; }
    if (p.moved > 8) return; const R = this.cast(p.x, p.y, p.w, p.h), near = a => a && R.ray.distanceToPoint(a.root.position.clone().setY(.5)) < .42;
    if (near(this.actor)) { if (this.onTap) this.onTap('animal'); return; } if (near(this.guest)) { if (this.onTap) this.onTap('guest'); return; }
    const g = this.ground(p.x, p.y, p.w, p.h); if (g && !this.o.friend) { this.call(g.x, g.z); if (this.onTap) this.onTap('floor'); }
  }
  call(x, z) { x = clamp(x, -AREA.x, AREA.x); z = clamp(z, AREA.z0, AREA.z1 + .5); this.ring.position.set(x, .03, z); this.ringT = 1; this.ai = { mode: 'go', tx: x, tz: z, run: true, stuck: 0, t: 0, called: true }; }
  react(name, dur = 1.6, then) { this.ai = { mode: 'act', t: dur, then }; this.actor.play(name); this.face(0); if (name === 'happy' || name === 'pet') this.hearts(); }
  hearts() { this.burst.emit(this.actor.root.position.clone().setY(1.1), { n: 10, colors: [0xff7fa0, 0xffb3c9, 0xffffff], speed: 1, up: 2, size: .08, life: .9, grav: 1.5 }); }
  feedAt(then) { const z = Math.min(1.5, this.actor.root.position.z + .1), x = clamp(this.actor.root.position.x + (this.actor.root.position.x > 0 ? -.5 : .5), -1.3, 1.3); this.bowl.position.set(x, 0, z); this.bowl.visible = true; this.ai = { mode: 'go', tx: x + (x > this.actor.root.position.x ? -.36 : .36), tz: z, stuck: 0, t: 0, then: () => { this.actor.root.rotation.y = Math.atan2(x - this.actor.root.position.x, z - this.actor.root.position.z); this.ry = this.actor.root.rotation.y; this.ai = { mode: 'act', t: 2.6, then: () => { this.bowl.visible = false; this.react('happy', 1.4); if (then) then(); } }; this.actor.play('eat'); } }; }
  face(a) { this.ry = a; }
  push(p) { for (const it of this.items) { if (FLAT.has(it.d.id)) continue; const [a, b] = this.half(it), dx = p.x - it.d.x, dz = p.z - it.d.z, ox = a + .2 - Math.abs(dx), oz = b + .2 - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += ox * (dx < 0 ? -1 : 1); else p.z += oz * (dz < 0 ? -1 : 1); } } p.x = clamp(p.x, -AREA.x, AREA.x); p.z = clamp(p.z, AREA.z0, AREA.z1 + .5); }
  live(dt) {
    const A = this.actor, a = this.ai, p = A.root.position; if (!a) return;
    if (a.mode === 'go') {
      const dx = a.tx - p.x, dz = a.tz - p.z, d = Math.hypot(dx, dz), v = a.run ? 1.7 : .55; A.play(a.run ? 'run' : 'walk', { speed: a.run ? .9 : 1 });
      const ox = p.x, oz = p.z; if (d > .06) { p.x += dx / d * Math.min(d, v * dt); p.z += dz / d * Math.min(d, v * dt); this.push(p); this.ry = Math.atan2(dx, dz); }
      a.stuck = Math.hypot(p.x - ox, p.z - oz) < v * dt * .3 ? a.stuck + dt : 0;
      if (d <= .06 || a.stuck > .5) { this.ry = a.called ? 0 : this.ry; const th = a.then; this.ai = { mode: 'idle', t: a.called ? 3 : 1.5 + Math.random() * 2 }; A.play('idle'); if (th) th(); else if (a.called) this.actor.play('wave'); }
    } else { a.t -= dt; if (a.t <= 0 && !this.edit) { const th = a.then; if (th) { a.then = null; th(); if (this.ai !== a) return; }
      const r = Math.random(); if (r < .5) this.ai = { mode: 'go', tx: (Math.random() * 2 - 1) * 1.3, tz: -.6 + Math.random() * 2, stuck: 0, t: 0 }; else { const n = r < .62 ? 'sit' : r < .74 ? 'stretch' : r < .84 ? 'jack' : r < .92 ? 'squat' : this.night ? 'sleep' : 'ball'; this.ry = (Math.random() - .5) * .8; A.play(n); this.ai = { mode: 'act', t: n === 'sleep' ? 8 : 3.6 }; } } }
    const c = A.root.rotation, w = ((this.ry ?? 0) - c.y + Math.PI * 3) % (Math.PI * 2) - Math.PI; c.y += w * Math.min(1, dt * 8);
  }
  headPos(cam = this.camera) { const p = this.actor.root.position.clone(); p.y = 1.22; return toScreen(p, cam); }
  guestPos() { if (!this.guest) return null; const p = this.guest.root.position.clone(); p.y = 1.2; return toScreen(p, this.camera); }
  update(dt, t) {
    if (!this.edit) this.live(dt); else this.actor.play('idle'); this.actor.update(dt); if (this.guest) this.guest.update(dt); this.burst.update(dt);
    if (this.ringT > 0) { this.ringT -= dt * 1.6; this.ring.material.opacity = Math.max(0, this.ringT); this.ring.scale.setScalar(1 + (1 - this.ringT) * .9); } else this.ring.material.opacity = 0;
    if (this.drops.visible) { const [x0, x1, y0, y1] = this.wbox, rain = this.weather === 'rain'; this.dp.forEach((q, i) => { q[1] -= dt * (rain ? 1.9 : .28) * q[2]; if (q[1] < 0) { q[1] = 1; q[0] = Math.random(); } this.o3.position.set(x0 + (x1 - x0) * q[0] + (rain ? 0 : Math.sin(t + i) * .03), y0 + (y1 - y0) * q[1], BZ - .12); this.o3.scale.set(rain ? .009 : .034, rain ? .13 : .034, 1); this.o3.updateMatrix(); this.drops.setMatrixAt(i, this.o3.matrix); }); this.drops.instanceMatrix.needsUpdate = true; }
    this.yaw = damp(this.yaw, this.yawT, 6, dt); const c = this.camera, e = this.ed = damp(this.ed || 0, this.edit ? 1 : 0, 5, dt), n = this.nr = damp(this.nr || 0, this.care && !this.edit ? 1 : 0, 5, dt), ar = this.actor.root.position, R = 10 + e * .4 - n * 1.6, fol = this.edit ? 0 : ar.x * (.12 + n * .5);
    c.position.set(Math.sin(this.yaw) * R + fol, 3.55 + e * 2.3 + Math.sin(t * .4) * .03, Math.cos(this.yaw) * R - .3 - e * .6); c.lookAt(fol * (.7 + n * .5), 1.12 - e * 1.75 - n * (1.8 + Math.max(0, ar.z) * .35), -.35 + e * .9);
  }
}
