/* 전투장(숲 마당 · 해변 마루 · 노을 훈련 마당), 상점 앞마당, 도전 탭의 레이싱 트랙, 코스의 도착 지점을 장면에 세워요.
   모델은 world.js 에서 받아요. 아직 못 받았으면(worldReady() 가 false) 부르지 않아요 — 쓰는 쪽이 예전의 간단한 그림으로 대신해요 */
import { T, VC, VCC, curved, glow, glowTex } from './core.js';
import { CH, sea } from './nature.js';
import { arenaLand, chunk, geo, fallMat, flow } from './world.js';

/* 등불 빛: 점마다 동그란 빛을 더해요 (등이 몇 개든 한 번에 그려요). far = 휘어진 길에서 쓰는 것 */
const LM = {}; export const lampMat = curve => LM[+!!curve] || (LM[+!!curve] = (m => curve ? curved(m) : m)(new T.PointsMaterial({ size: .9, map: glowTex(), color: 0xffc46a, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
const FM = {}; export const fallM = curve => FM[+!!curve] || (FM[+!!curve] = curve ? curved(fallMat()) : fallMat());
const put = (m, g) => { m.visible = !!g; if (g) m.geometry = g; };

/* ---------- 전투장 한 곳 ---------- */
export class Yard {
  constructor(scene, y = 0) {
    this.g = new T.Group(); this.g.position.y = y; this.g.visible = false; scene.add(this.g); const M = m => { const q = new T.Mesh(undefined, m); q.visible = false; q.receiveShadow = true; this.g.add(q); return q; };
    this.a = M(VC); this.b = M(VC); this.b.castShadow = true; this.w = M(VC); this.f = M(fallM()); this.lm = lampMat().clone(); this.l = new T.Points(undefined, this.lm); this.l.visible = false; this.g.add(this.l); this.fires = []; this.sea = null; this.warm = null;
  }
  set(theme, y = this.g.position.y) {
    this.g.visible = true; this.g.position.y = y; if (this.id === theme) return; this.id = theme; const q = arenaLand(theme); put(this.a, q.ground); put(this.b, q.props); put(this.w, q.water); put(this.f, q.falls); put(this.l, q.lamps);
    this.fires.forEach(f => { f.s.removeFromParent(); f.l.removeFromParent(); }); this.fires = q.fires.map((p, i) => { const s = glow(0xff9a3c, 2.6, .9), l = new T.PointLight(0xffa04a, 5); s.position.set(p[0], p[1], p[2] + .1); l.position.set(p[0], p[1] + .1, p[2] + .35); this.g.add(s, l); return { s, l, o: i * 2.3 }; });
    if (theme === 'beach') { if (!this.sea) { this.sea = sea(240, 250, 0x1e9dbc, true); this.sea.position.set(0, -.5, -112); this.g.add(this.sea); } this.sea.visible = true; } else if (this.sea) this.sea.visible = false;
    if (theme === 'shop' && !this.warm) { this.warm = new T.PointLight(0xffa04a, 0); this.warm.position.set(0, 1.29, -3.9); this.g.add(this.warm); } if (this.warm) this.warm.visible = theme === 'shop'; this.lamps(1);
  }
  /* 등불 밝기 0~1. 상점 앞마당은 낮에 0, 밤에 1 (조명은 끄지 않고 세기만 바꿔서 화면이 멈칫하지 않아요) */
  lamps(k) { this.lm.opacity = .8 * k; if (this.l.geometry.attributes.position) this.l.visible = k > .02 && !!arenaLand(this.id).lamps; if (this.warm) this.warm.intensity = 5 * k; }
  hide() { this.g.visible = false; }
  tick(dt, t) {
    if (!this.g.visible) return; if (this.f.visible) flow(dt); if (this.sea && this.sea.visible) this.sea.tex.offset.y = t * .012;
    for (const f of this.fires) { const k = 1 + Math.sin(t * 9 + f.o) * .07 + Math.sin(t * 23 + f.o * 3) * .05; f.l.intensity = 5 * k; f.s.scale.setScalar(2.6 * k); }   // 불꽃이 일렁여요
  }
}

/* ---------- 도전 탭의 레이싱 트랙: 실제 노을 코스의 토막을 그대로 써요 ----------
   동물은 화면을 보고(+z) 달려와요. 그래서 땅은 동물 등 뒤(−z)로 흘러야 앞으로 달리는 것으로 보여요.
   ry = 트랙과 동물이 함께 트는 각도 · k = 크기(달리기 장면에서는 동물이 1.5배라서 그 비율) · speed = 달리기 장면과 같은 빠르기 · lane = 짚단을 세우는 자리(카메라와 동물 사이를 가리지 않게 바깥) · up = 카메라를 올리는 높이 */
export const RACE_SKY = [0x3d2f86, 0xe07a5c, 0xffdcae];   // 이 화면은 하늘 앞에 흰 제목이 놓여서 달리기 장면보다 위쪽을 깊게 잡아요
export const RACE = { ry: .14, k: .667, speed: 7, lane: 2.05, up: .95 };
export const TRACK_Y = .088;   // 노을 트랙은 숲 코스의 돌길 위에 깔려서 이만큼 높아요. 발이 묻히지 않게 토막을 그만큼 내려요
/* 코스의 도착 지점(운동 결과 · 가입 · 튜토리얼): 문을 막 지나온 자리에 멈춰 서서 카메라를 봐요. v = 첫 토막 번호 · y = 발 높이 보정 · gate · s · z = 문 · 크기 · 거리 (노을 결승문은 간판이 결과 화면의 말풍선과 겹치지 않게 더 멀리 세워요) */
export const FINISH = { forest: { v: 1, y: -.05, gate: 'garch', s: 1.14, z: 9 }, beach: { v: 0, y: -.08, gate: 'dgate', s: 1, z: 9 }, dusk: { v: 0, y: -TRACK_Y, gate: 'rgate', s: 1, z: 16 } };
export class Runway {
  constructor(scene) {
    this.g = new T.Group(); this.g.visible = false; this.g.scale.setScalar(RACE.k); scene.add(this.g); this.d = 0; this.chunks = []; this.theme = null; this.still = false; this.gate = this.sea = null;
  }
  /* at 이 없으면 흘러가는 레이싱 트랙, 'forest' · 'beach' · 'dusk' 면 그 코스의 도착 문 앞 */
  show(at) {
    if (!this.chunks.length) for (let i = 0; i < 8; i++) {
      const g = new T.Group(), M = (m, cast) => { const q = new T.Mesh(undefined, m); q.receiveShadow = true; q.castShadow = !!cast; q.frustumCulled = false; g.add(q); return q; }, c = { g, i: null, a: M(VCC), b: M(VCC, 1), t: M(VCC), w: M(VCC), f: M(fallM(1)), l: new T.Points(undefined, lampMat(1)), hay: [] }; c.l.frustumCulled = false; g.add(c.l);
      for (const s of [-1, 1]) { const m = new T.Mesh(geo('o_side_dusk'), VCC); m.castShadow = true; m.position.set(s * RACE.lane, 0, s * 3.5); m.rotation.y = s; g.add(m); c.hay.push(m); } this.g.add(g); this.chunks.push(c);
    }
    const F = FINISH[at], theme = F ? at : 'dusk', v = F ? F.v : 1; this.still = !!F; this.g.rotation.y = F ? 0 : RACE.ry; this.g.position.y = (F ? F.y : -TRACK_Y) * RACE.k;
    if (this.theme !== theme || this.v !== v) this.chunks.forEach(c => { c.i = null; }); this.theme = theme; this.v = v; this.chunks.forEach(c => c.hay.forEach(m => { m.visible = !F; }));
    if (F) { if (!this.gate) { this.gate = new T.Mesh(undefined, VCC); this.gate.castShadow = true; this.gate.frustumCulled = false; this.g.add(this.gate); } this.gate.geometry = geo(F.gate); this.gate.scale.setScalar(F.s); this.gate.position.set(0, at === 'dusk' ? TRACK_Y : 0, -F.z); } if (this.gate) this.gate.visible = !!F;
    if (theme === 'beach' && !this.sea) { this.sea = sea(120, 200); this.sea.position.set(62, -.62, -60); this.sea.frustumCulled = false; this.g.add(this.sea); } if (this.sea) this.sea.visible = theme === 'beach';
    this.g.visible = true; this.place();
  }
  hide() { this.g.visible = false; }
  /* n번 토막의 자리는 −n×14 − 달린 거리. 카메라 뒤(+21)에서 들어와 멀리(−84) 사라져요 */
  place() {
    const d = this.still ? 3 : this.d, n0 = Math.ceil(-(21 + d) / CH);
    for (let n = n0; n < n0 + 8; n++) {
      const c = this.chunks[((n % 8) + 8) % 8], far = n - n0 > 5; c.g.position.z = -n * CH - d; if (c.i === n && c.far === far) continue;
      c.i = n; c.far = far; const q = chunk(this.theme, ((n * 3 + this.v) % 5 + 5) % 5); put(c.a, q.ground); put(c.b, far ? q.far : q.props); put(c.t, q.track); put(c.w, q.water); put(c.f, q.falls); put(c.l, q.lamps);
    }
  }
  tick(dt, t = 0) { if (!this.g.visible) return; if (!this.still) { this.d += dt * RACE.speed; this.place(); } else if (this.sea && this.sea.visible) this.sea.tex.offset.y = t * .012; flow(dt); }
}
