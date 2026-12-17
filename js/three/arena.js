/* 운동장 장면: 미니게임 · 한계 돌파 · 보스(1-10) · 대결 1·2판 · 협동 보스 · 대기방 */
import { T, G, Kit, VC, Burst, jitter, rnd, flatMat, glow, damp, clay, mesh } from './core.js';
import { makeActor } from './actors.js';
import { Monster } from './monsters.js';
import { THEMES3D, Sky, tree, pine, palm, rock, bush, tuft, flower, mushroom, lantern, catStatue, sea, mix, campfire } from './nature.js';

const bank = {};
function ground(themeId) {
  if (bank[themeId]) return bank[themeId];
  const th = THEMES3D[themeId], r = rnd(themeId.length * 3 + 2), g = new Kit(), p = new Kit(), beach = themeId === 'beach';
  g.add(new T.CylinderGeometry(26, 26, .4, 40), mix(th.grass[0], th.grass[1], .45), { p: [0, -.26, 0], top: mix(th.grass[0], th.grass[1], .72) });
  for (let ring = 0; ring < 5; ring++) { const n = ring ? ring * 7 : 1; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + ring * .4, d = ring * .78, c = th.slab[Math.floor(r() * 4)]; g.add(jitter(G.cyl(1, 1.05, .14, 7), .16, r() * 40), c, { p: [Math.cos(a) * d, -.06, Math.sin(a) * d], r: [0, r() * 6, 0], s: [.42, 1, .42], flat: true, top: mix(c, 0xffffff, .16) }); } }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; p.add(jitter(G.box(), .14, i), th.rock[0], { p: [Math.cos(a) * 3.9, .06, Math.sin(a) * 3.9], r: [0, -a, 0], s: [.42, .36, .95], flat: true, top: th.rock[1] }); }
  for (let i = 0; i < 15; i++) { const a = Math.PI + (i / 14 - .5) * 4.1 + Math.PI / 2, d = 7.4 + r() * 3.4, x = Math.cos(a) * d, z = -Math.abs(Math.sin(a) * d) + (i % 5 === 0 ? 0 : 0); if (Math.abs(x) < 2.4 && z > -8) continue; (beach ? palm : r() > .35 ? tree : pine)(p, x, z, 1.15 + r() * .6, th, r, 0); }
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 4.2, h = 3 + r() * 3.4; p.add(jitter(G.box(), .22, i + 4), th.rock[0], { p: [x, h / 2 - .4, -15 - r() * 2.5], s: [4.8, h, 4], flat: true, top: th.rock[1] }).add(jitter(G.box(), .12, i + 9), th.grass[0], { p: [x, h - .4, -15], s: [5.1, .6, 4.6], flat: true, top: th.grass[1] }); }
  for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = 4.3 + r() * 6; tuft(p, Math.cos(a) * d, Math.sin(a) * d, .9 + r() * .7, beach ? { grass: [0x5f9a4a, 0xb9dc6a] } : th, r, 0); }
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 4.4 + r() * 3.6; flower(p, Math.cos(a) * d, Math.sin(a) * d, 1 + r() * .5, r, 0); }
  for (const s of [-1, 1]) { bush(p, s * 4.6, -3.4, .62, th, r); rock(p, s * 5.4, -1.2, .7, th, r); lantern(p, s * 3.5, -3.1, 1.05, 0, -s); mushroom(p, s * 4.5, .6, 1.5, r); }
  if (!beach) { catStatue(p, -3.6, -6.2, 1.5, th, 1); catStatue(p, 3.6, -6.2, 1.5, th, -1); } else campfire(p, 3.4, -2.4, 1.5);
  return (bank[themeId] = { g: g.geo(), p: p.geo() });
}
const PAD = [0xff8a4c, 0x3fb58a, 0x5a9bff, 0xffc93d];

export class ArenaScene {
  constructor() { this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(46, .5, .1, 240); this.burst = new Burst(this.scene, 140); this.g = new T.Mesh(undefined, VC); this.p = new T.Mesh(undefined, VC); this.g.receiveShadow = this.p.receiveShadow = this.p.castShadow = true; this.scene.add(this.g, this.p); this.actors = []; this.pads = []; this.shake = 0; this.cx = { p: new T.Vector3(0, 1.3, 4.4), l: new T.Vector3(0, .8, 0) }; }
  setTheme(id) { if (this.themeId === id) return; this.themeId = id; if (this.sky) this.sky.dispose(); this.sky = new Sky(this.scene, id, { near: 14, far: 62, hillY: -2, area: 6 }); const q = ground(id); this.g.geometry = q.g; this.p.geometry = q.p; if (this.sea) this.sea.removeFromParent(); this.sea = null; }
  clear() { this.actors.forEach(a => a.dispose()); this.actors = []; if (this.boss) { this.boss.dispose(); this.boss = null; } this.pads.forEach(p => p.removeFromParent()); this.pads = []; }
  /* o: {layout: solo|boss|duel|coop|lobby, theme, players:[{animal,skin,body}], boss} */
  enter(o) {
    this.clear(); this.setTheme(o.theme || 'forest'); this.o = o; this.t0 = 0;
    const P = o.players, L = o.layout, n = P.length; let pos;
    if (L === 'solo') pos = [[0, 0, 0]];
    else if (L === 'boss') pos = [[-.72, 1.5, Math.PI - .45]];
    else if (L === 'duel') pos = [[-.72, .2, .12], [.72, .2, -.12]];
    else if (L === 'coop') pos = n === 2 ? [[-.75, 1.9, Math.PI - .2], [.75, 1.9, Math.PI + .2]] : n === 3 ? [[-1.15, 1.7, Math.PI - .35], [0, 2.3, Math.PI], [1.15, 1.7, Math.PI + .35]] : [[-1.35, 1.4, Math.PI - .4], [-.5, 2.2, Math.PI - .1], [.5, 2.2, Math.PI + .1], [1.35, 1.4, Math.PI + .4]];
    else pos = n <= 2 && !o.big ? [[-.72, 0, .18], [.72, 0, -.18]] : [[-.56, .6, .15], [.56, .6, -.15], [-1.24, -.9, .25], [1.24, -.9, -.25]];
    const slots = L === 'lobby' ? pos.length : n;
    for (let i = 0; i < slots; i++) { const q = pos[i], pad = new T.Group(), c = PAD[i % 4]; pad.add(mesh(G.cyl(.52, .58, .12, 28), clay(c), { p: [0, .05, 0], cast: false, recv: true }), mesh(G.cyl(.42, .42, .03, 28), clay(0xfff4e2), { p: [0, .12, 0], cast: false, recv: true })); pad.position.set(q[0], 0, q[1]); this.scene.add(pad); this.pads.push(pad); if (P[i]) this.join(i, P[i], q); }
    if (o.boss) { this.boss = new Monster(o.boss, o.boss === 'whale' ? 1.25 : .95); this.boss.root.position.set(0, 0, o.boss === 'whale' ? -3.4 : -2.5); this.scene.add(this.boss.root); }
    const C = { solo: [[0, 1.35, 4.3], [0, .62, 0]], boss: [[.35, 3.3, 8.5], [.02, -.1, -1]], duel: [[0, 1.6, 6.2], [0, .45, 0]], coop: [[0, 4.4, 9.4], [0, .6, -.6]], lobby: [[0, n > 2 || o.big ? 2.5 : 1.45, n > 2 || o.big ? 7 : 5.2], [0, n > 2 || o.big ? .1 : .25, 0]] }[L];
    this.cx.p.set(...C[0]); this.cx.l.set(...C[1]); this.camera.position.set(C[0][0] + 1.2, C[0][1] + .8, C[0][2] + 1.4);
  }
  join(i, d, q) { q = q || [this.pads[i].position.x, this.pads[i].position.z, 0]; const a = makeActor(d.animal, d.skin, d.body || 0); a.root.position.set(q[0], .13, q[1]); a.root.rotation.y = q[2]; a.base = q; this.scene.add(a.root); this.actors[i] = a; a.shadow.position.y = .02; a.play('idle'); return a; }
  rep(i, arch, dur = .46) { const a = this.actors[i]; if (!a) return; a.rep(arch, dur); this.burst.emit(new T.Vector3(a.root.position.x, .2, a.root.position.z), { n: 5, colors: [PAD[i % 4], 0xffffff], speed: 2.2, up: 1.8, size: .08, life: .45 }); }
  /* 공격이 날아가 몬스터가 맞아요 */
  hitBoss(i, big) { const b = this.boss, a = this.actors[i]; if (!b) return; const from = a ? a.root.position : new T.Vector3(); this.shots = this.shots || []; const m = glow([0xffd24a, 0x8ff7ff, 0xffa6cf, 0xb6ff8f][i % 4], big ? 1.5 : .9, 1); m.position.set(from.x, 1, from.z); this.scene.add(m); this.shots.push({ m, t: 0, big, from: m.position.clone() }); }
  bossAttack() { if (this.boss) { this.boss.attack(); this.atk = .42; } }
  emote(i, name, o) { const a = this.actors[i]; if (a) a.play(name, o); }
  confetti() { for (const x of [-1.4, 0, 1.4]) this.burst.emit(new T.Vector3(x, 2.4, 0), { n: 26, colors: [0xff6b5a, 0xffd166, 0x4fc3a1, 0x5aa9ff, 0xffffff], speed: 3.4, up: 4, size: .15, life: 1.7, grav: 4.5 }); }
  update(dt, t) {
    this.t0 += dt; this.actors.forEach(a => a && a.update(dt)); if (this.boss) this.boss.update(dt);
    if (this.shots) this.shots = this.shots.filter(s => { s.t += dt * 2.9; const q = Math.min(1, s.t), B = this.boss ? this.boss.root.position : s.from; s.m.position.set(s.from.x + (B.x - s.from.x) * q, 1 + Math.sin(q * Math.PI) * .8, s.from.z + (B.z + .9 - s.from.z) * q); if (q >= 1) { s.m.removeFromParent(); if (this.boss) { this.boss.hit(); this.burst.emit(s.m.position, { n: s.big ? 22 : 9, colors: [0xffe07a, 0xffffff, 0xffa6cf], speed: 4, up: 3, size: .17 }); this.shake = s.big ? .35 : .14; } return false; } return true; });
    if (this.atk > 0) { this.atk -= dt; if (this.atk <= 0) { this.shake = .4; this.actors.forEach((a, i) => a && this.burst.emit(a.root.position.clone().setY(.8), { n: 8, colors: [0xb79bff, 0xffffff], speed: 3, up: 2 })); } }
    this.shake = Math.max(0, this.shake - dt); const k = this.shake * .3, sway = Math.sin(t * .35) * .16, c = this.camera;
    c.position.set(damp(c.position.x, this.cx.p.x + sway, 3, dt) + (Math.random() - .5) * k, damp(c.position.y, this.cx.p.y, 3, dt) + (Math.random() - .5) * k, damp(c.position.z, this.cx.p.z * (c.aspect < .5 ? 1.06 : 1), 3, dt)); c.lookAt(this.cx.l);
    this.sky.follow(0, 0, dt, t); this.burst.update(dt);
  }
  exit() { if (this.shots) { this.shots.forEach(s => s.m.removeFromParent()); this.shots = []; } }
}

/* ---------- 보여 주기 장면: 가입 · 캐릭터 · 뽑기 · 결과 ---------- */
const BG = { cream: [0xffe3bd, 0xfff3e0, 0xf6cf9e], mint: [0x8fdcc0, 0xdff6ea, 0xa8dcc0], dream: [0x4a3f9e, 0x9d86e8, 0xf3b7d8], gold: [0xff9d3c, 0xffdf8a, 0xffc25a], blue: [0x4f9dea, 0xc7e8fb, 0x9bd0f2] };
export class ShowScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(34, .5, .1, 200); this.burst = new Burst(this.scene, 140);
    this.h = new T.HemisphereLight(0xffffff, 0xc9a98a, 1.7); this.d = new T.DirectionalLight(0xfff2dc, 2.6); this.d.position.set(2.5, 5, 4); this.d.castShadow = true; this.d.shadow.mapSize.set(1024, 1024); Object.assign(this.d.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: .5, far: 14 }); this.d.shadow.normalBias = .02; this.rim = new T.DirectionalLight(0xbfd6ff, 1.2); this.rim.position.set(-3, 3, -4); this.scene.add(this.h, this.d, this.rim);
    this.bg = new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } }, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b,c; varying vec3 v;\nvoid main(){ float h = v.y*2.4; vec3 k = h > 0. ? mix(b,a,smoothstep(0.,1.,h)) : mix(b,c,smoothstep(0.,1.,-h)); gl_FragColor = vec4(k,1.);\n#include <colorspace_fragment>\n}' })); this.scene.add(this.bg);
    this.ped = new T.Group(); this.ped.add(mesh(G.cyl(.78, .86, .16, 40), clay(0xfff4e2), { p: [0, -.08, 0], cast: false, recv: true }), mesh(G.cyl(.92, 1.0, .12, 40), clay(0xe2652c), { p: [0, -.2, 0], cast: false, recv: true }), mesh(G.cyl(6, 6, .02, 40), clay(0xffffff, { transparent: true, opacity: .18 }), { p: [0, -.27, 0], cast: false, recv: true })); this.scene.add(this.ped);
    const k = new Kit(), r = rnd(6); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, d = 2.6 + r() * 2.4; k.add(G.ico(i % 2), [0xffffff, 0xffe07a, 0xffc2d4, 0xbfe6ff][i % 4], { p: [Math.cos(a) * d, r() * 4 - .8, -1.6 - Math.abs(Math.sin(a)) * d], s: .05 + r() * .09, flat: true }); } this.stars = new T.Mesh(k.geo(), new T.MeshBasicMaterial({ vertexColors: true })); this.scene.add(this.stars);
    this.halo = glow(0xfff1c4, 5, .5); this.halo.position.set(0, .7, -1.6); this.scene.add(this.halo); this.actor = null; this.spin = 0; this.capsule = this.makeCapsule(); this.capsule.visible = false; this.scene.add(this.capsule);
  }
  makeCapsule() { // 꿈 캡슐
    const g = new T.Group(), top = new T.Group(), bot = new T.Group(), st = new T.MeshStandardMaterial({ color: 0xff8a4c, roughness: .35 }), wh = new T.MeshStandardMaterial({ color: 0xfff6e8, roughness: .35 }); this.capMat = st;
    top.add(new T.Mesh(new T.SphereGeometry(.5, 28, 14, 0, 6.283, 0, Math.PI / 2), st)); bot.add(new T.Mesh(new T.SphereGeometry(.5, 28, 14, 0, 6.283, Math.PI / 2, Math.PI / 2), wh)); const ring = new T.Mesh(new T.TorusGeometry(.5, .035, 10, 36), clay(0x3a2a22)); ring.rotation.x = Math.PI / 2; bot.add(ring);
    const pk = new Kit(); pk.add(G.sph(14, 10), 0x3a2a22, { p: [0, -.02, .505], s: [.1, .085, .035], top: 0x3a2a22 }); for (let i = 0; i < 4; i++) pk.add(G.sph(10, 8), 0x3a2a22, { p: [(i - 1.5) * .075, .095 + (i === 1 || i === 2 ? .028 : 0), .495], s: [.032, .04, .022], top: 0x3a2a22 }); bot.add(pk.mesh(VC, false, false));
    [top, bot].forEach(x => x.traverse(o => { o.castShadow = true; })); g.add(top, bot); g.top = top; g.bot = bot; g.position.y = .52; return g;
  }
  setBg(id) { const b = BG[id] || BG.cream, u = this.bg.material.uniforms; u.a.value.set(b[0]); u.b.value.set(b[1]); u.c.value.set(b[2]); }
  put(o) { if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body || 0); this.scene.add(this.actor.root); this.actor.root.rotation.y = this.spin = o.ry ?? .2; this.actor.play(o.pose || 'idle'); this.key = o.animal + o.skin; }
  /* o: {animal, skin, body, pose, bg, view:[높이 비율, 거리], ped} view = 캐릭터가 화면 어디쯤 오는지 */
  enter(o) { this.o = o; this.setBg(o.bg); this.mode = o.mode || 'show'; this.capsule.visible = false; this.gt = 0; this.drag = 0; this.ped.visible = o.ped !== false; this.put(o); if (o.mode === 'gacha') this.actor.root.visible = !o.hide; }
  swap(o) { this.put({ ...this.o, ...o }); this.actor.play('happy', { once: true, dur: 1 }); }
  /* 뽑기 연출: 캡슐이 흔들리다 열리고 동물이 나와요 */
  gacha(res, hex, done) { this.gt = 0; this.gm = { res, hex, done, open: false }; this.capMat.color.set(hex); this.capsule.visible = true; this.capsule.top.position.set(0, 0, 0); this.capsule.top.rotation.set(0, 0, 0); this.capsule.scale.setScalar(1); if (this.actor) this.actor.root.visible = false; }
  skipGacha() { if (this.gm && !this.gm.open) this.gt = Math.max(this.gt, 1.75); }
  turn(dx) { this.drag += dx * .011; }
  confetti() { for (const x of [-.8, 0, .8]) this.burst.emit(new T.Vector3(x, 1.7, -.2), { n: 26, colors: [0xff6b5a, 0xffd166, 0x4fc3a1, 0x5aa9ff, 0xffffff], speed: 2, up: 3, size: .09, life: 1.8, grav: 3.2 }); }
  update(dt, t) {
    const o = this.o || {}, c = this.camera, v = o.view || [.5, 5];
    if (this.gm) { const G_ = this.gm, K = this.capsule; this.gt += dt; const g = this.gt; if (!G_.open) { const k = Math.min(1, g / 1.7); K.position.y = .52 + Math.max(0, 1.6 - g * 5); K.rotation.z = Math.sin(g * 24) * .16 * k * k; K.rotation.y = Math.sin(g * 7) * .2; K.scale.setScalar(1 + Math.sin(g * 24) * .03 * k); this.halo.material.color.set(G_.hex); this.halo.material.opacity = .3 + k * .7; this.halo.scale.setScalar(4 + k * 4);
      if (g > 1.8) { G_.open = true; this.put({ ...o, ...G_.res, pose: 'happy' }); this.burst.emit(new T.Vector3(0, .7, 0), { n: 50, colors: [G_.hex, 0xffffff, 0xffe07a], speed: 3.4, up: 3.4, size: .12, life: 1.2 }); G_.done(); } }
      else { const k = Math.min(1, (g - 1.8) * 2.4); K.top.position.set(0, k * 1.8, -k * 1.2); K.top.rotation.x = -k * 2.4; K.scale.setScalar(Math.max(.001, 1 - k)); if (k >= 1) K.visible = false; const s = 1 - (1 - k) ** 3; this.actor.root.scale.setScalar(Math.max(.01, s * (this.actor.a ? this.actor.a.size || 1 : 1))); if (k >= 1) { this.gm = null; } } }
    else this.halo.scale.setScalar(5 + Math.sin(t * 1.4) * .3);
    if (this.actor) { this.spin += this.drag; this.drag *= .88; this.actor.root.rotation.y = this.spin + (o.auto ? Math.sin(t * .6) * .35 : 0); this.actor.update(dt); }
    this.stars.rotation.y = Math.sin(t * .2) * .1; this.stars.position.y = Math.sin(t * .7) * .06; this.burst.update(dt);
    const dist = v[1], H = 2 * Math.tan(c.fov * Math.PI / 360) * dist, off = (v[0] - .5) * H; c.position.set(Math.sin(t * .3) * .12, .75 + off + .25, dist); c.lookAt(0, .5 + off, 0);
  }
}
