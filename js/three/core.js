/* 3D 바탕: 렌더러 하나를 여러 장면이 같이 써요. 휘어진 세계(WORLD_CURVE), 클레이 재질, 도형 묶기(Kit) */
import * as T from '../../lib/three.js';
export { T };

/* 멀어질수록 땅이 아래로 휘어요 (동글동글한 세계 느낌). 재질에 defines.WORLD_CURVE 를 주면 켜져요 */
T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace(
  'gl_Position = projectionMatrix * mvPosition;',
  `
#ifdef WORLD_CURVE
  vec4 cwP = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    cwP = instanceMatrix * cwP;
  #endif
  cwP = modelMatrix * cwP;
  #ifdef CURVE_VIEW
    vec2 cwB = normalize( vec2( viewMatrix[0][2], viewMatrix[2][2] ) );
    float cwD = max( 0.0, dot( cameraPosition.xz - cwP.xz, cwB ) - 6.0 );
  #else
    float cwD = max( 0.0, cameraPosition.z - cwP.z - 6.0 );
  #endif
  mvPosition.xyz += ( viewMatrix * vec4( 0.0, - WORLD_CURVE * cwD * cwD, 0.0, 0.0 ) ).xyz;
#endif
gl_Position = projectionMatrix * mvPosition;`);
export const CURVE = '0.0026';
/* any = 카메라가 어느 쪽을 보든 보는 방향으로 휘어요 (광장은 집 창문으로 옆에서도 보여서 써요) */
export const curved = (m, any) => { m.defines = { ...(m.defines || {}), WORLD_CURVE: CURVE, ...(any ? { CURVE_VIEW: 1 } : {}) }; return m; };

/* ---------- 재질 ---------- */
const matCache = {};
export function clay(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache[key]) return matCache[key];
  const { curve, ...rest } = o;
  const m = new T.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...rest });
  if (curve) curved(m);
  return (matCache[key] = m);
}
export function flatMat(color, o = {}) {
  const key = 'b' + color + JSON.stringify(o);
  if (matCache[key]) return matCache[key];
  const { curve, ...rest } = o;
  const m = new T.MeshBasicMaterial({ color, ...rest });
  if (curve) curved(m);
  return (matCache[key] = m);
}
export const VC = new T.MeshLambertMaterial({ vertexColors: true });
export const VCC = curved(new T.MeshLambertMaterial({ vertexColors: true }));
export const VCS = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });

/* ---------- 기본 도형 (한 번만 만들어 같이 써요) ---------- */
const geoCache = {};
const g = (k, f) => geoCache[k] || (geoCache[k] = f());
export const G = {
  sph: (w = 18, h = 12) => g(`s${w},${h}`, () => new T.SphereGeometry(1, w, h)),
  ico: (d = 1) => g('i' + d, () => new T.IcosahedronGeometry(1, d)),
  box: () => g('b', () => new T.BoxGeometry(1, 1, 1)),
  rbox: (w, h, d, r = 0.06, s = 3) => g(`r${w},${h},${d},${r},${s}`, () => new T.RoundedBoxGeometry(w, h, d, s, r)),
  cyl: (rt = 1, rb = 1, h = 1, s = 14) => g(`c${rt},${rb},${h},${s}`, () => new T.CylinderGeometry(rt, rb, h, s)),
  cone: (s = 10) => g('k' + s, () => new T.ConeGeometry(1, 1, s)),
  cap: (r, l, s = 10) => g(`p${r},${l},${s}`, () => new T.CapsuleGeometry(r, l, 5, s)),
  tor: (r, t, a = Math.PI * 2, s = 24) => g(`t${r},${t},${a},${s}`, () => new T.TorusGeometry(r, t, 8, s, a)),
  circ: (s = 24) => g('o' + s, () => new T.CircleGeometry(1, s)),
  plane: () => g('pl', () => new T.PlaneGeometry(1, 1)),
};
export const rnd = seed => { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const hash3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
/* 꼭짓점을 살짝 흩뜨려 돌·나뭇잎 느낌을 내요 (같은 자리 꼭짓점은 같이 움직여 틈이 안 생겨요) */
export function jitter(geo, amt, seed = 1) {
  const out = geo.clone(), p = out.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = v => Math.round(v * 50) / 50;
    p.setXYZ(i, x + (hash3(q(x), q(y), q(z) + seed) - .5) * amt, y + (hash3(q(y), q(z), q(x) + seed) - .5) * amt, z + (hash3(q(z), q(x), q(y) + seed) - .5) * amt);
  }
  out.computeVertexNormals();
  return out;
}

/* ---------- Kit: 여러 도형을 색까지 구워 한 덩어리로 (그리기 횟수 줄이기) ---------- */
const M4 = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), V1 = new T.Vector3(), V2 = new T.Vector3(), C0 = new T.Color(), C1 = new T.Color();
export class Kit {
  constructor() { this.list = []; this.stack = [new T.Matrix4()]; }
  push(p = [0, 0, 0], ry = 0, s = 1) { const m = new T.Matrix4().compose(V1.set(...p), Q.setFromEuler(EU.set(0, ry, 0)), V2.setScalar(s)); this.stack.push(this.stack.at(-1).clone().multiply(m)); return this; }
  pop() { this.stack.pop(); return this; }
  /* col = 아래 색, top = 위 색 (그라데이션), flat = 각진 면 */
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = 1, flat = false, top = null } = {}) {
    let q = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    M4.compose(V1.set(...p), Q.setFromEuler(EU.set(...r)), Array.isArray(s) ? V2.set(...s) : V2.setScalar(s));
    q.applyMatrix4(M4);
    if (flat) q.computeVertexNormals();
    const pos = q.attributes.position, n = pos.count, arr = new Float32Array(n * 3);
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; }
    C0.set(col); C1.set(top ?? col); if (top == null) { C0.multiplyScalar(0.86); C1.multiplyScalar(1.05); }
    const h = hi - lo || 1;
    for (let i = 0; i < n; i++) { const t = (pos.getY(i) - lo) / h; arr[i * 3] = C0.r + (C1.r - C0.r) * t; arr[i * 3 + 1] = C0.g + (C1.g - C0.g) * t; arr[i * 3 + 2] = C0.b + (C1.b - C0.b) * t; }
    q.setAttribute('color', new T.BufferAttribute(arr, 3));
    q.applyMatrix4(this.stack.at(-1));
    this.list.push(q);
    return this;
  }
  geo() { const m = T.mergeGeometries(this.list, false); this.list = []; return m; }
  mesh(mat = VC, cast = true, recv = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}
export function mesh(geo, mat, { p = [0, 0, 0], r = [0, 0, 0], s = 1, cast = true, recv = false } = {}) {
  const m = new T.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...r); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
  m.castShadow = cast; m.receiveShadow = recv; return m;
}

/* ---------- 하늘·구름·빛 ---------- */
export function skyDome(top, mid, bot) {
  const m = new T.Mesh(new T.SphereGeometry(140, 24, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new T.Color(top) }, b: { value: new T.Color(mid) }, c: { value: new T.Color(bot) } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 a,b,c; varying vec3 v; void main(){ float h=v.y; vec3 k = h>0. ? mix(b,a,smoothstep(0.,.55,h)) : mix(b,c,smoothstep(0.,.25,-h)); gl_FragColor = vec4(k,1.); #include <colorspace_fragment> }`.replace('#include', '\n#include').replace('fragment> }', 'fragment>\n}'),
  }));
  m.renderOrder = -10; m.frustumCulled = false;
  m.set = (t, mi, b) => { m.material.uniforms.a.value.set(t); m.material.uniforms.b.value.set(mi); m.material.uniforms.c.value.set(b); };
  return m;
}
const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fb8d8, emissiveIntensity: .35, fog: false, transparent: true, opacity: .96 });
export function cloud(seed = 1) {
  const r = rnd(seed), k = new Kit(), n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = i / (n - 1) - .5, s = 1.5 - Math.abs(a) * 1.7 + r() * .4; k.add(G.sph(14, 10), 0xffffff, { p: [a * 5.2, r() * .35, r() * .7], s: [s * 1.25, s * .72, s * .8] }); }
  const m = new T.Mesh(k.geo(), cloudMat); return m;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
export { canvasTex };
let glowT, rayT, ringT, starT;
export const glowTex = () => glowT || (glowT = canvasTex(128, 128, (x, w) => { const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w); }));
export const rayTex = () => rayT || (rayT = canvasTex(64, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h); }));
export const ringTex = () => ringT || (ringT = canvasTex(128, 128, (x, w) => { x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 12, 0, 7); x.stroke(); }));
export const starTex = () => starT || (starT = canvasTex(64, 64, (x, w) => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 12 : 30; x.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } x.closePath(); x.fill(); }));
export function glow(color, size, op = .8) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; }
export function ray(color, w, h, op = .3) { const m = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ map: rayTex(), color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.scale.set(w, h, 1); return m; }
/* 동그란 바닥 그림자 (휘어진 세계에서도 잘 붙어요) */
export function blobShadow(size = 1, op = .28) { const m = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ map: glowTex(), color: 0x1b1030, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.setScalar(size); m.position.y = .02; return m; }

/* ---------- 알갱이 (먼지·별·조각) ---------- */
export class Burst {
  constructor(scene, n = 90) {
    this.n = n; this.i = 0; this.p = [];
    this.im = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), new T.MeshBasicMaterial({ color: 0xffffff }), n);
    this.im.frustumCulled = false; this.o = new T.Object3D();
    for (let i = 0; i < n; i++) { this.p.push({ life: 0 }); this.im.setColorAt(i, C0.set(0xffffff)); this.o.scale.setScalar(0); this.o.updateMatrix(); this.im.setMatrixAt(i, this.o.matrix); }
    scene.add(this.im);
  }
  emit(pos, { n = 10, colors = [0xffffff], speed = 3, up = 2, size = .16, life = .7, grav = 6, spread = .2 } = {}) {
    for (let k = 0; k < n; k++) {
      const q = this.p[this.i], a = Math.random() * 6.28, s = speed * (.4 + Math.random() * .6);
      Object.assign(q, { x: pos.x + (Math.random() - .5) * spread, y: pos.y + (Math.random() - .5) * spread, z: pos.z + (Math.random() - .5) * spread, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (.4 + Math.random()), life, max: life, size: size * (.6 + Math.random() * .8), g: grav });
      this.im.setColorAt(this.i, C0.set(colors[k % colors.length])); this.i = (this.i + 1) % this.n;
    }
    this.im.instanceColor.needsUpdate = true;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i]; if (q.life <= 0 && !q.on) continue;
      q.life -= dt; q.on = q.life > 0; q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(.03, q.y + q.vy * dt); q.z += q.vz * dt;
      this.o.position.set(q.x, q.y, q.z); this.o.rotation.set(q.life * 7, q.life * 5, 0); this.o.scale.setScalar(q.on ? q.size * Math.min(1, q.life / q.max * 1.8) : 0); this.o.updateMatrix(); this.im.setMatrixAt(i, this.o.matrix);
    }
    this.im.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- 조명 한 벌 ---------- */
export function lights(scene, { sun = 0xfff1d6, sunI = 2.6, sky = 0xcfe8ff, ground = 0x9c8a6a, hemiI = 1.5, pos = [5, 9, 6], area = 8, map = 1024 } = {}) {
  const h = new T.HemisphereLight(sky, ground, hemiI), d = new T.DirectionalLight(sun, sunI);
  d.position.set(...pos); d.castShadow = true; d.shadow.mapSize.set(map, map); d.shadow.bias = -.0006; d.shadow.normalBias = .03; d.shadow.radius = 4;
  Object.assign(d.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: .5, far: 40 });
  scene.add(h, d, d.target);
  return { h, d, off: new T.Vector3(...pos) };
}

/* ---------- 엔진 ---------- */
export const eng = { r: null, cur: null, w: 1, h: 1, on: true, t: 0, after: null, ok: true, hold: 0 };
/* 타격 순간 멈춤: s초 동안 장면만 아주 느려져요 (화면 위 숫자와 시간은 그대로 흘러요) */
export const hitStop = s => { eng.hold = Math.max(eng.hold, s); };
export function initEngine(canvas) {
  try { eng.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { eng.ok = false; return false; }
  const r = eng.r;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.06;
  const fit = () => { const b = canvas.parentElement; eng.w = b.clientWidth || 390; eng.h = b.clientHeight || 800; r.setSize(eng.w, eng.h, false); if (eng.cur) sizeCam(); };
  new ResizeObserver(fit).observe(canvas.parentElement); fit();
  let last = performance.now(), slow = 0;
  const tick = now => {
    requestAnimationFrame(tick);
    const raw = (now - last) / 1000; last = now;
    if (!eng.cur || !eng.on) return;
    const dt = Math.min(.05, raw), sd = eng.hold > 0 ? dt * .06 : dt; eng.hold = Math.max(0, eng.hold - dt); eng.t += sd;
    slow = raw > .034 && raw < .3 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 90 && r.getPixelRatio() > 1) { r.setPixelRatio(Math.max(1, r.getPixelRatio() - .5)); slow = 0; fit(); }   // 느린 기기에서는 해상도를 낮춰요
    eng.cur.update(sd, eng.t); const s = eng.cur, b = s.under;
    if (b) {                                                                                                    // under = 뒤에 깔 장면(창밖과 열린 문 너머의 광장). cover면 그 장면만 보여요. pane = 화면에서 그릴 칸 [왼쪽, 위, 너비, 높이]
      const q = s.pane; if (q) { r.clear(); r.setViewport(q[0], eng.h - q[1] - q[3], q[2], q[3]); r.setScissor(q[0], eng.h - q[1] - q[3], q[2], q[3]); r.setScissorTest(true); }
      r.render(b.scene, b.camera); if (q) { r.setScissorTest(false); r.setViewport(0, 0, eng.w, eng.h); }
    }
    if (!b) r.render(s.scene, s.camera); else if (!s.cover) { r.autoClear = false; r.clearDepth(); r.render(s.scene, s.camera); r.autoClear = true; }
    if (eng.after) eng.after(dt);
  };
  requestAnimationFrame(tick);
  return true;
}
function sizeCam() { const c = eng.cur.camera; c.aspect = eng.w / eng.h; if (eng.cur.resize) eng.cur.resize(eng.w, eng.h); c.updateProjectionMatrix(); }
export function showScene(s, opt) {
  if (!eng.ok) return;
  if (eng.cur && eng.cur !== s && eng.cur.exit) eng.cur.exit();
  eng.cur = s; eng.on = true; eng.hold = 0; sizeCam(); if (s.enter) s.enter(opt || {});
}
export function hideScene() { if (eng.cur && eng.cur.exit) eng.cur.exit(); eng.cur = null; }
/* 3D 자리 → 화면 픽셀 */
const PV = new T.Vector3();
export function toScreen(v, cam) { PV.copy(v).project(cam); return { x: (PV.x * .5 + .5) * eng.w, y: (-PV.y * .5 + .5) * eng.h, z: PV.z }; }
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
