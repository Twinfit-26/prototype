/* 세계(달리기 코스 · 스테이지 지도 · 전투장 · 몬스터 · 장애물)의 3D 모델 창고.
   모델(assets/world.glb)과 배치표(worldmap.js)는 Blender 스크립트가 함께 만들어요. 광장(hub.glb)과 같은 도구 · 같은 소품이라 한 벌로 보여요.
   아직 못 받았거나 받다가 실패하면 worldReady() 가 false 라서, 쓰는 쪽이 예전의 간단한 모양으로 대신 그려요 */
import { T, canvasTex } from './core.js';
import { WORLD } from './worldmap.js';

let src = null, lib = null, ft = null; const waits = [], bank = {};
/* 멀리 있는 토막은 키 큰 것만 그려요 (꽃 · 덤불은 그 거리에서 한 점도 안 돼요) */
const TALL = new Set(['tree', 'fruit', 'blossom', 'conifer', 'palm', 'archbridge', 'dgate', 'garch', 'hut', 'statue', 'lamp', 'parasol', 'deck', 'pier', 'boat', 'maple', 'ginkgo', 'maplep', 'rflag']);

/* 파일에는 꼭짓점이 작은 정수로 줄어 있어요. 실제 크기로 풀어 둬요 (법선 · 색은 1바이트 그대로) */
function plain(g, m) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, N = p.count, P = new Float32Array(N * 3), Q = new Int8Array(N * 3), C = new Uint8Array(N * 3), v = new T.Vector3();
  for (let i = 0, j = 0; i < N; i++, j += 3) {
    v.fromBufferAttribute(p, i).applyMatrix4(m); P[j] = v.x; P[j + 1] = v.y; P[j + 2] = v.z;
    Q[j] = n.getX(i) * 127; Q[j + 1] = n.getY(i) * 127; Q[j + 2] = n.getZ(i) * 127; C[j] = c.getX(i) * 255; C[j + 1] = c.getY(i) * 255; C[j + 2] = c.getZ(i) * 255;
  }
  return { P, N: Q, C, I: g.index.array, n: N };
}
export const toGeo = q => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(q.P, 3)); g.setAttribute('normal', new T.BufferAttribute(q.N, 3, true)); g.setAttribute('color', new T.BufferAttribute(q.C, 3, true)); g.setIndex(new T.BufferAttribute(q.I, 1)); g.computeBoundingSphere(); return g; };

export const worldReady = () => !!lib;
/* 파일 하나를 이름 → 모양으로 (교환소 물건 파일도 같은 방식이라 furniture.js 도 써요) */
export const loadParts = url => new T.GLTFLoader().loadAsync(url).then(g => { const m = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) m[o.userData.name || o.name] = plain(o.geometry, o.matrixWorld); }); return m; });
export const loadWorld = () => src || (src = loadParts('assets/world.glb?v=3').then(m => {
  lib = m; waits.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }); return m;
}, e => { src = null; throw e; }));
/* 모델이 준비되면 부를 일 (이미 준비됐으면 바로) */
export const onWorld = f => { if (lib) f(); else waits.push(f); };

/* 모델 하나 (없으면 undefined) */
export const geo = name => bank['g:' + name] || (lib && lib[name] ? bank['g:' + name] = toGeo(lib[name]) : undefined);

/* 소품 여러 개를 자리에 놓아 한 덩어리로: [이름, x, y, z, 돌림, 크기] */
function merge(items) {
  let nv = 0, ni = 0; items = items.filter(q => lib[q[0]]); for (const q of items) { nv += lib[q[0]].n; ni += lib[q[0]].I.length; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, io = 0;
  for (const [name, x, y, z, ry, s] of items) {
    const q = lib[name], cs = Math.cos(ry), sn = Math.sin(ry), c = cs * s, n = sn * s, p = q.P, m = q.N, e = q.n * 3;
    for (let i = 0, j = o * 3; i < e; i += 3, j += 3) { const a = p[i], b = p[i + 2], u = m[i], w = m[i + 2]; P[j] = a * c + b * n + x; P[j + 1] = p[i + 1] * s + y; P[j + 2] = b * c - a * n + z; N[j] = u * cs + w * sn; N[j + 1] = m[i + 1]; N[j + 2] = w * cs - u * sn; }
    C.set(q.C, o * 3); const L = q.I; for (let i = 0; i < L.length; i++) I[io + i] = L[i] + o; o += q.n; io += L.length;
  }
  return toGeo({ P, N, C, I });
}
const items = t => { const all = []; for (const k in t.put) for (const a of t.put[k]) all.push([k, ...a]); return all; };

/* 노을빛 풀: 초록이 뚜렷한 곳(풀밭 · 잎)만 올리브빛에서 금빛 사이로 바꿔요. 흙 · 돌 · 꽃 · 짙은 침엽수는 그대로라 색이 서로 갈라져 보여요 (위치 · 법선은 같이 써요) */
const OL = [.091, .162, .025], GO = [.584, .515, .107];
function evening(g) {
  const a = g.attributes.color.array, C = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i += 3) {
    const r = a[i], v = a[i + 1], b = a[i + 2], k = v ? Math.max(0, Math.min(1, ((v - Math.max(r, b)) / v - .5) / .15)) * .9 : 0, t = Math.max(0, Math.min(1, ((r * .3 + v * .59 + b * .11) / 255 - .12) / .36));
    for (let j = 0; j < 3; j++) C[i + j] = a[i + j] * (1 - k) + (OL[j] + (GO[j] - OL[j]) * t) * 255 * k;
  }
  const q = new T.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setAttribute('color', new T.BufferAttribute(C, 3, true)); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; return q;
}
/* 노을 코스에서 바꿔 세우는 나무, 그리고 밤에 빛나는 등의 불빛 자리(소품 기준 높이 · 옆) */
const SWAP = { tree: 'maple', fruit: 'ginkgo', blossom: 'maplep', bush: 'bushr' };
const LIT = { stall: [[-.92, 1.18, .3], [0, 1.18, .3], [.92, 1.18, .3]], lamp: [[0, 1.79]], lantern: [[0, .79]], lstring: [-2, -1.2, -.4, .4, 1.2, 2].map(x => [x, -.62 * (1 - (x / 2.5) ** 2) - .28]), rgate: [[-2.5, 2.35], [2.5, 2.35]] };
function lampGeo(list) {
  const P = []; for (const [n, x, y, z, ry, s] of list) for (const [a, h, f = 0] of LIT[n] || []) P.push(x + (a * Math.cos(ry) + f * Math.sin(ry)) * s, y + h * s, z + (f * Math.cos(ry) - a * Math.sin(ry)) * s);
  if (!P.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g;
}

/* ---------- 폭포: 흐르는 무늬를 입힌 띠 ---------- */
export const fallTex = () => ft || (ft = (() => {
  const t = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#bfe6f2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 28; i++) { const a = i * 37 % w, l = 20 + i * 53 % 60, y = i * 71 % h; x.fillStyle = `rgba(255,255,255,${.35 + (i % 4) * .15})`; for (const o of [0, -h]) x.fillRect(a, y + o, 2 + i % 3, l); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; return t;
})());
export const fallMat = () => new T.MeshLambertMaterial({ map: fallTex(), emissive: 0xffffff, emissiveMap: fallTex(), emissiveIntensity: .14, side: T.DoubleSide });
export const flow = dt => { if (ft) ft.offset.y = (ft.offset.y + dt * .85) % 1; };
/* [x, z, 폭, 아래 높이, 위 높이] → 절벽 위에서 넘어와 아래로 떨어지는 띠 */
function fallGeo(list) {
  const P = [], U = [], I = [];
  list.forEach(([x, z, w, y0, y1]) => {
    const o = P.length / 3, h = y1 - y0, rows = [[y1 + .05, z - .45, 0], [y1 + .06, z + .08, .3], [y1 - .12, z + .22, .45], [y0, z + .24, .45 + h / 2]];
    rows.forEach(([y, q, v]) => { P.push(x - w / 2, y, q, x + w / 2, y, q); U.push(0, -v, w / 1.4, -v); });
    for (let i = 0; i < 3; i++) { const a = o + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

/* ---------- 달리기 코스 한 토막: { ground, props, far(먼 곳용), water, falls, track(노을 트랙), lamps(불빛 자리) } ----------
   노을 코스는 숲 지형을 같이 쓰고(파일이 커지지 않게), 단풍나무 · 깃발 · 억새와 흙빛 트랙을 더해 따로 만든 코스처럼 보여요 */
export function chunk(theme, v) {
  const key = 'c:' + theme + v; if (bank[key]) return bank[key];
  const dusk = theme === 'dusk', th = theme === 'beach' ? 'beach' : 'forest', t = WORLD.run[th][v], all = items(t), name = `run_${th}_${v}`;
  if (dusk) { for (const a of all) a[0] = SWAP[a[0]] || a[0]; all.push(...items(WORLD.dusk[v])); }
  const q = { ground: geo(name), props: merge(all), far: merge(all.filter(a => TALL.has(a[0]))), water: t.water ? geo(name + '_w') : null, falls: t.falls.length ? fallGeo(t.falls) : null, track: null, lamps: null };
  if (dusk) { for (const k of ['ground', 'props', 'far']) q[k] = evening(q[k]); q.track = geo(v === 1 ? 'trk_1' : 'trk_0'); q.lamps = lampGeo(all); }
  return bank[key] = q;
}

/* ---------- 전투장 한 곳: { ground, props, water, falls, lamps, fires(화로 자리) } ---------- */
export function arenaLand(theme) {
  const key = 'a:' + theme; if (bank[key]) return bank[key];
  const t = WORLD.arena[theme], all = items(t), n = 'arena_' + theme;
  return bank[key] = { ground: geo(n), props: merge(all), water: t.water ? geo(n + '_w') : null, falls: t.falls.length ? fallGeo(t.falls) : null, lamps: theme === 'dusk' || theme === 'shop' ? lampGeo(all) : null, fires: (t.put.brazier || []).map(a => [a[0], a[1] + 1.22 * a[4], a[2]]) };
}

/* ---------- 스테이지 지도 한 장: 소품은 14m 띠로 나눠서 화면 밖 띠는 그리지 않아요 ---------- */
export function mapLand(c) {
  const key = 'm:' + c; if (bank[key]) return bank[key];
  const t = WORLD.map[c], bands = {}; for (const a of items(t)) (bands[Math.floor(a[3] / 14)] ||= []).push(a);
  return bank[key] = { ground: geo('map_' + c), props: Object.values(bands).map(merge), falls: t.falls.length ? fallGeo(t.falls) : null };
}
