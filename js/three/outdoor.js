/* 홈 방의 창밖 풍경 (문밖은 여기가 아니라 운동 광장 hub.js예요): 그림 한 장이 아니라 진짜 3D로 지어서 움직여요.
   달리기 코스에서 쓰는 소품(나무 · 바위 · 꽃 · 등불 · 바다)과 동물 모델을 그대로 가져다 써요.
   방 카메라는 위에서 내려다봐요. 창으로 풍경이 보이게 마당을 방 바닥보다 조금 높게(GY) 두고, 멀수록 낮게 깔았어요.
   구름이 흐르고 · 나무가 흔들리고 · 새(밤에는 반딧불이)가 날고 · 동물 친구가 창밖 길을 달려 지나가요 */
import { T, G, Kit, jitter, rnd, glow, canvasTex } from './core.js';
import { THEMES3D, mix, tree, pine, palm, rock, bush, tuft, flower, mushroom, lantern, catStatue, parasol, campfire, sea } from './nature.js';
import { makeActor, TOYS } from './actors.js';
import { BASE_ANIMALS } from '../data.js';

const GY = .8, PI = Math.PI;

/* 하늘: 위는 짙고 지평선 쪽은 밝게. 밤에는 별 */
const skyTex = (dark, gray) => canvasTex(1024, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h), c = dark ? ['#101640', '#343a80', '#8a76b8'] : gray ? ['#8097ac', '#aebfcc', '#d9e4ea'] : ['#3f9be8', '#9ed8f8', '#f6f6dc'];
  g.addColorStop(0, c[0]); g.addColorStop(.2, c[0]); g.addColorStop(.4, c[1]); g.addColorStop(.56, c[2]); g.addColorStop(1, c[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (dark && !gray) { const r = rnd(5); x.fillStyle = '#fff'; for (let i = 0; i < 170; i++) { x.globalAlpha = .35 + r() * .65; x.beginPath(); x.arc(r() * w, h * (.15 + r() * .37), .6 + r() * 1.3, 0, 7); x.fill(); } }
});
function puff(seed, col, top) { const r = rnd(seed), k = new Kit(), n = 4 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const a = i / (n - 1) - .5, s = 1 - Math.abs(a) * 1.1 + r() * .25; k.add(G.sph(12, 8), col, { p: [a * 3.4, r() * .22, r() * .4], s: [s * .95, s * .55, s * .6], top }); } return k.geo(); }

export class Outdoor {
  /* bz = 방 뒷벽의 z. 이 묶음 안에서는 벽에서 멀어질수록 z가 작아져요(-거리) */
  constructor(bz) { this.g = new T.Group(); this.g.position.z = bz; this.own = []; this.mats = []; this.tick = []; this.run = null; this.wait = 1.5; this.lane = 6.4; }
  /* own: 1 도형 · 2 재질 · 4 재질의 그림까지 이 물건 것이라 지울 때 같이 버려요 */
  put(o, own = 1) { o.userData.own = own; this.g.add(o); this.own.push(o); return o; }
  clear() {
    for (const o of this.own) { o.removeFromParent(); const u = o.userData.own; if (u & 1) o.geometry.dispose(); if (u & 2) { if (u & 4 && o.material.map) o.material.map.dispose(); o.material.dispose(); } }
    for (const m of this.mats) m.dispose(); this.own = []; this.mats = []; this.tick = [];
  }
  /* out: forest 숲 · city 도시 공원 · beach 바닷가 · night 모닥불 숲 */
  build(out, weather, night) {
    this.clear(); const kind = out === 'beach' ? 'beach' : out === 'city' ? 'city' : 'forest', camp = out === 'night', dark = !!night, gray = weather !== 'clear', snow = weather === 'snow', r = rnd(21);
    const base = THEMES3D[kind === 'beach' ? 'beach' : 'forest'], wh = (c, a) => snow ? mix(c, 0xffffff, a) : c;
    const th = { ...base, grass: base.grass.map(c => wh(c, .9)), hill: base.hill.map(c => wh(c, .78)), leaf: base.leaf.map(c => [c[0], wh(c[1], .8)]), rock: [base.rock[0], wh(base.rock[1], .7)] };
    const M = o => { const m = new T.MeshStandardMaterial(o); this.mats.push(m); return m; }, MB = o => { const m = new T.MeshBasicMaterial(o); this.mats.push(m); return m; };
    const mat = M({ vertexColors: true, roughness: .88, color: dark ? 0x6c76ba : snow ? 0xe6edf2 : gray ? 0xc6cfd6 : 0xffffff }), haze = dark ? 0x4a4f8c : gray ? 0xc2cfd8 : 0xdff0f0;
    const far = kind === 'beach' ? 6.8 : 9.2, lane = this.lane = kind === 'beach' ? 5.2 : 6.4, k = new Kit();

    /* 하늘 · 해 · 달 */
    const dome = this.put(new T.Mesh(new T.PlaneGeometry(70, 15), new T.MeshBasicMaterial({ map: skyTex(dark, gray), toneMapped: false })), 7); dome.position.set(-6, -2.6, -34);
    if (!gray) {
      const disc = this.put(new T.Mesh(G.circ(28), MB({ color: dark ? 0xfff3c4 : 0xfffbe2, toneMapped: false })), 0); disc.scale.setScalar(dark ? .8 : .7); disc.position.set(1.3, .3, -32);
      const halo = this.put(glow(dark ? 0xcfd4ff : 0xfff1b0, dark ? 7 : 8.5, dark ? .5 : .8), 2); halo.position.set(1.3, .3, -31.8);
      if (!dark) this.tick.push((dt, t) => { halo.material.opacity = .74 + Math.sin(t * .8) * .08; });
    }

    /* 땅: 마당(창 바로 밖) → 한 단 낮은 숲 바닥 → 먼 들판. 바닷가는 모래밭 뒤가 바로 바다예요 */
    k.add(G.box(), th.grass[0], { p: [-4, GY - 1.5, -(far + .3) / 2], s: [32, 3, far - .3], top: th.grass[1] });
    const at = (fn, x, d, ...a) => fn(k, x, -d, ...a);
    const hills = (n, d, x0, x1, w, pk, c0, c1) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .15 + r() * .7) / n, h = 5 + r() * 2, p = pk[0] + r() * (pk[1] - pk[0]), ww = w * (.8 + r() * .5); k.add(jitter(G.cone(7), .28, i + d), c0, { p: [x, p - h / 2, -d - r() * 2], s: [ww, h, ww * .8], flat: true, top: c1 }); } };
    /* 둥근 언덕 */
    const mounds = (n, d, x0, x1, w, pk, c0, c1) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .15 + r() * .7) / n, h = 2.6 + r() * 1.2, p = pk[0] + r() * (pk[1] - pk[0]), ww = w * (.8 + r() * .5); k.add(jitter(G.ico(2), .1, i + d), c0, { p: [x, p - h, -d - r() * 2], s: [ww, h, ww * .7], flat: true, top: c1 }); } };
    if (kind === 'beach') {
      const s0 = sea(74, 30, dark ? 0x2f5f95 : gray ? 0x62a3b4 : 0x2fb6c4), tex = s0.tex; s0.geometry.dispose(); s0.material.dispose();
      const sm = this.put(new T.Mesh(new T.PlaneGeometry(74, 30), new T.MeshStandardMaterial({ color: s0.material.color, map: tex, roughness: .3, metalness: .05 })), 7); sm.rotation.x = -PI / 2; sm.position.set(-6, GY - 1, -(far + 14.6));
      this.tick.push(dt => { tex.offset.x += dt * .012; tex.offset.y -= dt * .03; });
      k.add(G.box(), mix(th.grass[0], 0xffffff, .35), { p: [-4, GY - 1.02, -far - .25], s: [32, .1, .7], top: 0xffffff });                 // 파도 거품 띠
      mounds(5, 25, -27, 13, 3.4, [.35, .95], mix(0x4f9f7a, haze, .35), mix(0x9bd68a, haze, .35));                                             // 먼 섬
    } else {
      k.add(G.box(), mix(th.grass[0], th.hill[0], .45), { p: [-6, -3.2, -(far + 15) / 2], s: [46, 2, 15 - far], top: mix(th.grass[1], th.hill[0], .45) });
      k.add(G.box(), mix(th.hill[0], haze, .25), { p: [-6, -4.4, -24.5], s: [72, 2, 20], top: mix(th.hill[1], haze, .3) });
      mounds(9, 16.5, -22, 13, 2.7, [-.1, .6], mix(th.grass[0], th.hill[0], .55), mix(th.grass[1], th.hill[1], .5));
      hills(6, 23, -28, 16, 6, [.7, 1.5], mix(th.hill[0], haze, .5), mix(th.hill[1], haze, .55));
    }

    /* 가운데 층: 숲은 나무 숲, 도시는 건물 */
    if (kind === 'forest') for (let i = 0; i < 30; i++) (r() > .3 ? pine : tree)(k, -21 + i * 1.15 + r() * .8, -(far + 1.4 + (i % 2) * 1.7 + r() * 1.2), .9 + r() * .35, th, r, -2.6 - (i % 2) * .15);
    if (kind === 'city') {
      const wk = new Kit(), cols = [0x8fb4c9, 0xa4c6d6, 0x7fa6bf, 0xd9c2a8, 0xc9a3a0, 0xb5c7a3, 0xe2d3b4];
      for (let i = 0; i < 17; i++) {
        const w = 1.7 + r() * 1.3, x = -21 + i * 2.05 + r() * .5, d = 11.5 + (i % 3) * 1.8 + r(), top = .5 + r() * 2.1, y0 = -3.4, h = top - y0, c = cols[Math.floor(r() * cols.length)];
        k.add(G.box(), mix(c, 0x5b6a80, .25), { p: [x, y0 + h / 2, -d], s: [w, h, 1.6], top: c }); if (r() > .5) k.add(G.box(), mix(c, 0xffffff, .3), { p: [x, top + .08, -d], s: [w * .5, .16, .9] });
        const nc = w > 2.3 ? 3 : 2, nr = Math.min(5, Math.floor((top + 1.2) / .52)); for (let a = 0; a < nc; a++) for (let b = 0; b < nr; b++) { const lit = r() > (dark ? .4 : .2); if (dark && !lit) continue; wk.add(G.box(), dark ? 0xffe08a : lit ? 0xeaf7ff : 0xbfd9e8, { p: [x + (a - (nc - 1) / 2) * (w * .62 / nc + .16), top - .36 - b * .52, -d + .81], s: [.26, .3, .02], top: dark ? 0xfff3c0 : 0xffffff }); }
      }
      this.put(new T.Mesh(wk.geo(), MB({ vertexColors: true, toneMapped: false })));
      for (let i = 0; i < 9; i++) tree(k, -19 + i * 3.6 + r() * 1.5, -(far + .9 + r()), .8 + r() * .2, th, r, -2.2);
    }

    /* 마당: 길 · 꽃 · 풀 · 덤불 · 바위. 나무 몇 그루는 따로 만들어서 바람에 흔들려요 */
    const sway = (fn, x, d, s, seed) => { const kk = new Kit(); fn(kk, 0, 0, s, th, rnd(seed)); const m = this.put(new T.Mesh(kk.geo(), mat)); m.position.set(x, GY, -d); this.tick.push((dt, t) => { m.rotation.z = Math.sin(t * .9 + seed) * .034 + Math.sin(t * 2.3 + seed) * .009; m.rotation.x = Math.sin(t * .7 + seed * 2) * .02; }); };
    const lamps = [];
    if (kind === 'beach') {
      for (const [x, d, s] of [[-12.2, 6.2, .46], [-8.6, 5.9, .5], [5.2, 6.3, .46], [8.4, 6, .5]]) palm(k, x, -d, s, th, r, GY);
      sway(palm, -4.3, 6.2, .5, 3); sway(palm, 2.1, 6.1, .46, 7); sway(palm, -6.6, 6.4, .42, 12);
      parasol(k, -5.9, -4.5, .52, 0xff7f6e, GY); parasol(k, .2, -4.3, .5, 0x4aa8e0, GY); k.add(G.box(), 0xfff3d6, { p: [-5.5, GY + .02, -4.1], s: [.5, .03, .95], top: 0xffc8b0 }).add(G.box(), 0xfff3d6, { p: [.6, GY + .02, -3.9], s: [.5, .03, .95], top: 0xa8dcf5 });
      for (let i = 0; i < 7; i++) at(rock, -13 + r() * 21, 4.4 + r() * 2.2, .12 + r() * .14, th, r, GY);
      for (let i = 0; i < 9; i++) k.add(G.sph(8, 6), [0xffd9c2, 0xfff6ec, 0xffc3a0][i % 3], { p: [-13 + r() * 21, GY + .02, -(4.4 + r() * 1.9)], s: [.07, .03, .06] });   // 조개
      /* 돛단배 */
      const bk = new Kit(); bk.add(G.rbox(1.5, .3, .5, .1), 0xd9503a, { p: [0, .12, 0], top: 0xfff6ec }).add(G.cyl(.03, .03, 1.5, 6), 0x7a5236, { p: [0, .95, 0] }).add(G.cone(3), 0xffffff, { p: [.2, 1.02, 0], r: [0, PI / 6, 0], s: [.46, 1.25, .04], top: 0xfff1d0 }).add(G.cone(3), 0xffb35c, { p: [-.2, .9, 0], r: [0, PI / 6, 0], s: [.3, .9, .04], top: 0xffd9a0 });
      const boat = this.put(new T.Mesh(bk.geo(), mat)); boat.scale.setScalar(1.5); boat.position.set(-9, GY - 1, -16.5);
      this.tick.push((dt, t) => { boat.position.x += dt * .32; if (boat.position.x > 14) boat.position.x = -26; boat.position.y = GY - 1.02 + Math.sin(t * 1.3) * .05; boat.rotation.z = Math.sin(t * 1.1) * .06; });
    } else {
      if (kind === 'city') { k.add(G.box(), 0xcf5f3c, { p: [-4, GY + .012, -lane], s: [32, .024, 1.25], top: 0xdc7450 }); for (const z of [-.42, 0, .42]) k.add(G.box(), 0xfff3e4, { p: [-4, GY + .026, -lane + z], s: [32, .008, .03] }); }
      else for (let i = 0; i < 34; i++) { const c = th.slab[i % 4]; k.add(jitter(G.box(), .05, i + 2), c, { p: [-18.6 + i * .9 + r() * .1, GY + .02, -lane + (r() - .5) * .16], r: [0, (r() - .5) * .3, 0], s: [.74 + r() * .12, .06, .78 + r() * .2], flat: true, top: mix(c, 0xffffff, .12) }); }
      for (const [x, d, s] of [[-12.6, 8.4, .56], [-10.1, 7.9, .5], [-7.9, 8.6, .58], [4.7, 8.5, .56], [7, 7.9, .5], [9.3, 8.6, .58]]) (kind === 'forest' && r() > .6 ? pine : tree)(k, x, -d, s, th, r, GY);
      sway(tree, -4.6, 8.3, .56, 2); sway(tree, -2.3, 8.6, .5, 5); sway(kind === 'city' ? tree : pine, 2.2, 8.4, .56, 9);
      for (const [x, dir] of [[-8.7, 1], [-3.3, -1], [1.2, 1], [6.3, -1]]) { lantern(k, x, -(lane + .95), .72, GY, dir); lamps.push([x + dir * .2 * .72, GY + 1.42 * .72, -(lane + .95)]); }
      catStatue(k, -5.9, -7.6, .36, th, 1, GY);
      for (let i = 0; i < 46; i++) { const b = r() > .5; at(tuft, -14 + r() * 23, b ? 4.3 + r() * 1.3 : 7.3 + r() * 1.7, .8 + r() * .6, th, r, GY); }
      for (let i = 0; i < 24; i++) { const b = r() > .45; at(flower, -14 + r() * 23, b ? 4.4 + r() * 1.2 : 7.2 + r() * 1.5, .9 + r() * .5, r, GY); }
      for (let i = 0; i < 4; i++) at(rock, -13 + r() * 21, 7.3 + r() * 1.6, .14 + r() * .12, th, r, GY);
      if (kind === 'forest') for (let i = 0; i < 4; i++) at(mushroom, -12 + r() * 19, 7.3 + r() * 1.2, .55 + r() * .3, r, GY);
      for (let i = 0; i < 6; i++) bush(k, -13.5 + i * 3.6 + r() * 1.6, -(8.7 + r() * .4), .34 + r() * .1, th, r, GY);
      if (camp) campfire(k, .5, -4.75, .62, GY);
    }
    for (const x of [-12.4, -8.9, -5.3, -1.9, 1.6, 4.9, 8.2]) at(bush, x + r() * .9, 3 + r() * .5, .36 + r() * .1, th, r, GY);   // 창 바로 밑으로 살짝 올라오는 덤불
    this.put(new T.Mesh(k.geo(), mat));

    /* 구름: 천천히 흘러가요 */
    const cm = MB({ vertexColors: true, toneMapped: false }), cc = dark ? [0x474a84, 0x6a6eac] : gray ? [0x8d9dab, 0xb7c4ce] : [0xdfe9f3, 0xffffff], nc = gray ? 8 : 5;
    for (let i = 0; i < nc; i++) { const c = this.put(new T.Mesh(puff(i + 3, cc[0], cc[1]), cm)); c.position.set(-32 + i * (50 / nc) + r() * 4, .25 + r() * 1.05, -(24 + r() * 5)); c.scale.setScalar(.7 + r() * .5); const sp = .22 + r() * .2; this.tick.push(dt => { c.position.x += dt * sp; if (c.position.x > 20) c.position.x = -34; }); }

    /* 새(맑은 낮) · 반딧불이(밤) · 등불과 모닥불 빛(밤) */
    if (!dark && !gray) {
      const bm = MB({ color: 0x4a4f63 }), flock = this.put(new T.Group(), 0), wings = [];
      for (const [x, y, z] of [[0, 0, 0], [-.42, .1, -.25], [-.5, -.12, .28]]) { const b = new T.Group(); b.position.set(x, y, z); for (const s of [-1, 1]) { const p = new T.Group(), m = new T.Mesh(G.box(), bm); m.scale.set(.2, .018, .08); m.position.x = s * .1; p.add(m); b.add(p); wings.push([p, s, x * 5]); } flock.add(b); }
      flock.position.set(-12, 1.6, -12.5);
      this.tick.push((dt, t) => { flock.position.x += dt * 1.5; if (flock.position.x > 13) { flock.position.x = -24; flock.position.z = -(11 + Math.random() * 3); } flock.position.y = 1.5 + Math.sin(t * .6) * .22; for (const [p, s, ph] of wings) p.rotation.z = s * (.15 + Math.sin(t * 9 + ph) * .62); });
    }
    if (dark) {
      if (kind !== 'beach') for (let i = 0; i < 8; i++) { const f = this.put(glow(0xf2ff9a, .17, .9), 2), x = -8 + r() * 12, y = GY + .45 + r() * .9, z = -(4.6 + r() * 3.4), a = r() * 6, b = .5 + r() * .5; this.tick.push((dt, t) => { f.position.set(x + Math.sin(t * b + a) * .5, y + Math.sin(t * b * 1.7 + a * 2) * .22, z + Math.cos(t * b * .8 + a) * .3); f.material.opacity = .45 + Math.sin(t * 2.6 + a * 3) * .45; }); }
      for (const [x, y, z] of lamps) { const l = this.put(glow(0xffd27a, 1.25, .85), 2); l.position.set(x, y, z + .08); }
    }
    if (camp) { const f = this.put(glow(0xffa040, 1.7, .7), 2); f.position.set(.5, GY + .36, -4.7); this.tick.push((dt, t) => { const v = Math.sin(t * 11) * .1 + Math.sin(t * 7.3) * .08; f.material.opacity = .62 + v; f.scale.setScalar(1.7 + v * 1.6); }); }

    this.gap = dark ? 1.8 : 1; if (this.run) this.run.root.position.z = -this.lane;
  }
  /* 동물 친구가 길을 달려 지나가요 (한 번에 한 마리) */
  spawn() {
    const toys = Object.keys(TOYS), id = Math.random() < .5 ? toys[Math.floor(Math.random() * toys.length)] : BASE_ANIMALS[Math.floor(Math.random() * BASE_ANIMALS.length)].id, a = makeActor(id), dir = Math.random() < .7 ? 1 : -1;
    a.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); a.root.scale.multiplyScalar(.92); a.root.rotation.y = dir * PI / 2; a.root.position.set(-3 - dir * 11.4, GY + .03, -this.lane); a.play('run');
    this.g.add(a.root); this.run = a; this.runDir = dir; this.runSp = 2 + Math.random() * .7;
  }
  update(dt, t) {
    for (const f of this.tick) f(dt, t);
    const a = this.run;
    if (a) { a.root.position.x += this.runDir * this.runSp * dt; a.update(dt); if (Math.abs(a.root.position.x + 3) > 11.6) { a.dispose(); this.run = null; this.wait = (3.5 + Math.random() * 6) * this.gap; } }
    else if ((this.wait -= dt) <= 0) this.spawn();
  }
}
