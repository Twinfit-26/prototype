/* 3D 달리기 코스: 스토리 · 레이싱 · 대결 3판 · 첫 화면 시연. 규칙도 여기서 계산해요
   동작: jump 점프 · squat 스쿼트 · punch 펀치 · left/right 옆으로 · run 달리기(레이싱 연타) */
import { T, G, Kit, VC, VCC, Burst, clay, curved, flatMat, glow, jitter, mesh, rnd, starTex, damp, clamp, lerp } from './core.js';
import { makeActor } from './actors.js';
import { Monster } from './monsters.js';
import { CH, LANE, THEMES3D, Sky, chunkGeo, sea, arch } from './nature.js';
import { worldReady, onWorld, chunk, geo, flow } from './world.js';
import { lampMat, fallM, TRACK_Y } from './yard.js';
import { phaseAt } from '../level.js';
import { Draft, pacer } from '../gimmick.js';

const geoBank = {};
/* 코스 토막: 새 세계 모델(world.js)을 쓰고, 아직 못 받았으면 예전 간단한 모양으로 대신 그려요 */
const chunkOf = (th, v) => worldReady() ? chunk(th, v) : geoBank[th + v] || (geoBank[th + v] = chunkGeo(th, v));
/* 연속 성공 단계: 5번 → 1, 10번 → 2, 20번부터 10번마다 → 3 (그 순간이 아니면 0) */
export const comboStep = c => c === 5 ? 1 : c === 10 ? 2 : c >= 20 && c % 10 === 0 ? 3 : 0;
export const COMBO_HEX = [0xffffff, 0x8ff7ff, 0xffd65c, 0xff8fd0];
/* 지난 내 기록: 0.25초마다 남긴 거리(tr)와 기록(best)으로 그때의 자리를 되살려요. tr이 [0]뿐이면 고른 빠르기로 달려요 */
const gpt = (g, k) => k < g.tr.length ? [k * .25, g.tr[k]] : [g.best, g.len];
function ghostDist(g, t) { if (t >= g.best) return g.len; const k = Math.min(g.tr.length - 1, Math.floor(t / .25)), a = gpt(g, k), b = gpt(g, k + 1); return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(.001, b[0] - a[0]), 0, 1)); }
function ghostTime(g, d) { while (g.i < g.tr.length - 1 && g.tr[g.i + 1] <= d) g.i++; const a = gpt(g, g.i), b = gpt(g, g.i + 1); return lerp(a[0], b[0], clamp((d - a[1]) / Math.max(.001, b[1] - a[1]), 0, 1)); }
/* 반투명 캐릭터: 재질을 복사한 뒤 바꿔서 내 캐릭터는 그대로예요 */
function ghostify(a) { const mats = []; a.shadow.visible = false; a.root.traverse(o => { if (!o.isMesh || o === a.shadow) return; const one = m => { const q = m.clone(); if (m.defines && m.defines.WORLD_CURVE != null) curved(q); q.transparent = true; q.opacity = .42; if (q.color) q.color.lerp(new T.Color(0x9fdcff), .45); mats.push(q); return q; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); o.castShadow = false; o.renderOrder = 3; }); return mats; }
const JUMP = .8, DUCK = .78, PUNCH = .36;

/* ---------- 장애물 모양 ---------- */
const obsBank = {};
function obsGeo(kind, th) {
  if (worldReady()) { const g = geo(`o_${kind}_${th}`) || geo(`o_${kind}_forest`); if (g) return g; }
  const key = kind + th; if (obsBank[key]) return obsBank[key];
  const k = new Kit(), r = rnd(kind.length * 7 + 3), TH = THEMES3D[th];
  if (kind === 'jump') {
    if (th === 'beach') { for (let i = 0; i < 3; i++) k.add(G.rbox(1.25, .5, .5, .08), [0xff8f5a, 0xffc94d, 0x5fc3e8][i], { p: [(i - 1) * LANE, .27, 0] }).add(G.box(), 0xffffff, { p: [(i - 1) * LANE, .27, .255], s: [.9, .1, .02], top: 0xffffff }); }
    else { k.add(G.cyl(.27, .3, 4.3, 10), 0x7a4f32, { p: [0, .34, 0], r: [0, 0, Math.PI / 2], flat: true, top: 0xb5814f }); for (const s of [-1, 1]) k.add(G.cyl(.25, .25, .04, 10), 0xf0cf9a, { p: [s * 2.17, .34, 0], r: [0, 0, Math.PI / 2], top: 0xf7dfb4 }).add(jitter(G.ico(1), .4, s + 3), TH.rock[0], { p: [s * 1.7, .12, .12], s: .3, flat: true, top: TH.rock[1] }); for (let i = 0; i < 9; i++) k.add(jitter(G.ico(0), .2, i), TH.leaf[1][0], { p: [(i / 8 - .5) * 3.8, .58 + r() * .08, (r() - .5) * .2], s: [.2, .1, .18], flat: true, top: TH.leaf[1][1] }); }
  } else if (kind === 'squat') {
    for (const s of [-1, 1]) k.add(G.cyl(.14, .18, 2.3, 8), 0x7a4f32, { p: [s * 2.15, 1.15, 0], flat: true, top: 0xa8764c });
    k.add(G.rbox(4.7, .62, .34, .12), th === 'beach' ? 0x2f8fc4 : 0x8a5f3f, { p: [0, 1.62, 0], top: th === 'beach' ? 0x7fd4f2 : 0xc08d5a });
    for (let i = 0; i < 7; i++) { const x = (i / 6 - .5) * 3.6, l = .16 + r() * .18; k.add(jitter(G.ico(0), .2, i), TH.leaf[0][0], { p: [x, 1.3 - l / 2, .02], s: [.14, .16 + l / 2, .12], flat: true, top: TH.leaf[0][1] }).add(G.sph(8, 6), [0xff7fa0, 0xffc93d, 0xffffff][i % 3], { p: [x + .2, 1.95, .05], s: .09 }); }
  } else if (kind === 'side') {
    k.add(jitter(G.ico(1), .34, 4), TH.rock[0], { p: [0, .55, 0], s: [.62, .72, .55], flat: true, top: TH.rock[1] }).add(jitter(G.ico(1), .3, 9), TH.rock[0], { p: [.32, .22, .3], s: .3, flat: true, top: TH.rock[1] });
    for (let i = 0; i < 8; i++) k.add(G.cone(5), 0x7a3f8f, { p: [Math.cos(i * .8) * .5, .5 + (i % 3) * .24, Math.sin(i * .8) * .42], r: [Math.sin(i * .8) * 1.1, 0, -Math.cos(i * .8) * 1.1], s: [.07, .3, .07], flat: true, top: 0xe09bff });
  }
  return (obsBank[key] = k.geo());
}

export class RunScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(58, .5, .1, 260); this.themeId = null; this.chunks = []; this.obs = []; this.orbs = []; this.burst = new Burst(this.scene, 120);
    this.st = null; this.ev = () => {}; this.shake = 0; this.rival = null; this.camMode = 'run'; this.actor = null;
    onWorld(() => { if (this.themeId) { const id = this.themeId; this.themeId = null; this.setTheme(id); } });   // 모델이 늦게 도착하면 그때 새 모양으로 바꿔요
    this.starMat = new T.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xffa51f, emissiveIntensity: .55, roughness: .35 }); curved(this.starMat);
    const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, d = i % 2 ? .1 : .21; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    this.starGeo = new T.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); this.starGeo.center();
    this.guide = new T.Mesh(new T.RingGeometry(.42, .56, 28), flatMat(0x8ff7ff, { transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false, curve: 1 })); this.guide.rotation.x = -Math.PI / 2; this.guide.visible = false; this.scene.add(this.guide);
    this.aura = new T.Mesh(new T.RingGeometry(.34, .62, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); this.aura.rotation.x = -Math.PI / 2; this.scene.add(this.aura);   // 연속 성공 때 발밑의 빛
    this.speedLines = []; for (let i = 0; i < 14; i++) { const m = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); m.scale.set(.03, 1.8, 1); m.rotation.x = -Math.PI / 2; this.scene.add(m); this.speedLines.push({ m, x: (i % 2 ? 1 : -1) * (1.6 + Math.random() * 2), y: .6 + Math.random() * 3, o: Math.random() * 20 }); }
  }
  setTheme(id) {
    if (this.themeId === id) return;
    this.chunks.forEach(c => c.g.removeFromParent()); this.chunks = []; if (this.sky) this.sky.dispose(); if (this.sea) { this.sea.removeFromParent(); this.sea = null; }
    this.themeId = id; this.sky = new Sky(this.scene, id);
    if (id === 'beach') { this.sea = sea(120, 200); this.sea.position.set(62, -.62, -60); this.scene.add(this.sea); }
    /* 토막 하나 = 땅(a) + 소품(b) + 물(w) + 폭포(f) + 노을 코스의 흙빛 트랙(t) · 등불 빛(l) */
    for (let i = 0; i < 8; i++) { const g = new T.Group(), a = new T.Mesh(undefined, VCC), b = new T.Mesh(undefined, VCC), w = new T.Mesh(undefined, VCC), f = new T.Mesh(undefined, fallM(1)), t = new T.Mesh(undefined, VCC), l = new T.Points(undefined, lampMat(1)); a.receiveShadow = w.receiveShadow = t.receiveShadow = true; b.castShadow = i < 8; b.receiveShadow = true; a.frustumCulled = b.frustumCulled = w.frustumCulled = f.frustumCulled = t.frustumCulled = l.frustumCulled = false; w.visible = f.visible = t.visible = l.visible = false; g.add(a, b, w, f, t, l); if (id === 'dusk' && worldReady()) g.position.y = -TRACK_Y; this.scene.add(g); this.chunks.push({ g, a, b, w, f, t, l, i: -1 }); }
  }
  placeChunks(z) {
    const first = Math.floor((-z - CH) / CH);
    /* 맨 뒤 토막과 멀리 앞(약 55m 밖) 토막은 키 큰 소품만 그려요 */
    for (let n = first; n < first + 8; n++) { const c = this.chunks[((n % 8) + 8) % 8], far = n === first || n - first > 5; if (c.i === n && c.far === far) continue; c.i = n; c.far = far; const v = ((n * 3 + 1) % 5 + 5) % 5, q = chunkOf(this.themeId, v); c.a.geometry = q.ground; c.b.geometry = far && q.far ? q.far : q.props; c.w.visible = !!q.water; if (q.water) c.w.geometry = q.water; c.f.visible = !!q.falls; if (q.falls) c.f.geometry = q.falls; c.t.visible = !!q.track; if (q.track) c.t.geometry = q.track; c.l.visible = !!q.lamps; if (q.lamps) c.l.geometry = q.lamps; c.g.position.z = -n * CH; }
  }
  clear() { this.obs.forEach(o => o.kill()); this.obs = []; this.orbs.forEach(o => o.m.removeFromParent()); this.orbs = []; if (this.actor) this.actor.dispose(); if (this.rival) { this.rival.a.dispose(); this.rival = null; } if (this.ghost) { this.ghost.a.dispose(); this.ghost.mats.forEach(m => m.dispose()); this.ghost = null; } if (this.goal) { this.goal.removeFromParent(); this.goal = null; } this.guide.visible = false; }

  /* level = 10분 스토리의 짜임(level.js) · pace = 앞에서 끌어 주는 친구(레이싱) · draft = 뒤따르기
     o: {mode, theme, len, speed, kinds, seed, animal, skin, body, protect, monsters, rival, ghost, level, pace, draft} · ghost = {tr, best} 지난 내 기록 */
  enter(o) {
    this.clear(); this.setTheme(o.theme || 'forest'); this.actor = makeActor(o.animal, o.skin, o.body); this.scene.add(this.actor.root); this.actor.root.rotation.y = Math.PI; this.baseS = 1.5 * this.actor.root.scale.x; this.actor.root.scale.setScalar(this.baseS);
    this.st = { mode: 'demo', len: 1e9, speed: 7, lane: 0, x: 0, dist: 0, y: 0, hearts: 3, score: 0, combo: 0, maxCombo: 0, reps: 0, by: {}, perfect: 0, t: 0, started: false, paused: false, away: false, over: false, jt: -1, dt: -1, pt: -1, power: 0, slow: 1, hitT: 0, max: 0, hrm: 1, warm: 0, tr: [], kinds: ['jump', 'squat', 'punch', 'side'], monsters: ['slime', 'pillow'], ...o };
    if (o.mode === 'demo') this.st.started = true; this.st.draft = o.draft ? new Draft() : null; this.st.cont = 0; this.st.vk = 1;
    this.seedCourse(); this.camMode = o.cam || 'run'; this.placeChunks(0); this.actor.play(o.mode === 'demo' ? 'run' : 'stretch'); this.camera.position.set(0, 3, 6);
    const rv = o.rival || o.pace; if (rv) { const a = makeActor(rv.animal, rv.skin); a.root.rotation.y = Math.PI; a.root.scale.multiplyScalar(1.5); this.scene.add(a.root); this.rival = { a, dist: o.pace ? 4 : 0, skill: rv.skill || 1, pace: !!o.pace, lane: 1 }; }
    this.gap = null; if (o.ghost) { const a = makeActor(o.animal, o.skin, o.body); a.root.rotation.y = Math.PI; a.root.scale.multiplyScalar(1.5); a.root.position.set(LANE, 0, 0); this.scene.add(a.root); this.ghost = { a, mats: ghostify(a), tr: o.ghost.tr, best: o.ghost.best, len: o.len, i: 0 }; }
  }
  exit() { this.ev = () => {}; }
  seedCourse() {
    const s = this.st, r = rnd(s.seed || Math.floor(Math.random() * 999)); let z = s.mode === 'demo' ? 22 : 26, i = 0, lane = 0;
    if (s.mode === 'demo') s.len = 1e9;
    this.plan = []; const end = s.mode === 'demo' ? 1400 : s.len - 12, gap = s.mode === 'race' ? 24 : s.speed * 2.15;
    while (!s.level && z < end) {
      const k = s.teach && i < s.kinds.length ? s.kinds[i] : s.kinds[Math.floor(r() * s.kinds.length)]; const o = { k, z, free: 0 };
      if (k === 'side') { o.free = [-1, 0, 1].filter(q => q !== lane)[Math.floor(r() * 2)]; lane = o.free; }
      o.mon = s.monsters[Math.floor(r() * s.monsters.length)]; o.lane = lane; this.plan.push(o);
      const n = 3; for (let q = 0; q < n; q++) this.plan.push({ orb: 1, z: z - 3.2 + q * 3.2 + (k === 'side' ? 3.4 : 0), lane: o.lane, y: k === 'jump' ? [1, 2.1, 1][q] : k === 'squat' ? [.9, .55, .9][q] : .9 });
      z += gap * (.9 + r() * .3) * (s.teach && i < 4 ? 1.35 : 1); i++;
    }
    let c = 0; s.max = this.plan.reduce((a, o) => a + (o.orb ? 20 : 300 * (1 + Math.min(c++, 10) * .1)), 0); this.plan.sort((a, b) => a.z - b.z); if (s.level) { this.plan = this.courseFrom(0); s.max = s.level.max; }
    if (s.mode !== 'demo') { const gate = { beach: 'dgate', dusk: 'rgate' }[s.theme] || 'garch', w = worldReady() && geo(gate); if (w) { this.goal = new T.Mesh(w, VCC); this.goal.castShadow = true; this.goal.frustumCulled = false; if (gate === 'garch') this.goal.scale.setScalar(1.14); } else { const k = new Kit(); arch(k, THEMES3D[s.theme], 0, 2.9, 3.3, 'wood'); this.goal = k.mesh(VCC); } this.goal.position.z = -s.len; this.scene.add(this.goal); }
  }
  courseFrom(z) { return this.st.level.items.filter(o => o.z > z).map(o => o.fork ? { ...o, k: 'fork', free: 0 } : o); }
  /* 구간이 바뀔 때: 여기서부터 다시 할 수 있게 점수를 기억하고, 숨 고르기에서는 하트를 하나 채워요 */
  phase(p) { const s = this.st; s.ph = p; s.cp = s.score; if (p.rest && !p.old) { p.old = true; s.hearts = Math.min(3, s.hearts + 1); } this.ev('phase', p); }
  /* 하트를 다 잃으면 두 번까지 그 구간의 처음으로 돌아가요 */
  again() { const s = this.st, p = s.ph; s.cont++; this.obs.forEach(o => o.kill()); this.obs = []; this.orbs.forEach(o => o.m.removeFromParent()); this.orbs = []; s.dist = p.z0; s.lane = 0; s.hearts = 3; s.score = s.cp; s.combo = 0; s.hitT = 0; this.plan = this.courseFrom(p.z0); this.ev('again', 2 - s.cont); }
  /* 갈림길: 왼쪽 칸에 있으면 별 많은 길이 아닌 쉬운 길(a), 오른쪽 칸이면 별 많은 길(b). 가운데에 그대로 있으면 쉬운 길이에요 */
  takeFork(o) { const s = this.st, way = s.lane > 0 ? 'b' : 'a'; o.done = true; s.lane = 0; this.plan = [...o.p[way].slice().sort((x, y) => x.z - y.z), ...this.plan]; this.ev('fork', way); }
  spawn(p) {
    if (p.orb) { const m = new T.Mesh(this.starGeo, this.starMat); m.position.set(p.lane * LANE, p.y, -p.z); this.scene.add(m); this.orbs.push({ m, p }); return; }
    const g = new T.Group(); g.position.z = -p.z; this.scene.add(g); const o = { p, g, done: false, mon: [], kill: () => { g.removeFromParent(); o.mon.forEach(m => m.dispose()); } };
    if (p.k === 'punch') { for (const l of [-1, 0, 1]) { const m = new Monster(p.mon, 1.12); m.root.position.x = l * LANE; g.add(m.root); curved(m.mat); o.mon.push(m); } }
    else if (p.k === 'side') { for (const l of [-1, 0, 1]) if (l !== p.free) { const m = new T.Mesh(obsGeo('side', this.themeId), VCC); m.position.x = l * LANE; m.rotation.y = l * 2 + p.z; m.castShadow = true; g.add(m); } const b = new T.Mesh(new T.CylinderGeometry(.55, .55, 3, 20, 1, true), flatMat(0x8ff7ff, { transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false, curve: 1 })); b.position.set(p.free * LANE, 1.5, 0); g.add(b); }
    else if (p.k === 'fork') {
      for (const l of [-1, 1]) { const n = l > 0 ? 3 : 1, b = new T.Mesh(new T.CylinderGeometry(.62, .62, 4.4, 20, 1, true), flatMat(l > 0 ? 0xffd65c : 0x8ff7ff, { transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, curve: 1 })); b.position.set(l * LANE, 2.2, 0); g.add(b); for (let i = 0; i < n; i++) { const q = new T.Mesh(this.starGeo, this.starMat); q.scale.setScalar(1.5); q.position.set(l * LANE + (i - (n - 1) / 2) * .46, 2.5 + (i === 1 ? .2 : 0), 0); g.add(q); } }
    }
    else { const m = new T.Mesh(obsGeo(p.k, this.themeId), VCC); m.castShadow = true; g.add(m); }
    this.obs.push(o);
  }
  start() { this.st.started = true; this.actor.play('run'); if (this.rival) this.rival.a.play('run'); if (this.ghost) this.ghost.a.play('run'); }
  setAway(v) { const s = this.st; if (!s || s.over) return; s.away = v; if (s.mode !== 'duel') { s.paused = v; this.actor.play(v ? 'idle' : 'run'); } }
  count(k) { const s = this.st; s.reps++; s.by[k] = (s.by[k] || 0) + 1; }
  act(a) {
    const s = this.st; if (!s || !s.started || s.paused || s.away || s.over) return false;
    if (a === 'left' || a === 'right') { const n = clamp(s.lane + (a === 'left' ? -1 : 1), -1, 1); if (n === s.lane) return false; s.lane = n; this.count('side'); this.ev('act', a); return true; }
    if (a === 'run') { s.power = Math.min(1, s.power + .13); this.count('run'); this.ev('act', a); return true; }
    if (a === 'jump') { if (s.jt >= 0) return false; s.jt = 0; s.dt = -1; this.count('jump'); this.burst.emit(this.actor.root.position, { n: 6, colors: [0xffffff, 0xe7dcc2], speed: 2, up: 1, size: .1, life: .4 }); }
    if (a === 'squat') { if (s.jt >= 0 && s.jt < JUMP * .6) return false; s.jt = -1; s.dt = 0; this.count('squat'); this.actor.play('duck'); }
    if (a === 'punch') {
      s.pt = 0; this.count('punch'); this.actor.rep('punch', PUNCH);
      if (s.draft && s.draft.dash()) { this.shake = .18; this.burst.emit(this.actor.root.position.clone().setY(.7), { n: 22, colors: [0x8ff7ff, 0xffffff, 0xffd65c], speed: 4, up: 2, size: .16 }); this.ev('dash'); }
      const o = this.obs.find(q => !q.done && q.p.k === 'punch' && q.p.z - s.dist > -.2 && q.p.z - s.dist < 4.6);
      if (o) { const d = o.p.z - s.dist; o.done = true; o.mon.forEach((m, i) => { m.hit(); m.die(); const p = new T.Vector3((i - 1) * LANE, .7, -o.p.z); this.burst.emit(p, { n: 9, colors: [0xffe07a, 0xffffff, 0xb79bff], speed: 4.5, up: 4, size: .2 }); }); this.shake = .22; this.grade(d > 1 && d < 3.4 ? 'perfect' : 'good', 'punch'); }
    }
    this.ev('act', a); return true;
  }
  grade(g, k) { const s = this.st, m = 1 + Math.min(s.combo, 10) * .1; s.combo++; if (s.level && s.combo % 8 === 0 && s.hearts < 3) { s.hearts++; this.ev('heal'); } s.maxCombo = Math.max(s.maxCombo, s.combo); if (g === 'perfect') s.perfect++; s.score += Math.round((g === 'perfect' ? 300 : 200) * m); if (s.mode !== 'demo') { const c = comboStep(s.combo); if (c) this.burst.emit(this.actor.root.position.clone().setY(.7 + s.y), { n: 12 + c * 8, colors: [COMBO_HEX[c], 0xffffff], speed: 2.6 + c * .8, up: 2.4 + c * .7, size: .13 + c * .02, life: .8 }); } this.ev('grade', g, k); }
  miss(o) {
    const s = this.st; s.combo = 0; s.hitT = .7; this.shake = .5; this.actor.play('hit', { once: true, dur: .5, then: () => { if (!s.over) this.actor.play('run'); } });
    this.burst.emit(this.actor.root.position.clone().setY(1), { n: 10, colors: [0xff6b5a, 0xffffff], speed: 4, up: 3 });
    if (s.mode === 'story' || s.mode === 'tutorial') { if (s.mode === 'story') s.hearts--; if (s.hearts <= 0 && s.level && s.cont < 2) this.again(); else if (s.hearts <= 0) { s.over = true; s.fail = true; this.actor.play('sad'); this.ev('over', true); } } else s.power = 0;
    this.ev('grade', 'miss', o.p.k);
  }
  /* 다음 동작 (화면 위 안내 카드용): 남은 거리와 누를 때인지 */
  next() { const s = this.st; if (!s) return null; for (const o of this.obs) if (!o.done) { const d = o.p.z - s.dist; if (d < -.4) continue; const w = s.spd || s.speed; return { k: o.p.k, free: o.p.free, d, lane: s.lane, now: o.p.k === 'fork' ? d < 12 : o.p.k === 'side' ? d < 9 : o.p.k === 'punch' ? d < 4.4 : d < w * .62, near: clamp(1 - d / (o.p.k === 'fork' ? 60 : 20), 0, 1) }; } return null; }
  stars() { const s = this.st, q = s.score / s.max; return q >= .78 ? 3 : q >= .5 ? 2 : 1; }
  update(dt, t) {
    const s = this.st; if (!s) return; const A = this.actor;
    while (this.plan.length && this.plan[0].z < s.dist + 78) this.spawn(this.plan.shift());
    let spd = 0;
    if (s.started && !s.paused && !s.over) {
      const nx = this.next(); s.hitT = Math.max(0, s.hitT - dt);
      let slow = 1; if (s.teach && nx && nx.d < 5.2 && nx.d > 0 && !this.ready(nx)) slow = nx.d < 3 ? .05 : .3; s.slow = damp(s.slow, slow, 10, dt);   // 튜토리얼: 누를 때까지 느려져요
      if (s.level) { const p = phaseAt(s.level.phases, s.dist); if (p !== s.ph) this.phase(p); s.vk = damp(s.vk, p.v, 1.2, dt); }
      if (s.draft && this.rival) s.draft.tick(dt, Math.abs((this.rival.x ?? 9) - s.x) < .8 ? this.rival.dist - s.dist : 99);
      spd = (s.mode === 'race' || s.mode === 'duel' ? s.speed * .72 + s.power * (s.mode === 'race' ? 4.85 : 5.2) + (s.draft ? s.draft.boost : 0) : s.speed * s.vk) * (s.hitT > 0 ? .45 : 1) * s.slow * (s.away ? .4 : 1) * s.hrm;
      if (s.mode === 'race' || s.mode === 'duel') s.power = Math.max(0, s.power - dt * .34);
      s.spd = spd; s.dist += spd * dt; s.t += dt; if (s.mode === 'race') while (s.tr.length * .25 <= s.t) s.tr.push(+s.dist.toFixed(1));
      if (s.mode === 'demo') this.autoplay(nx);
      for (const o of this.obs) if (!o.done && s.dist >= o.p.z - .1) { if (o.p.k === 'fork') { this.takeFork(o); continue; } o.done = true; const ok = o.p.k === 'jump' ? s.y > .34 : o.p.k === 'squat' ? s.dt >= 0 : o.p.k === 'side' ? Math.abs(s.x - o.p.free * LANE) < LANE * .62 : false; if (ok) { const q = o.p.k === 'jump' ? s.jt / JUMP : o.p.k === 'squat' ? s.dt / DUCK : .5; this.grade(q > .26 && q < .76 ? 'perfect' : 'good', o.p.k); } else this.miss(o); }
      for (const o of this.orbs) if (!o.got && Math.abs(o.p.z - s.dist) < .5 && Math.abs(o.p.lane * LANE - s.x) < .75 && (o.p.y < 1.4 || s.y > .4)) { o.got = true; s.score += 20; o.m.visible = false; this.burst.emit(o.m.position, { n: 4, colors: [0xffe07a, 0xffffff], speed: 2, up: 2, size: .11, life: .4 }); this.ev('orb'); }
      if (s.dist >= s.len) { s.over = true; s.win = true; A.play('happy'); for (let i = 0; i < 3; i++) this.burst.emit(new T.Vector3((i - 1) * 1.2, 2.2, -s.dist), { n: 24, colors: [0xff6b5a, 0xffd166, 0x4fc3a1, 0x5aa9ff, 0xffffff], speed: 4, up: 5, size: .18, life: 1.6, grav: 5 }); this.ev('over', false); }
    }
    /* 점프 · 앉기 */
    if (s.jt >= 0) { s.jt += dt * Math.max(.35, s.slow); const p = s.jt / JUMP; s.y = Math.max(0, 4 * 1.32 * p * (1 - p)); if (p >= 1) { s.jt = -1; s.y = 0; this.burst.emit(A.root.position, { n: 5, colors: [0xe7dcc2], speed: 2, up: .6, size: .1, life: .35 }); if (!s.over && !s.paused && s.started) A.play('run'); } else if (s.jt < .1) A.play(s.protect ? 'knee' : 'jumpPose'); } else s.y = 0;
    if (s.dt >= 0) { if (!s.hold) s.dt += dt * Math.max(.3, s.slow); if (s.dt > DUCK) { s.dt = -1; if (!s.over) A.play('run'); } }
    if (s.pt >= 0) { s.pt += dt; if (s.pt > PUNCH) { s.pt = -1; if (!s.over && s.dt < 0 && s.jt < 0) A.play('run'); } }
    s.x = damp(s.x, s.lane * LANE, 11, dt);
    A.root.position.set(s.x, s.y, -s.dist); A.root.rotation.z = (s.lane * LANE - s.x) * .16; s.wr = damp(s.wr || 0, s.warm ? 1 : 0, 6, dt); A.root.rotation.y = Math.PI * (1 + s.wr) + (s.over && s.win ? Math.min(1, (s.ot = (s.ot || 0) + dt) * 1.4) * Math.PI : (s.lane * LANE - s.x) * -.3);
    A.shadow.position.y = .03 - s.y / this.baseS; if (A.name === 'run') A.speed = clamp(spd / 7, .5, 1.7); A.update(dt);
    /* 상대 */
    if (this.rival) {
      const R = this.rival, bh = R.dist - s.dist; if (s.started && !s.over && !s.paused) { R.v = damp(R.v || 5, R.pace ? (R.dist > s.len + 3 ? 0 : pacer(7.3, bh)) : s.speed * .72 + 2.35 * R.skill + Math.sin(t * .7) * .7, 2, dt); R.dist += R.v * dt; }
      const f = this.obs.find(o => o.p.k === 'side' && o.p.z > R.dist - .6 && o.p.z < R.dist + 14); if (f) R.lane = f.p.free; let l = R.lane; if (Math.abs(bh) < 1.3 && l === s.lane) l = s.lane === 1 ? 0 : s.lane + 1;   // 나란히 설 때는 옆 칸으로 비켜요
      R.x = damp(R.x ?? LANE, l * LANE, 5, dt); R.a.root.position.set(R.x, 0, -R.dist); R.a.speed = 1.1; R.a.update(dt);
    }
    /* 지난 내 기록 (반투명): gap = 몇 초 앞서는지 */
    if (this.ghost) { const g = this.ghost; if (s.started && !s.over) { g.d = ghostDist(g, s.t); this.gap = ghostTime(g, s.dist) - s.t; } if (!g.done && s.started && s.t >= g.best) { g.done = true; g.a.play('happy'); } g.x = damp(g.x ?? LANE, s.lane === 1 ? -LANE * 1.02 : LANE * 1.02, 5, dt); g.a.root.position.set(g.x, 0, -(g.d || 0)); g.a.update(dt); }
    const z = -s.dist; this.placeChunks(z + 10);
    /* 연속 성공 꼬리: 발밑의 빛과 별 가루 */
    { const c = s.mode === 'demo' || s.over ? 0 : s.combo >= 20 ? 3 : s.combo >= 10 ? 2 : s.combo >= 5 ? 1 : 0, m = this.aura.material; if (c) m.color.set(COMBO_HEX[c]); m.opacity = damp(m.opacity, c ? .3 + c * .14 : 0, 6, dt); this.aura.position.set(s.x, .05, z); this.aura.scale.setScalar(1 + c * .12 + Math.sin(t * 14) * .08);
      s.tt = (s.tt || 0) + dt; if (c && s.started && !s.paused && s.tt > .075) { s.tt = 0; this.burst.emit({ x: s.x, y: .2 + s.y, z: z + .4 }, { n: c > 1 ? 2 : 1, colors: [COMBO_HEX[c], 0xffffff], speed: .6, up: 1.2, size: .08 + c * .02, life: .5, grav: 1.5 }); } }
    this.obs = this.obs.filter(o => { o.mon.forEach(m => m.update(dt)); if (o.p.z < s.dist - 7) { o.kill(); return false; } return true; });
    this.orbs = this.orbs.filter(o => { o.m.rotation.y = t * 3 + o.p.z; if (o.p.z < s.dist - 6) { o.m.removeFromParent(); return false; } return true; });
    const nx = this.next(); this.guide.visible = !!(nx && nx.k === 'side' && nx.d < 22); if (this.guide.visible) { this.guide.position.set(nx.free * LANE, .05, z - nx.d + 1.6); this.guide.scale.setScalar(1 + Math.sin(t * 8) * .12); }
    const pw = s.draft && s.draft.boost ? 1.3 : s.mode === 'race' || s.mode === 'duel' ? s.power : 0; this.speedLines.forEach(l => { l.o = (l.o + dt * (spd + 14)) % 22; l.m.position.set(l.x, l.y, z + 4 - 22 + l.o); l.m.material.opacity = pw > .45 ? (pw - .45) * .9 : 0; });
    if (this.sea) { this.sea.position.z = z - 60; this.sea.material.map.offset.y = -(z - 60) / 12; this.sea.material.map.offset.x = Math.sin(t * .3) * .05; this.sea.position.y = -.6 + Math.sin(t * .9) * .06; }
    this.sky.follow(s.x, z, dt, t); flow(dt); this.burst.update(dt); this.cam(dt, t, z);
  }
  ready(n) { const s = this.st; return n.k === 'jump' ? s.jt >= 0 : n.k === 'squat' ? s.dt >= 0 : n.k === 'side' ? s.lane === n.free : false; }
  autoplay(n) { const s = this.st; if (!n) return; const w = s.speed; if (n.k === 'side') { if (n.d < 7 && s.lane !== n.free) this.act(n.free > s.lane ? 'right' : 'left'); } else if (n.k === 'jump') { if (n.d < w * .4 && s.jt < 0) this.act('jump'); } else if (n.k === 'squat') { if (n.d < w * .34 && s.dt < 0) this.act('squat'); } else if (n.d < 2.6) this.act('punch'); }
  cam(dt, t, z) {
    const s = this.st, c = this.camera; this.shake = Math.max(0, this.shake - dt); const k = this.shake * .35, jx = (Math.random() - .5) * k, jy = (Math.random() - .5) * k;
    if (this.camMode === 'title') { const a = Math.sin(t * .22) * .85 + .35; c.position.set(Math.sin(a) * 4.6 + s.x * .5, 1.9 + Math.sin(t * .31) * .4, z + Math.cos(a) * 5.4); c.lookAt(s.x * .6, 2.05, z - 2.4); return; }
    if (s.over && s.win) { const p = this._w = Math.min(1, (this._w || 0) + dt * .9), e = p * p * (3 - 2 * p); c.position.set(lerp(s.x * .6, s.x + .4, e), lerp(3.1, 1.5, e), z + lerp(5.6, 3.9, e)); c.lookAt(s.x, lerp(1.2, .95, e), z - lerp(4, 0, e)); return; } this._w = 0;
    const pre = s.started ? 0 : 1; this.pre = damp(this.pre ?? pre, pre, 3.2, dt); const p = this.pre, pw = (s.mode === 'race' || s.mode === 'duel') ? s.power : 0;
    c.fov = 58 + pw * 7; c.updateProjectionMatrix();
    c.position.set(s.x * .55 + jx + p * 1.1, 3.15 - p * 1.3 + jy + s.y * .22, z + 5.5 - p * 1.1); c.lookAt(s.x * .5, 1.35 - p * .25, z - 5 + p * 4.4);
  }
}
