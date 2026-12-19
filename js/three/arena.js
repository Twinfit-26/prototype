/* 운동장 장면: 미니게임 · 한계 돌파 · 보스(1-10) · 대결 1·2판 · 협동 보스 · 대기방 */
import { T, G, Kit, VC, Burst, jitter, rnd, flatMat, glow, damp, clay, mesh, hitStop } from './core.js';
import { makeActor } from './actors.js';
import { Monster } from './monsters.js';
import { THEMES3D, Sky, tree, pine, palm, rock, bush, tuft, mix } from './nature.js';
import { worldReady, onWorld, geo } from './world.js';
import { Yard, Runway, RACE, RACE_SKY } from './yard.js';

/* 모델을 아직 못 받았을 때만 쓰는 간단한 마당 */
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
  for (const s of [-1, 1]) { bush(p, s * 4.6, -3.4, .62, th, r); rock(p, s * 5.4, -1.2, .7, th, r); }
  return (bank[themeId] = { g: g.geo(), p: p.geo() });
}
const PAD = [0xff8a4c, 0x3fb58a, 0x5a9bff, 0xffc93d];
/* 보스가 덮어쓰는 이불 (높이 1 · 반지름 1, 보스 크기에 맞춰 늘려요) */
let coverG = null; const cover = () => coverG || (coverG = new T.LatheGeometry([[0, 1], [.3, .99], [.55, .9], [.72, .7], [.88, .35], [1, .02]].map(q => new T.Vector2(q[0], q[1])).reverse(), 30));
const PAL = [[-.82, -1, .2], [.82, -1, -.2], [-1.15, -2.2, .25], [1.15, -2.2, -.25]];   // 한계 돌파에서 친구가 서는 자리

export class ArenaScene {
  constructor() { this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(46, .5, .1, 240); this.burst = new Burst(this.scene, 140); this.g = new T.Mesh(undefined, VC); this.p = new T.Mesh(undefined, VC); this.g.receiveShadow = this.p.receiveShadow = this.p.castShadow = true; this.scene.add(this.g, this.p); this.yard = new Yard(this.scene); this.actors = []; this.pads = []; this.shake = 0; this.cx = { p: new T.Vector3(0, 1.3, 4.4), l: new T.Vector3(0, .8, 0) };
    onWorld(() => { if (!this.themeId) return; const id = this.themeId; this.themeId = null; this.setTheme(id); this.pads.forEach((p, i) => { p.removeFromParent(); this.pads[i] = this.pad(i, p.position.x, p.position.z); }); this.actors.forEach(a => { if (a) a.root.position.y = this.py; }); });   // 모델이 늦게 도착하면 그때 새 마당으로 바꿔요
  }
  setTheme(id) { if (this.themeId === id) return; this.themeId = id; if (this.sky) this.sky.dispose(); const on = worldReady(), far = on && id === 'beach';   // 노을 마당은 해가 막 진 뒤의 하늘(eve), 해변은 수평선까지 트이게 안개를 멀리 둬요
    this.sky = new Sky(this.scene, id === 'dusk' ? 'eve' : id, { near: far ? 24 : 14, far: far ? 120 : 62, hillY: -2, area: 6 }); this.py = on ? .2 : .13; this.g.visible = this.p.visible = !on;
    if (on) this.yard.set(id); else { const q = ground(id); this.g.geometry = q.g; this.p.geometry = q.p; }
  }
  /* 발판: 돌 고리 안에 자리 색을 칠한 판 (지도 발판과 같은 모양) */
  pad(i, x, z) {
    const p = new T.Group(), c = clay(PAD[i % 4]), rim = worldReady() && geo('padrim'), o = { cast: false, recv: true };
    if (rim) { const r = new T.Mesh(rim, VC); r.receiveShadow = true; r.scale.setScalar(.95); r.position.y = .05; p.add(mesh(G.cyl(.46, .5, .17, 28), c, { p: [0, .115, 0], ...o }), r); } else p.add(mesh(G.cyl(.52, .58, .12, 28), c, { p: [0, .05, 0], ...o }), mesh(G.cyl(.42, .42, .03, 28), clay(0xfff4e2), { p: [0, .12, 0], ...o }));
    p.position.set(x, 0, z); this.scene.add(p); return p;
  }
  clear() { this.actors.forEach(a => a.dispose()); this.actors = []; if (this.boss) { this.boss.dispose(); this.boss = null; } this.clearFx(); this.pads.forEach(p => p.removeFromParent()); this.pads = []; }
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
    for (let i = 0; i < slots; i++) { const q = pos[i]; this.pads.push(this.pad(i, q[0], q[1])); if (P[i]) this.join(i, P[i], q); }
    if (o.boss) { this.boss = new Monster(o.boss, o.boss === 'whale' ? 1.25 : .95); this.boss.root.position.set(0, 0, o.boss === 'whale' ? -3.4 : -2.5); this.scene.add(this.boss.root); }
    const C = { solo: [[0, 1.35, 4.3], [0, .62, 0]], boss: [[.35, 3.3, 8.5], [.02, -.1, -1]], duel: [[0, 1.6, 6.2], [0, .45, 0]], coop: [[0, 4.4, 9.4], [0, .6, -.6]], lobby: [[0, n > 2 || o.big ? 2.5 : 1.45, n > 2 || o.big ? 7 : 5.2], [0, n > 2 || o.big ? .1 : .25, 0]] }[L];
    this.cx.p.set(...C[0]); this.cx.l.set(...C[1]); this.camera.position.set(C[0][0] + 1.2, C[0][1] + .8, C[0][2] + 1.4);
  }
  join(i, d, q) { q = q || [this.pads[i].position.x, this.pads[i].position.z, 0]; const a = makeActor(d.animal, d.skin, d.body || 0); a.root.position.set(q[0], this.py, q[1]); a.root.rotation.y = q[2]; a.base = q; this.scene.add(a.root); this.actors[i] = a; a.shadow.position.y = .02; a.play('idle'); return a; }
  rep(i, arch, dur = .46) { const a = this.actors[i]; if (!a) return; a.rep(arch, dur); this.burst.emit(new T.Vector3(a.root.position.x, .2, a.root.position.z), { n: 5, colors: [PAD[i % 4], 0xffffff], speed: 2.2, up: 1.8, size: .08, life: .45 }); }
  /* 연속 성공 축하 (단계 1~3) */
  combo(i, c, hex) { const a = this.actors[i]; if (a) this.burst.emit(a.root.position.clone().setY(.8), { n: 12 + c * 8, colors: [hex, 0xffffff], speed: 2.4 + c * .6, up: 2.6 + c * .6, size: .1 + c * .02, life: .9 }); }
  /* 공격이 날아가 몬스터가 맞아요 */
  hitBoss(i, big) { const b = this.boss, a = this.actors[i]; if (!b) return; const from = a ? a.root.position : new T.Vector3(); this.shots = this.shots || []; const m = glow([0xffd24a, 0x8ff7ff, 0xffa6cf, 0xb6ff8f][i % 4], big ? 1.5 : .9, 1); m.position.set(from.x, 1, from.z); this.scene.add(m); this.shots.push({ m, t: 0, big, from: m.position.clone() }); }
  bossAttack() { if (this.boss) { this.boss.attack(); this.atk = .42; } }
  emote(i, name, o) { const a = this.actors[i]; if (a) a.play(name, o); }
  /* ---------- 보스의 예고와 기술 (규칙은 js/boss.js) ---------- */
  clearFx() { for (const k of ['cov', 'fly', 'ring', 'disc', 'wave']) { if (this[k]) this[k].removeFromParent(); this[k] = null; } this.raging = false; this.jp = null; this.dx = 0; this.tk = null; }
  /* 이불 덮어쓰기 → 당길수록(u 0~1) 흘러내리기 → 벗겨져 날아가기 */
  wrap(i) { const B = this.boss; if (!B) return; if (this.cov) this.cov.removeFromParent(); const g = B.in.children[0].geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 1.1, m = this.cov = new T.Mesh(cover(), clay([0xff8fab, 0xffd166, 0x7fe0c3][i % 3], { side: T.DoubleSide })); m.scale.set(r, b.max.y * 1.06, r); m.castShadow = true; B.in.add(m); this.covT = 0; this.covU = 0; }
  tug(u) { this.covU = u; this.shake = .1; if (this.boss) this.boss.hit(); }
  unwrap() { const m = this.cov; if (!m) return; this.cov = null; this.scene.attach(m); this.fly = m; this.flyT = 0; this.shake = .3; this.burst.emit(m.position.clone().setY(1.4), { n: 26, colors: [0xffffff, 0xfff1d6, 0xffa6cf], speed: 4, up: 4, size: .17, life: 1 }); }
  rage() { this.raging = true; this.shake = .5; if (this.boss) this.burst.emit(this.boss.root.position.clone().setY(1.4), { n: 40, colors: [0xff6b5a, 0xffc93d, 0xffffff], speed: 5, up: 5, size: .2, life: 1.1 }); }
  /* 덮치기: 뛰어올라 내 앞에 떨어졌다가 돌아가요 */
  stomp() { if (this.boss) { this.jp = 0; this.bz = this.boss.root.position.z; } }
  /* 예고 표시: guard 줄어드는 붉은 고리 · stomp 커지는 그림자 · wave 옆에서 밀려오는 파도. u = 0 시작 ~ 1 닿는 순간 · k 가 없으면 지워요 */
  tell(k, u = 0, side = 1) {
    this.tk = k; const a = this.actors[0]; if (!a) return; const x = a.base[0], z = a.base[1];
    if (!this.ring) { const M = c => flatMat(c, { transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }); this.ring = new T.Mesh(new T.RingGeometry(.86, 1, 40), M(0xff5a4a)); this.disc = new T.Mesh(new T.CircleGeometry(1, 36), M(0x1d1440)); for (const m of [this.ring, this.disc]) { m.rotation.x = -Math.PI / 2; this.scene.add(m); }
      this.wave = new T.Group(); const c = clay(0x3fa9e0, { transparent: true, opacity: .88 }), w = clay(0xffffff); this.wave.add(mesh(G.sph(22, 16), c, { p: [0, .5, 0], s: [.85, 1.15, 2], cast: false })); for (let i = -3; i < 4; i++) this.wave.add(mesh(G.sph(10, 8), w, { p: [0, 1.5 - Math.abs(i) * .13, i * .42], s: .24, cast: false })); this.scene.add(this.wave); }
    const r = this.ring, d = this.disc, w = this.wave; r.visible = k === 'guard' || k === 'stomp'; d.visible = k === 'stomp'; w.visible = k === 'wave';
    if (r.visible) { r.position.set(x, this.py + .05, z); r.scale.setScalar(2.1 - u * 1.4); r.material.opacity = .35 + u * .6; } if (d.visible) { d.position.set(x, this.py + .03, z); d.scale.setScalar(.2 + u * 1.05); d.material.opacity = .25 + u * .4; }
    if (w.visible) w.position.set(x + side * (.85 + (1 - u) * 4.6), Math.sin(this.t0 * 9) * .06 - (1 - u) * .35, z);
  }
  dodge(dir) { this.dx = dir * .95; }
  splash(side) { const a = this.actors[0]; if (a) this.burst.emit(new T.Vector3(a.base[0] + side * .5, .6, a.base[1]), { n: 26, colors: [0x7fd4f2, 0xffffff, 0x3fa9e0], speed: 4, up: 5, size: .17, life: .8 }); this.shake = .25; }
  /* 한계 돌파: 친구가 한 명 와서 같이 해요 (i = 1~4) */
  friend(i, d) { const q = PAL[i - 1]; if (!q || this.actors[i]) return; this.pads.push(this.pad(i, q[0], q[1])); const a = this.join(i, d, q); a.play('happy', { once: true, dur: 1 }); this.burst.emit(new T.Vector3(q[0], .6, q[1]), { n: 22, colors: [PAD[i % 4], 0xffffff, 0xffe07a], speed: 3, up: 3, size: .13, life: .9 }); }
  /* 협동: 모두 함께 한 번에 */
  union() { this.actors.forEach((a, i) => { if (!a) return; this.hitBoss(i, true); this.combo(i, 3, 0xffd65c); }); this.shake = .4; }
  fxTick(dt, t) {
    const B = this.boss, a = this.actors[0]; if (a && a.base && (this.dx || this.wasDx)) { this.wasDx = true; a.root.position.x = damp(a.root.position.x, a.base[0] + (this.dx || 0), 10, dt); if (!this.dx && Math.abs(a.root.position.x - a.base[0]) < .01) this.wasDx = false; }
    if (this.cov) { this.covT = Math.min(1, this.covT + dt * 3); this.cov.position.y = (1 - this.covT) ** 2 * 2.6 - this.covU * .5; this.cov.rotation.z = Math.sin(t * 22) * .05 * this.covU + this.covU * .16; }
    if (this.fly) { const m = this.fly; this.flyT += dt; m.position.x += dt * 3.4; m.position.y += dt * (4.2 - this.flyT * 7); m.rotation.z -= dt * 3.4; m.scale.multiplyScalar(1 - dt * 1.1); if (this.flyT > 1.1) { m.removeFromParent(); this.fly = null; } }
    if (!B || B.dead) return;
    if (this.raging) { B.mat.emissive.r += .16 + Math.sin(t * 9) * .1; if (Math.random() < dt * 14) this.burst.emit(new T.Vector3((Math.random() - .5) * 1.8, .4, B.root.position.z + .6), { n: 1, colors: [0xff6b5a, 0xffc93d], speed: .6, up: 3, size: .13, life: .8, grav: 1 }); }
    if (this.jp != null) { const was = this.jp; this.jp += dt; const u = this.jp / .42, p = B.root.position, lx = a ? a.base[0] * .6 : 0, lz = a ? a.base[1] - 1.5 : 0; if (u < 1) p.set(lx * u, Math.sin(u * Math.PI) * 1.9, this.bz + (lz - this.bz) * u); else { if (was / .42 < 1) { this.shake = .55; this.burst.emit(new T.Vector3(lx, .2, lz + .8), { n: 24, colors: [0xffffff, 0xe7dcc2, 0xb79bff], speed: 4.4, up: 2.2, size: .17 }); } const q = Math.min(1, (this.jp - .42 - .18) / .5), e = q > 0 ? q * q * (3 - 2 * q) : 0; p.set(lx * (1 - e), Math.sin(e * Math.PI) * .7, lz + (this.bz - lz) * e); if (q >= 1) { p.set(0, 0, this.bz); this.jp = null; } } }
  }
  confetti() { for (const x of [-1.4, 0, 1.4]) this.burst.emit(new T.Vector3(x, 2.4, 0), { n: 26, colors: [0xff6b5a, 0xffd166, 0x4fc3a1, 0x5aa9ff, 0xffffff], speed: 3.4, up: 4, size: .15, life: 1.7, grav: 4.5 }); }
  update(dt, t) {
    this.t0 += dt; this.actors.forEach(a => a && a.update(dt)); if (this.boss) this.boss.update(dt); this.fxTick(dt, t);
    if (this.shots) this.shots = this.shots.filter(s => { s.t += dt * 2.9; const q = Math.min(1, s.t), B = this.boss ? this.boss.root.position : s.from; s.m.position.set(s.from.x + (B.x - s.from.x) * q, 1 + Math.sin(q * Math.PI) * .8, s.from.z + (B.z + .9 - s.from.z) * q); if (q >= 1) { s.m.removeFromParent(); if (this.boss) { this.boss.hit(); this.burst.emit(s.m.position, { n: s.big ? 22 : 9, colors: [0xffe07a, 0xffffff, 0xffa6cf], speed: 4, up: 3, size: .17 }); this.shake = s.big ? .35 : .14; if (s.big) hitStop(.07); } return false; } return true; });
    if (this.atk > 0) { this.atk -= dt; if (this.atk <= 0) { this.shake = .4; this.actors.forEach((a, i) => a && this.burst.emit(a.root.position.clone().setY(.8), { n: 8, colors: [0xb79bff, 0xffffff], speed: 3, up: 2 })); } }
    this.shake = Math.max(0, this.shake - dt); const k = this.shake * .3, sway = Math.sin(t * .35) * .16, c = this.camera;
    c.position.set(damp(c.position.x, this.cx.p.x + sway, 3, dt) + (Math.random() - .5) * k, damp(c.position.y, this.cx.p.y, 3, dt) + (Math.random() - .5) * k, damp(c.position.z, this.cx.p.z * (c.aspect < .5 ? 1.06 : 1), 3, dt)); c.lookAt(this.cx.l);
    this.sky.follow(0, 0, dt, t); this.yard.tick(dt, t); this.burst.update(dt);
  }
  exit() { if (this.shots) { this.shots.forEach(s => s.m.removeFromParent()); this.shots = []; } }
}

/* ---------- 보여 주기 장면: 가입 · 캐릭터 · 뽑기 · 결과 ---------- */
const BG = { sky: [0x3f9be8, 0xbfe6ff, 0x9bdc7c], gym: [0x241f4e, 0x574796, 0xc9788f], night: [0x070a24, 0x1a1f5c, 0x4c3f92], cream: [0xffe3bd, 0xfff3e0, 0xf6cf9e], mint: [0x8fdcc0, 0xdff6ea, 0xa8dcc0], dream: [0x4a3f9e, 0x9d86e8, 0xf3b7d8], gold: [0xff9d3c, 0xffdf8a, 0xffc25a], blue: [0x4f9dea, 0xc7e8fb, 0x9bd0f2] };
const TIER_HEX = [0xdff6ea, 0x5aa9ff, 0xb07bff, 0xffc93d], P = new T.Vector3();   // 별똥별 색: 노멀 · 레어 · 에픽 · 전설
/* 보여 주기 장면의 자리. sky 하늘 시간대 · night 밤일 때 · yard 마당 모델 · way 달리기 코스('run' = 흘러가는 레이싱 트랙, 나머지는 도착 문 앞) · y 발 높이 보정
   c: 로 시작하면 코스의 도착 지점, a: 로 시작하면 전투장이에요 (운동한 곳에서 그대로 결과를 보여 줘요) */
const FAR = { near: 16, far: 70, hillY: -2, area: 6, rays: false }, SEA = { ...FAR, near: 24, far: 120 };
const PLACE = {
  race: { sky: 'dusk', opt: { near: 16, far: 60, hillY: -6, area: 6, sky: RACE_SKY }, way: 'run', old: 1 }, limit: { sky: 'eve', opt: { near: 14, far: 62, hillY: -2, area: 6 }, yard: 'dusk', y: -.09, old: 1 },
  shop: { sky: 'shop', night: 'night', opt: FAR, yard: 'shop', y: -.09 },
  'c:forest': { sky: 'forest', opt: FAR, way: 'forest' }, 'c:beach': { sky: 'beach', opt: SEA, way: 'beach' }, 'c:dusk': { sky: 'dusk', opt: FAR, way: 'dusk' },
  'a:forest': { sky: 'forest', opt: FAR, yard: 'forest', y: -.055 }, 'a:beach': { sky: 'beach', opt: SEA, yard: 'beach', y: -.075 }, 'a:dusk': { sky: 'eve', opt: FAR, yard: 'dusk', y: -.09 },
};
const RISE = [null, 'rare', 'epic', 'legend'], RISE_T = [.5, .7, 1.2, 1.8];   // 별이 닿은 뒤 밤이 희귀도 색의 낮으로 밝아지는 시간
export class ShowScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(34, .5, .1, 200); this.burst = new Burst(this.scene, 140); this.fx = new Burst(this.scene, 380);
    this.h = new T.HemisphereLight(0xffffff, 0xc9a98a, 1.7); this.d = new T.DirectionalLight(0xfff2dc, 2.6); this.d.position.set(2.5, 5, 4); this.d.castShadow = true; this.d.shadow.mapSize.set(1024, 1024); Object.assign(this.d.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: .5, far: 14 }); this.d.shadow.normalBias = .02; this.rim = new T.DirectionalLight(0xbfd6ff, 1.2); this.rim.position.set(-3, 3, -4); this.scene.add(this.h, this.d, this.rim);
    this.bg = new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } }, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b,c; varying vec3 v;\nvoid main(){ float h = v.y*2.4; vec3 k = h > 0. ? mix(b,a,smoothstep(0.,1.,h)) : mix(b,c,smoothstep(0.,1.,-h)); gl_FragColor = vec4(k,1.);\n#include <colorspace_fragment>\n}' })); this.scene.add(this.bg);
    this.ped = new T.Group(); this.ped.add(mesh(G.cyl(.78, .86, .16, 40), clay(0xfff4e2), { p: [0, -.08, 0], cast: false, recv: true }), mesh(G.cyl(.92, 1.0, .12, 40), clay(0xe2652c), { p: [0, -.2, 0], cast: false, recv: true }), mesh(G.cyl(6, 6, .02, 40), clay(0xffffff, { transparent: true, opacity: .18 }), { p: [0, -.27, 0], cast: false, recv: true })); this.scene.add(this.ped);
    /* 무대는 실제로 운동하는 곳 · 광장 상점과 같은 모델이에요(PLACE). 위의 bg · ped 와 아래의 track · gym · stars 는 모델을 아직 못 받았을 때만 보여요 */
    this.yard = new Yard(this.scene, -.09); this.way = new Runway(this.scene); this.sky = null; this.skies = []; this.live = null; this.stage = null; onWorld(() => { if (this.stage) this.setStage(this.stage, this.night, this.mood); });
    { const k = new Kit(); k.add(G.box(), 0x6fc060, { p: [0, -.06, -16], s: [30, .1, 48], top: 0x9bdc7c }); k.add(G.box(), 0xd9603a, { p: [0, -.03, -16], s: [3.2, .06, 48], top: 0xee7b4c }); for (const x of [-1.55, -.52, .52, 1.55]) k.add(G.box(), 0xfff4e2, { p: [x, 0, -16], s: [.055, .012, 48], top: 0xfff4e2 });
      for (const x of [-2.15, 2.15]) k.add(G.cyl(.11, .13, 3.2, 10), 0xff8a4c, { p: [x, 1.6, -19], top: 0xffb27a }); k.add(G.box(), 0xffe9c9, { p: [0, 3.05, -19], s: [4.7, .62, .24], top: 0xffffff });
      this.track = new T.Group(); this.track.add(k.mesh(VC, false, true));
      const d = new Kit(); for (let i = -1; i < 12; i++) { const z = -i * 3; for (const x of [-1.04, 0, 1.04]) d.add(G.box(), 0xffd9b8, { p: [x, 0, z], s: [.5, .014, .15], top: 0xffe6cf }); for (const s of [-1, 1]) { d.add(G.cone(8), 0xff8a4c, { p: [s * 2.1, .1, z - 1.5], s: [.13, .3, .13], top: 0xffc79a }); d.add(G.ico(1), 0x3e9a4a, { p: [s * (3.6 + (i % 3) * .7), .3, z - .6], s: [.5, .55, .5], top: 0x7fd06a, flat: true }); } }
      this.dash = d.mesh(VC, false, false); this.track.add(this.dash); this.track.rotation.y = RACE.ry; this.track.visible = false; this.scene.add(this.track);
      const m = new Kit(); m.add(G.cyl(6, 6, .02, 40), 0x2a2452, { p: [0, -.16, 0], top: 0x3a3270 }); m.add(G.cyl(1.55, 1.62, .15, 44), 0x3d4a8c, { p: [0, -.08, 0], top: 0x5666c2 }); m.add(G.cyl(1.22, 1.22, .02, 44), 0x6f80e0, { p: [0, -.008, 0], top: 0x8a9af0 });
      for (const s of [-1, 1]) { m.push([s * 1.18, .14, -.72]); m.add(G.cyl(.045, .045, .56, 8), 0xdfe3ee, { r: [0, 0, Math.PI / 2] }); for (const e of [-1, 1]) m.add(G.cyl(.15, .15, .1, 14), 0xff6b5a, { p: [e * .27, 0, 0], r: [0, 0, Math.PI / 2], top: 0xff8a7a }); m.pop(); }
      this.gym = new T.Group(); this.gymM = m.mesh(VC, false, true); this.gym.add(this.gymM); this.pulse = new T.Mesh(new T.RingGeometry(1.28, 1.42, 56), new T.MeshBasicMaterial({ color: 0xffd65c, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); this.pulse.rotation.x = -Math.PI / 2; this.pulse.position.y = .012; this.gym.add(this.pulse); this.gym.visible = false; this.scene.add(this.gym); }
    const k = new Kit(), r = rnd(6); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, d = 2.6 + r() * 2.4; k.add(G.ico(i % 2), [0xffffff, 0xffe07a, 0xffc2d4, 0xbfe6ff][i % 4], { p: [Math.cos(a) * d, r() * 4 - .8, -1.6 - Math.abs(Math.sin(a)) * d], s: .05 + r() * .09, flat: true }); } this.stars = new T.Mesh(k.geo(), new T.MeshBasicMaterial({ vertexColors: true })); this.scene.add(this.stars);
    this.halo = glow(0xfff1c4, 5, .5); this.halo.position.set(0, .7, -1.6); this.scene.add(this.halo); this.actor = null; this.spin = 0; this.sx = 0; this.zm = 1; this.onBeat = null;
    /* 뽑기 연출 도구: 별똥별 10개 · 퍼지는 고리 · 빛기둥 · 빛살 · 화면 번쩍 */
    const add = (o = {}) => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, ...o });
    this.met = Array.from({ length: 10 }, () => { const s = glow(0xffffff, 1, 0), c = glow(0xffffff, .4, 0); this.scene.add(s, c); return { s, c }; });
    this.rings = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.RingGeometry(.8, 1, 56), add()); m.rotation.x = -Math.PI / 2; m.position.y = .04; this.scene.add(m); return m; });
    this.pillar = glow(0xffffff, 1, 0); this.pillar.position.set(0, 5.4, -.1); this.scene.add(this.pillar);
    this.rays = new T.Group(); for (let i = 0; i < 12; i++) this.rays.add(new T.Mesh(new T.CircleGeometry(7, 1, i / 12 * 6.283, i % 2 ? .1 : .19), add())); this.rays.position.set(0, 1, -2.2); this.rays.visible = false; this.scene.add(this.rays);
    this.scene.add(this.camera); this.flash = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); this.flash.scale.set(6, 6, 1); this.flash.position.z = -1; this.flash.renderOrder = 99; this.flash.frustumCulled = false; this.camera.add(this.flash);
  }
  setBg(id) { const b = BG[id] || BG.cream, u = this.bg.material.uniforms; u.a.value.set(b[0]); u.b.value.set(b[1]); u.c.value.set(b[2]); }
  /* 하늘은 자리마다 하나씩 남겨 두고 켜고 꺼요 (뽑기를 빨리 넘기면 낮밤이 계속 바뀌어서). 두 개까지만 남겨요 */
  useSky(key, id, opt) {
    if (this.sky && this.sky.key === key) return; if (this.sky) this.sky.show(false); let q = key ? this.skies.find(s => s.key === key) : null;
    if (key && !q) { q = new Sky(this.scene, id, opt); q.key = key; q.id = id; } if (q) { this.skies = [q, ...this.skies.filter(s => s !== q)]; while (this.skies.length > 2) this.skies.pop().dispose(); q.show(true); } this.sky = q;
  }
  /* 무대를 켜고 꺼요(PLACE 의 이름): 무대일 때는 하늘 · 빛 · 안개를 그 시간대 것으로 바꾸고, 이 장면의 조명과 배경은 꺼 둬요. night = 등불 켠 밤 · mood = nature.js › MOODS */
  setStage(id, night = false, mood = null) {
    const p = PLACE[id], live = p && worldReady() ? id : null, bare = !live && !(p && p.old); this.stage = id; this.night = !!night; this.mood = mood; this.dawn = null; this.place = live ? p : null;
    if (live !== this.live) { this.live = live; this.yard.hide(); this.way.hide(); this.h.visible = this.d.visible = this.rim.visible = this.bg.visible = !live; if (live && p.way) this.way.show(p.way); if (live && p.yard) this.yard.set(p.yard, p.y); }
    if (live) { const dark = night && p.night; this.useSky(live + (dark ? '/n' : ''), dark || p.sky, p.opt); if (p.night) this.yard.lamps(dark ? 1 : 0); if (dark) this.sky.dawn(p.night, p.sky, null, 0); else this.toneNow(); } else this.useSky(null);
    this.track.visible = id === 'race' && !live; this.gym.visible = id === 'limit'; this.gymM.visible = !live; this.stars.visible = bare; this.halo.visible = live ? !p.old : id !== 'race'; this.ped.visible = bare && (this.o || {}).ped !== false;
  }
  toneNow() { if (this.place && !this.place.old) this.sky.tone([this.sky.id, this.mood]); }
  put(o) { if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body || 0); this.scene.add(this.actor.root); this.actor.root.rotation.y = this.spin = o.ry ?? .2; this.actor.play(o.pose || 'idle'); this.key = o.animal + o.skin; this.fall = null; if (this.dz) this.dz.visible = false; this.ct = 0; this.ci = 0; }
  /* o: {animal, skin, body, pose, stage, night, mood, view:[높이 비율, 거리], cy, bg, ped, slide} stage = 무대(PLACE) · view = 캐릭터가 화면 어디쯤 오는지 · cy = 카메라 높이 · bg · ped = 모델을 못 받았을 때의 배경색과 받침대 · slide = 옆에서 미끄러져 들어와요(-1 왼쪽 · 1 오른쪽) */
  enter(o) { this.o = o; this.endGacha(); this.setBg(o.bg); this.mode = o.mode || 'show'; this.gt = 0; this.drag = 0; this.setStage(o.stage || null, o.night, o.mood); this.halo.material.opacity = this.live ? 0 : .5; this.put(this.stage === 'race' ? { ...o, ry: RACE.ry } : o); this.hop = o.slide ? 0 : null; this.sx = (o.slide || 0) * 2.4; this.actor.root.position.x = this.sx; if (o.mode === 'gacha') this.actor.root.visible = !o.hide; }
  /* 너무 빨리 넘기면 어지러워서 넘어져요: 꽈당 → 머리 위에서 별이 뱅글뱅글 → 털고 일어나기 */
  tumble() {
    if (!this.actor || this.gm) return;
    if (!this.dz) { this.dz = new T.Group(); for (let i = 0; i < 3; i++) { const s = mesh(G.sph(6, 4), flatMat(i === 1 ? 0xffffff : 0xffc21a), { p: [Math.cos(i * 2.094) * .3, i * .05, Math.sin(i * 2.094) * .3], s: i === 1 ? .045 : .062, cast: false }); this.dz.add(s); } this.scene.add(this.dz); }
    this.fall = { t: 0, dir: Math.random() < .5 ? -1 : 1, hit: false }; this.hop = null; this.actor.play('sad');
  }
  fallTick(dt) {
    const f = this.fall, r = this.actor.root; f.t += dt;
    const a = f.t < .34 ? (f.t / .34) ** 2 : f.t < 1.9 ? 1 + Math.sin((f.t - .34) * 24) * .035 * Math.max(0, 1 - (f.t - .34) * 2.2) : Math.max(0, 1 - (f.t - 1.9) / .42);
    r.rotation.z = f.dir * a * 1.4; r.position.y = a * .2 + (f.t < .34 ? Math.sin(a * Math.PI) * .1 : 0);
    if (!f.hit && f.t >= .34) { f.hit = true; this.burst.emit(P.set(-f.dir * .5, .08, .25), { n: 14, colors: [0xffffff, 0xfff0c8, 0xffe066], speed: 1.6, up: 1.5, size: .1, life: .6, grav: 2.5 }); if (this.onBeat) this.onBeat('fall', 0); }
    const ry = r.rotation.y, on = f.t > .34 && f.t < 1.95; this.dz.visible = on; if (on) { this.dz.position.set(-f.dir * .88 * Math.cos(ry), .62, f.dir * .88 * Math.sin(ry) + .1); this.dz.rotation.y += dt * 7; }
    if (f.t >= 2.32) { this.fall = null; r.rotation.z = 0; r.position.y = 0; this.dz.visible = false; this.actor.play('happy', { once: true, dur: .9 }); this.ct = 0; }
  }
  swap(o) { this.put({ ...this.o, ...o }); this.actor.play('happy', { once: true, dur: 1 }); }
  /* 뽑기 연출: 밤하늘에서 별똥별이 별 돌판으로 떨어지고, 닿으면 동물이 나와요.
     tiers = 뽑은 것들의 희귀도(0 노멀 · 1 레어 · 2 에픽 · 3 전설). 1개면 별 하나, 10개면 별 소나기가 먼저 내려요.
     가장 높은 희귀도가 연출을 정해요: 별이 떨어지는 동안 색이 한 단계씩 올라가고(흰 → 파랑 → 보라 → 금), 닿을 때 고리 · 빛기둥 · 빛살 · 번쩍임이 달라져요 */
  gacha(res, tiers, done) {
    this.endGacha(); const best = Math.max(...tiers), many = tiers.length > 1, bi = tiers.indexOf(best), lead = many ? .14 * (tiers.length - 1) + .55 : .15, fall = [1.0, 1.4, 2.1, 3.0][best];
    const small = many ? tiers.filter((_, i) => i !== bi).map((tier, i, a) => { const u = a.length > 1 ? i / (a.length - 1) : .5, an = Math.PI * (.06 + .88 * u); return { tier, t0: .1 + i * .14, a: new T.Vector3(.7 + Math.random() * .7, 3.9 + Math.random() * .6, -3), b: new T.Vector3(Math.cos(an) * (i % 2 ? 1.25 : .85), .3, -.9 - Math.sin(an) * (i % 2 ? 1.5 : .8)), hit: false }; }) : [];
    this.gm = { res, done, best, many, small, lead, fall, t1: lead + fall, hold: [.14, .34, .7, 1.25][best], ups: [[], [.45], [.3, .62], [.24, .5, .76]][best], tier: 0, landed: false, open: false, flashV: 0, shake: 0, sx: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .25), rg: [] };
    this.gt = 0; this.setBg('night'); if (this.place && this.place.night) this.setStage(this.stage, true); if (this.actor) this.actor.root.visible = false;
  }
  skipGacha() { const m = this.gm; if (!m) return; this.gt = Math.max(this.gt, m.landed ? m.t1 + m.hold : m.t1 - .04); }
  endGacha() { this.gm = null; if (this.lv) { this.lv = null; this.toneNow(); if (this.actor) this.actor.root.position.y = 0; this.halo.material.color.set(0xfff1c4); this.halo.material.opacity = .5; } this.met.forEach(q => { q.s.material.opacity = q.c.material.opacity = 0; }); this.rings.forEach(r => { r.material.opacity = 0; }); this.pillar.material.opacity = 0; this.rays.visible = false; this.flash.material.opacity = 0; }
  /* 레벨업 연출: 금빛 기둥과 고리 속에서 세 번 뛰어올라요 (3.2초) */
  levelUp() { if (!this.actor || this.gm) return; this.endGacha(); this.lv = { t: 0, n: 0, f: 1 }; this.hop = null; this.pillar.material.color.set(0xffd65c); this.halo.material.color.set(0xffc93d); this.rings.forEach(r => r.material.color.set(0xffd65c)); this.rays.children.forEach((r, i) => r.material.color.set([0xffd65c, 0xfff2b8, 0xff9d3c][i % 3])); this.actor.play('happy'); this.confetti(); }
  lvTick(dt) {
    const L = this.lv, g = (L.t += dt), out = Math.min(1, Math.max(0, 3.2 - g) / .7), k = g / .62;
    if (this.place && !this.place.old) this.sky.tone([this.sky.id, this.mood], [this.sky.id, 'cheer'], Math.min(1, g * 4) * out);
    this.actor.root.position.y = k < 3 ? Math.abs(Math.sin(k * Math.PI)) * .55 : 0; if (Math.floor(k) > L.n && L.n < 3) { L.n++; this.fx.emit(P.set(0, .08, 0), { n: 22, colors: [0xffd65c, 0xffffff, 0xff9d3c], speed: 2.2, up: 2.6, size: .09, life: .9, grav: 4 }); }
    this.pillar.material.opacity = Math.min(1, g * 5) * out * .8; this.pillar.scale.set(2 + Math.sin(g * 20) * .12, 13, 1); this.rays.visible = true; this.rays.rotation.z += dt * .8; this.rays.children.forEach(r => { r.material.opacity = out * .24; });
    this.rings.forEach((r, i) => { const u = (g - i * .62) / .95; r.material.opacity = u > 0 && u < 1 ? (1 - u) * .9 : 0; r.scale.setScalar(.4 + Math.max(0, u) * 3.4); }); L.f = Math.max(0, L.f - dt * 2.6); this.flash.material.opacity = L.f * .6;
    if (Math.random() < dt * 22) this.fx.emit(P.set((Math.random() - .5) * 1.4, .1, (Math.random() - .5) * .8), { n: 2, colors: [0xffd65c, 0xffffff], speed: .6, up: 4, size: .08, life: 1, grav: 2.4 });
    if (g >= 3.2) this.endGacha();
  }
  beat(k, b) { if (this.onBeat) this.onBeat(k, b); }
  land(m) {
    const b = m.best, hex = TIER_HEX[b], L = this.met[0]; this.setBg(['mint', 'blue', 'dream', 'gold'][b]); if (this.place && this.place.night) this.dawn = { t: 0, T: RISE_T[b], mood: RISE[b] }; L.s.material.opacity = L.c.material.opacity = 0;
    this.fx.emit(P.set(0, .5, 0), { n: [18, 36, 72, 120][b], colors: [hex, 0xffffff, 0xffe07a], speed: 2.2 + b * .7, up: 2.6 + b * .6, size: .1 + b * .015, life: .9 + b * .25, grav: 4 });
    m.rg = [0, .16, .34, .52].slice(0, b + 1); m.flashV = [.14, .32, .62, 1.25][b]; m.shake = [0, .05, .15, .32][b]; this.pillar.material.color.set(hex); this.rings.forEach(r => r.material.color.set(hex)); this.rays.children.forEach((r, i) => r.material.color.set(b === 3 ? [0xffd65c, 0xfff2b8, 0xff9d3c][i % 3] : hex)); this.halo.material.color.set(hex); this.beat('land', b);
  }
  /* 별이 닿으면 등불 켠 밤이 희귀도 색의 낮으로 밝아져요: 노멀 맑은 하늘 · 레어 파랑 · 에픽 보라 · 전설 금빛 (희귀할수록 천천히) */
  dawnTick(dt) {
    const d = this.dawn, u = Math.min(1, (d.t += dt) / d.T), k = u * u * (3 - 2 * u), p = this.place;
    if (u >= 1) { this.setStage(this.stage, false, d.mood); return; }   // 다 밝았으면 같은 모습의 낮 하늘로 바꿔 놓아요
    this.sky.dawn(p.night, p.sky, d.mood, k); this.yard.lamps(1 - k);
  }
  gachaTick(dt) {
    const m = this.gm, g = (this.gt += dt), b = m.best, PI = Math.PI;
    /* 10회: 작은 별들이 먼저 차례로 내려앉아 색으로 희귀도를 보여 줘요 */
    m.small.forEach((q, i) => { const u = (g - q.t0) / .85, st = this.met[i + 1], hex = TIER_HEX[q.tier]; if (u <= 0) return; st.s.material.color.set(hex);
      if (u < 1) { P.lerpVectors(q.a, q.b, u * u); P.y += Math.sin(u * PI) * .5; st.s.position.copy(P); st.c.position.copy(P); st.s.material.opacity = .95; st.c.material.opacity = 1; st.s.scale.setScalar(.9 + q.tier * .35); st.c.scale.setScalar(.3); this.fx.emit(P, { n: 1, colors: [hex, 0xffffff], speed: .4, up: .2, size: .06, life: .45, grav: 1, spread: .05 }); }
      else { if (!q.hit) { q.hit = true; this.fx.emit(q.b, { n: 8 + q.tier * 6, colors: [hex, 0xffffff], speed: 1.4, up: 1.7, size: .07, life: .6, grav: 4 }); this.beat('tick', q.tier); } P.copy(q.b); P.y = .34 + Math.sin(g * 3 + i) * .07; st.s.position.copy(P); st.c.position.copy(P); st.s.material.opacity = m.open ? Math.max(0, st.s.material.opacity - dt * 1.5) : .85; st.c.material.opacity = st.s.material.opacity; st.s.scale.setScalar(.7 + q.tier * .32 + Math.sin(g * 5 + i) * .06); st.c.scale.setScalar(.22); } });
    /* 가장 좋은 별: 떨어지면서 색이 한 단계씩 올라가요 */
    if (g >= m.lead && !m.landed) {
      const u = Math.min(1, (g - m.lead) / m.fall), L = this.met[0], e = b >= 2 ? u * u * (3 - 2 * u) : u * u, sp = (1 - u) * [.14, .2, .42, .56][b], an = u * 6.283 * [1, 1.25, 2, 3][b];   // 화면 위쪽에서 들어와 빙글 돌며 받침대로 내려와요(희귀할수록 크게, 여러 바퀴)
      const top = this.place ? 3.4 : 3.05; P.set(m.sx * (1 - e) + Math.sin(an) * sp, top + (.6 - top) * e, -1.7 * (1 - e) + Math.cos(an) * sp * .6);
      const tier = m.ups.filter(x => x <= u).length; if (tier > m.tier) { m.tier = tier; m.flashV = Math.max(m.flashV, tier === b ? .5 : .28); m.shake = Math.max(m.shake, .03 * tier); this.fx.emit(P, { n: 14 + tier * 8, colors: [TIER_HEX[tier], 0xffffff], speed: 2 + tier * .4, up: 1.5, size: .09, life: .6, grav: 2 }); this.beat('up', tier); }
      const hex = TIER_HEX[m.tier]; L.s.position.copy(P); L.c.position.copy(P); L.s.material.color.set(hex); L.s.material.opacity = 1; L.c.material.opacity = 1; L.s.scale.setScalar(1.5 + m.tier * .65 + Math.sin(g * 30) * .12); L.c.scale.setScalar(.5 + m.tier * .12);
      this.fx.emit(P, { n: 2 + m.tier, colors: [hex, 0xffffff, hex], speed: .35 + m.tier * .15, up: .5, size: .08 + m.tier * .02, life: .7 + m.tier * .15, grav: .5, spread: .1 });
      this.halo.material.color.set(hex); this.halo.material.opacity = .25 + u * .5; this.halo.scale.setScalar(4 + u * 3);
      if (u >= 1) { m.landed = true; this.land(m); }
    }
    if (m.landed) { const s = g - m.t1;
      this.rings.forEach((r, i) => { const d = m.rg[i], k = d == null ? -1 : (s - d) / (.7 + b * .14); if (k <= 0 || k >= 1) { r.material.opacity = 0; return; } r.scale.setScalar(.4 + k * (2.6 + b * 1.2)); r.material.opacity = (1 - k) * .9; });
      const pk = b >= 1 ? Math.max(0, 1 - s / (b >= 2 ? 2.2 + b * .6 : .75)) : 0; this.pillar.material.opacity = pk * (.5 + b * .16); this.pillar.scale.set((.9 + b * .7) * (1 + Math.sin(g * 22) * .06), 13, 1);
      const rk = b >= 2 ? Math.min(1, s * 3) * Math.max(0, 1 - Math.max(0, s - (b === 3 ? 3.4 : 1.7)) / .8) : 0; this.rays.visible = rk > 0; this.rays.rotation.z += dt * (b === 3 ? .9 : .5); this.rays.children.forEach(r => { r.material.opacity = rk * (b === 3 ? .3 : .17); });
      if (b === 3 && s < 2 && Math.random() < dt * 18) this.fx.emit(P.set((Math.random() - .5) * 1.8, .1, (Math.random() - .5) * .8), { n: 5, colors: [0xffd65c, 0xffffff, 0xff9d3c, 0xff8fd0, 0x8fd0ff], speed: 1, up: 5, size: .09, life: 1.1, grav: 3 });
      if (!m.open && s >= m.hold) { m.open = true; this.put({ ...this.o, ...m.res, pose: 'happy' }); this.actor.root.scale.setScalar(.01); if (b >= 1) this.confetti(); m.done(); }
      if (m.open && this.actor) { const k = Math.min(1, (s - m.hold) * 2.6), z = (1 - (1 - k) ** 3) * (1 + Math.sin(k * PI) * .14); this.actor.root.scale.setScalar(Math.max(.01, z * (this.actor.a ? this.actor.a.size || 1 : 1))); }
      this.halo.material.opacity = .8; this.halo.scale.setScalar(6 + b);
      if (s > m.hold + (b === 3 ? 4.4 : b === 2 ? 2.9 : 1.4)) { this.endGacha(); return; }
    }
    m.flashV = Math.max(0, m.flashV - dt * (m.landed && b === 3 ? .95 : 2.3)); this.flash.material.opacity = Math.min(1, m.flashV); m.shake = Math.max(0, m.shake - dt * .28);
  }
  turn(dx) { this.drag += dx * .011; }
  confetti() { for (const x of [-.8, 0, .8]) this.burst.emit(new T.Vector3(x, 1.7, -.2), { n: 26, colors: [0xff6b5a, 0xffd166, 0x4fc3a1, 0x5aa9ff, 0xffffff], speed: 2, up: 3, size: .09, life: 1.8, grav: 3.2 }); }
  update(dt, t) {
    const o = this.o || {}, c = this.camera, v = o.view || [.5, 5], m = this.gm;
    if (m) this.gachaTick(dt); else this.halo.scale.setScalar(5 + Math.sin(t * 1.4) * .3);
    if (this.sky) { this.sky.follow(0, 0, dt, t); this.way.tick(dt, t); this.yard.tick(dt, t); if (this.dawn) this.dawnTick(dt); }
    if (this.place && !m && !this.lv) this.halo.material.opacity = damp(this.halo.material.opacity, 0, 3, dt);
    if (this.stage === 'race') { this.dash.position.z = 3 - (t * 4.67) % 3; this.spin = damp(this.spin, RACE.ry, 2.5, dt); if (Math.random() < dt * 10) this.burst.emit(P.set((Math.random() - .5) * .3, .06, -.3), { n: 1, colors: [0xfff4e2, 0xffd9b8], speed: .5, up: .7, size: .07, life: .5, grav: 1.5 }); }
    else if (this.stage === 'limit') { const q = (t * .85) % 1; this.pulse.scale.setScalar(1 + q * .55); this.pulse.material.opacity = (1 - q) * .5; }
    if (this.actor) { this.spin += this.drag; this.drag *= .88; this.sx = damp(this.sx, 0, 11, dt); this.actor.root.position.x = this.sx; this.actor.root.rotation.y = this.spin + (o.auto ? Math.sin(t * .6) * .35 : 0) - this.sx * .5;
      if (this.fall) this.fallTick(dt);
      else if (this.hop != null) { this.hop += dt; const k = this.hop / .46; if (k >= 1) { this.hop = null; this.actor.root.position.y = 0; this.burst.emit(P.set(0, .05, .2), { n: 8, colors: [0xffffff, 0xfff0c8], speed: 1.1, up: .9, size: .08, life: .45, grav: 2 }); } else this.actor.root.position.y = Math.sin(k * Math.PI) * .34; }   // 넘어올 때 폴짝 뛰어 들어와요
      else if (o.cycle && !m && this.mode === 'show') { this.ct += dt; if (this.ct > 2.6) { this.ct = 0; this.ci = (this.ci + 1) % o.cycle.length; this.actor.play(o.cycle[this.ci]); } }   // 뽑기마다 정해진 동작을 차례로 보여 줘요
      if (this.lv) this.lvTick(dt);
      this.actor.update(dt); }
    this.stars.rotation.y = Math.sin(t * .2) * .1; this.stars.position.y = Math.sin(t * .7) * .06; this.burst.update(dt); this.fx.update(dt);
    const g = this.gm, sh = g ? g.shake : 0; this.zm = damp(this.zm, g && g.landed && g.best === 3 ? .86 : g && !g.landed && !g.many ? 1.12 : 1, 3, dt);
    const dist = v[1] * this.zm, sway = Math.sin(t * .3) * .12 + (Math.random() - .5) * sh, jolt = (Math.random() - .5) * sh;
    if (this.place && !this.place.old) {   // 카메라 높이를 정해 두고, 캐릭터 가운데(높이 .5)가 화면의 v[0] 자리에 오게 고개만 숙이거나 들어요
      const cy = o.cy ?? .85, a = Math.atan2(.5 - cy, dist) - Math.atan((.5 - v[0]) * 2 * Math.tan(c.fov * Math.PI / 360)); c.position.set(sway, cy + jolt, dist); c.lookAt(0, cy + Math.tan(a) * dist, 0); return;
    }
    const H = 2 * Math.tan(c.fov * Math.PI / 360) * dist, off = (v[0] - .5) * H; c.position.set(sway, .75 + off + .25 + (this.live ? this.live === 'race' ? RACE.up : .3 : 0) + jolt, dist); c.lookAt(0, .5 + off, 0);
  }
}
