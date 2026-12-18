/* 캐릭터: 헬냥이(glb 모델) + 클레이 동물(도형으로 조립). 모두 play(이름) · rep(동작) · update(dt) 로 움직여요 */
import { T, G, Kit, blobShadow, clamp } from './core.js';
import { pose, HALF } from './poses.js';
import { ANIMAL } from '../data.js';
import { solve, LIMBS } from './landmarks.js';

/* 뼈대가 있는 모델(아트토이): 동물 id → 파일 이름. 뼈 이름 · 동작 이름이 모두 같아서 같은 코드로 움직여요 */
export const TOYS = { cat: 'cat', dog: 'corgi', turtle: 'turtle', wolf: 'wolf' };
const SRC = {}, srcP = {};
export function loadToy(id) {
  const f = TOYS[id]; if (!f) return Promise.resolve(null);
  return srcP[id] || (srcP[id] = Promise.all([new T.GLTFLoader().loadAsync(`assets/${f}.glb?v=3`), new T.TextureLoader().loadAsync(`assets/${f}-basic.webp?v=3`)]).then(([gltf, tex]) => {
    tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    /* 쉬는 자세의 뼈: 모델 기준 회전(q) · 자리(p) · 끝을 보는 방향(dir) */
    const rest = {}; gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => { if (o.isBone) rest[key(o)] = { q: o.getWorldQuaternion(new T.Quaternion()), p: o.getWorldPosition(new T.Vector3()), up: o.parent.isBone ? key(o.parent) : null, at: o.position.clone() }; });
    const dirs = {}, end = { upperarm: 'forearm', forearm: 'hand', thigh: 'shin', shin: 'foot' };
    for (const [b] of LIMBS) for (const s of 'LR') { const r = rest[b + s]; dirs[b + s] = r.dir = end[b] ? rest[end[b] + s].p.clone().sub(r.p).normalize() : new T.Vector3(0, 1, 0).applyQuaternion(r.q); }
    return SRC[id] = { gltf, tex, rest, dirs, clips: Object.fromEntries(gltf.animations.map(a => [a.name, a])) };
  }));
}
export const loadCat = () => loadToy('cat');
/* 나머지 모델은 뒤에서 받아요. 못 받은 동물은 예전 도형 모델로 나와요 */
export const loadToys = () => Promise.all(Object.keys(TOYS).map(id => loadToy(id).then(() => id, e => { console.warn('모델', id, e); return null; })));
const key = o => o.name.replace(/[._]/g, '');
const CLIP = { idle: 'idle', walk: 'walk', run: 'run', squat: 'squat', jack: 'jumping_jack', happy: 'happy', wave: 'wave', sit: 'sit', sleep: 'sleep', eat: 'eat', ball: 'play_ball', pet: 'pet_react', beg: 'beg' };
const PERIOD = { idle: 2.2, walk: .62, run: .46, happy: .9, wave: 1.6, sleep: 3.4, sit: 2.6, eat: 1.4, plank: 1.6, guard: 1, cheer: .9, sad: 2.4, stretch: 2, chair: 2.6, type: 1.1, lie: 3.6, flop: 2.6 };
const XA = new T.Vector3(1, 0, 0), ZA = new T.Vector3(0, 0, 1), qa = new T.Quaternion(), qp = new T.Quaternion(), qr = new T.Quaternion(), qt = new T.Quaternion(), ax = new T.Vector3();
const ZERO = [0, 0];

class Actor {
  constructor() {
    this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt);
    this.name = 'idle'; this.t = 0; this.cur = {}; this.last = {}; this.once = null; this.speed = 1; this.repQ = null; this.blend = 1; this.sideFlip = false;
    this.shadow = blobShadow(.95, .34); this.root.add(this.shadow);
  }
  play(name, { speed = 1, once = false, dur = 1, then = null } = {}) {
    if (this.name === name && !once && !this.once && !this.repQ) { this.speed = speed; return; }
    this.last = { ...this.cur }; this.blend = 0;
    this.name = name; this.speed = speed; this.t = 0; this.once = once ? { dur, then } : null; this.repQ = null;
    if (this.clip) this.clip(name);
  }
  /* 동작 한 번 (미니게임 · 전투). dur 초 동안 0→1 */
  rep(move, dur = .5) {
    this.last = { ...this.cur }; this.blend = .4; this.name = move; this.t = 0; this.once = null; this.speed = 1; this.sideFlip = !this.sideFlip;
    this.repQ = { dur, side: this.sideFlip };
    if (this.clip) this.clip(null);
  }
  /* 자세 하나에 멈춰요 (썸네일) */
  freeze(move, p) { this.repQ = null; this.once = null; this.name = move; this.blend = 1; if (this.clip) this.clip(null, true); this.apply(pose(move, p), 0); }
  update(dt) {
    this.t += dt * this.speed; this.blend = Math.min(1, this.blend + dt * 7);
    let p;
    if (this.repQ) { p = clamp(this.t / this.repQ.dur, 0, 1); if (HALF.has(this.name)) p = Math.min(.4999, p * .5) + (this.repQ.side ? .5 : 0); }
    else if (this.once) { p = clamp(this.t / this.once.dur, 0, 1); if (p >= 1) { const th = this.once.then; this.once = null; this.play('idle'); if (th) th(); p = 0; } }
    else p = (this.t / (PERIOD[this.name] || 1.2)) % 1;
    this.apply(pose(this.name, p), dt);
  }
  mix(q) {
    const l = this.last, b = this.blend * this.blend * (3 - 2 * this.blend);
    const m = (k, d) => { const a = l[k] ?? d, c = q[k] ?? d; return a + (c - a) * b; }, v = k => { const a = l[k] || ZERO, c = q[k] || ZERO; return [a[0] + (c[0] - a[0]) * b, a[1] + (c[1] - a[1]) * b]; };
    return (this.cur = { y: m('y', 0), x: m('x', 0), sq: m('sq', 1), lean: m('lean', 0), tilt: m('tilt', 0), twist: m('twist', 0), pitch: m('pitch', 0), hx: m('hx', 0), aL: v('aL'), aR: v('aR'), lL: v('lL'), lR: v('lR'), eL: m('eL', 0), eR: m('eR', 0), kL: m('kL', 0), kR: m('kR', 0), pl: m('pl', 0) });
  }
  frame(o) {
    const k = this.tilt, w = 1 + (1 - o.sq) * .45;
    k.position.set(o.x, o.y, 0); k.rotation.set(o.lean * this.leanK + o.pitch, o.twist, o.tilt); k.scale.set(w, o.sq, w);
    this.shadow.material.opacity = clamp(.36 - o.y * .25, .08, .36);
  }
  setBody() {}
  get hip() { return .155; }
  get thigh() { return .1; }
  /* 카메라 랜드마크 33점을 따라 해요. 뼈대가 있는 캐릭터만 할 수 있어요 */
  follow() { return false; }
  dispose() { this.face(null); this.root.removeFromParent(); this.shadow.material.dispose(); }
  /* 표정: 눈 위에 덧그림을 붙였다가 dur초 뒤에 원래 얼굴로 돌아와요.
     smile 눈웃음 · cry 눈물 · wow 놀람 · love 하트 · angry 화남 · sleepy 졸림 */
  face(kind, dur = 2.6) {
    clearTimeout(this.fxTm); if (this.fx) { this.fx.removeFromParent(); this.fx.geometry.dispose(); this.fx = null; } this.faceNow = null;
    const s = kind && this.faceSpec && this.faceSpec(); if (!s || !FACE[kind]) return;
    this.fx = new T.Mesh(faceGeo(kind, s), fur); s.at.add(this.fx); this.faceNow = kind; this.fxTm = setTimeout(() => this.face(null), dur * 1000);
  }
}
/* 눈 자리(x · y · z)와 눈 크기(w · h), 눈 둘레 털색(col)을 받아 표정 도형을 만들어요 */
const FACE = {
  smile: (k, X, y, z, u) => k.add(G.tor(.024, .0078, Math.PI, 10), DARK, { p: [X, y - .012 * u, z + .027 * u], s: u }),                                   // ∩ 눈웃음
  cry: (k, X, y, z, u) => k.add(G.cap(.0075, .034, 6), DARK, { p: [X, y + .008 * u, z + .027 * u], r: [0, 0, Math.PI / 2], s: u }).add(G.cap(.0085, .05, 6), 0x6ec3ff, { p: [X, y - .03 * u, z + .024 * u], s: u, top: 0xbfe6ff }).add(G.sph(12, 8), 0x6ec3ff, { p: [X, y - .07 * u, z + .02 * u], s: [.013 * u, .017 * u, .011 * u], top: 0xbfe6ff }),   // ㅠㅠ
  wow: (k, X, y, z, u) => k.add(G.sph(12, 8), 0xffffff, { p: [X, y, z + .008 * u], s: [.037 * u, .043 * u, .024 * u], top: 0xffffff }).add(G.sph(12, 8), DARK, { p: [X, y, z + .028 * u], s: [.012 * u, .013 * u, .008 * u] }),   // 동그랗게 뜬 눈
  love: (k, X, y, z, u) => { const a = .028 * u, c = 0xff4f86, t = { top: 0xff86ab }; k.add(G.box(), c, { p: [X, y - .006 * u, z + .026 * u], r: [0, 0, Math.PI / 4], s: [a, a, .014 * u], ...t }); for (const q of [-1, 1]) k.add(G.sph(12, 8), c, { p: [X + q * a * .354, y - .006 * u + a * .354, z + .026 * u], s: [a * .5, a * .5, .0075 * u], ...t }); },   // 하트 눈
  angry: (k, X, y, z, u, sd) => k.add(G.cap(.0085, .04, 6), DARK, { p: [X - sd * .004 * u, y + .05 * u, z + .022 * u], r: [.15, 0, Math.PI / 2 + sd * .52], s: u }),   // 찌푸린 눈썹 (눈은 그대로)
  sleepy: (k, X, y, z, u) => k.add(G.cap(.0072, .036, 6), DARK, { p: [X, y - .004 * u, z + .027 * u], r: [0, 0, Math.PI / 2], s: u }),                         // ㅡ ㅡ
};
function faceGeo(kind, { x, y, z, w, h, col }) {
  const k = new Kit(), u = w / .031;
  for (const sd of [-1, 1]) { if (kind !== 'angry' && kind !== 'wow') k.add(G.sph(14, 10), col, { p: [sd * x, y, z - .006 * u], s: [w * 1.34, h * 1.3, .03 * u] }); FACE[kind](k, sd * x, y, z, u, sd); }
  return k.geo();
}

/* 머리가 커서 팔을 곧게 들면 머리에 묻혀요. 위로 갈수록 덜 올려요 */
const reach = v => v > 1.7 ? 1.7 + (v - 1.7) * .6 : v;

/* ---------- 헬냥이 ---------- */
export const CAT_SKIN = { basic: 0xffffff, silver: 0xb4c4e0, mint: 0xa0f0cc, sakura: 0xffbcd2, night: 0x7f8bd0 };
/* 눈 자리(머리뼈 기준 x · y · z)와 눈 크기(w · h), 눈 둘레 털색: 모델에서 잰 값 */
const EYES = { cat: [.118, .167, .192, .036, .037, 0xba9a63], dog: [.1145, .162, .172, .033, .03, 0xb07436], turtle: [.12, .136, .212, .033, .035, 0x6d937d], wolf: [.102, .185, .168, .033, .03, 0xbcb8b4] };
class Cat extends Actor {
  constructor(id = 'cat', skin = 'basic', body = 0) {
    super(); this.leanK = .55; this.toy = id; const catSrc = this.src = SRC[id];
    this.skinC = (id === 'cat' ? CAT_SKIN[skin] : ((ANIMAL[id].skins || []).find(s => s.id === skin) || {}).tint) ?? 0xffffff;
    const m = T.cloneSkinned(catSrc.gltf.scene); this.tilt.add(m); this.b = {};
    const mat = new T.MeshPhysicalMaterial({ map: catSrc.tex, color: this.skinC, roughness: .82, sheen: .7, sheenRoughness: .55, sheenColor: new T.Color(0xffe6d0) });
    m.traverse(o => { if (o.isBone) this.b[key(o)] = o; if (o.isMesh) { o.material = mat; o.castShadow = true; o.frustumCulled = false; this.sk = o; } });
    this.mx = new T.AnimationMixer(m); this.act = {}; this.mat = mat; this.m = m; this.setBody(body); this.clip('idle');
  }
  faceSpec() { const [x, y, z, w, h, c] = EYES[this.toy]; return { at: this.b.head, x, y, z, w, h, col: new T.Color(c).multiply(new T.Color(this.skinC)).getHex() }; }   // 눈 자리는 cat.glb에서 잰 값(머리뼈 기준)
  get hip() { return this.src.rest.thighL.p.y; }
  get thigh() { return this.src.rest.shinL.p.distanceTo(this.src.rest.thighL.p); }
  setBody(v) { const d = this.sk.morphTargetDictionary || {}, f = this.sk.morphTargetInfluences; if (!f) return; if (d.fat != null) f[d.fat] = Math.max(0, v); if (d.thin != null) f[d.thin] = Math.max(0, -v); }
  clip(name, still) {
    const real = CLIP[name], c = real || 'idle';
    if (!this.act[c]) this.act[c] = this.mx.clipAction(this.src.clips[c]);
    const n = this.act[c]; this.usesClip = !!real;
    if (still) { this.mx.stopAllAction(); n.reset().setEffectiveWeight(1).play(); this.curAct = n; return; }
    if (this.curAct === n) return;
    n.reset().setEffectiveWeight(1).fadeIn(.16).play(); if (this.curAct) this.curAct.fadeOut(.16); this.curAct = n;
  }
  rot(b, axis, ang) { // 모델 기준 축으로 뼈를 돌려요
    if (!b || !ang) return;
    b.parent.getWorldQuaternion(qp); qr.setFromAxisAngle(ax.copy(axis).applyQuaternion(qa), ang);
    b.quaternion.premultiply(qt.copy(qp).invert().multiply(qr).multiply(qp));
  }
  /* 클립이 값을 안 바꾼 뼈는 믹서가 다시 쓰지 않아요. 우리가 돌린 만큼 쌓이지 않게 매번 클립 값으로 되돌리고 시작해요 */
  tick(dt) { const B = this.b, s = this.clipQ || (this.clipQ = {}); for (const n in s) B[n].quaternion.copy(s[n]); this.mx.update(dt); for (const n in B) (s[n] || (s[n] = new T.Quaternion())).copy(B[n].quaternion); }
  /* 모델 기준으로 본 뼈의 지금 회전 · 자리 */
  mq(n) { return this.b[n].getWorldQuaternion(new T.Quaternion()).premultiply(this.inv); }
  mp(n) { return this.m.worldToLocal(this.b[n].getWorldPosition(new T.Vector3())); }
  setMq(n, q, k = 1) { const b = this.b[n], l = b.parent.getWorldQuaternion(qp).premultiply(this.inv).invert().multiply(q); if (k < 1) b.quaternion.slerp(l, k); else b.quaternion.copy(l); }
  aim(n, dir, k) { const r = this.src.rest[n], c = this.mq(n), d = r.dir.clone().applyQuaternion(qr.copy(r.q).invert().premultiply(c)); this.setMq(n, qt.setFromUnitVectors(d, dir).multiply(c), k); }
  bend(n, ang) { if (!ang) return; const r = this.src.rest[n]; this.b[n].quaternion.premultiply(qr.setFromAxisAngle(ax.set(1, 0, 0).applyQuaternion(qp.copy(this.src.rest[r.up].q).invert()), ang)); }   // 팔꿈치(−) · 무릎(+)
  sink(y) { const r = this.src.rest.hips; this.b.hips.position.copy(r.at).add(ax.set(0, y, 0).applyQuaternion(qp.copy(this.src.rest[r.up].q).invert())); }
  /* 발을 바닥에 붙인 채 무릎을 굽혀요 */
  plant(side, o, k) {
    const R = this.src.rest, th = 'thigh' + side, sn = 'shin' + side, ft = 'foot' + side, s = side === 'L' ? 1 : -1, l = side === 'L' ? o.lL : o.lR, L1 = R[sn].p.distanceTo(R[th].p), L2 = R[ft].p.distanceTo(R[sn].p);
    const A = R[ft].p.clone().add(ax.set(s * Math.sin(l[1]) * .13, 0, Math.sin(l[0]) * .13)), H = this.mp(th), d = A.sub(H), D = clamp(d.length(), .02, (L1 + L2) * .999); d.normalize();
    const c = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), pole = new T.Vector3(s * (.25 + Math.sin(l[1]) * .8), 0, 1); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const K = d.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c)); this.aim(th, K, k); this.aim(sn, d.clone().multiplyScalar(D).addScaledVector(K, -L1).normalize(), k); this.setMq(ft, qt.copy(R[ft].q), k);
  }
  apply(q, dt) {
    if (this.curAct) this.curAct.timeScale = this.usesClip ? this.speed : 1;
    this.tick(dt);
    const o = this.mix(q), B = this.b;
    if (this.usesClip && !this.repQ) { this.sunk && this.sink(0); this.sunk = false; B.upperarmL.scale.setScalar(1); B.upperarmR.scale.setScalar(1); this.frame({ ...o, y: 0, x: 0, sq: 1, lean: this.name === 'run' ? .1 : 0, tilt: 0, twist: 0, pitch: 0 }); return; }
    const low = Math.max(0, 1 - o.sq) * o.pl;                                             // 몸을 찌그러뜨리는 대신 진짜로 앉아요
    this.frame({ ...o, sq: o.sq + low * .8, lean: o.lean * (1 - .5 * o.pl) }); this.sink(-low * .26); this.sunk = true; this.tilt.updateWorldMatrix(true, true); this.tilt.getWorldQuaternion(qa); this.inv = this.m.getWorldQuaternion(new T.Quaternion()).invert();
    if (o.pl) this.rot(B.spine, XA, o.lean * .5 * o.pl);
    const l = reach(o.aL[1]), r = reach(o.aR[1]);
    this.rot(B.upperarmL, ZA, l - .4); this.rot(B.upperarmL, XA, -o.aL[0]); this.rot(B.upperarmR, ZA, -(r - .4)); this.rot(B.upperarmR, XA, -o.aR[0]);
    this.bend('forearmL', -o.eL); this.bend('forearmR', -o.eR);
    this.rot(B.thighL, ZA, o.lL[1]); this.rot(B.thighL, XA, -o.lL[0]); this.rot(B.thighR, ZA, -o.lR[1]); this.rot(B.thighR, XA, -o.lR[0]);
    this.bend('shinL', o.kL); this.bend('shinR', o.kR);
    if (o.pl > .01) { this.plant('L', o, o.pl); this.plant('R', o, o.pl); }
    this.rot(B.head, XA, o.hx);
  }
  /* 카메라 랜드마크를 따라 하기. 한 번 부르면 0.4초 동안 이어지고, 끊기면 원래 동작으로 돌아가요. lift = 점프 높이 */
  follow(lms, opt = {}) { const r = solve(lms, this.src.dirs, opt); if (!r.ok) return false; if (!this.live) { this.live = {}; this.clip('idle'); } Object.assign(this.live, { q: { ...this.live.q, ...r.q }, left: .4, lift: opt.lift || 0 }); return true; }
  update(dt) {
    if (!this.live) return super.update(dt);
    if ((this.live.left -= dt) <= 0) { this.live = null; this.fq = null; this.sink(0); const n = this.name; this.name = ''; this.play(n === 'idle' || CLIP[n] ? n : 'idle'); return super.update(dt); }
    const R = this.src.rest, t = this.live.q, f = this.fq || (this.fq = {}), k = 1 - Math.exp(-dt * 16), B = this.b; this.tick(dt);
    this.frame({ y: 0, x: 0, sq: 1, lean: 0, tilt: 0, twist: 0, pitch: 0 }); this.sink(0); this.m.updateWorldMatrix(true, true); this.inv = this.m.getWorldQuaternion(new T.Quaternion()).invert();
    for (const n in t) f[n] = f[n] ? f[n].slerp(t[n], k) : t[n].clone();
    const set = (n, q) => this.setMq(n, qt.copy(q).multiply(R[n].q)), half = (a, b) => a.clone().slerp(b, .5);
    set('hips', f.hips); set('spine', half(f.hips, f.chest)); set('chest', f.chest); if (f.head) { set('neck', half(f.chest, f.head)); set('head', f.head); }
    for (const [b] of LIMBS) for (const s of 'LR') if (f[b + s]) set(b + s, f[b + s]);
    const low = s => { const n = 'foot' + s, y = this.mp(n).y; return Math.min(y - R[n].p.y, y + .095 * R[n].dir.clone().applyQuaternion(f[n] || qp.identity()).y - .014); };   // 발목과 발끝 중 낮은 쪽을 바닥에
    this.m.updateWorldMatrix(true, true); const y = -Math.min(low('L'), low('R')); this.sink(y + this.live.lift); this.shadow.material.opacity = clamp(.36 - this.live.lift * .5, .08, .36);
  }
  dispose() { super.dispose(); this.mx.stopAllAction(); this.mat.dispose(); }
}

/* ---------- 클레이 동물 ---------- */
export const DARK = 0x2a2024;
const bank = {};
function parts(a) {
  if (bank[a.id]) return bank[a.id];
  const c = a.c, b = a.b, d = a.d || c, S = G.sph(22, 16), s12 = G.sph(12, 8), out = {}, PI = Math.PI, two = [-1, 1];
  /* 몸 */
  let k = new Kit(); const fat = a.fat || 1;
  k.add(S, c, { p: [0, .33, 0], s: [.225 * fat, .255, .19 * fat] }).add(S, b, { p: [0, .315, .052 * fat], s: [.165 * fat, .205, .155 * fat] });
  if (a.wool) for (let i = 0; i < 18; i++) { const t = i / 18 * 6.283; k.add(s12, c, { p: [Math.cos(t) * .2, .25 + (i % 3) * .12, Math.sin(t) * .16 - .02], s: .09 }); }
  if (a.stripe) for (let i = 0; i < 3; i++) for (const s of two) k.add(S, d, { p: [s * .2, .24 + i * .1, -.03], r: [0, 0, s * .1], s: [.035, .018, .13] });
  if (a.spots) for (let i = 0; i < 9; i++) { const t = PI + .3 + i * .32; k.add(S, d, { p: [Math.cos(t) * .208, .22 + (i % 3) * .11, Math.sin(t) * .172], s: .036 }); }
  if (a.spikes) for (let i = 0; i < 35; i++) { const t = PI + .15 + (i % 7) * .473, y = .2 + Math.floor(i / 7) * .085; k.push([Math.cos(t) * .2, y, Math.sin(t) * .165], -t + PI / 2).add(G.cone(5), d, { r: [PI / 2 - .5, 0, 0], s: [.034, .15, .034], flat: true, top: a.tipC || 0xf3dcc0 }).pop(); }
  if (a.shell) k.add(G.sph(14, 10), a.shell, { p: [0, .36, -.1], s: [.24, .27, .19] }).add(G.tor(.235, .03, 6.283, 20), b, { p: [0, .36, -.06], s: [1, 1.12, 1] });
  if (a.wings) for (const s of two) for (let i = 0; i < 4; i++) k.add(S, i % 2 ? a.wings : b, { p: [s * (.22 + i * .06), .45 + i * .035 - (i > 2 ? .05 : 0), -.17 - i * .01], r: [0, s * .35, s * (-.5 + i * .12)], s: [.05, .17 - i * .015, .028] });
  out.body = k.geo();
  /* 머리 */
  k = new Kit(); const hy = .24, mz = a.snout;
  k.add(S, c, { p: [0, hy, 0], s: [.262, .232, .222] });
  if (a.face) k.add(S, a.face, { p: [0, hy - .045, .06], s: [.205, .155, .178] });
  if (a.mask) for (const s of two) k.add(S, a.mask, { p: [s * .102, hy + .02, .165], r: [0, s * .42, s * -.5], s: [.07, .055, .05] });
  if (a.blaze) k.add(S, a.blaze, { p: [0, hy + .09, .14], s: [.045, .12, .095] });
  for (const s of two) {
    if (a.ear !== 'frog') k.add(S, DARK, { p: [s * .098, hy + .012, .2], s: [.031, .04, .022], top: DARK }).add(s12, 0xffffff, { p: [s * .098 + .01, hy + .028, .219], s: .0115, top: 0xffffff });
    k.add(S, 0xff9c94, { p: [s * .162, hy - .055, .158], r: [0, s * .7, 0], s: [.038, .024, .016], top: 0xffa9a0 });
    if (a.ear !== 'frog') k.add(G.cap(.0085, .035, 6), DARK, { p: [s * .1, hy + .078, .197], r: [.2, 0, PI / 2 + s * -.22] });
  }
  const eye2 = (y, z, x = .022, r = .011) => { for (const s of two) k.add(s12, DARK, { p: [s * x, y, z], s: r }); };
  if (mz === 'beak') k.add(G.cone(12), a.beak || 0xffa63d, { p: [0, hy - .05, .255], r: [PI / 2, 0, 0], s: [.052, .11, .036] });
  else if (mz === 'hookbeak') k.add(S, a.beak || 0xffb83d, { p: [0, hy - .03, .235], s: [.052, .05, .07] }).add(G.cone(10), a.beak || 0xffb83d, { p: [0, hy - .075, .282], r: [PI - .35, 0, 0], s: [.03, .07, .03] });
  else if (mz === 'bill') k.add(S, a.beak || 0xffa63d, { p: [0, hy - .055, .262], s: [.085, .022, .075] });
  else if (mz === 'trunk') { for (let i = 0; i < 6; i++) k.add(S, c, { p: [0, hy - .04 - i * .042, .235 + Math.sin(i * .55) * .05], s: .05 - i * .0035 }); }
  else if (mz === 'pig') { k.add(G.cyl(1, 1, 1, 18), a.nose || 0xff8fa8, { p: [0, hy - .04, .225], r: [PI / 2, 0, 0], s: [.066, .05, .05] }); eye2(hy - .04, .25); }
  else if (mz === 'wide') { k.add(S, a.muz || b, { p: [0, hy - .07, .15], s: [.17, .095, .115] }); eye2(hy - .035, .258, .04, .012); }
  else if (mz === 'koala') k.add(S, 0x3c3640, { p: [0, hy - .025, .215], s: [.046, .066, .035] });
  else if (mz === 'long') k.add(S, a.muz || b, { p: [0, hy - .06, .19], s: [.085, .07, .105] }).add(S, a.nose || DARK, { p: [0, hy - .025, .288], s: [.032, .022, .018] });
  else if (mz !== 'none') k.add(S, a.muz || b, { p: [0, hy - .058, .178], s: [.088, .06, .066] }).add(S, a.nose || DARK, { p: [0, hy - .03, .243], s: [.023, .016, .013] });
  if (!/beak|bill|trunk/.test(mz || '')) for (const s of two) k.add(G.tor(.02, .0052, 2.5, 8), DARK, { p: [s * .0195, hy - (mz === 'long' ? .078 : .064), mz === 'long' ? .284 : mz === 'wide' ? .264 : mz === 'none' ? .215 : .24], r: [.2, 0, PI + .3] });
  if (a.whisker) for (const s of two) for (const j of [0, 1]) k.add(G.cap(.004, .07, 4), a.whisker, { p: [s * .185, hy - .045 - j * .028, .165], r: [0, s * -.5, PI / 2 + s * (j ? -.12 : .12)] });
  if (a.teeth) k.add(G.box(), 0xffffff, { p: [0, hy - .095, .232], s: [.03, .028, .012], top: 0xffffff });
  /* 귀 · 뿔 */
  const e = a.ear, inr = a.earIn || 0xffb3b0;
  for (const s of two) {
    if (e === 'cat' || e === 'fox') { const h = e === 'fox' ? .2 : .145, w = e === 'fox' ? .085 : .08; k.add(G.cone(14), c, { p: [s * .155, hy + .23 + (e === 'fox' ? .02 : 0), -.01], r: [0, 0, s * -.32], s: [w, h, .045], top: a.earTip || c }).add(G.cone(12), inr, { p: [s * .153, hy + .22 + (e === 'fox' ? .012 : 0), .016], r: [0, 0, s * -.32], s: [w * .62, h * .72, .034] }); }
    if (e === 'round') k.add(S, a.earC || c, { p: [s * .18, hy + .185, -.01], s: [.078, .078, .046] }).add(S, inr, { p: [s * .18, hy + .183, .022], s: [.048, .048, .026] });
    if (e === 'big') k.add(S, a.earC || c, { p: [s * .25, hy + .135, -.01], s: [.12, .12, .05] }).add(S, inr, { p: [s * .25, hy + .132, .025], s: [.082, .082, .03] });
    if (e === 'long') k.add(S, c, { p: [s * .095, hy + .37, -.02], r: [-.06, 0, s * -.16], s: [.056, .205, .034] }).add(S, inr, { p: [s * .095, hy + .36, .004], r: [-.06, 0, s * -.16], s: [.033, .155, .021] });
    if (e === 'flop') k.add(S, a.earC || d, { p: [s * .245, hy + .03, .01], r: [0, 0, s * .22], s: [.058, .15, .075] });
    if (e === 'side') k.add(S, c, { p: [s * .27, hy + .09, -.01], r: [0, 0, s * -1.15], s: [.048, .1, .032] }).add(S, inr, { p: [s * .272, hy + .087, .014], r: [0, 0, s * -1.15], s: [.028, .072, .02] });
    if (e === 'elephant') k.add(S, c, { p: [s * .31, hy + .02, -.03], r: [0, s * -.3, 0], s: [.15, .18, .035] }).add(S, inr, { p: [s * .31, hy + .015, -.004], r: [0, s * -.3, 0], s: [.1, .13, .022] });
    if (e === 'frog') k.add(S, c, { p: [s * .125, hy + .2, .07], s: [.07, .07, .065] }).add(S, 0xffffff, { p: [s * .125, hy + .205, .112], s: [.046, .046, .032], top: 0xffffff }).add(S, DARK, { p: [s * .125, hy + .205, .14], s: [.026, .03, .014] });
    if (a.horn === 'ram') k.add(G.tor(.065, .026, 4.6, 14), a.hornC || 0xe9d3a7, { p: [s * .235, hy + .08, 0], r: [0, PI / 2 * s, s > 0 ? 1 : 2.2] });
    if (a.horn === 'bull') k.add(G.cone(8), a.hornC || 0xf6e6c8, { p: [s * .2, hy + .23, 0], r: [0, 0, s * -.65], s: [.03, .12, .03] });
    if (a.horn === 'antler') { const h = a.hornC || 0xa97c50; k.add(G.cap(.013, .16, 6), h, { p: [s * .12, hy + .31, -.01], r: [0, 0, s * -.4] }).add(G.cap(.011, .08, 6), h, { p: [s * .2, hy + .35, -.01], r: [0, 0, s * -1.3] }).add(G.cap(.011, .07, 6), h, { p: [s * .12, hy + .4, -.01], r: [0, 0, s * .35] }); }
    if (a.horn === 'giraffe') k.add(G.cap(.014, .09, 6), c, { p: [s * .075, hy + .27, 0] }).add(S, a.hornC || d, { p: [s * .075, hy + .335, 0], s: .03 });
    if (a.horn === 'dragon') k.add(G.cone(8), a.hornC || 0xffe08a, { p: [s * .13, hy + .27, -.04], r: [-.45, 0, s * -.35], s: [.034, .17, .034] });
  }
  if (a.horn === 'uni') k.add(G.cone(12), 0xffd66b, { p: [0, hy + .33, .07], r: [.28, 0, 0], s: [.036, .23, .036], top: 0xfff4c4 });
  if (a.mane === 'lion') for (let i = 0; i < 15; i++) { const t = i / 15 * 6.283; k.add(S, d, { p: [Math.cos(t) * .265, hy + Math.sin(t) * .24, -.045], s: [.092, .092, .085] }); }
  if (a.mane === 'uni') for (let i = 0; i < 7; i++) k.add(S, [0xff9cc7, 0xc9a2ff, 0x8fd0ff, 0xffd98a][i % 4], { p: [(i % 2 ? .04 : -.04), hy + .23 - i * .07, -.1 - Math.sin(i / 6 * 3) * .12], s: [.075, .07, .07] });
  if (a.mane === 'crest') for (let i = 0; i < 4; i++) k.add(S, d, { p: [0, hy + .25 - i * .045, -.03 - i * .055], r: [-.4 - i * .35, 0, 0], s: [.022, .075, .042] });
  if (a.mane === 'tuft') for (let i = -1; i < 2; i++) k.add(S, a.tuft || d, { p: [i * .04, hy + .235, .05], r: [.3, 0, i * -.5], s: [.026, .062, .03] });
  if (a.wool) for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; k.add(s12, a.woolC || c, { p: [Math.cos(t) * .13, hy + .19 + (i % 2) * .035, Math.sin(t) * .1 - .02], s: .078 }); }
  if (a.stripe) { for (const x of [-.07, 0, .07]) k.add(S, d, { p: [x, hy + .185 - Math.abs(x) * .35, .13 - Math.abs(x) * .2], r: [-.6, 0, x * -4], s: [.013, .045, .02] }); for (const s of two) for (const y of [0, -.06]) k.add(S, d, { p: [s * .242, hy + y, .07], r: [0, 0, s * .25], s: [.018, .011, .04] }); }
  if (a.band !== 0) k.add(G.tor(1, .07, 6.283, 30), a.band || 0xe2452f, { p: [0, hy + .115, 0], r: [PI / 2 - .06, 0, 0], s: [.236, .203, .4] });
  out.head = k.geo();
  /* 팔다리 · 꼬리 */
  const limb = a.limb || c, paw = a.paw || b, tl = a.tail;
  out.arm = new Kit().add(G.cap(.052, .12, 12), limb, { p: [0, -.075, 0] }).add(S, paw, { p: [0, -.16, .006], s: [.056, .05, .056] }).geo();
  out.leg = new Kit().add(G.cap(.066, .07, 12), limb, { p: [0, -.04, 0] }).add(S, a.foot || paw, { p: [0, -.108, .028], s: [.072, .044, .096] }).geo();
  k = new Kit();
  if (tl === 'bushy') k.add(S, d, { p: [0, .12, -.1], r: [-.5, 0, 0], s: [.082, .17, .082] }).add(S, a.tailTip || b, { p: [0, .25, -.155], r: [-.5, 0, 0], s: [.06, .075, .06] });
  else if (tl === 'puff') k.add(S, a.tailTip || b, { p: [0, .02, -.04], s: .062 });
  else if (tl === 'thin') { for (let i = 0; i < 7; i++) k.add(S, i > 4 && a.tailTip ? a.tailTip : c, { p: [Math.sin(i * .5) * .03, .02 + i * .034, -.05 - Math.sin(i * .42) * .1], s: i > 5 && a.tuftTail ? .046 : .024 }); }
  else if (tl === 'fat') for (let i = 0; i < 5; i++) k.add(S, c, { p: [0, -.02 - i * .022, -.05 - i * .055], s: [.085 - i * .014, .07 - i * .011, .07] });
  else if (tl === 'ring') for (let i = 0; i < 6; i++) k.add(S, i % 2 ? d : c, { p: [0, .02 + i * .042, -.06 - Math.sin(i * .5) * .08], s: [.056, .042, .056] });
  else if (tl === 'curl') k.add(G.tor(.03, .011, 5.4, 12), c, { p: [0, .03, -.04], r: [0, 1, 0] });
  else if (tl === 'uni') for (let i = 0; i < 6; i++) k.add(S, [0xff9cc7, 0xc9a2ff, 0x8fd0ff][i % 3], { p: [Math.sin(i) * .02, .04 - i * .03, -.07 - i * .022], s: [.042, .055, .042] });
  else if (tl === 'feather') for (const s of [-1, 0, 1]) k.add(S, d, { p: [s * .045, 0, -.08], r: [-1, s * .5, 0], s: [.032, .1, .016] });
  else k.add(S, c, { p: [0, 0, -.02], s: .02 });
  out.tail = k.geo();
  return (bank[a.id] = out);
}
const fur = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .8, sheen: .5, sheenRoughness: .6, sheenColor: new T.Color(0xfff2e4) });
const tints = {};
class Beast extends Actor {
  constructor(a, tint) {
    super(); this.leanK = 1; this.a = a;
    const q = parts(a), mt = tint ? (tints[tint] || (tints[tint] = Object.assign(fur.clone(), { color: new T.Color(tint) }))) : fur;
    const P = (geo, x, y, z) => { const j = new T.Group(); j.position.set(x, y, z); const m = new T.Mesh(geo, mt); m.castShadow = true; m.receiveShadow = true; j.add(m); this.tilt.add(j); return j; };
    this.belly = P(q.body, 0, 0, 0); this.head = P(q.head, 0, .5, 0); this.aL = P(q.arm, .195, .475, 0); this.aR = P(q.arm, -.195, .475, 0); this.lL = P(q.leg, .095, .155, 0); this.lR = P(q.leg, -.095, .155, 0); this.tail = P(q.tail, 0, .24, -.15);
    this.ph = Math.random() * 6; this.root.scale.setScalar(a.size || 1); this.tintC = tint;
  }
  faceSpec() { const a = this.a, c = new T.Color(a.ear === 'frog' ? 0xffffff : a.mask || a.c); if (this.tintC) c.multiply(new T.Color(this.tintC)); return a.ear === 'frog' ? { at: this.head, x: .125, y: .445, z: .118, w: .03, h: .031, col: c.getHex() } : { at: this.head, x: .098, y: .252, z: .2, w: .031, h: .04, col: c.getHex() }; }
  apply(q, dt) {
    const o = this.mix(q); this.frame(o); this.ph += dt;
    this.aL.rotation.set(-o.aL[0], 0, reach(o.aL[1])); this.aR.rotation.set(-o.aR[0], 0, -reach(o.aR[1]));
    this.lL.rotation.set(-o.lL[0], 0, o.lL[1]); this.lR.rotation.set(-o.lR[0], 0, -o.lR[1]);
    this.head.rotation.x = o.hx; this.head.rotation.z = Math.sin(this.ph * .9) * .03; this.tail.rotation.y = Math.sin(this.ph * 4.2) * .35;
  }
  setBody(v) { this.belly.scale.set(1 + v * .16, 1, 1 + v * .16); }
}
/* id = 동물, skin = 스킨 id, body = 체형(-1 날씬 ~ 1 통통) */
export function makeActor(id = 'cat', skin = 'basic', body = 0) {
  if (TOYS[id] && SRC[id]) return new Cat(id, skin, body);
  const a = ANIMAL[id] || ANIMAL.fox, sk = (a.skins || []).find(s => s.id === skin);
  const q = new Beast(a, sk && sk.tint); q.setBody(body); return q;
}
