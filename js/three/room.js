/* 홈 3D 방: 넓은 방 안을 걸어 다니고 카메라가 따라가요 · 창밖 날씨 · 문(운동) · 가구 쓰기 · 손님 · 꾸미기. 친구 방 구경도 같은 장면이에요 */
import { T, G, Kit, VCS, Burst, canvasTex, flatMat, damp, clamp, toScreen } from './core.js';
import { makeActor } from './actors.js';
import { itemMesh, FLAT, WALL } from './furniture.js';
import { ITEM, THEME } from '../data.js';

const W = 5.2, BZ = -3.4, FZ = 16, H = 6.6;                 // 방 크기: x -5.2~5.2, 뒷벽 z -3.4. 옆벽과 바닥은 카메라 뒤까지 이어져서 벽 밖이 안 보여요
export const AREA = { x: 4.85, z0: -2.95, z1: 3.1 };         // 물건을 놓고 동물이 다니는 범위
export const DOOR = { x: 2.8, w: .58, h: 2.3 };              // 나가는 문 (뒷벽). w = 절반 너비
const WINS = [{ x: 0, w: .95 }, { x: -3.75, w: .7 }], WY0 = 1.5, WY1 = 2.95;   // 창 두 개
const WALL_Y = { calendar: 1.5 };                            // 벽에 거는 물건의 높이(아랫변)
const CAM_Z = 9.05, FOV = 40, TAN = Math.tan(FOV / 2 * Math.PI / 180), PI = Math.PI;

/* 가구 쓰기. at = 자리 [x, 높이, z](가구 기준, 앞 = +z) · face = 보는 방향(0 = 가구 앞) · from = 다가서는 자리 후보
   hip = 엉덩이를 그 높이에 맞춰 앉아요 · edge = z가 앉는 판의 앞 끝이에요 · near = 올라타지 않고 옆에 서서 해요 */
const USE = {
  bed: { at: [0, .49, .3], face: 0, pose: 'lie', lie: 1, dur: 10, from: [[.95, .3], [-.95, .3], [0, 1.2]] },
  sofa: { at: [0, .55, .0], face: 0, pose: 'flop', hip: 1, dur: 8, from: [[0, .78], [.5, .78], [-.5, .78]] },
  desk: { at: [-.15, .435, .2], face: PI, pose: 'type', hip: 1, edge: 1, dur: 9, from: [[.5, .95], [-.75, .95], [-.15, 1.1]] },
  treadmill: { at: [0, .215, .12], face: PI, pose: 'run', speed: 1.05, dur: 8, from: [[0, 1.05], [.75, .3], [-.75, .3]] },
  cattower: { at: [-.16, 1.66, -.2], face: 0, pose: 'flop', hip: 1, dur: 7, arc: .7, from: [[.15, .8], [.8, .1]] },
  gymball: { at: [0, .7, -.08], face: 0, pose: 'flop', hip: 1, bob: 1, dur: 6, from: [[0, .78], [.78, 0], [-.78, 0]] },
  cushion: { at: [0, .22, -.12], face: 0, pose: 'flop', hip: 1, dur: 6, from: [[0, .72], [.72, 0], [-.72, 0]] },
  mat: { at: [0, .03, -.5], face: 0, pose: 'pushup', near: 1, dur: 6 },
  bag: { at: [0, 0, .7], face: PI, pose: 'punch', near: 1, dur: 5 },
  mirror: { at: [0, 0, .75], face: PI, pose: 'stretch', near: 1, dur: 5 },
  rack: { at: [0, 0, .72], face: 0, pose: 'press', near: 1, dur: 5 },
  kettle: { at: [0, 0, .5], face: 0, pose: 'squat', near: 1, dur: 5 },
  fridge: { at: [0, 0, .68], face: PI, pose: 'eat', near: 1, dur: 3.2 },
  campfire: { at: [0, 0, .85], face: PI, pose: 'flop', hip: 1, near: 1, dur: 7 },
  aquarium: { at: [0, 0, .62], face: PI, pose: 'wave', near: 1, dur: 3 },
  trophy: { at: [0, 0, .5], face: 0, pose: 'cheer', near: 1, dur: 3 },
  shelf: { at: [0, 0, .6], face: PI, pose: 'front', near: 1, dur: 3 },
};
export const canUse = id => !!USE[id];

function outside(theme, weather, night) { // 창밖 그림
  return canvasTex(512, 384, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h), dark = night || theme === 'night', gray = weather !== 'clear';
    const c = dark ? ['#141a44', '#3c3f86', '#8a76b8'] : gray ? ['#8ba3b8', '#b4c6d3', '#d9e4ea'] : ['#4aa6ee', '#9ed8f8', '#f3f8e4']; c.forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    if (dark) { x.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { x.globalAlpha = .4 + r() * .6; x.beginPath(); x.arc(r() * w, r() * h * .6, 1 + r() * 2, 0, 7); x.fill(); } x.globalAlpha = 1; x.fillStyle = '#ffefb8'; x.beginPath(); x.arc(400, 80, 34, 0, 7); x.fill(); x.fillStyle = '#1d2350'; x.beginPath(); x.arc(386, 72, 30, 0, 7); x.fill(); }
    else if (!gray) { const s = x.createRadialGradient(420, 70, 8, 420, 70, 110); s.addColorStop(0, 'rgba(255,250,214,1)'); s.addColorStop(.3, 'rgba(255,240,170,.75)'); s.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = s; x.fillRect(250, 0, 262, 240); }
    const puff = (cx, cy, s, col) => { x.fillStyle = col; for (const [a, b, q] of [[-1, .2, .6], [-.4, -.2, .85], [.35, -.1, .75], [1, .2, .5]]) { x.beginPath(); x.ellipse(cx + a * 42 * s, cy + b * 24 * s, 40 * q * s, 25 * q * s, 0, 0, 7); x.fill(); } };
    const cc = dark ? 'rgba(120,118,178,.55)' : gray ? 'rgba(112,130,148,.75)' : 'rgba(255,255,255,.95)'; puff(110, 86, 1.1, cc); puff(290, 60, .8, cc); if (gray) { puff(420, 96, 1.2, cc); puff(200, 130, 1.2, cc); }
    const hill = (y, a, col, f = 1) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, y + Math.sin(i / 70 * f + a) * 18 + Math.sin(i / 31 + a) * 6); x.lineTo(w, h); x.fill(); };
    if (theme === 'beach') { x.fillStyle = dark ? '#2a4a7a' : '#2fb0cc'; x.fillRect(0, 226, w, 158); x.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 24; i++) x.fillRect(r() * w, 236 + r() * 90, 16 + r() * 26, 3); hill(338, 2, dark ? '#7a6a86' : '#f3dca6', .7); }
    else if (theme === 'city') { for (let i = 0; i < 14; i++) { const bh = 70 + r() * 130, bx = i * 40 - 10; x.fillStyle = dark ? ['#2b3163', '#343b74'][i % 2] : ['#8fb4c9', '#a4c6d6', '#7fa6bf'][i % 3]; x.fillRect(bx, 330 - bh, 36, bh + 60); x.fillStyle = dark ? '#ffe08a' : 'rgba(255,255,255,.55)'; for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) if (r() > .35) x.fillRect(bx + 7 + b * 14, 342 - bh + a * 24, 8, 12); } hill(336, 1, dark ? '#2c5a4e' : '#7fc46a'); }
    else { hill(262, 1, dark ? '#2d4a68' : '#8cc7a4'); hill(296, 3, dark ? '#25503f' : '#72bb5c', 1.3); x.fillStyle = dark ? '#1b3f33' : '#4f9a45'; for (let i = 0; i < 16; i++) { const a = r() * w, b = 300 + r() * 40, s = 14 + r() * 16; x.beginPath(); x.moveTo(a, b - s * 2.1); x.lineTo(a + s, b + s * .4); x.lineTo(a - s, b + s * .4); x.fill(); } hill(350, 5, dark ? '#1f4a38' : '#9bd65f', .8); }
  });
}
const flagTex = () => canvasTex(256, 160, (x, w, h) => { x.fillStyle = '#e2652c'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9521f'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff6ec'; x.font = '700 46px Jua, sans-serif'; x.textAlign = 'center'; x.fillText('TWINFIT', w / 2, 76); x.font = '700 24px Jua, sans-serif'; x.fillText('오늘도 한 판!', w / 2, 112); });
const zzTex = () => canvasTex(160, 128, (x) => { x.fillStyle = '#fff'; x.strokeStyle = '#5b78c9'; x.lineWidth = 7; x.lineJoin = 'round'; x.textAlign = 'center'; for (const [s, a, b] of [[40, 46, 108], [58, 92, 78], [78, 122, 60]]) { x.font = `700 ${s}px Jua, sans-serif`; x.strokeText('z', a, b); x.fillText('z', a, b); } });

export class RoomScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(FOV, .5, .1, 80); this.scene.background = new T.Color(0x3a2a22); this.burst = new Burst(this.scene, 60);
    this.h = new T.HemisphereLight(0xfff4e4, 0xb98a62, 1.55); this.d = new T.DirectionalLight(0xfff0d2, 2.2); this.d.position.set(3.2, 6.4, 5.4); this.d.castShadow = true; this.d.shadow.mapSize.set(2048, 2048); this.d.shadow.normalBias = .03; this.d.shadow.bias = -.0006; Object.assign(this.d.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 26 }); this.p = new T.PointLight(0xffc98a, 0, 6, 1.6); this.p.position.set(-1.6, 1.5, -.4); this.scene.add(this.h, this.d, this.p);
    this.shell = new T.Group(); this.scene.add(this.shell); this.items = []; this.ray = new T.Raycaster(); this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0); this.back = new T.Plane(new T.Vector3(0, 0, 1), -BZ); this.actor = null; this.guest = null; this.edit = false; this.sel = null;
    this.cx = 0; this.cz = CAM_Z; this.look = 0; this.lookT = 0; this.panX = 0; this.lim = 3; this.doorA = 0; this.doorT = 0; this.seat = null; this.tw = null;
    this.ring = new T.Mesh(new T.RingGeometry(.2, .26, 30), flatMat(0xffffff, { transparent: true, opacity: 0, depthWrite: false })); this.ring.rotation.x = -PI / 2; this.ring.position.y = .03; this.scene.add(this.ring);
    this.plate = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ color: 0x57d9a3, transparent: true, opacity: .45, depthWrite: false })); this.plate.rotation.x = -PI / 2; this.plate.position.y = .016; this.plate.visible = false; this.scene.add(this.plate);
    this.drops = new T.InstancedMesh(G.plane(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), 60); this.drops.visible = false; this.drops.frustumCulled = false; this.dp = Array.from({ length: 60 }, () => [Math.random(), Math.random(), .6 + Math.random() * .6]); this.scene.add(this.drops); this.o3 = new T.Object3D();
    this.bowl = itemMesh('bowl'); this.bowl.visible = false; this.scene.add(this.bowl); this.onTap = null;
    /* 이불 볼록이(침대에 누우면 몸을 덮어요) · 잠꼬대 */
    this.bump = new T.Mesh(new Kit().add(G.sph(22, 14), 0x8fb4ea, { s: [.5, .37, .6], top: 0xbfd6ff }).geo(), VCS); this.bump.castShadow = true; this.bump.visible = false; this.scene.add(this.bump);
    this.zz = new T.Sprite(new T.SpriteMaterial({ map: zzTex(), transparent: true, depthWrite: false, toneMapped: false })); this.zz.scale.set(.62, .5, 1); this.zz.visible = false; this.scene.add(this.zz);
  }
  build(theme, weather, night) {
    const key = theme + weather + night; if (this.key === key) return; this.key = key; this.night = night || theme === 'night';
    while (this.shell.children.length) { const c = this.shell.children.pop(); c.parent = null; if (c.userData.own) { c.geometry.dispose(); if (c.material.map) c.material.map.dispose(); c.material.dispose(); } }
    const th = THEME[theme], k = new Kit(), f = new Kit(), R = G.rbox, len = FZ - BZ, mid = (BZ + FZ) / 2, NP = 30, pw = 2 * W / NP, seam = th.trim === 0xffffff ? 0xc9a878 : 0x6b3f24;
    for (let i = 0; i < NP; i++) { const x = -W + (i + .5) * pw, c = i % 2 ? th.floor : th.floor2; f.add(G.box(), c, { p: [x, -.05, mid], s: [pw - .012, .1, len], top: c }); for (let j = 0; j < 7; j++) f.add(G.box(), seam, { p: [x, .0005, BZ + 1 + j * 2 + (i % 3) * .6], s: [pw - .02, .004, .014] }); }
    /* 뒷벽 (창 두 개 · 문 구멍) + 옆벽 */
    const dx = DOOR.x, dw = DOOR.w, dh = DOOR.h, dl = dx - dw - .12, dr = dx + dw + .12;
    const holes = [...WINS.map(w => ({ a: w.x - w.w, b: w.x + w.w, y0: WY0, y1: WY1 })), { a: dx - dw, b: dx + dw, y0: 0, y1: dh }].sort((p, q) => p.a - q.a);
    const seg = (a, b, y0, y1) => { if (b - a > .001 && y1 - y0 > .001) k.add(G.box(), th.wall, { p: [(a + b) / 2, (y0 + y1) / 2, BZ - .06], s: [b - a, y1 - y0, .12], top: th.wall }); };
    let x0 = -W; for (const o of holes) { seg(x0, o.a, 0, H); seg(o.a, o.b, 0, o.y0); seg(o.a, o.b, o.y1, H); x0 = o.b; } seg(x0, W, 0, H);
    for (const s of [-1, 1]) k.add(G.box(), th.wall, { p: [s * (W + .06), H / 2, mid], s: [.12, H, len], top: th.wall });
    const pan = (x, z, ry, w) => k.push([x, 0, z], ry).add(R(w - .05, .78, .05, .02), th.wall2, { p: [0, .52, 0] }).add(R(w - .2, .54, .05, .02), th.wall2, { p: [0, .52, .022] }).pop();
    const row = (a, b) => { const n = Math.max(1, Math.round((b - a) / .7)), w = (b - a) / n; for (let i = 0; i < n; i++) pan(a + (i + .5) * w, BZ + .02, 0, w); k.add(R(b - a, .1, .12, .03), th.trim, { p: [(a + b) / 2, .97, BZ + .05] }).add(R(b - a, .12, .1, .03), th.trim, { p: [(a + b) / 2, .06, BZ + .05] }); };
    row(-W, dl); row(dr, W); k.add(R(2 * W, .14, .16, .04), th.trim, { p: [0, 3.5, BZ + .07] });
    for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) pan(s * (W - .02), BZ + .42 + i * .84, -s * PI / 2, .84); k.add(R(.12, .1, len, .03), th.trim, { p: [s * (W - .05), .97, mid] }).add(R(.1, .12, len, .03), th.trim, { p: [s * (W - .05), .06, mid] }).add(R(.16, .14, len, .04), th.trim, { p: [s * (W - .07), 3.5, mid] }); }
    /* 창틀 · 커튼 */
    const wc = (WY0 + WY1) / 2, wh = WY1 - WY0, cu = { wood: 0xf0805a, mint: 0xfff2c9, sea: 0x8fd3f0, night: 0xffb3c9 }[theme];
    for (const { x: X, w: wx } of WINS) {
      k.add(R(wx * 2 + .26, .13, .16, .03), th.trim, { p: [X, WY1 + .04, BZ + .04] }).add(R(wx * 2 + .34, .11, .26, .03), th.trim, { p: [X, WY0 - .03, BZ + .08] }); for (const s of [-1, 1]) k.add(R(.12, wh + .1, .14, .03), th.trim, { p: [X + s * (wx + .03), wc, BZ + .04] }); k.add(R(.07, wh, .07, .02), th.trim, { p: [X, wc, BZ + .01] }).add(R(wx * 2, .07, .07, .02), th.trim, { p: [X, wc + .1, BZ + .01] });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(G.cap(.075, wh + .18, 8), cu, { p: [X + s * (wx + .3 - i * .095), wc - .02, BZ + .16 + (i % 2) * .035], s: [1, 1, .6] }); k.add(G.cap(.025, wx * 2 + .9, 8), 0xd9a441, { p: [X, WY1 + .2, BZ + .18], r: [0, 0, PI / 2] });
    }
    /* 문틀 · 발판 */
    for (const s of [-1, 1]) k.add(R(.14, dh + .08, .22, .03), th.trim, { p: [dx + s * (dw + .05), dh / 2 + .02, BZ + .02] }); k.add(R(dw * 2 + .26, .14, .22, .03), th.trim, { p: [dx, dh + .06, BZ + .02] });
    k.add(R(1.06, .03, .6, .012), 0x5fa58c, { p: [dx, .016, BZ + .58], top: 0x8fd0b4 }).add(R(.8, .032, .38, .01), 0xfff2dd, { p: [dx, .018, BZ + .58], top: 0xfff2dd });
    /* 옆벽 선반·액자 */
    k.push([-W + .03, 0, -.9], PI / 2).add(R(1.2, .06, .26, .02), th.trim === 0xffffff ? 0xd9b98a : th.trim, { p: [0, 1.75, .14] }); [0xe2533f, 0xffc93d, 0x3f86d8, 0x35b58a, 0xff9bb5].forEach((c, i) => k.add(R(.07, .3 + (i % 2) * .05, .18, .01), c, { p: [-.45 + i * .085, 1.94 + (i % 2) * .025, .14] })); k.add(G.cyl(.08, .06, .14, 12), 0xffffff, { p: [.15, 1.85, .14] }).add(G.ico(1), 0x3f8f3a, { p: [.15, 2.0, .14], s: .13, flat: true, top: 0x9bd456 }).add(R(.26, .24, .05, .03), 0xffc93d, { p: [.42, 1.91, .12], r: [0, -.2, 0] }).pop();
    k.push([W - .03, 0, -1.3], -PI / 2); for (const [x, y, c, d] of [[-.35, 2.35, 0x7fd0b8, 0xfff2dd], [.3, 2.15, 0xffb37a, 0x3f86d8]]) k.add(R(.5, .5, .05, .02), 0xfff6e8, { p: [x, y, .02] }).add(R(.4, .4, .02, .01), c, { p: [x, y, .05] }).add(G.sph(12, 8), d, { p: [x, y - .03, .06], s: [.12, .1, .012] }).add(G.sph(8, 6), d, { p: [x - .09, y + .09, .06], s: [.04, .045, .012] }).add(G.sph(8, 6), d, { p: [x + .09, y + .09, .06], s: [.04, .045, .012] }); k.pop();
    /* 벽시계 · 작은 액자 */
    k.add(G.cyl(.25, .25, .06, 28), 0xe2652c, { p: [-1.65, 2.75, BZ + .05], r: [PI / 2, 0, 0] }).add(G.cyl(.2, .2, .03, 28), 0xfffaf0, { p: [-1.65, 2.75, BZ + .08], r: [PI / 2, 0, 0], top: 0xfffaf0 }).add(R(.02, .14, .01, .004), 0x3a2a22, { p: [-1.65, 2.81, BZ + .1] }).add(R(.1, .02, .01, .004), 0x3a2a22, { p: [-1.61, 2.75, BZ + .1] });
    for (const [x, y, c] of [[-2.35, 2.25, 0x7fd0b8], [4.75, 1.95, 0xffc93d]]) k.add(R(.42, .52, .05, .02), 0xfff6e8, { p: [x, y, BZ + .03] }).add(R(.32, .42, .02, .01), c, { p: [x, y, BZ + .06] }).add(G.sph(10, 8), 0xfff2dd, { p: [x, y - .05, BZ + .07], s: [.1, .09, .012] });
    const own = (m, r) => { m.userData.own = 1; m.receiveShadow = !!r; this.shell.add(m); return m; };
    own(new T.Mesh(f.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 })), 1); own(new T.Mesh(k.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 })), 1);
    const tex = outside(th.out === 'night' ? 'forest' : th.out, weather, this.night);
    for (const { x: X, w: wx } of WINS) { const out = own(new T.Mesh(new T.PlaneGeometry(wx * 2 + 1.1, 2.3), new T.MeshBasicMaterial({ map: tex, toneMapped: false }))); out.position.set(X, wc, BZ - .5); }
    /* 문짝 (왼쪽 경첩을 축으로 열려요) · 문밖 빛 */
    const dc = { wood: 0x3f9f8a, mint: 0xe2714a, sea: 0xf3b23c, night: 0xff8fa8 }[theme], dk = new Kit();
    dk.add(R(dw * 2, dh, .07, .03), dc, { p: [dw, dh / 2, 0] }).add(R(dw * 2 - .24, dh * .34, .03, .02), dc, { p: [dw, dh * .25, .032], top: 0xffffff }).add(G.cyl(.22, .22, .03, 26), 0xcdeeff, { p: [dw, dh * .72, .034], r: [PI / 2, 0, 0], top: 0xcdeeff }).add(G.tor(.22, .03, 6.283, 26), th.trim, { p: [dw, dh * .72, .05] }).add(R(.03, .4, .012, .005), th.trim, { p: [dw, dh * .72, .05] }).add(R(.4, .03, .012, .005), th.trim, { p: [dw, dh * .72, .05] }).add(G.sph(12, 8), 0xffc93d, { p: [dw * 2 - .13, dh * .46, .075], s: .055, top: 0xffe58a });
    this.door = own(new T.Mesh(dk.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 })), 1); this.door.castShadow = true; this.door.position.set(dx - dw, 0, BZ - .04); this.door.rotation.y = -this.doorA * 1.3;
    const lit = own(new T.Mesh(new T.PlaneGeometry(dw * 2 + .3, dh + .2), new T.MeshBasicMaterial({ color: this.night ? 0x39407e : weather === 'clear' ? 0xd9f2ff : 0xc2ced6, toneMapped: false }))); lit.position.set(dx, dh / 2, BZ - .32);
    const fl = own(new T.Mesh(new T.PlaneGeometry(.78, .5), new T.MeshStandardMaterial({ map: flagTex(), roughness: .9 })), 1); fl.position.set(4.25, 2.6, BZ + .04); fl.rotation.z = -.05;
    if (!this.night && weather === 'clear') for (const { x: X } of WINS) for (let i = 0; i < 2; i++) { const s = own(new T.Mesh(new T.PlaneGeometry(.72, 1.1), new T.MeshBasicMaterial({ color: 0xffe3a6, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false }))); s.rotation.set(-PI / 2, 0, .22); s.position.set(X - .62 + i * .82, .012, BZ + 2.2 + i * .12); }
    this.h.intensity = this.night ? 1.2 : weather === 'clear' ? 1.55 : 1.25; this.h.color.set(this.night ? 0xb9b4ff : 0xfff4e4); this.d.intensity = this.night ? 1.25 : weather === 'clear' ? 2.2 : 1.3; this.d.color.set(this.night ? 0xbfc4ff : 0xfff0d2); this.p.intensity = this.night ? 9 : 0;
    this.weather = weather; this.drops.visible = weather !== 'clear'; this.wbox = WINS.map(w => [w.x - w.w, w.x + w.w, WY0 + .05, WY1 - .02]);
  }
  /* o: {theme, weather, night, items, animal, skin, body, guest, friend, pose} */
  enter(o) {
    this.o = o; this.seat = null; this.tw = null; this.bump.visible = this.zz.visible = false; this.build(o.theme, o.weather || 'clear', !!o.night); this.setItems(o.items || []); if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.scale(this.actor, .98); this.actor.root.position.set(.1, 0, .7); this.scene.add(this.actor.root);
    this.ai = { mode: 'idle', t: 1.5, tx: 0, tz: 0, stuck: 0 }; this.ry = 0; this.setGuest(o.guest); this.setEdit(false); this.bowl.visible = false; this.cx = this.panX = .1; this.cz = CAM_Z; this.look = 0; this.doorA = this.doorT = 0; if (this.door) this.door.rotation.y = 0; if (o.pose) { this.actor.play(o.pose); this.ai.t = 3; }
  }
  scale(a, s) { a.root.scale.multiplyScalar(s); }
  setGuest(id) { if (this.guest) { this.guest.dispose(); this.guest = null; } if (id) { this.guest = makeActor(id); this.scale(this.guest, .9); this.guest.root.position.set(-1.1, 0, 1.5); this.guest.root.rotation.y = .5; this.guest.play('wave'); this.scene.add(this.guest.root); } }
  setItems(list) { this.items.forEach(i => i.m.removeFromParent()); this.items = list.map(d => this.mk(d)); this.lampOn(); }
  mk(d) { const m = itemMesh(d.id), wall = WALL.has(d.id); m.position.set(d.x, wall ? WALL_Y[d.id] || 1.5 : FLAT.has(d.id) ? .002 : 0, wall ? BZ + .012 : d.z); m.rotation.y = wall ? 0 : d.r || 0; this.scene.add(m); return { d, m }; }
  lampOn() { const l = this.items.find(i => i.d.id === 'lamp') || this.items.find(i => i.d.id === 'campfire'); if (l) { this.p.position.set(l.d.x, 1.2, l.d.z + .1); this.p.intensity = this.night ? 10 : 1.6; } else this.p.intensity = this.night ? 6 : 0; }
  /* ---------- 꾸미기 ---------- */
  setEdit(v) { if (v) this.leave(true); this.edit = v; this.sel = null; this.plate.visible = false; this.grab = null; if (v) this.panX = this.cx; }
  add(d) { const it = this.mk(d), wall = WALL.has(d.id); this.items.push(it); this.select(it); for (let i = 0; i < 120 && !this.valid(it); i++) { d.x = wall ? (Math.random() * 2 - 1) * (W - .6) : clamp(this.cx + (Math.random() * 2 - 1) * (1.2 + i * .04), -AREA.x + .3, AREA.x - .3); if (!wall) d.z = AREA.z0 + .4 + Math.random() * (AREA.z1 - AREA.z0 - .6); this.sync(it); } this.sync(it); this.lampOn(); return this.valid(it); }
  remove(it) { it.m.removeFromParent(); this.items = this.items.filter(x => x !== it); this.select(null); this.lampOn(); }
  select(it) { this.sel = it; this.sync(it); if (this.onSelect) this.onSelect(it); }
  half(it) { const [w, d] = ITEM[it.d.id].size, c = Math.abs(Math.cos(it.d.r || 0)), s = Math.abs(Math.sin(it.d.r || 0)); return [(w * c + d * s) / 2, (w * s + d * c) / 2]; }
  valid(it) {
    if (FLAT.has(it.d.id)) return true; const [a, b] = this.half(it), wall = WALL.has(it.d.id), x = it.d.x;
    if (wall && (WINS.some(w => Math.abs(x - w.x) < w.w + a + .12) || Math.abs(x - DOOR.x) < DOOR.w + a + .14)) return false;     // 창·문 위에는 못 걸어요
    if (!wall && Math.abs(x - DOOR.x) < DOOR.w + a && it.d.z - b < BZ + 1) return false;                                                 // 문 앞은 비워 둬요
    return !this.items.some(o => { if (o === it || FLAT.has(o.d.id) || WALL.has(o.d.id) !== wall) return false; const [c, d] = this.half(o); return Math.abs(o.d.x - x) < (a + c) * .86 && (wall || Math.abs(o.d.z - it.d.z) < (b + d) * .86); });
  }
  sync(it) {
    this.plate.visible = !!it; if (!it) return; const [a, b] = this.half(it), wall = WALL.has(it.d.id); it.d.x = clamp(it.d.x, -W + a + .05, W - a - .05);
    if (wall) { it.d.z = BZ; it.d.r = 0; it.m.position.x = it.d.x; this.plate.position.set(it.d.x, .016, BZ + .3); this.plate.scale.set(a * 2 + .12, .46, 1); }
    else { it.d.z = clamp(it.d.z, BZ + b + .08, AREA.z1 + .4); it.m.position.x = it.d.x; it.m.position.z = it.d.z; it.m.rotation.y = it.d.r || 0; this.plate.position.set(it.d.x, .016, it.d.z); this.plate.scale.set(a * 2 + .12, b * 2 + .12, 1); }
    this.plate.material.color.set(this.valid(it) ? 0x57d9a3 : 0xff5a5a);
  }
  turnSel() { if (!this.sel || WALL.has(this.sel.d.id)) return; this.sel.d.r = ((this.sel.d.r || 0) + PI / 4) % (PI * 2); this.sync(this.sel); }
  /* ---------- 손가락 ---------- */
  cast(x, y, w, h) { this.ray.setFromCamera(new T.Vector2(x / w * 2 - 1, -(y / h) * 2 + 1), this.camera); return this.ray; }
  ground(x, y, w, h) { const p = new T.Vector3(); return this.cast(x, y, w, h).ray.intersectPlane(this.floor, p) ? p : null; }
  wallPt(x, y, w, h) { const p = new T.Vector3(); return this.cast(x, y, w, h).ray.intersectPlane(this.back, p) ? p : null; }
  hold(it, x, y, w, h) { return WALL.has(it.d.id) ? this.wallPt(x, y, w, h) : this.ground(x, y, w, h); }
  down(x, y, w, h) {
    this.pt = { x, y, moved: 0, w, h }; if (!this.edit) return;
    const hit = this.cast(x, y, w, h).intersectObjects(this.items.map(i => i.m), false)[0]; const it = hit && this.items.find(i => i.m === hit.object);
    if (it) { this.prev = { x: it.d.x, z: it.d.z }; if (it !== this.sel) this.select(it); const p = this.hold(it, x, y, w, h); this.grab = p ? { dx: it.d.x - p.x, dz: it.d.z - p.z } : null; } else { this.grab = null; }
  }
  drag() { const p = this.pt, s = this.sel; if (!p || !s || !this.grab) return; const g = this.hold(s, p.x, p.y, p.w, p.h); if (g) { s.d.x = g.x + this.grab.dx; if (!WALL.has(s.d.id)) s.d.z = g.z + this.grab.dz; this.sync(s); } }
  move(x, y) {
    const p = this.pt; if (!p) return; const dx = x - p.x; p.moved += Math.abs(dx) + Math.abs(y - p.y); p.x = x; p.y = y; const k = 2 * (this.cz - .7) * TAN * this.camera.aspect / p.w;      // 손가락 1px = 방 몇 m
    if (this.edit && this.grab && this.sel) this.drag(); else if (this.edit) this.panX = clamp(this.panX - dx * k, -this.lim, this.lim);
    else if (p.moved > 8) { const ax = this.actor.root.position.x; this.look = clamp(clamp(ax, -this.lim, this.lim) + this.look - dx * k, -this.lim, this.lim) - clamp(ax, -this.lim, this.lim); this.lookT = 4; }
  }
  up() {
    const p = this.pt; this.pt = null; if (!p) return; if (this.edit) { if (this.grab && this.sel) { if (!this.valid(this.sel)) { Object.assign(this.sel.d, this.prev); this.sync(this.sel); if (this.onBlocked) this.onBlocked(); } if (this.onMoved) this.onMoved(); } this.grab = null; return; }
    if (p.moved > 8) return; const R = this.cast(p.x, p.y, p.w, p.h), near = a => a && R.ray.distanceToPoint(a.root.position.clone().add(new T.Vector3(0, .5, 0))) < .42;
    if (near(this.actor)) { this.tell('animal'); return; } if (near(this.guest)) { this.tell('guest'); return; } if (this.o.friend) return;
    const hit = R.intersectObjects([...this.items.filter(i => !FLAT.has(i.d.id) || USE[i.d.id]).map(i => i.m), this.door], false)[0];
    if (hit && hit.object === this.door) { this.visit('door'); return; }
    const it = hit && this.items.find(i => i.m === hit.object); if (it && (it.d.id === 'calendar' || it.d.id === 'phone')) { this.visit(it.d.id); return; } if (it && this.useItem(it)) { this.tell('item', it.d.id); return; }
    const g = this.ground(p.x, p.y, p.w, p.h); if (g) { this.call(g.x, g.z); this.tell('floor'); }
  }
  tell(w, a) { if (this.onTap) this.onTap(w, a); }
  call(x, z) { this.leave(); x = clamp(x, -AREA.x, AREA.x); z = clamp(z, AREA.z0, AREA.z1 + .5); this.ring.position.set(x, .03, z); this.ringT = 1; this.go(x, z, null, true); this.lookT = 0; }
  go(x, z, then, called) { const p = this.actor.root.position; this.ai = { mode: 'go', tx: x, tz: z, run: true, fast: Math.hypot(x - p.x, z - p.z) > 2.6, stuck: 0, t: 0, then, called }; }
  /* 가구 기준 자리 → 방 자리 */
  at(it, x, z) { const r = it.d.r || 0, c = Math.cos(r), s = Math.sin(r); return [it.d.x + x * c + z * s, it.d.z - x * s + z * c]; }
  open(x, z) { return Math.abs(x) <= AREA.x && z >= AREA.z0 && z <= AREA.z1 + .5 && !this.items.some(o => { if (FLAT.has(o.d.id) || WALL.has(o.d.id)) return false; const [a, b] = this.half(o); return Math.abs(x - o.d.x) < a + .12 && Math.abs(z - o.d.z) < b + .12; }); }
  /* 가구로 걸어가서 써요 (침대에 눕기 · 소파에 앉기 · 책상에서 일하기 · 러닝머신 뛰기 …) */
  useItem(it) {
    const u = USE[it.d.id]; if (!u || this.edit) return false; this.leave(); const p = this.actor.root.position;
    const c = u.near ? [this.at(it, u.at[0], u.at[2])] : u.from.map(q => this.at(it, q[0], q[1])), best = c.map(q => [q, (this.open(q[0], q[1]) ? 0 : 50) + Math.hypot(q[0] - p.x, q[1] - p.z)]).sort((a, b) => a[1] - b[1])[0][0];
    this.go(best[0], best[1], () => this.sit(it, u)); this.lookT = 0; return true;
  }
  sit(it, u) {
    if (!this.items.includes(it)) return; const A = this.actor, p = A.root.position, sc = A.root.scale.y, face = (it.d.r || 0) + u.face; let [lx, ly, lz] = u.at;
    if (u.hip) ly -= (A.hip - .06) * sc; if (u.edge) lz += (A.thigh * sc - .03) * (u.face ? 1 : -1);
    const [x, z] = this.at(it, lx, lz); this.seat = { it, u, back: p.clone().setY(0), y: ly }; this.ry = face; this.ai = { mode: 'use', t: u.dur }; A.play(u.pose, { speed: u.speed || 1 }); this.tell('use', it.d.id);
    if (u.near) { p.y = ly; return; }
    this.tw = { t: 0, dur: .34, a: p.clone(), b: new T.Vector3(x, ly, z), arc: u.arc || .28, then: () => { if (!u.lie) return; A.shadow.visible = false; const [bx, bz] = this.at(it, 0, .42); this.bump.position.set(bx, .6, bz); this.bump.rotation.y = it.d.r || 0; this.bump.scale.setScalar(.01); this.bump.visible = true; this.zz.visible = true; this.zt = 0; } };
  }
  /* 가구에서 내려와요 */
  leave(now) {
    const s = this.seat; if (!s) return; const A = this.actor, p = A.root.position; this.seat = null; this.bump.visible = this.zz.visible = false; A.shadow.visible = true; A.play('idle'); this.ry = 0;
    if (s.u.near || now) { if (!s.u.near) p.copy(s.back); p.y = 0; this.tw = null; } else this.tw = { t: 0, dur: .3, a: p.clone(), b: s.back.clone(), arc: .22 };
    if (this.ai && this.ai.mode === 'use') this.ai = { mode: 'idle', t: 1.4 };
  }
  /* 문 · 달력 · 전화기로 가요. 다 가면 onTap으로 알려요 */
  visit(id) {
    if (this.edit || this.o.friend) return false; const A = this.actor;
    if (id === 'door') { this.leave(); this.lookT = 0; this.go(DOOR.x, BZ + .8, () => { this.ry = PI; this.doorT = 1; this.tell('door-open'); A.play('wave'); this.ai = { mode: 'act', t: .55, then: () => { this.ai = { mode: 'go', tx: DOOR.x, tz: BZ - .3, free: true, stuck: 0, t: 0, then: () => this.tell('door') }; } }; }); return true; }
    const it = this.items.find(i => i.d.id === id); if (!it) return false; this.leave(); this.lookT = 0;
    const [x, z] = id === 'calendar' ? [it.d.x, BZ + .72] : this.at(it, 0, .66), face = id === 'calendar' ? PI : (it.d.r || 0) + PI;
    this.go(x, z, () => { this.ry = face; A.play(id === 'calendar' ? 'front' : 'wave'); this.ai = { mode: 'act', t: .5, then: () => this.tell(id) }; }); return true;
  }
  spot(id) { if (!this.o || this.o.friend) return null; if (id === 'door') return toScreen(new T.Vector3(DOOR.x, DOOR.h + .34, BZ + .1), this.camera); const it = this.items.find(i => i.d.id === id); return it ? toScreen(id === 'calendar' ? new T.Vector3(it.d.x, WALL_Y.calendar + 1.02, BZ + .1) : new T.Vector3(it.d.x, 1.16, it.d.z), this.camera) : null; }
  react(name, dur = 1.6, then) { this.leave(); this.ai = { mode: 'act', t: dur, then }; this.actor.play(name); this.face(0); if (name === 'happy' || name === 'pet') this.hearts(); }
  hearts() { this.burst.emit(this.actor.root.position.clone().add(new T.Vector3(0, 1.1, 0)), { n: 10, colors: [0xff7fa0, 0xffb3c9, 0xffffff], speed: 1, up: 2, size: .08, life: .9, grav: 1.5 }); }
  feedAt(then) { this.leave(true); const ap = this.actor.root.position, z = Math.min(AREA.z1, ap.z + .1), x = clamp(ap.x + (ap.x > this.cx ? -.5 : .5), -AREA.x + .4, AREA.x - .4); this.bowl.position.set(x, 0, z); this.bowl.visible = true; this.ai = { mode: 'go', tx: x + (x > ap.x ? -.36 : .36), tz: z, stuck: 0, t: 0, then: () => { this.actor.root.rotation.y = Math.atan2(x - ap.x, z - ap.z); this.ry = this.actor.root.rotation.y; this.ai = { mode: 'act', t: 2.6, then: () => { this.bowl.visible = false; this.react('happy', 1.4); if (then) then(); } }; this.actor.play('eat'); } }; }
  face(a) { this.ry = a; }
  push(p) { for (const it of this.items) { if (FLAT.has(it.d.id) || WALL.has(it.d.id)) continue; const [a, b] = this.half(it), dx = p.x - it.d.x, dz = p.z - it.d.z, ox = a + .2 - Math.abs(dx), oz = b + .2 - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += ox * (dx < 0 ? -1 : 1); else p.z += oz * (dz < 0 ? -1 : 1); } } p.x = clamp(p.x, -AREA.x, AREA.x); p.z = clamp(p.z, AREA.z0, AREA.z1 + .5); }
  live(dt) {
    const A = this.actor, a = this.ai, p = A.root.position, turn = () => { const c = A.root.rotation, w = ((this.ry ?? 0) - c.y + PI * 3) % (PI * 2) - PI; c.y += w * Math.min(1, dt * 9); }; if (!a) return;
    if (this.tw) { const w = this.tw; w.t += dt / w.dur; const k = Math.min(1, w.t), e = k * k * (3 - 2 * k); p.lerpVectors(w.a, w.b, e); p.y += Math.sin(k * PI) * w.arc; if (k >= 1) { this.tw = null; if (w.then) w.then(); } turn(); return; }
    if (a.mode === 'go') {
      const dx = a.tx - p.x, dz = a.tz - p.z, d = Math.hypot(dx, dz), v = a.run ? (a.fast ? 3.1 : 1.9) : .6; A.play(a.run ? 'run' : 'walk', { speed: a.run ? (a.fast ? 1.25 : .95) : 1 });
      const ox = p.x, oz = p.z; if (d > .06) { p.x += dx / d * Math.min(d, v * dt); p.z += dz / d * Math.min(d, v * dt); if (!a.free) this.push(p); this.ry = Math.atan2(dx, dz); }
      a.stuck = Math.hypot(p.x - ox, p.z - oz) < v * dt * .3 ? a.stuck + dt : 0;
      if (d <= .06 || a.stuck > .5) { this.ry = a.called ? 0 : this.ry; const th = a.then; this.ai = { mode: 'idle', t: a.called ? 3 : 1.5 + Math.random() * 2 }; A.play('idle'); if (th) th(); else if (a.called) A.play('wave'); }
    } else if (a.mode === 'use') {
      const s = this.seat; a.t -= dt; if (s && s.u.bob) p.y = s.y + Math.abs(Math.sin(a.t * 5)) * .07;
      if (s && s.u.lie && this.bump.visible) { this.bump.scale.setScalar(damp(this.bump.scale.x, 1, 9, dt)); this.zt += dt; const q = this.zt % 2.4 / 2.4, [hx, hz] = this.at(s.it, .28, -.5); this.zz.position.set(hx, 1.35 + q * .5, hz); this.zz.material.opacity = Math.sin(q * PI); }
      if (!s || !this.items.includes(s.it) || a.t <= 0) this.leave();
    } else { a.t -= dt; if (a.t <= 0 && !this.edit) { const th = a.then; if (th) { a.then = null; th(); if (this.ai !== a) return; }
      const r = Math.random(), usable = this.items.filter(i => USE[i.d.id]), bed = this.night && usable.find(i => i.d.id === 'bed');
      if (usable.length && r < (bed ? .3 : .16)) { this.useItem(bed || usable[Math.floor(Math.random() * usable.length)]); this.ai.run = false; this.ai.fast = false; }
      else if (r < .58) this.ai = { mode: 'go', tx: clamp(p.x + (Math.random() * 2 - 1) * 2.4, -AREA.x + .4, AREA.x - .4), tz: -1.6 + Math.random() * 3.6, stuck: 0, t: 0 }; else { const n = r < .68 ? 'sit' : r < .78 ? 'stretch' : r < .86 ? 'jack' : r < .93 ? 'squat' : this.night ? 'sleep' : 'ball'; this.ry = (Math.random() - .5) * .8; A.play(n); this.ai = { mode: 'act', t: n === 'sleep' ? 8 : 3.6 }; } } }
    turn();
  }
  headPos(cam = this.camera) { const s = this.seat, p = this.actor.root.position.clone(); if (s && s.u.lie && !this.tw) { const [x, z] = this.at(s.it, 0, -.45); p.set(x, 1.25, z); } else p.y += 1.22; return toScreen(p, cam); }
  guestPos() { if (!this.guest) return null; const p = this.guest.root.position.clone(); p.y = 1.2; return toScreen(p, this.camera); }
  update(dt, t) {
    if (!this.edit) this.live(dt); else this.actor.play('idle'); this.actor.update(dt); if (this.guest) this.guest.update(dt); this.burst.update(dt);
    if (this.ringT > 0) { this.ringT -= dt * 1.6; this.ring.material.opacity = Math.max(0, this.ringT); this.ring.scale.setScalar(1 + (1 - this.ringT) * .9); } else this.ring.material.opacity = 0;
    if (this.drops.visible) { const rain = this.weather === 'rain'; this.dp.forEach((q, i) => { const [x0, x1, y0, y1] = this.wbox[i % this.wbox.length]; q[1] -= dt * (rain ? 1.9 : .28) * q[2]; if (q[1] < 0) { q[1] = 1; q[0] = Math.random(); } this.o3.position.set(x0 + (x1 - x0) * q[0] + (rain ? 0 : Math.sin(t + i) * .03), y0 + (y1 - y0) * q[1], BZ - .12); this.o3.scale.set(rain ? .009 : .034, rain ? .13 : .034, 1); this.o3.updateMatrix(); this.drops.setMatrixAt(i, this.o3.matrix); }); this.drops.instanceMatrix.needsUpdate = true; }
    if (this.door) { this.doorA = damp(this.doorA, this.doorT, 8, dt); this.door.rotation.y = -this.doorA * 1.3; }
    /* 카메라: 동물을 가운데에 두고 따라가요. 벽 밖이 보이지 않게 옆으로는 방 안에서만 움직여요 */
    const c = this.camera, e = this.ed = damp(this.ed || 0, this.edit ? 1 : 0, 5, dt), n = this.nr = damp(this.nr || 0, this.care && !this.edit ? 1 : 0, 5, dt), ar = this.actor.root.position;
    this.cz = damp(this.cz, this.edit ? CAM_Z + .5 : CAM_Z + (clamp(ar.z, AREA.z0, AREA.z1 + .5) - .4) * .45, 3, dt); const cz = this.cz - e * .2 - n * 1.6;
    this.lim = Math.max(0, W - (cz - BZ) * TAN * c.aspect * .66);
    if (this.edit && this.grab && this.pt) { const u = this.pt.x / this.pt.w; if (u < .12 || u > .88) { this.panX = clamp(this.panX + (u < .5 ? -1 : 1) * dt * 2.6, -this.lim, this.lim); this.drag(); } }
    if (!this.pt && (this.lookT -= dt) <= 0) this.look = damp(this.look, 0, 3.5, dt);
    const tx = this.edit ? clamp(this.panX, -this.lim, this.lim) : clamp(clamp(ar.x, -this.lim, this.lim) + this.look, -this.lim, this.lim); this.cx = damp(this.cx, tx, this.edit || this.pt ? 12 : 3.4, dt);
    c.position.set(this.cx, 3.55 + e * 2.3 + Math.sin(t * .4) * .03, cz); c.lookAt(this.cx, 1.12 - e * 1.75 - n * (1.8 + Math.max(0, ar.z) * .35), cz - 10.05 + e * 1.1);
  }
}
