/* 집 문을 나서면 나오는 3D 중간 공간(운동 광장): 스토리 숲길 · 도전 경기장 · 미니게임 놀이터로 걸어가서 들어가요 */
import { T, G, Kit, VC, clay, damp, jitter, mesh, rnd } from './core.js';
import { THEMES3D, tree, pine, rock, bush, tuft, flower, mushroom, lantern, arch, mix } from './nature.js';
import { makeActor } from './actors.js';
import { MapScene } from './map.js';
import { THEME } from '../data.js';

const V = (x, z) => new T.Vector3(x, 0, z), PI = Math.PI;
/* 광장 가운데와 입구 발판 자리 */
export const PLAZA = V(0, .7), SPOT = { story: V(0, -3.3), challenge: V(-1.65, -.5), mini: V(1.65, -.5), home: V(-1.2, 3.75) };
const TURN = V(.3, 3.2);                                     // 집 모서리를 돌아가는 자리
const COL = { story: 0x4f9be8, challenge: 0xf28a3c, mini: 0xff7fa0, home: 0x57c99a };

function path(k, th, r, a, b) { // 두 자리 사이에 깔리는 디딤돌
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.max(2, Math.round(Math.hypot(dx, dz) / .4)), ry = Math.atan2(dx, dz);
  for (let j = 0; j < n; j++) { const t = (j + .5) / n, q = th.slab[Math.floor(r() * 4)]; k.add(jitter(G.cyl(1, 1.05, .1, 7), .2, r() * 50), q, { p: [a.x + dx * t + (r() - .5) * .12, .03, a.z + dz * t], r: [0, ry, 0], s: [.36 + r() * .08, 1, .22], flat: true, top: mix(q, 0xffffff, .22) }); }
}
function ground() {
  const th = THEMES3D.forest, r = rnd(57), g = new Kit(), k = new Kit();
  g.add(G.box(), th.grass[0], { p: [0, -.25, -4], s: [26, .5, 34], top: mix(th.grass[0], th.grass[1], .62) });
  for (let i = 0; i < 60; i++) g.add(G.cyl(1, 1, .02, 9), mix(th.grass[0], th.grass[1], .5 + r() * .5), { p: [(r() - .5) * 14, .005 + i * .0002, -14 + r() * 22], s: [.4 + r() * .9, 1, .3 + r() * .7], top: mix(th.grass[0], th.grass[1], .78) });
  /* 둥근 광장 바닥과 네 갈래 길 */
  g.add(G.cyl(1.02, 1.08, .06, 32), 0xb3b3a0, { p: [PLAZA.x, .03, PLAZA.z], top: 0xe2e2d2 }).add(G.cyl(.62, .62, .02, 28), 0xf2c27a, { p: [PLAZA.x, .07, PLAZA.z], top: 0xffe0a6 }).add(G.cyl(.4, .4, .02, 24), 0xe2e2d2, { p: [PLAZA.x, .08, PLAZA.z], top: 0xfff6e4 });
  path(k, th, r, V(0, -.35), V(0, -2.75)); path(k, th, r, V(-.85, .25), V(-1.25, -.15)); path(k, th, r, V(.85, .25), V(1.25, -.15)); path(k, th, r, V(.1, 1.75), TURN); path(k, th, r, TURN, V(-.65, 3.7));
  /* 스토리 숲길: 나무 문 너머로 발판이 이어져요 */
  k.push([0, 0, -4.2], 0, .5); arch(k, th, 0, 2.5, 3.3, 'wood'); k.pop(); lantern(k, -1.6, -3.7, .6, 0, 1); lantern(k, 1.6, -3.7, .6, 0, -1);
  [[.1, -5.1, 0xff9a4c], [-.5, -6.5, 0xff9a4c], [.35, -8, 0x3f9bff], [-.3, -9.6, 0xa9aaa6]].forEach(([x, z, c]) => k.add(G.cyl(.5, .55, .12, 26), 0xfff4e2, { p: [x, .06, z], top: 0xfff4e2 }).add(G.cyl(.4, .45, .2, 26), c, { p: [x, .14, z], top: mix(c, 0xffffff, .25) }));
  /* 둘레 나무와 꽃 */
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const z = -10.5 + i * 1.35, near = z > -4.6; (r() > .35 ? tree : pine)(k, s * ((near ? 3.5 : 1.75) + r() * 1.5), z, .62 + r() * .28, th, r); }
  for (let i = 0; i < 7; i++) (i % 2 ? pine : tree)(k, (i - 3) * .95 + r() * .4, -12.4 - r(), .8 + r() * .3, th, r);
  for (const [x, z] of [[1.5, 2.1], [2.1, 3.1], [-2.55, 1], [2.6, 1.1], [-.75, -2.1], [.8, -2.2], [-2.6, 4.6], [1.6, 4.6]]) { bush(k, x, z, .24 + r() * .1, th, r); for (let i = 0; i < 3; i++) (i % 2 ? tuft(k, x + (r() - .5) * .9, z + .25 + r() * .3, .7, th, r) : flower(k, x + (r() - .5) * .9, z + .3 + r() * .3, .95, r)); }
  mushroom(k, 1.95, 2.45, 1.4, r); mushroom(k, -.95, -1.6, 1.1, r); rock(k, 2.35, 2.2, .3, th, r); rock(k, 1.2, 5.1, .34, th, r);
  return [g.mesh(VC, false, true), k.mesh(VC, true, true)];
}
/* 도전 경기장: 붉은 트랙 · 잔디 · 계단 관중석 · 깃발과 출발문 */
function arena() {
  const k = new Kit(), R = G.rbox; k.push([-1.65, 0, -1.72], 0, 1.16);
  for (const [a, b, h, c] of [[.84, .7, .08, 0xfff3e4], [.81, .67, .1, 0xd9613c], [.66, .52, .115, 0xfff3e4], [.64, .5, .125, 0xd9613c], [.46, .33, .14, 0x7cc457]]) k.add(G.cyl(1, 1, 1, 34), c, { p: [0, h / 2, 0], s: [a, h, b], top: c });
  for (let i = 0; i < 3; i++) k.add(R(1.3, .2, .2, .03), [0x3f86d8, 0xfff3e4, 0x3f86d8][i], { p: [0, .16 + i * .17, -.62 - i * .18], top: [0x7fb8ff, 0xffffff, 0x7fb8ff][i] });
  for (let i = 0; i < 9; i++) k.add(G.sph(8, 6), [0xffc93d, 0xff7f6e, 0x57c99a][i % 3], { p: [-.5 + (i % 5) * .25 + (i > 4 ? .12 : 0), .34 + (i > 4 ? .17 : 0), -.62 - (i > 4 ? .18 : 0)], s: .07 });
  for (const s of [-1, 1]) k.add(G.cyl(.035, .04, 1, 7), 0xffffff, { p: [s * .42, .5, .68] }).add(G.cyl(.02, .025, 1.15, 6), 0xd9a441, { p: [s * .72, .57, -.62] }).add(R(.28, .18, .02, .008), s < 0 ? 0xe2533f : 0xffc93d, { p: [s * .72 + .15, 1.04, -.62] });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const c = (i + j) % 2 ? 0x2c3440 : 0xffffff; k.add(G.box(), c, { p: [(i - 3.5) * .112, 1 - j * .1, .68], s: [.112, .1, .05], top: c }); }
  return k.pop().mesh(VC, true, true);
}
/* 미니게임 놀이터: 줄무늬 천막 · 풍선 · 아령과 공 */
function tent() {
  const k = new Kit(), R = G.rbox, N = 12, A = 2 * PI / N; k.push([1.65, 0, -1.72], 0, 1.16).add(G.cyl(.8, .84, .08, 28), 0xe2bb86, { p: [0, .04, 0], top: 0xfff0d6 });
  for (let i = 0; i < N; i++) { const c = i % 2 ? 0xfff6ec : 0xff7fa0; k.add(new T.CylinderGeometry(.66, .68, .7, 2, 1, true, i * A, A), c, { p: [0, .42, 0], top: c }).add(new T.ConeGeometry(.82, .72, 2, 1, true, i * A, A), c, { p: [0, 1.12, 0], top: mix(c, 0xffffff, .2) }); }
  k.add(R(.42, .56, .06, .03), 0x5a3a5e, { p: [0, .36, .66], top: 0x7a4f7e }).add(G.cyl(.016, .016, .34, 6), 0xd9a441, { p: [0, 1.6, 0] }).add(R(.2, .13, .02, .006), 0xffc93d, { p: [.11, 1.7, 0] }).add(G.sph(10, 8), 0xffc93d, { p: [0, 1.47, 0], s: .06 });
  for (const s of [-1, 1]) [0xffd166, 0x4fc3a1, 0x7fb8ff].forEach((c, i) => k.add(G.sph(12, 8), c, { p: [s * (.62 + (i - 1) * .12), .98 + (i === 1 ? .17 : 0), .56], s: [.11, .135, .11], top: mix(c, 0xffffff, .4) }).add(G.cyl(.006, .006, .75, 4), 0xffffff, { p: [s * .62, .5, .56] }));
  k.add(G.sph(14, 10), 0x4aa8e0, { p: [-.46, .17, .76], s: .13, top: 0xa8dcf5 }).add(G.cap(.025, .2, 6), 0x6b7280, { p: [.48, .14, .78], r: [0, 0, PI / 2] }); for (const s of [-1, 1]) k.add(R(.07, .17, .17, .02), 0x3f4a5a, { p: [.48 + s * .13, .15, .78], top: 0x7a8698 });
  return k.pop().mesh(VC, true, true);
}
/* 우리 집: 벽 · 지붕 · 문 색은 지금 쓰는 방 테마를 따라가요 */
function house(theme) {
  const h = THEME[theme] || THEME.wood, th = THEMES3D.forest, r = rnd(31), k = new Kit(), R = G.rbox, dark = mix(h.wall2, 0x3a2a22, .25);
  k.push([-1.2, 0, 2.5], 0, .84).add(R(2.34, .16, 1.84, .05), 0x9a9c8c, { p: [0, .08, 0], top: 0xc9c9b8 }).add(R(2.2, 1.3, 1.7, .05), h.wall, { p: [0, .75, 0], top: h.wall }).add(R(2.24, .3, 1.74, .04), h.wall2, { p: [0, .3, 0] });
  k.push([0, 1.86, 0], PI / 4).add(G.cone(4), dark, { s: [1.86, .95, 1.86], flat: true, top: mix(h.wall2, 0xffffff, .3) }).pop().add(R(.26, .6, .26, .04), 0xc9735a, { p: [.66, 1.95, -.3] }).add(R(.34, .1, .34, .03), 0xfff2dd, { p: [.66, 2.26, -.3] });
  k.add(R(.74, 1.16, .08, .03), h.trim, { p: [0, .7, .86] }).add(R(.6, 1.06, .08, .03), h.door, { p: [0, .67, .89] }).add(G.cyl(.12, .12, .04, 18), 0xcdeeff, { p: [0, .92, .93], r: [PI / 2, 0, 0], top: 0xffffff }).add(G.sph(8, 6), 0xffc93d, { p: [.2, .62, .95], s: .04 });
  for (const s of [-1, 1]) { k.add(R(.46, .46, .07, .03), h.trim, { p: [s * .74, .92, .86] }).add(R(.36, .36, .06, .02), 0xbfe6ff, { p: [s * .74, .92, .89], top: 0xffffff }).add(R(.04, .36, .03, .01), h.trim, { p: [s * .74, .92, .93] }).add(R(.5, .12, .16, .03), 0x9a6a43, { p: [s * .74, .62, .94] }); for (let i = 0; i < 3; i++) flower(k, s * .74 + (i - 1) * .14, .96, .62, r, .62); }
  return k.pop().mesh(VC, true, true);
}

/* 하늘빛 · 날씨 · 밤 등불은 스토리 지도와 같은 것을 써요 */
export class HubScene extends MapScene {
  constructor() { super(); this.camera.fov = 36; this.camera.near = 1; this.lamps.forEach(({ l, g }, i) => { const x = [-1.6, 1.6, -2.3, 2.3][i], z = [-3.7, -3.7, 3.6, 1.6][i]; l.position.set(x, 1.5, z); g.position.set(x, 1.1, z); }); }
  build() {
    if (this.ready) return; this.ready = true; this.scene.add(...ground(), arena(), tent()); this.rings = {}; const rim = clay(0xfff4e2);
    for (const id in SPOT) { const g = new T.Group(); g.add(mesh(G.cyl(.4, .45, .2, 28), clay(COL[id]), { p: [0, .13, 0], recv: true }), mesh(G.cyl(.5, .55, .12, 28), rim, { p: [0, .05, 0], recv: true })); g.position.copy(SPOT[id]); this.scene.add(g); this.rings[id] = g; }
  }
  /* o: {animal, skin, body, theme, weather, night} · 집 앞에서 광장 가운데로 걸어 나와요 */
  enter(o) {
    this.build(); this.o = o; this.then = this.place = null; if (this.theme !== o.theme) { this.theme = o.theme; if (this.house) { this.house.removeFromParent(); this.house.geometry.dispose(); } this.scene.add(this.house = house(o.theme)); }
    if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.scene.add(this.actor.root); this.actor.root.position.copy(SPOT.home); this.actor.root.rotation.y = this.ry = 0; this.z = 2.4; this.sky(o.weather, !!o.night); this.run([TURN.clone(), PLAZA.clone()]);
  }
  run(path) { this.path = path; this.actor.play('run', { speed: 1.1 }); }
  /* id 입구까지 걸어가고, 다 가면 then. 집은 모서리를 돌아서 가요 */
  walkPlace(id, then) {
    const p = this.actor.root.position, q = [], low = p.z > 1.9, far = p.distanceTo(PLAZA) > .9 && !this.path.length; this.place = id; this.then = then;
    if (id === 'home') { if (!low) { if (far) q.push(PLAZA.clone()); q.push(TURN.clone()); } } else { if (low && p.x < .25) q.push(TURN.clone()); if (low || far) q.push(PLAZA.clone()); }
    this.run([...q, SPOT[id].clone()]);
  }
  update(dt, t) {
    const c = this.camera, A = this.actor; this.z = damp(this.z, A ? A.root.position.z * .22 : 0, 2.5, dt); const z = this.z; c.position.set(Math.sin(t * .25) * .12, 11.6, z + 12.4); c.lookAt(0, .2, z - .5); this.L.d.position.set(4, 11, 3); this.L.d.target.position.set(0, 0, -1);
    if (A) {
      const p = A.root.position;
      if (this.path.length) { const q = this.path[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), st = 3.6 * dt; if (d > .001) this.ry = Math.atan2(dx, dz); if (d <= st) { p.x = q.x; p.z = q.z; this.path.shift(); if (!this.path.length) { const f = this.then; this.then = null; if (f) { this.ry = PI; A.play('idle'); f(); } else { this.ry = .1; A.play('happy', { once: true, dur: .9, then: () => A.play('wave') }); } } } else { p.x += dx / d * st; p.z += dz / d * st; } }
      else if (Math.random() < dt * .1 && (A.name === 'wave' || A.name === 'idle')) A.play(A.name === 'wave' ? 'idle' : 'wave');
      const on = Object.keys(SPOT).some(i => Math.hypot(SPOT[i].x - p.x, SPOT[i].z - p.z) < .45); p.y = damp(p.y, on ? .23 : .07, 14, dt) + (this.path.length ? Math.abs(Math.sin(t * 12)) * .02 : 0);
      const w = (this.ry - A.root.rotation.y + PI * 3) % (PI * 2) - PI; A.root.rotation.y += w * Math.min(1, dt * 10); A.update(dt);
    }
    for (const id in this.rings) this.rings[id].position.y = id === this.place || id === 'home' ? 0 : Math.abs(Math.sin(t * 2 + SPOT[id].x)) * .05;
    this.air(dt, t, z);
  }
}
