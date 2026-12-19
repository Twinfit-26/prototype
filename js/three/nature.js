/* 자연 소품과 세계 테마(숲 · 노을 숲 · 해변). 달리기 코스 · 전투장 · 스테이지 지도가 같이 써요 */
import { T, G, Kit, jitter, rnd, skyDome, cloud, lights, ray, glow, VC, VCC, curved, canvasTex } from './core.js';
import { worldReady, geo } from './world.js';

export const THEMES3D = {
  forest: { sky: [0x5fb6f0, 0xa6dcf7, 0xe6f8f4], fog: [0xcfeaf2, 26, 92], sun: 0xfff1d6, sunI: 2.8, hemiSky: 0xdff2ff, hemiGround: 0x8aa85a, hemiI: 1.6, grass: [0x4f9a3a, 0x9bd456], rock: [0x7d7668, 0xb9b09a], leaf: [[0x2f7d3c, 0x8fd14f], [0x3f8f3a, 0xb6e05a], [0x2b7a55, 0x79cf86]], slab: [0x8f948a, 0xa7aa9a, 0x9a9c8c, 0xb3b3a0], base: 0x5d6b4c, rays: 0xfff3c4, hill: [0x7fb79a, 0xb4dcc4] },
  /* 해 지기 직전: 해가 길 끝 왼쪽에 낮게 떠서(높이 24도) 그림자가 카메라 쪽으로 길게 와요. 그늘진 앞면은 하늘빛(hemi)과 카메라 쪽 옅은 빛(fill)이 받쳐 줘요 */
  dusk: { sky: [0x6c62b4, 0xffa878, 0xffdcae], fog: [0xffc49c, 24, 88], sun: 0xffbe7c, sunI: 3.8, pos: [-5.5, 8, -17], bias: [-.0012, .08], hemiSky: 0xffd9cf, hemiGround: 0xa08078, hemiI: 1.8, fill: [0xffd8c4, 1.1, [3, 5, 9]], cloud: [0xffd8c4, 0xd98a8a], far: ['far_dusk', 0xffffff], sunAt: [-12, 7, -100, 44], grass: [0x6a8f3a, 0xe0c15a], rock: [0x7d6670, 0xd0a292], leaf: [[0xb0502f, 0xffb14f], [0xc46a2c, 0xffd067], [0x8f3f4a, 0xff9a6a]], slab: [0xa38f8a, 0xbba79a, 0xae9a90, 0xc7b4a4], base: 0x6b5a4c, hill: [0xc98a94, 0xf2b7a0] },
  /* 해가 막 진 뒤: 하늘은 남보라, 지평선만 주황. 가까운 빛은 화로와 종이 등이 맡아요(yard.js) */
  eve: { sky: [0x2e3272, 0x8a6cb0, 0xf0a08c], fog: [0x8f78b0, 14, 62], sun: 0xffa98c, sunI: 1.1, pos: [-6, 9, -10], bias: [-.001, .06], hemiSky: 0xa9a6ea, hemiGround: 0x6c5f74, hemiI: 1.5, fill: [0xffd9bc, 1.7, [2.5, 4, 9]], cloud: [0xb58fc4, 0x7a5c9c], far: ['far_dusk', 0xa98ac0], sunAt: [-12, 1, -100, 40], moon: 1, hill: [0x7d6a9c, 0xb08cb4] },
  beach: { sky: [0x3fa9ee, 0x9fe0f6, 0xfdf2d2], fog: [0xd6f1f4, 28, 96], sun: 0xfff3d8, sunI: 2.9, hemiSky: 0xdff4ff, hemiGround: 0xd9b98a, hemiI: 1.6, grass: [0xe6c78c, 0xf9e6b8], rock: [0x8f8578, 0xd6c8ae], leaf: [[0x2f8f4a, 0x9be05a], [0x3a9a52, 0xb6e86a], [0x2f8f6a, 0x86dc8a]], slab: [0xc79a63, 0xd8ad75, 0xbf8f5a, 0xe2bb86], base: 0x7a5a3c, rays: 0xffffff, hill: [0x7fc4b0, 0xbfe6cf] },
  /* 상점 앞마당(낮): 왼쪽 위에서 오는 따뜻한 햇빛. 천막 그늘이 노점 안을 눌러서 캐릭터 머리 뒤가 어두워져요 */
  shop: { sky: [0x4fa8ea, 0xa8dcf6, 0xf3f6e2], fog: [0xd6ecef, 20, 92], sun: 0xfff0cf, sunI: 2.9, pos: [-5, 9, 6], hemiSky: 0xe4f3ff, hemiGround: 0xa39a70, hemiI: 1.45, fill: [0xfff2e0, .45, [3, 4, 8]], far: ['far_beach', 0xffffff], hill: [0x7fc4b0, 0xbfe6cf] },
  /* 같은 자리의 밤: 푸른 달빛이 오른쪽 뒤에서, 천막 등불 빛이 앞에서 와요. 위쪽 하늘을 가장 어둡게 잡아 별똥별이 또렷해요 */
  night: { sky: [0x141b40, 0x2f3878, 0x7468a8], fog: [0x3a4080, 16, 84], sun: 0xa9bcff, sunI: 1.5, pos: [5, 9, -5], bias: [-.001, .06], hemiSky: 0x8f9ce4, hemiGround: 0x5c5274, hemiI: 1.15, fill: [0xffd9ae, 2.3, [-2.5, 2.2, 8]], cloud: [0x6b74b4, 0x3f4680], far: ['far_beach', 0x5f6cb0], moon: 1, hill: [0x4a5590, 0x6f78b4] },
};
/* 같은 자리의 하늘 · 햇빛 색만 바꾸는 분위기: 희귀도(도감 · 뽑기 결과)와 운동 결과를 알려 줘요. sunI · hemiI 는 원래 세기에 곱해요 */
export const MOODS = {
  rare: { sky: [0x2f86e6, 0x8fc8fb, 0xe6f5ff], fog: 0xc4e0fa, sun: 0xeef5ff, hemiSky: 0xc4deff, sunI: .95, hemiI: 1.05, far: 0xd4e6ff },
  epic: { sky: [0x8570dc, 0xcdb9f6, 0xfbeafa], fog: 0xdccdf6, sun: 0xffe2f4, hemiSky: 0xe0ceff, sunI: .92, hemiI: 1.05, far: 0xe6d8ff },
  legend: { sky: [0xf2a52e, 0xffda84, 0xfff6d8], fog: 0xffe6ac, sun: 0xffdc8c, hemiSky: 0xffecbe, sunI: 1.12, hemiI: 1, far: 0xffe9bc },
  gold: { sky: [0xf6b84a, 0xffe09a, 0xfff6dc], fog: 0xffebba, sun: 0xffe09c, hemiSky: 0xfff0cc, sunI: 1.1, hemiI: 1, far: 0xffeec8 },
  sad: { sky: [0x6d8cae, 0xa6bdd1, 0xdfe8ee], fog: 0xc2d1de, sun: 0xdbe6f2, hemiSky: 0xc2d2e6, sunI: .5, hemiI: 1.05, far: 0xc8d6e4 },
  soft: { sunI: .6, hemiI: .92 },   // 노을 · 저녁에서 아쉬운 결과: 하늘색은 두고 빛만 낮춰요
  cheer: { sky: [0xb8651a, 0xe79a3a, 0xffd992], fog: 0xe9b463, sun: 0xffcf7a, hemiSky: 0xffdca0, sunI: .7, hemiI: .72, far: 0xe9b878 },   // 레벨업: 금빛 기둥이 밝은 낮 하늘에 묻히지 않게 하늘을 한 단계 눌러요
};
export const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex();

/* ---------- 소품 (Kit 에 더하기) ---------- */
export function tree(k, x, z, s, th, r, y = 0) {
  const c = th.leaf[Math.floor(r() * th.leaf.length)], h = 1.5 + r() * .9;
  k.push([x, y, z], r() * 6, s);
  k.add(jitter(G.cyl(.13, .24, h, 7), .05, r() * 9), 0x7a5236, { p: [0, h / 2, 0], flat: true, top: 0xa8764c });
  k.add(G.cyl(.05, .09, .7, 5), 0x8a5f3f, { p: [.22, h * .78, 0], r: [0, 0, -.8], flat: true });
  const blobs = 4 + Math.floor(r() * 2);
  for (let i = 0; i < blobs; i++) { const a = i / blobs * 6.28 + r(), d = i ? .5 + r() * .2 : 0, q = (i ? .62 : .86) + r() * .16; k.add(jitter(G.ico(2), .2, i + r() * 20), c[0], { p: [Math.cos(a) * d, h + .45 + (i ? r() * .35 - .1 : .42), Math.sin(a) * d], s: [q, q * .84, q], flat: true, top: c[1] }); }
  k.pop();
}
export function pine(k, x, z, s, th, r, y = 0) {
  const c = th.leaf[2]; k.push([x, y, z], r() * 6, s).add(G.cyl(.1, .16, .7, 6), 0x7a5236, { p: [0, .35, 0], flat: true });
  for (let i = 0; i < 3; i++) k.add(jitter(G.cone(8), .1, i + r() * 9), c[0], { p: [0, 1.05 + i * .58, 0], s: [.86 - i * .2, 1.05, .86 - i * .2], flat: true, top: c[1] }); k.pop();
}
export function palm(k, x, z, s, th, r, y = 0) {
  k.push([x, y, z], r() * 6, s); const bend = .12 + r() * .1; let px = 0, py = 0;
  for (let i = 0; i < 7; i++) { k.add(G.cyl(.1 - i * .005, .135 - i * .006, .42, 7), i % 2 ? 0xa9794d : 0xbb8a59, { p: [px, py + .19, 0], r: [0, 0, -bend * i * .5], flat: true }); px += Math.sin(bend * i * .5) * .4; py += .38; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (let j = 0; j < 3; j++) k.add(G.ico(1), th.leaf[0][0], { p: [px + Math.cos(a) * (.35 + j * .42), py + .1 - j * j * .12, Math.sin(a) * (.35 + j * .42)], r: [0, -a, -.28 - j * .32], s: [.36, .05, .17 - j * .035], flat: true, top: th.leaf[0][1] }); }
  for (let i = 0; i < 3; i++) k.add(G.sph(8, 6), 0x7a5236, { p: [px + Math.cos(i * 2.1) * .14, py - .06, Math.sin(i * 2.1) * .14], s: .1 }); k.pop();
}
export function rock(k, x, z, s, th, r, y = 0) { k.add(jitter(G.ico(1), .5, r() * 30), th.rock[0], { p: [x, y + s * .3, z], r: [0, r() * 6, 0], s: [s, s * .72, s * .9], flat: true, top: th.rock[1] }); }
export function bush(k, x, z, s, th, r, y = 0) { const c = th.leaf[Math.floor(r() * 3)]; for (let i = 0; i < 3; i++) k.add(jitter(G.ico(1), .22, r() * 30), c[0], { p: [x + (i - 1) * s * .6, y + s * .42 + (i === 1 ? s * .16 : 0), z + r() * .2], s: s * (i === 1 ? .78 : .6), flat: true, top: c[1] }); }
export function tuft(k, x, z, s, th, r, y = 0) { for (let i = 0; i < 4; i++) k.add(G.cone(3), th.grass[0], { p: [x + (r() - .5) * .28 * s, y + .14 * s, z + (r() - .5) * .28 * s], r: [(r() - .5) * .7, r() * 6, (r() - .5) * .7], s: [.045 * s, .42 * s, .045 * s], flat: true, top: mix(th.grass[1], 0xffffff, .12) }); }
export function flower(k, x, z, s, r, y = 0) { const c = [0xffc93d, 0xff7fa0, 0xffffff, 0xb79bff, 0xff9248][Math.floor(r() * 5)]; k.add(G.cyl(.014, .018, .3, 4), 0x4f9a3a, { p: [x, y + .15 * s, z], s }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; k.add(G.sph(6, 4), c, { p: [x + Math.cos(a) * .065 * s, y + .31 * s, z + Math.sin(a) * .065 * s], s: [.052 * s, .026 * s, .052 * s] }); } k.add(G.sph(6, 4), 0xffe07a, { p: [x, y + .325 * s, z], s: .036 * s }); }
export function mushroom(k, x, z, s, r, y = 0) { const c = r() > .5 ? 0xe2533f : 0xf0a33a; k.add(G.cyl(.06, .09, .26, 8), 0xfff0dc, { p: [x, y + .13 * s, z], s }).add(new T.SphereGeometry(.2, 12, 8, 0, 6.283, 0, 1.6), c, { p: [x, y + .22 * s, z], s: [s, s * .9, s] }); for (let i = 0; i < 4; i++) k.add(G.sph(6, 4), 0xffffff, { p: [x + Math.cos(i * 1.6) * .12 * s, y + .35 * s, z + Math.sin(i * 1.6) * .12 * s], s: .028 * s }); }
export function lantern(k, x, z, s, y = 0, dir = 1) { k.add(G.cyl(.045, .06, 1.7, 6), 0x6b4a34, { p: [x, y + .85 * s, z], s, flat: true }).add(G.cyl(.03, .03, .5, 5), 0x6b4a34, { p: [x + dir * .2 * s, y + 1.62 * s, z], r: [0, 0, Math.PI / 2], s }).add(G.cyl(.11, .14, .26, 6), 0x3f86d8, { p: [x + dir * .42 * s, y + 1.38 * s, z], s, flat: true, top: 0xa9e4ff }).add(G.cone(6), 0x2b3f66, { p: [x + dir * .42 * s, y + 1.57 * s, z], s: [.15 * s, .12 * s, .15 * s], flat: true }); }
/* 돌 고양이 수호상 — 앞발로 둥근 문을 잡고 있어요 */
export function catStatue(k, x, z, s, th, dir = 1, y = 0) {
  const a = mix(th.rock[0], 0xa08f6a, .5), b = mix(th.rock[1], 0xd9c79a, .55), o = { flat: true, top: b };
  k.push([x, y, z], dir > 0 ? .55 : -.55, s);
  k.add(jitter(G.box(), .06, 3), a, { p: [0, .22, 0], s: [1.15, .45, 1.05], ...o }).add(jitter(G.ico(1), .12, 5), a, { p: [0, 1.05, 0], s: [.52, .78, .46], ...o }).add(jitter(G.ico(1), .1, 8), a, { p: [0, 2.05, .04], s: [.55, .47, .48], ...o });
  for (const e of [-1, 1]) k.add(G.cone(4), a, { p: [e * .33, 2.52, 0], r: [0, .78, e * -.2], s: [.2, .4, .16], ...o }).add(G.box(), 0x5b5648, { p: [e * .19, 2.08, .47], r: [0, 0, e * .2], s: [.16, .035, .03] }).add(G.cyl(.11, .14, .95, 6), a, { p: [e * .52, 1.35, .22], r: [-.9, 0, e * .35], ...o });
  for (let i = 0; i < 5; i++) k.add(jitter(G.ico(0), .2, i), th.leaf[1][0], { p: [Math.sin(i * 2) * .42, .55 + i * .38, .3 + Math.cos(i) * .12], s: .13, flat: true, top: th.leaf[1][1] });
  k.pop();
}
/* 길을 가로지르는 아치 */
export function arch(k, th, z = 0, w = 3.6, h = 3.4, kind = 'stone') {
  if (kind === 'wood') { for (const s of [-1, 1]) k.add(G.cyl(.14, .17, h + .6, 8), 0x9a6a43, { p: [s * w, (h + .6) / 2, z], flat: true }).add(G.box(), 0x7a5236, { p: [s * w, .15, z], s: [.5, .3, .5] }); k.add(G.rbox(w * 2.3, .28, .28, .08), 0xb98552, { p: [0, h + .5, z] }); for (let i = 0; i < 13; i++) { const x = (i / 12 - .5) * w * 1.9; k.add(G.cone(3), [0xff6b5a, 0xffd166, 0x4fc3a1, 0x5aa9ff][i % 4], { p: [x, h + .12 - Math.cos(x / w * 1.4) * .2, z + .02], r: [Math.PI, 0, 0], s: [.17, .32, .02] }); } return; }
  const n = 13; for (let i = 0; i < n; i++) { const a = i / (n - 1) * Math.PI, x = Math.cos(a) * w, y = Math.sin(a) * (h - 1.2) + 1.2; k.add(jitter(G.box(), .09, i), mix(th.rock[0], 0xa08f6a, .35), { p: [x, y, z], r: [0, 0, a], s: [.72, .92, .95], flat: true, top: mix(th.rock[1], 0xe2d3a8, .4) }); }
  for (const s of [-1, 1]) k.add(jitter(G.box(), .08, 7), th.rock[0], { p: [s * w, .6, z], s: [.85, 1.25, 1.05], flat: true, top: th.rock[1] });
  for (let i = 0; i < 16; i++) { const a = .3 + (i * .37 % 2.6), d = i % 4 * .22; k.add(jitter(G.ico(0), .2, i), th.leaf[0][0], { p: [Math.cos(a) * w, Math.sin(a) * (h - 1.2) + 1.0 - d, z + .5], s: .15, flat: true, top: th.leaf[1][1] }); }
}
export function parasol(k, x, z, s, c, y = 0) { k.push([x, y, z], 0, s).add(G.cyl(.035, .035, 2, 6), 0xf7efe2, { p: [0, 1, 0], r: [0, 0, .12] }); for (let i = 0; i < 8; i++) k.add(new T.SphereGeometry(1.05, 3, 5, i / 8 * 6.283, 6.283 / 8, 0, .95), i % 2 ? 0xffffff : c, { p: [-.12, 1.2, 0], s: [1, .85, 1] }); k.add(G.rbox(.75, .1, 1.5, .04), 0x5fc3e8, { p: [.2, .2, 0], top: 0x9be4f5 }).pop(); }
export function campfire(k, x, z, s, y = 0) { k.push([x, y, z], 0, s); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; k.add(G.cyl(.06, .07, .62, 6), 0x7a4a2c, { p: [Math.cos(a) * .16, .15, Math.sin(a) * .16], r: [Math.sin(a) * .95, 0, Math.cos(a) * -.95 + .0], flat: true }); } for (const [c, q, h] of [[0xff5a2c, .24, .62], [0xffa52c, .17, .48], [0xffe46b, .1, .34]]) k.add(jitter(G.cone(6), .06, h * 10), c, { p: [0, .2 + h / 2, q * .15], s: [q, h, q], flat: true, top: 0xffe46b }); k.pop(); }

/* ---------- 바다 ---------- */
let seaT;
export function sea(w, l, c = 0x2fb6c4, flat = false) {
  seaT = seaT || canvasTex(256, 256, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.strokeStyle = 'rgba(120,235,235,1)'; const r = rnd(4); for (let i = 0; i < 26; i++) { x.lineWidth = 2 + r() * 4; x.globalAlpha = .25 + r() * .5; x.beginPath(); const a = r() * n, b = r() * n; x.ellipse(a, b, 16 + r() * 22, 5 + r() * 6, r(), 0, 4 + r() * 2); x.stroke(); } });
  const t = seaT.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / 12, l / 12); t.needsUpdate = true;
  const m = new T.Mesh(new T.PlaneGeometry(w, l, 8, 40), (flat ? q => q : curved)(new T.MeshStandardMaterial({ color: c, map: t, roughness: .25, metalness: .05 }))); m.rotation.x = -Math.PI / 2; m.tex = t; return m;
}

/* ---------- 달리기 코스 한 토막 ---------- */
export const CH = 14, LANE = 1.3;
export function chunkGeo(themeId, v) {
  const th = THEMES3D[themeId], r = rnd(v * 17 + themeId.length * 31 + 5), g = new Kit(), p = new Kit(), beach = themeId === 'beach';
  if (beach) {
    g.add(G.box(), 0x7a5a3c, { p: [0, -.28, 0], s: [4.6, .3, CH] });
    for (let i = 0; i < 20; i++) g.add(G.box(), th.slab[(i * 7 + v) % 4], { p: [(r() - .5) * .06, -.06, -CH / 2 + (i + .5) * CH / 20], r: [0, (r() - .5) * .02, 0], s: [4.5, .12, CH / 20 - .05], top: mix(th.slab[(i * 7 + v) % 4], 0xffffff, .12) });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -CH / 2 + (i + .5) * CH / 4; p.add(G.cyl(.14, .16, .9, 8), 0x8a5f3f, { p: [s * 2.38, .25, z], flat: true, top: 0xb98552 }).add(G.cyl(.18, .18, .08, 8), 0xf7efe2, { p: [s * 2.38, .72, z] }).add(G.cap(.035, CH / 4 - .3, 5), 0xe9d8b6, { p: [s * 2.38, .46, z + CH / 8], r: [Math.PI / 2, 0, 0] }); }
  } else {
    g.add(G.box(), th.base, { p: [0, -.22, 0], s: [4.8, .34, CH], top: th.base });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const c = th.slab[Math.floor(r() * 4)]; g.add(jitter(G.cyl(1, 1.05, .16, 7), .18, r() * 50), c, { p: [(j - 1.5) * 1.13 + (i % 2 ? .28 : -.22) + (r() - .5) * .12, -.075 + r() * .02, -CH / 2 + (i + .5) * CH / 12], r: [0, r() * 6, 0], s: [.6 + r() * .07, 1, .58 + r() * .07], flat: true, top: mix(c, 0xffffff, .14) }); }
    for (const s of [-1, 1]) for (let z = -CH / 2; z < CH / 2 - .4;) { const l = 1 + r() * .9; p.add(jitter(G.box(), .1, r() * 40), th.rock[0], { p: [s * (2.5 + r() * .08), .1 + r() * .06, z + l / 2], s: [.5, .5 + r() * .18, l - .08], flat: true, top: mix(th.rock[1], 0xffffff, .05) }); z += l; }
  }
  /* 길 옆 땅 */
  for (const s of [-1, 1]) {
    const pl = new T.PlaneGeometry(13, CH, 9, 8); pl.rotateX(-Math.PI / 2); const q = pl.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i) + 6.5, z = q.getZ(i), e = Math.cos(z / CH * Math.PI) ** 2; q.setXYZ(i, s * (x + (beach ? 2.3 : 2.6)), beach ? (s > 0 ? -.2 - Math.max(0, x - 1.2) * .16 : -.16 + x * .05) + e * Math.sin(x * 2 + v) * .05 : -.06 + x * .06 + e * Math.sin(x * 1.3 + v + s) * .16 + (x > 7 ? (x - 7) * .35 : 0), z); }
    if (s < 0) { const ix = pl.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
    pl.computeVertexNormals(); g.add(pl, mix(th.grass[0], th.grass[1], .42), { flat: false, top: mix(th.grass[0], th.grass[1], .8) });
  }
  const gy = (x, s) => beach ? (s > 0 ? -.2 - Math.max(0, x - 1.2) * .16 : -.16 + x * .05) : -.06 + x * .06;
  for (const s of [-1, 1]) {
    const X = x => s * (x + (beach ? 2.3 : 2.6));
    if (beach) {
      if (s < 0) { palm(p, X(1.6 + r() * 1.5), (r() - .5) * 11, .95 + r() * .35, th, r, gy(2, s)); palm(p, X(4.6 + r() * 2), (r() - .5) * 11, 1.1 + r() * .4, th, r, .1); if (v % 2) parasol(p, X(3.4), (r() - .5) * 7, .95, [0xff6b5a, 0x35b58a, 0xffb13d][v % 3], .05); if (v === 2) campfire(p, X(1.6), 2.5, 1.1, -.05); rock(p, X(6.5), (r() - .5) * 10, 1.3, th, r, .1); for (let i = 0; i < 7; i++) tuft(p, X(1 + r() * 7), (r() - .5) * 13, 1.1, { grass: [0x5f9a4a, 0xb9dc6a] }, r, gy(2, s)); }
      else { for (let i = 0; i < 3; i++) rock(p, X(.7 + r() * 1.2), (r() - .5) * 12, .24 + r() * .3, th, r, -.2); if (v === 1) { p.push([X(4.4), -.35, 1], .4, 1).add(G.sph(16, 10), 0xe2533f, { s: [.55, .4, 1.3], top: 0xff9a7a }).add(G.box(), 0xffffff, { p: [0, .32, 0], s: [.95, .07, 2.1] }).add(G.cyl(.04, .04, 1.9, 6), 0x8a5f3f, { p: [0, 1.2, .1] }).add(G.cone(3), 0xfff6e2, { p: [0, 1.35, -.35], r: [0, Math.PI / 2, 0], s: [.02, 1.35, .75] }).pop(); } for (let i = 0; i < 4; i++) p.add(G.sph(8, 6), [0xffb3bf, 0xfff0dc, 0xffcf8a][i % 3], { p: [X(.3 + r() * .8), -.14, (r() - .5) * 13], s: [.12, .06, .1] }); }
      continue;
    }
    const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const x = 1.9 + r() * 3.6; (r() > .3 ? tree : pine)(p, X(x), -CH / 2 + (i + .2 + r() * .6) * CH / n, .9 + r() * .45, th, r, gy(x, s)); }
    for (let i = 0; i < 3; i++) { const z = -CH / 2 + (i + .5) * CH / 3, h = 2.4 + r() * 2.2; p.add(jitter(G.box(), .22, r() * 60), th.rock[0], { p: [X(8.4 + r() * .8), h / 2 - .2, z], s: [3.4, h, CH / 3 + .5], r: [0, (r() - .5) * .2, 0], flat: true, top: th.rock[1] }).add(jitter(G.box(), .12, r() * 60), th.grass[0], { p: [X(8.4), h - .1, z], s: [3.7, .42, CH / 3 + .7], flat: true, top: th.grass[1] }); if (r() > .4) pine(p, X(8 + r()), z, 1 + r() * .4, th, r, h); }
    bush(p, X(.9 + r() * .8), (r() - .5) * 11, .5 + r() * .25, th, r, 0); rock(p, X(1.4 + r() * 2.4), (r() - .5) * 11, .4 + r() * .5, th, r, .05);
    for (let i = 0; i < 20; i++) { const x = .25 + r() * r() * 5; tuft(p, X(x), (r() - .5) * (CH - .6), .75 + r() * .7, th, r, gy(x, s)); }
    for (let i = 0; i < 6; i++) { const x = .4 + r() * 2.6; flower(p, X(x), (r() - .5) * 12, 1 + r() * .5, r, gy(x, s)); }
    if (r() > .5) mushroom(p, X(.8 + r()), (r() - .5) * 10, 1.1 + r(), r, 0);
    if (v === 1 || v === 4) lantern(p, s * 2.95, -3.2, 1, 0, -s);
  }
  if (v === 2) { if (beach) arch(p, th, 0, 2.9, 3.2, 'wood'); else arch(p, th, 0, 3.3, 4.3); }
  if (v === 4 && !beach) { catStatue(p, -3.35, 1, 1.05, th, 1); catStatue(p, 3.35, 1, 1.05, th, -1); }
  return { ground: g.geo(), props: p.geo() };
}

/* ---------- 하늘·빛·먼 산 묶음 ---------- */
const cloudTone = (m, [c, e]) => { const q = m.clone(); q.color.set(c); q.emissive.set(e); return q; };
/* 초승달과 별 (해가 진 뒤) */
function nightSky() {
  const g = new T.Group(), sh = new T.Shape(); sh.absarc(0, 0, 2.6, -2.1, 2.1, false); sh.absarc(-1.55, 0, 2.35, 1.28, -1.28, true); const m = new T.Mesh(new T.ShapeGeometry(sh, 24), new T.MeshBasicMaterial({ color: 0xfff3d0, fog: false })); m.position.set(8.5, 17, -96); m.rotation.z = .45; const h = glow(0xffe9b8, 15, .4); h.position.set(8.8, 17, -97);
  const r = rnd(12), p = []; for (let i = 0; i < 70; i++) { const a = (r() - .5) * 1.5, y = 12 + r() * 44; p.push(Math.sin(a) * 110, y, -Math.cos(a) * 110); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const st = new T.Points(q, new T.PointsMaterial({ color: 0xfff6e0, size: 2.2, sizeAttenuation: false, transparent: true, opacity: .8, fog: false, depthWrite: false }));
  g.add(h, m, st); return g;
}
const TC = new T.Color();
const lookOf = (id, mood) => { const b = THEMES3D[id], m = MOODS[mood] || {}; return { sky: m.sky || b.sky, fog: m.fog ?? b.fog[0], sun: m.sun ?? b.sun, sunI: b.sunI * (m.sunI ?? 1), hs: m.hemiSky ?? b.hemiSky, hg: b.hemiGround, hemiI: b.hemiI * (m.hemiI ?? 1), far: m.far ?? (b.far ? b.far[1] : 0xffffff) }; };
export class Sky {
  constructor(scene, themeId, opt = {}) {
    /* opt: near · far 안개, hillY 먼 배경 높이, area 그림자 넓이, pos 해 자리, sky 하늘색 */
    this.g = new T.Group(); scene.add(this.g); this.scene = scene; const th = this.th = THEMES3D[themeId];
    this.dome = skyDome(...(opt.sky || th.sky)); this.g.add(this.dome);
    scene.fog = new T.Fog(th.fog[0], opt.near ?? th.fog[1], opt.far ?? th.fog[2]);
    this.L = lights(scene, { sun: th.sun, sunI: th.sunI, sky: th.hemiSky, ground: th.hemiGround, hemiI: th.hemiI, pos: opt.pos || th.pos || [5, 10, 5], area: opt.area || 9 });
    if (th.bias) { this.L.d.shadow.bias = th.bias[0]; this.L.d.shadow.normalBias = th.bias[1]; }   // 해가 낮으면 바닥에 그림자 줄무늬가 생기기 쉬워서 조금 더 띄워요
    this.fog = scene.fog; if (th.fill) { const f = this.fill = new T.DirectionalLight(th.fill[0], th.fill[1]); f.position.set(...th.fill[2]); this.g.add(f, f.target); }
    this.clouds = []; for (let i = 0; i < 7; i++) { const c = cloud(i + 3); if (th.cloud) this.c0 = this.c0 || c.material, c.material = this.cm || (this.cm = cloudTone(c.material, th.cloud)); c.position.set((i % 2 ? 1 : -1) * (8 + i * 5.5), 17 + (i * 5) % 13, -66 - (i * 13) % 34); c.scale.setScalar(1.5 + (i % 3) * .6); this.g.add(c); this.clouds.push(c); }
    /* 먼 배경: 주황 절벽 섬들 (멀수록 하늘빛이 섞여 옅어져요). 모델을 아직 못 받았으면 예전의 뾰족한 산으로 대신해요 */
    const far = worldReady() && geo(th.far ? th.far[0] : themeId === 'beach' ? 'far_beach' : 'far_forest'); let m;
    if (far) { m = new T.Mesh(far, new T.MeshBasicMaterial({ vertexColors: true, fog: false, color: th.far ? th.far[1] : 0xffffff })); m.position.y = (opt.hillY ?? -8) + 8; m.frustumCulled = false; }
    else { const k = new Kit(), r = rnd(9); for (let i = 0; i < 13; i++) { const a = (i - 6) * 10.5, h = 9 + r() * 12; k.add(jitter(G.cone(7), .3, i + 1), th.hill[0], { p: [a, h * .3 - 4, -98 - r() * 14], s: [9 + r() * 5, h, 8], flat: true, top: th.hill[1] }); } m = new T.Mesh(k.geo(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.y = opt.hillY ?? -8; }
    this.g.add(m); this.hills = m;
    const at = th.sunAt || [13, 30, -90, 46]; this.sun = glow(th.rays || th.sun, at[3], .55); this.sun.position.set(at[0], at[1], at[2]); this.g.add(this.sun);
    if (th.moon) this.g.add(this.moon = nightSky());
    this.rays = []; if (opt.rays !== false && th.rays) for (let i = 0; i < 4; i++) { const q = ray(th.rays, 2.2 + i * .7, 17, .2); q.position.set(-2.6 + i * 2.1, 6.6, -9 - i * 5); q.rotation.z = -.32 - i * .03; this.g.add(q); this.rays.push(q); }
  }
  follow(x, z, dt, t) { this.g.position.set(0, 0, z); this.L.d.position.set(x + this.L.off.x, this.L.off.y, z + this.L.off.z - 3); this.L.d.target.position.set(x, 0, z - 3); this.clouds.forEach((c, i) => { c.position.x += dt * (.25 + i * .05); if (c.position.x > 46) c.position.x = -46; }); this.rays.forEach((q, i) => { q.material.opacity = .13 + Math.sin(t * .6 + i * 1.7) * .06; }); }
  /* 같은 장면에서 여러 하늘을 번갈아 쓸 때: 버리지 않고 켜고 꺼요 */
  show(v) { this.g.visible = this.L.h.visible = this.L.d.visible = v; if (v) this.scene.fog = this.fog; else if (this.scene.fog === this.fog) this.scene.fog = null; }
  /* 하늘 · 빛 · 안개의 색을 a 에서 b 로 k(0~1)만큼 섞어요. a · b = [시간대, 분위기]. 해가 있는 자리는 그대로예요 */
  tone(a, b = a, k = 1) {
    const p = lookOf(...a), q = lookOf(...b), L = this.L, u = this.dome.material.uniforms, f = (o, x, y) => o.set(x).lerp(TC.set(y), k), n = (x, y) => x + (y - x) * k;
    f(u.a.value, p.sky[0], q.sky[0]); f(u.b.value, p.sky[1], q.sky[1]); f(u.c.value, p.sky[2], q.sky[2]); f(this.fog.color, p.fog, q.fog); f(this.hills.material.color, p.far, q.far);
    f(L.d.color, p.sun, q.sun); f(L.h.color, p.hs, q.hs); f(L.h.groundColor, p.hg, q.hg); L.d.intensity = n(p.sunI, q.sunI); L.h.intensity = n(p.hemiI, q.hemiI);
  }
  /* 이 밤하늘을 다른 시간대의 낮(id · mood)으로 k(0~1)만큼 밝혀요: 색뿐 아니라 해가 넘어가는 자리 · 앞쪽 빛 · 구름 · 달까지. k = 0 이면 원래 밤이에요 */
  dawn(me, id, mood, k) {
    this.tone([me], [id, mood], k); const a = this.th, b = THEMES3D[id], f = (o, x, y) => o.set(x).lerp(TC.set(y), k), at = (o, x, y) => o.set(...x.map((v, i) => v + (y[i] - v) * k));
    at(this.L.off, a.pos, b.pos); if (this.fill && b.fill) { f(this.fill.color, a.fill[0], b.fill[0]); this.fill.intensity = a.fill[1] + (b.fill[1] - a.fill[1]) * k; at(this.fill.position, a.fill[2], b.fill[2]); }
    if (this.cm) { f(this.cm.color, a.cloud[0], this.c0.color); f(this.cm.emissive, a.cloud[1], this.c0.emissive); } f(this.sun.material.color, a.rays || a.sun, b.rays || b.sun);
    if (this.moon) this.moon.traverse(o => { if (o.material) { const m = o.material; m.userData.o ??= m.opacity; m.transparent = true; m.opacity = m.userData.o * Math.max(0, 1 - k * 1.6); } });
  }
  dispose() { if (this.cm) this.cm.dispose(); this.dome.geometry.dispose(); this.dome.material.dispose(); this.clouds.forEach(c => c.geometry.dispose()); this.g.removeFromParent(); this.L.h.removeFromParent(); this.L.d.removeFromParent(); this.L.d.target.removeFromParent(); this.L.d.shadow.map && this.L.d.shadow.map.dispose(); }
}
export { VC, VCC };
