/* 홈 3D 방: 넓은 방 안을 걸어 다니고 카메라가 따라가요 · 창밖 날씨 · 문(운동) · 가구 쓰기 · 손님 · 꾸미기. 친구 방 구경도 같은 장면이에요 */
import { T, G, eng, Kit, VCS, Burst, canvasTex, flatMat, damp, clamp, lerp, toScreen } from './core.js';
import { makeActor } from './actors.js';
import { itemMesh, FLAT, WALL } from './furniture.js';
import { GATE } from './hub.js';
import { ITEM, THEME } from '../data.js';

const W = 5.2, BZ = -3.4, FZ = 16, H = 6.6;                 // 방 크기: x -5.2~5.2, 뒷벽 z -3.4. 옆벽과 바닥은 카메라 뒤까지 이어져서 벽 밖이 안 보여요
export const AREA = { x: 4.85, z0: -2.95, z1: 3.1 };         // 물건을 놓고 동물이 다니는 범위
export const DOOR = { x: 2.8, w: .58, h: 2.3 };              // 나가는 문 (뒷벽). w = 절반 너비
const STAND = 1.25;                                          // 문을 여닫을 때 서는 자리(벽에서 떨어진 거리). 문짝이 도는 반지름보다 멀어요
export const KEEP = { w: .88, d: 2.2 };                       // 문 앞 비움 구역: 절반 너비 · 벽에서 나온 깊이. 가구를 놓을 수 없어요
const WINS = [{ x: 0, w: .95 }, { x: -3.75, w: .7 }], WY0 = 1.5, WY1 = 2.95;   // 창 두 개
const WALL_Y = { calendar: 1.5 };                            // 벽에 거는 물건의 높이(아랫변)
/* 문을 드나드는 장면의 시간표(초). 광장의 우리 집은 문이 오른쪽을 봐서, 카메라가 동물을 따라 문을 나선 뒤 옆으로 돌며 광장 화면의 각도로 이어져요.
   0 문이 열려요 → .3 달려 나가요 → 1.4쯤 카메라도 문을 지나요 → 옆으로 돌며 물러나서 집과 광장이 같이 보여요 → END 광장 화면.
   들어올 때는 같은 길을 거꾸로 가요: TURN_IN 동안 문 쪽으로 돌고, BACK에 방으로 */
const END = 3.3, MID = 1.45, TURN_IN = 1.1, BACK = 2.4, FAR = GATE.out, OUT = .28;
/* 문 앞(OUT만큼 나온 자리)에서 광장 카메라 자리까지 곧게 가면 동물 곁을 지날 때 화면이 휙 돌아요. 동물을 보는 각도도 고르게 변하도록 섞어요 (v 0~1 → 간 거리 0~1) */
const SWING = (() => { const [x, , z] = GATE.eye, a = x, b = z + OUT, L = a * a + b * b, e = (OUT - FAR) * b / L, h = Math.hypot(a * e, b * e - OUT + FAR) / Math.sqrt(L), p = Math.atan(-e / h), q = Math.atan((1 - e) / h); return v => v * .4 + (e + h * Math.tan(p + (q - p) * v)) * .6; })();
const PC = new T.Vector3(0, 0, 1.3), CAM_Z = 9.05, FOV = 40, TAN = Math.tan(FOV / 2 * Math.PI / 180), PI = Math.PI;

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
const PV = new T.Vector3();
/* 풍경이 보이는 구멍: 창문 두 개, 맨 뒤가 문 */
const HOLES = [...WINS.map(w => ({ ...w, y0: WY0, y1: WY1 })), { x: DOOR.x, w: DOOR.w + .14, y0: -.2, y1: 2.5 }];
/* 광장을 받기 전에 창문에 채우는 하늘 */
const skyTex = (night, gray) => canvasTex(8, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h), c = night ? ['#1b2a58', '#33508a'] : gray ? ['#9fb2bd', '#c6d3d6'] : ['#8fd3f6', '#e6f8f4']; g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); });

const flagTex = () => canvasTex(256, 160, (x, w, h) => { x.fillStyle = '#e2652c'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9521f'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff6ec'; x.font = '700 46px Jua, sans-serif'; x.textAlign = 'center'; x.fillText('TWINFIT', w / 2, 76); x.font = '700 24px Jua, sans-serif'; x.fillText('오늘도 한 판!', w / 2, 112); });
const zzTex = () => canvasTex(160, 128, (x) => { x.fillStyle = '#fff'; x.strokeStyle = '#5b78c9'; x.lineWidth = 7; x.lineJoin = 'round'; x.textAlign = 'center'; for (const [s, a, b] of [[40, 46, 108], [58, 92, 78], [78, 122, 60]]) { x.font = `700 ${s}px Jua, sans-serif`; x.strokeText('z', a, b); x.fillText('z', a, b); } });

/* 꾸미기 때 문 앞 바닥에 깔리는 빨간 빗금 구역 */
const keepTex = () => canvasTex(352, 440, (x, w, h) => {
  x.fillStyle = 'rgba(255,70,70,.42)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = 20; for (let i = -h; i < w; i += 62) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); }
  x.strokeStyle = '#e02f2f'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#e02f2f'; x.fillRect(36, h / 2 - 62, w - 72, 124); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 50px Jua, sans-serif'; x.fillText('문 앞', w / 2, h / 2 - 26); x.font = '700 40px Jua, sans-serif'; x.fillText('가구 금지', w / 2, h / 2 + 28);
});

export class RoomScene {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(FOV, .5, .1, 80); this.scene.background = this.bg = new T.Color(0x3a2a22); this.burst = new Burst(this.scene, 60);
    this.h = new T.HemisphereLight(0xfff4e4, 0xb98a62, 1.55); this.d = new T.DirectionalLight(0xfff0d2, 2.2); this.d.position.set(3.2, 6.4, 5.4); this.d.castShadow = true; this.d.shadow.mapSize.set(2048, 2048); this.d.shadow.normalBias = .03; this.d.shadow.bias = -.0006; Object.assign(this.d.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 26 }); this.p = new T.PointLight(0xffc98a, 0, 6, 1.6); this.p.position.set(-1.6, 1.5, -.4); this.scene.add(this.h, this.d, this.p);
    this.shell = new T.Group(); this.scene.add(this.shell);
    /* 창밖과 문밖: 진짜 광장(hub.js)을 방 뒤에 먼저 그려요(under). 구멍을 채운 이 막은 색 없이 깊이만 남겨서 그 자리에 광장이 비쳐요.
       광장을 아직 못 받았으면 창문은 하늘빛, 문은 밝은 빛으로 보이다가 광장이 오면 스르르 바뀌어요 */
    this.sky = new T.MeshBasicMaterial({ toneMapped: false }); this.lit = new T.MeshBasicMaterial({ color: 0xfffbef, toneMapped: false });
    this.veils = HOLES.map((h, i) => { const m = new T.Mesh(G.plane(), i < WINS.length ? this.sky : this.lit); m.position.set(h.x, (h.y0 + h.y1) / 2, BZ - .115); m.scale.set(h.w * 2 + .02, h.y1 - h.y0 + .02, 1); m.renderOrder = -10; this.scene.add(m); return m; });
    this.by = null; this.yard = null; this.land = null; this.under = null; this.pane = null; this.cover = false; this.warm = 0; this.fade = 0;
     this.items = []; this.ray = new T.Raycaster(); this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0); this.back = new T.Plane(new T.Vector3(0, 0, 1), -BZ); this.actor = null; this.guest = null; this.edit = false; this.sel = null;
    this.cx = 0; this.cz = CAM_Z; this.look = 0; this.lookT = 0; this.panX = 0; this.lim = 3; this.doorA = 0; this.doorT = 0; this.seat = null; this.tw = null;
    this.ring = new T.Mesh(new T.RingGeometry(.2, .26, 30), flatMat(0xffffff, { transparent: true, opacity: 0, depthWrite: false })); this.ring.rotation.x = -PI / 2; this.ring.position.y = .03; this.scene.add(this.ring);
    this.plate = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ color: 0x57d9a3, transparent: true, opacity: .45, depthWrite: false })); this.plate.rotation.x = -PI / 2; this.plate.position.y = .016; this.plate.visible = false; this.scene.add(this.plate);
    this.keep = new T.Mesh(G.plane(), new T.MeshBasicMaterial({ map: keepTex(), transparent: true, opacity: .8, depthWrite: false, toneMapped: false })); this.keep.rotation.x = -PI / 2; this.keep.position.set(DOOR.x, .06, BZ + KEEP.d / 2); this.keep.scale.set(KEEP.w * 2, KEEP.d, 1); this.keep.renderOrder = 2; this.keep.visible = false; this.scene.add(this.keep);
    this.drops = new T.InstancedMesh(G.plane(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), 60); this.drops.visible = false; this.drops.frustumCulled = false; this.dp = Array.from({ length: 60 }, () => [Math.random(), Math.random(), .6 + Math.random() * .6]); this.scene.add(this.drops); this.o3 = new T.Object3D();
    this.bowl = itemMesh('bowl'); this.bowl.visible = false; this.scene.add(this.bowl); this.onTap = null;
    /* 이불 볼록이(침대에 누우면 몸을 덮어요) · 잠꼬대 */
    this.bump = new T.Mesh(new Kit().add(G.sph(22, 14), 0x8fb4ea, { s: [.5, .37, .6], top: 0xbfd6ff }).geo(), VCS); this.bump.castShadow = true; this.bump.visible = false; this.scene.add(this.bump);
    this.zz = new T.Sprite(new T.SpriteMaterial({ map: zzTex(), transparent: true, depthWrite: false, toneMapped: false })); this.zz.scale.set(.62, .5, 1); this.zz.visible = false; this.scene.add(this.zz);
  }
  build(theme, weather, night) {
    const key = theme + weather + night; if (this.key === key) return; this.key = key; this.night = night || theme === 'night'; if (this.land) this.land.tint(theme, weather, !!night);
    if (this.sky.map) this.sky.map.dispose(); this.sky.map = skyTex(this.night, weather !== 'clear'); this.sky.needsUpdate = true;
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
    k.add(R(dw * 2, .09, .2, .015), th.trim, { p: [dx, .025, BZ - .03] });   // 문턱. 문밖 돌길(높이 .05)보다 높아야 사이로 땅 밑이 안 보여요
    k.add(R(1.06, .03, .6, .012), 0x5fa58c, { p: [dx, .016, BZ + .58], top: 0x8fd0b4 }).add(R(.8, .032, .38, .01), 0xfff2dd, { p: [dx, .018, BZ + .58], top: 0xfff2dd });
    /* 옆벽 선반·액자 */
    k.push([-W + .03, 0, -.9], PI / 2).add(R(1.2, .06, .26, .02), th.trim === 0xffffff ? 0xd9b98a : th.trim, { p: [0, 1.75, .14] }); [0xe2533f, 0xffc93d, 0x3f86d8, 0x35b58a, 0xff9bb5].forEach((c, i) => k.add(R(.07, .3 + (i % 2) * .05, .18, .01), c, { p: [-.45 + i * .085, 1.94 + (i % 2) * .025, .14] })); k.add(G.cyl(.08, .06, .14, 12), 0xffffff, { p: [.15, 1.85, .14] }).add(G.ico(1), 0x3f8f3a, { p: [.15, 2.0, .14], s: .13, flat: true, top: 0x9bd456 }).add(R(.26, .24, .05, .03), 0xffc93d, { p: [.42, 1.91, .12], r: [0, -.2, 0] }).pop();
    k.push([W - .03, 0, -1.3], -PI / 2); for (const [x, y, c, d] of [[-.35, 2.35, 0x7fd0b8, 0xfff2dd], [.3, 2.15, 0xffb37a, 0x3f86d8]]) k.add(R(.5, .5, .05, .02), 0xfff6e8, { p: [x, y, .02] }).add(R(.4, .4, .02, .01), c, { p: [x, y, .05] }).add(G.sph(12, 8), d, { p: [x, y - .03, .06], s: [.12, .1, .012] }).add(G.sph(8, 6), d, { p: [x - .09, y + .09, .06], s: [.04, .045, .012] }).add(G.sph(8, 6), d, { p: [x + .09, y + .09, .06], s: [.04, .045, .012] }); k.pop();
    /* 벽시계 · 작은 액자 */
    k.add(G.cyl(.25, .25, .06, 28), 0xe2652c, { p: [-1.65, 2.75, BZ + .05], r: [PI / 2, 0, 0] }).add(G.cyl(.2, .2, .03, 28), 0xfffaf0, { p: [-1.65, 2.75, BZ + .08], r: [PI / 2, 0, 0], top: 0xfffaf0 }).add(R(.02, .14, .01, .004), 0x3a2a22, { p: [-1.65, 2.81, BZ + .1] }).add(R(.1, .02, .01, .004), 0x3a2a22, { p: [-1.61, 2.75, BZ + .1] });
    for (const [x, y, c] of [[-2.35, 2.25, 0x7fd0b8], [4.75, 1.95, 0xffc93d]]) k.add(R(.42, .52, .05, .02), 0xfff6e8, { p: [x, y, BZ + .03] }).add(R(.32, .42, .02, .01), c, { p: [x, y, BZ + .06] }).add(G.sph(10, 8), 0xfff2dd, { p: [x, y - .05, BZ + .07], s: [.1, .09, .012] });
    const own = (m, r) => { m.userData.own = 1; m.receiveShadow = !!r; this.shell.add(m); return m; };
    own(new T.Mesh(f.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 })), 1); own(new T.Mesh(k.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 })), 1);
    /* 문짝 (왼쪽 경첩을 축으로 열려요). */
    const dc = th.door, dk = new Kit();
    dk.add(R(dw * 2, dh, .07, .03), dc, { p: [dw, dh / 2, 0] }).add(R(dw * 2 - .24, dh * .34, .03, .02), dc, { p: [dw, dh * .25, .032], top: 0xffffff }).add(G.cyl(.22, .22, .03, 26), 0xcdeeff, { p: [dw, dh * .72, .034], r: [PI / 2, 0, 0], top: 0xcdeeff }).add(G.tor(.22, .03, 6.283, 26), th.trim, { p: [dw, dh * .72, .05] }).add(R(.03, .4, .012, .005), th.trim, { p: [dw, dh * .72, .05] }).add(R(.4, .03, .012, .005), th.trim, { p: [dw, dh * .72, .05] }).add(G.sph(12, 8), 0xffc93d, { p: [dw * 2 - .13, dh * .46, .075], s: .055, top: 0xffe58a });
    this.door = own(new T.Mesh(dk.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 })), 1); this.door.castShadow = true; this.door.position.set(dx - dw, 0, BZ - .04); this.door.rotation.y = -this.doorA * 1.3;
    const fl = own(new T.Mesh(new T.PlaneGeometry(.78, .5), new T.MeshStandardMaterial({ map: flagTex(), roughness: .9 })), 1); fl.position.set(4.25, 2.6, BZ + .04); fl.rotation.z = -.05;
    if (!this.night && weather === 'clear') for (const { x: X } of WINS) for (let i = 0; i < 2; i++) { const s = own(new T.Mesh(new T.PlaneGeometry(.72, 1.1), new T.MeshBasicMaterial({ color: 0xffe3a6, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false }))); s.rotation.set(-PI / 2, 0, .22); s.position.set(X - .62 + i * .82, .012, BZ + 2.2 + i * .12); }
    this.h.intensity = this.night ? 1.2 : weather === 'clear' ? 1.55 : 1.25; this.h.color.set(this.night ? 0xb9b4ff : 0xfff4e4); this.d.intensity = this.night ? 1.25 : weather === 'clear' ? 2.2 : 1.3; this.d.color.set(this.night ? 0xbfc4ff : 0xfff0d2); this.p.intensity = this.night ? 9 : 0;
    this.weather = weather; this.drops.visible = weather !== 'clear'; this.wbox = WINS.map(w => [w.x - w.w, w.x + w.w, WY0 + .05, WY1 - .02]);
  }
  /* o: {theme, weather, night, items, animal, skin, body, guest, friend, pose} */
  enter(o) {
    this.endTrip(); this.o = o; this.seat = null; this.tw = null; this.bump.visible = this.zz.visible = false; this.build(o.theme, o.weather || 'clear', !!o.night); this.setItems(o.items || []); this.tidied = o.friend ? null : this.tidy(); if (this.actor) this.actor.dispose(); this.actor = makeActor(o.animal, o.skin, o.body); this.scale(this.actor, .98); this.actor.root.position.set(.1, 0, .7); this.scene.add(this.actor.root);
    if (this.yard) { this.land = this.yard(); this.land.dress({ ...o, weather: o.weather || 'clear', night: !!o.night }); }   // 창밖에 보이는 광장
    this.ai = { mode: 'idle', t: 1.5, tx: 0, tz: 0, stuck: 0 }; this.ry = 0; this.setGuest(o.guest); this.setEdit(false); this.bowl.visible = false; this.cx = this.panX = .1; this.cz = CAM_Z; this.look = 0; this.doorA = this.doorT = 0; if (this.door) this.door.rotation.y = 0; if (o.pose) { this.actor.play(o.pose); this.ai.t = 3; } this.setParty(o.party, o.cap);
  }
  scale(a, s) { a.root.scale.multiplyScalar(s); }
  /* 대기방: 방 주인의 방 안에 참가자를 세워요 (0번 = 나, cap = 자리 수 2 또는 4) */
  setParty(list, cap = 2) { (this.party || []).slice(1).forEach(a => a && a.dispose()); this.party = null; this.cap = cap; this.slots = null; if (!list) return; this.leave(true); this.party = [this.actor]; this.place(0); this.actor.play('idle'); for (let i = 1; i < list.length; i++) this.join(i, list[i]); }
  slot(i) {
    if (!this.slots) this.slots = (this.cap > 2 ? [[-.56, 1.85], [.56, 1.85], [-1.22, .7], [1.22, .7]] : [[-.7, 1.3], [.7, 1.3]]).map(([x, z]) => { for (const d of [0, .4, -.4, .8, -.8, 1.2]) if (this.open(x, z + d)) return [x, Math.min(z + d, AREA.z1)]; return [x, z]; });
    return this.slots[i] || this.slots[0];
  }
  place(i) { const [x, z] = this.slot(i), a = this.party[i]; a.root.position.set(x, 0, z); a.root.rotation.y = -x * .16; }
  join(i, d) { if (!this.party || i >= this.cap) return; if (this.party[i]) this.party[i].dispose(); const a = makeActor(d.animal, d.skin, d.body || 0); this.scale(a, .98); this.scene.add(a.root); this.party[i] = a; this.place(i); a.play('idle'); const p = a.root.position; this.burst.emit(new T.Vector3(p.x, .5, p.z), { n: 14, colors: [0xffffff, 0xffe066, 0xbfe6ff], speed: 1.6, up: 1.6, size: .1, life: .7, grav: 2 }); }
  emote(i, name, o) { const a = this.party && this.party[i]; if (a) a.play(name, o); }
  expr(i, kind, dur) { const a = this.party && this.party[i]; if (a) a.face(kind, dur); }
  slotPos(i, y = 1.2) { const [x, z] = this.slot(i); return toScreen(new T.Vector3(x, y, z), this.camera); }
  setGuest(id) { if (this.guest) { this.guest.dispose(); this.guest = null; } if (id) { this.guest = makeActor(id); this.scale(this.guest, .9); this.guest.root.position.set(-1.1, 0, 1.5); this.guest.root.rotation.y = .5; this.guest.play('wave'); this.scene.add(this.guest.root); } }
  setItems(list) { this.items.forEach(i => i.m.removeFromParent()); this.items = list.map(d => this.mk(d)); this.lampOn(); }
  mk(d) { const m = itemMesh(d.id), wall = WALL.has(d.id); m.position.set(d.x, wall ? WALL_Y[d.id] || 1.5 : FLAT.has(d.id) ? .002 : 0, wall ? BZ + .012 : d.z); m.rotation.y = wall ? 0 : d.r || 0; this.scene.add(m); return { d, m }; }
  lampOn() { const l = this.items.find(i => i.d.id === 'lamp') || this.items.find(i => i.d.id === 'campfire'); if (l) { this.p.position.set(l.d.x, 1.2, l.d.z + .1); this.p.intensity = this.night ? 10 : 1.6; } else this.p.intensity = this.night ? 6 : 0; }
  /* ---------- 꾸미기 ---------- */
  setEdit(v) { if (v) this.leave(true); this.edit = v; this.keep.visible = v; this.sel = null; this.plate.visible = false; this.grab = null; if (v) this.panX = this.cx; }
  add(d) { const it = this.mk(d), wall = WALL.has(d.id); this.items.push(it); this.select(it); for (let i = 0; i < 120 && !this.valid(it); i++) { d.x = wall ? (Math.random() * 2 - 1) * (W - .6) : clamp(this.cx + (Math.random() * 2 - 1) * (1.2 + i * .04), -AREA.x + .3, AREA.x - .3); if (!wall) d.z = AREA.z0 + .4 + Math.random() * (AREA.z1 - AREA.z0 - .6); this.sync(it); } this.sync(it); this.lampOn(); return this.valid(it); }
  remove(it) { it.m.removeFromParent(); this.items = this.items.filter(x => x !== it); this.select(null); this.lampOn(); }
  select(it) { this.sel = it; this.sync(it); if (this.onSelect) this.onSelect(it); }
  half(it) { const [w, d] = ITEM[it.d.id].size, c = Math.abs(Math.cos(it.d.r || 0)), s = Math.abs(Math.sin(it.d.r || 0)); return [(w * c + d * s) / 2, (w * s + d * c) / 2]; }
  /* 문 앞 비움 구역에 걸치나요? (밟고 다니는 러그 · 매트와 벽걸이는 빼요) */
  inKeep(it) { if (FLAT.has(it.d.id) || WALL.has(it.d.id)) return false; const [a, b] = this.half(it); return Math.abs(it.d.x - DOOR.x) < KEEP.w + a && it.d.z - b < BZ + KEEP.d; }
  /* 예전에 문 앞에 놓아 둔 가구는 가장 가까운 빈자리로 옮겨요. 자리가 없으면 out에 담아 보관함으로 보내요 */
  tidy() {
    const r = { moved: 0, out: [] };
    for (const it of this.items.filter(i => this.inKeep(i))) {
      const { x, z } = it.d, [a, b] = this.half(it); let best = null, bd = 1e9;
      for (let X = -W + a + .05; X <= W - a - .05; X += .15) for (let Z = BZ + b + .08; Z <= AREA.z1 + .4; Z += .15) { const e = Math.hypot(X - x, Z - z); if (e >= bd) continue; it.d.x = X; it.d.z = Z; if (this.valid(it)) { bd = e; best = [X, Z]; } }
      if (best) { it.d.x = +best[0].toFixed(3); it.d.z = +best[1].toFixed(3); it.m.position.x = it.d.x; it.m.position.z = it.d.z; r.moved++; } else { it.d.x = x; it.d.z = z; it.m.removeFromParent(); this.items = this.items.filter(i => i !== it); r.out.push(it.d); }
    }
    if (r.moved || r.out.length) this.lampOn(); return r.moved || r.out.length ? r : null;
  }
  /* 가구를 돌아서 가는 길: 바닥을 0.25칸으로 나눠 가장 짧은 길을 찾고, 곧게 갈 수 있는 곳은 이어요. 길이 없으면 null */
  route(tx, tz) {
    const S = .25, p = this.actor.root.position, nx = Math.floor(AREA.x * 2 / S) + 1, nz = Math.floor((AREA.z1 + .5 - AREA.z0) / S) + 1, X = i => -AREA.x + i % nx * S, Z = i => AREA.z0 + Math.floor(i / nx) * S;
    const box = this.items.filter(o => !FLAT.has(o.d.id) && !WALL.has(o.d.id)).map(o => [o.d.x, o.d.z, ...this.half(o)]), hit = (x, z, m) => box.some(([a, b, c, d]) => Math.abs(x - a) < c + m && Math.abs(z - b) < d + m);
    const clear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .06); for (let i = 0; i <= n; i++) if (hit(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .21)) return false; return true; };
    if (clear(p.x, p.z, tx, tz)) return [[tx, tz]];
    const N = nx * nz, free = Array.from({ length: N }, (_, i) => !hit(X(i), Z(i), .24)), near = (x, z) => { let b = -1, e = 1e9; for (let i = 0; i < N; i++) if (free[i]) { const q = Math.hypot(X(i) - x, Z(i) - z); if (q < e) { e = q; b = i; } } return b; };
    const s = near(p.x, p.z), g = near(tx, tz); if (s < 0 || g < 0) return null; const dist = new Array(N).fill(1e9), from = new Array(N).fill(-1), todo = new Set([s]); dist[s] = 0;
    while (todo.size) {
      let c = -1; for (const i of todo) if (c < 0 || dist[i] < dist[c]) c = i; todo.delete(c); if (c === g) break; const cx = c % nx, cz = Math.floor(c / nx);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = cx + a, z = cz + b, i = z * nx + x; if ((!a && !b) || x < 0 || z < 0 || x >= nx || z >= nz || !free[i] || (a && b && (!free[cz * nx + x] || !free[z * nx + cx]))) continue; const q = dist[c] + Math.hypot(a, b); if (q < dist[i] - 1e-9) { dist[i] = q; from[i] = c; todo.add(i); } }
    }
    if (dist[g] >= 1e9) return null; const pts = [[tx, tz]]; for (let i = g; i >= 0; i = from[i]) pts.unshift([X(i), Z(i)]);
    const out = []; let at = pts[0], i = 0; out.push(at); while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(at[0], at[1], ...pts[j])) j--; i = j; at = pts[i]; out.push(at); } return out;
  }
  valid(it) {
    if (FLAT.has(it.d.id)) return true; const [a, b] = this.half(it), wall = WALL.has(it.d.id), x = it.d.x;
    if (wall && (WINS.some(w => Math.abs(x - w.x) < w.w + a + .12) || Math.abs(x - DOOR.x) < DOOR.w + a + .14)) return false;     // 창·문 위에는 못 걸어요
    if (this.inKeep(it)) return false;                                                                                                // 문 앞은 비워 둬요
    return !this.items.some(o => { if (o === it || FLAT.has(o.d.id) || WALL.has(o.d.id) !== wall) return false; const [c, d] = this.half(o); return Math.abs(o.d.x - x) < (a + c) * .86 && (wall || Math.abs(o.d.z - it.d.z) < (b + d) * .86); });
  }
  sync(it) {
    this.plate.visible = !!it; if (!it) return; const [a, b] = this.half(it), wall = WALL.has(it.d.id); it.d.x = clamp(it.d.x, -W + a + .05, W - a - .05);
    if (wall) { it.d.z = BZ; it.d.r = 0; it.m.position.x = it.d.x; this.plate.position.set(it.d.x, .016, BZ + .3); this.plate.scale.set(a * 2 + .12, .46, 1); }
    else { it.d.z = clamp(it.d.z, BZ + b + .08, AREA.z1 + .4); it.m.position.x = it.d.x; it.m.position.z = it.d.z; it.m.rotation.y = it.d.r || 0; this.plate.position.set(it.d.x, .016, it.d.z); this.plate.scale.set(a * 2 + .12, b * 2 + .12, 1); }
    this.plate.material.color.set(this.valid(it) ? 0x57d9a3 : 0xff5a5a); this.keep.material.opacity = this.inKeep(it) ? 1 : .8;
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
    const p = this.pt; this.pt = null; if (!p || this.trip) return; if (this.edit) { if (this.grab && this.sel) { if (!this.valid(this.sel)) { const why = this.inKeep(this.sel) ? 'door' : WALL.has(this.sel.d.id) ? 'wall' : 'item'; Object.assign(this.sel.d, this.prev); this.sync(this.sel); if (this.onBlocked) this.onBlocked(why); } if (this.onMoved) this.onMoved(); } this.grab = null; return; }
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
    if (this.edit || this.trip || this.o.friend) return false; const A = this.actor;
    if (id === 'door') { this.leave(); this.lookT = 0; this.warm = 2; this.walk(DOOR.x, BZ + STAND, () => this.startTrip(), 1); return true; }
    const it = this.items.find(i => i.d.id === id); if (!it) return false; this.leave(); this.lookT = 0;
    const [x, z] = id === 'calendar' ? [it.d.x, BZ + .72] : this.at(it, 0, .66), face = id === 'calendar' ? PI : (it.d.r || 0) + PI;
    this.go(x, z, () => { this.ry = face; A.play(id === 'calendar' ? 'front' : 'wave'); this.ai = { mode: 'act', t: .5, then: () => this.tell(id) }; }); return true;
  }
  /* 가구를 돌아서 (tx, tz)까지 걸어간 뒤 then. door = 문으로 가는 중(카메라가 미리 다가가요) */
  walk(tx, tz, then, door) { const way = this.route(tx, tz) || [[tx, tz]], step = () => { const [x, z] = way.shift(); this.go(x, z, way.length ? step : then); if (door) { this.ai.door = 1; this.ai.fast = true; } }; step(); }
  /* 광장이 준비돼서 문을 드나드는 장면을 보여 줄 수 있는지. warm = 문까지 걸어가는 동안 화면 전체를 한 번 그려 둬서 문이 열릴 때 멈칫하지 않아요 */
  ready() { return !!this.land && this.land.state === 'ok' && !matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /* 집으로 들어오기: 광장 화면 그대로 시작해서, 카메라가 문 쪽으로 돌아 달려오는 동물을 보며 문 안으로 물러나요 */
  arrive() {
    this.leave(true); const z = BZ + STAND, cz = this.cz = CAM_Z + (z - .4) * .45; this.lim = Math.max(0, W - (cz - BZ) * TAN * this.camera.aspect * .66); const cx = this.cx = this.panX = clamp(DOOR.x, -this.lim, this.lim), ok = this.ready(), l = ok && this.land.left, A = this.actor.root;
    this.doorA = this.doorT = 1.24; this.ry = 0; A.rotation.y = l ? l.ry - GATE.turn : 0; A.position.set(DOOR.x, 0, BZ + (ok ? -FAR : STAND));
    this.trip = { in: 1, t: ok ? 0 : BACK, x0: DOOR.x, d0: -STAND, cam: new T.Vector3(cx, 3.55, cz), at: new T.Vector3(cx, 1.12, cz - 10.05), slip: l ? GATE.toRoom(...l.at).map((v, i) => v - GATE.toRoom(...l.to)[i]) : null };
  }
  /* 다 들어오면 방 안쪽으로 걸어가 인사해요. 문은 동물이 비켜서면 닫혀요 */
  settle() {
    this.endTrip(); for (const it of this.items) it.m.visible = true; if (this.guest) this.guest.root.visible = true; this.look = this.lookT = 0;
    const [x, z] = [[1.1, .6], [.1, .7], [1.8, -.6]].find(([a, b]) => this.open(a, b) && this.route(a, b)) || [DOOR.x, BZ + 1.8];
    this.walk(x, z, () => { this.ry = 0; this.actor.play('wave'); this.ai = { mode: 'act', t: 1.8 }; }); this.tell('home-in');
  }
  /* 문밖으로 나가기: 문이 열리면 광장이 보이고, 동물이 앞마당으로 달려 나가요. 카메라도 문을 지나 따라가다가 광장 화면의 각도로 이어져요 (END초) */
  startTrip() {
    const c = this.camera, p = this.actor.root.position; this.doorT = 1.24; this.seat = null; this.tw = null;
    this.trip = { t: 0, x0: p.x, d0: BZ - p.z, plain: !this.ready(), cam: c.position.clone(), at: new T.Vector3(this.cx, 1.12, this.cz - 10.05) }; this.tell('door-open');
  }
  /* 눌러서 건너뛰기: 나갈 때는 화면이 밝아진 뒤 바로 광장으로, 들어올 때는 바로 방으로 */
  skipTrip() { const q = this.trip; if (!q) return; if (q.in) q.t = BACK; else if (!q.fade && !q.done) { q.fade = q.t + .4; this.tell('door-fade'); } }
  endTrip() { this.trip = null; this.cover = false; if (this.camera.fov !== FOV) { this.camera.fov = FOV; this.camera.updateProjectionMatrix(); } }
  travel(dt) {
    const q = this.trip, A = this.actor, c = this.camera, sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }; q.t += dt;
    const k = q.in ? q.t < TURN_IN ? lerp(END, MID, q.t / TURN_IN) : Math.max(0, MID * (1 - (q.t - TURN_IN) / (BACK - TURN_IN))) : Math.min(END, q.t);   // k = 장면 속 시각. 들어올 때는 거꾸로 흘러요
    const u = q.in ? clamp((q.t - .35) / (BACK - .4), 0, 1) : clamp((k - .3) / 1.15, 0, 1), d = q.in ? lerp(FAR, q.d0, u ** 1.4) : lerp(q.d0, FAR, u * (1.3 - .3 * u)), x = lerp(q.x0, DOOR.x, Math.min(1, u * 4)), z = BZ - d;
    A.play(u > 0 && u < 1 ? 'run' : 'idle', { speed: 1.35 }); A.root.position.set(x, 0, z); const w0 = ((q.in ? 0 : u < 1 ? PI : .15 - GATE.turn) - A.root.rotation.y + PI * 5) % (PI * 2) - PI; A.root.rotation.y += w0 * Math.min(1, dt * 11);
    /* 카메라: w = 문 앞까지 다가가 문을 막 지난 자리까지(문을 지날 때 높이는 문틀 2.3보다 낮아요) · v = 동물을 보며 옆으로 돌아 광장 화면의 자리로 */
    const w = q.plain ? 0 : sm(k / MID), v = this.v = q.plain ? 0 : SWING(sm((k - 1.3) / (END - 1.3))), cd = lerp(BZ - q.cam.z, OUT, w), cy = lerp(q.cam.y, 1.75, w), go = (a, b, i) => lerp(a, b + (i === 1 ? 0 : i ? BZ : DOOR.x), v), [ex, ey, ez] = GATE.eye, [lx, ly, lz] = GATE.look, s = q.slip && q.t < .7 ? 1 - sm(q.t / .7) : 0, sx = s && q.slip[0] * s, sz = s && q.slip[1] * s;   // slip = 광장에서 걷다 멈춘 카메라가 조금 뒤처져 있던 만큼
    c.position.set(go(lerp(q.cam.x, DOOR.x, w), ex, 0) + sx, lerp(cy, ey, v ** 1.4), go(BZ - cd, ez, 2) + sz); c.lookAt(go(lerp(q.at.x, DOOR.x, w), lx, 0) + sx, go(lerp(q.at.y, .9, w), ly, 1), go(lerp(q.at.z, z - .6, w), lz, 2) + sz); c.fov = lerp(lerp(FOV, 58, w), GATE.fov, v); c.updateProjectionMatrix(); this.cover = !q.plain && cd > -.3;   // 카메라가 문틀에 닿으면 방은 더 안 보여요
    for (const it of this.items) if (!FLAT.has(it.d.id)) { const [a, b] = this.half(it); it.m.visible = !(Math.abs(it.d.x - DOOR.x) < a + .5 && c.position.z < it.d.z + b + 1.3); }   // 카메라 길을 막는 가구는 잠깐 숨겨요
    if (this.guest) this.guest.root.visible = !(Math.abs(this.guest.root.position.x - DOOR.x) < .9 && c.position.z < this.guest.root.position.z + 1.6);
    if (q.in) { if (q.t >= BACK) this.settle(); return; }
    if (q.plain && !q.fade && q.t >= .5) this.skipTrip(); if (!q.done && (q.fade ? q.t >= q.fade : q.t >= END)) { q.done = 1; if (!q.plain) this.land.led = true; this.tell('door'); }
  }
  /* 창문과 열린 문 너머의 광장을 방 카메라와 같은 자리에서 함께 움직여요. 화면에 보이는 창문 · 문 칸만 그려요 */
  peek(dt, t) {
    const q = this.trip; if (q && q.done) return; const H = this.land, ok = !!H && H.state === 'ok', open = !!q || this.doorA > .01, out = ok && !(q && q.plain);
    this.fade = ok ? Math.min(1, this.fade + dt * 2.2) : 0; this.mask(this.sky, ok ? 1 - this.fade : 1); this.mask(this.lit, out ? 0 : 1); this.veils[WINS.length].visible = open; if (!q) this.cover = false;
    const all = this.cover || this.warm > 0, box = ok ? all ? null : this.sight(open && out) : 0; this.under = box === 0 ? null : H; this.pane = box || null; this.scene.background = this.under ? null : this.bg; if (!this.under) return; if (this.warm > 0) this.warm--;
    H.shot(dt, t, this.camera, this.actor, { x: DOOR.x, z: BZ, w: eng.w, h: eng.h, cut: !this.cover, pane: this.pane, k: q ? this.v : 0, door: this.doorA, trip: !!q });
  }
  /* 막의 진하기. 0이면 색 없이 깊이만 남겨요 */
  mask(m, a) { const on = a > 0, mix = on && a < 1; m.opacity = a; if (m.colorWrite !== on || m.transparent !== mix) { m.colorWrite = on; m.transparent = mix; m.needsUpdate = true; } }
  /* 창문 · 문 구멍이 화면에서 차지하는 칸 [왼쪽, 위, 너비, 높이]. 다 화면 밖이면 0, 너무 가까우면 화면 전체(null) */
  sight(door) {
    const c = this.camera, pr = eng.r ? eng.r.getPixelRatio() : 1, up = (v, f) => f(v * pr) / pr; c.updateMatrixWorld(); if (c.position.z - BZ < .6) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    HOLES.forEach((h, i) => { if (i === WINS.length && !door) return; let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const x of [h.x - h.w, h.x + h.w]) for (const y of [h.y0, h.y1]) { const p = toScreen(PV.set(x, y, BZ), c); a = Math.min(a, p.x); b = Math.max(b, p.x); e = Math.min(e, p.y); f = Math.max(f, p.y); } if (b < 0 || a > eng.w || f < 0 || e > eng.h) return; x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, e); y1 = Math.max(y1, f); });
    x0 = Math.max(0, up(x0 - 2, Math.floor)); y0 = Math.max(0, up(y0 - 2, Math.floor)); x1 = Math.min(eng.w, up(x1 + 2, Math.ceil)); y1 = Math.min(eng.h, up(y1 + 2, Math.ceil)); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : 0;
  }
  /* 문 · 달력 · 전화기 가운데 동물이 가장 가까이 간 것 하나만. 서로 붙어 있어서 한꺼번에 뜨지 않게 해요.
     경계에서 깜빡이지 않게, 이미 뜬 것은 조금 멀어져도(2.2) 남아 있고 다른 것이 .3 넘게 더 가까워져야 바뀌어요 */
  near(id) {
    const p = this.actor.root.position; let best = null, least = 9;
    for (const n of ['door', 'calendar', 'phone']) {
      const it = n !== 'door' && this.items.find(i => i.d.id === n); if (n !== 'door' && !it) continue; const [x, z] = !it ? [DOOR.x, BZ + STAND] : n === 'calendar' ? [it.d.x, BZ + .72] : this.at(it, 0, .66), d = Math.hypot(x - p.x, z - p.z), on = this.by === n, k = on ? d - .3 : d;
      if (d < (on ? 2.2 : 1.7) && k < least) { least = k; best = n; }
    }
    this.by = best; return best === id;
  }
  /* 말풍선이 뜰 화면 자리. 멀리 있으면 없어요 */
  spot(id) { if (!this.o || this.trip || this.o.friend || !this.near(id)) return null; if (id === 'door') return toScreen(new T.Vector3(DOOR.x, DOOR.h + .34, BZ + .1), this.camera); const it = this.items.find(i => i.d.id === id); return it ? toScreen(id === 'calendar' ? new T.Vector3(it.d.x, WALL_Y.calendar + 1.02, BZ + .1) : new T.Vector3(it.d.x, 1.16, it.d.z), this.camera) : null; }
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
    if (this.party) { for (let i = 1; i < this.party.length; i++) this.party[i] && this.party[i].update(dt); } else if (this.trip) this.travel(dt); else if (!this.edit) this.live(dt); else this.actor.play('idle'); this.actor.update(dt); if (this.guest) this.guest.update(dt); this.burst.update(dt);
    if (this.ringT > 0) { this.ringT -= dt * 1.6; this.ring.material.opacity = Math.max(0, this.ringT); this.ring.scale.setScalar(1 + (1 - this.ringT) * .9); } else this.ring.material.opacity = 0;
    if (this.drops.visible) { const rain = this.weather === 'rain'; this.dp.forEach((q, i) => { const [x0, x1, y0, y1] = this.wbox[i % this.wbox.length]; q[1] -= dt * (rain ? 1.9 : .28) * q[2]; if (q[1] < 0) { q[1] = 1; q[0] = Math.random(); } this.o3.position.set(x0 + (x1 - x0) * q[0] + (rain ? 0 : Math.sin(t + i) * .03), y0 + (y1 - y0) * q[1], BZ - .1); this.o3.scale.set(rain ? .009 : .034, rain ? .13 : .034, 1); this.o3.updateMatrix(); this.drops.setMatrixAt(i, this.o3.matrix); }); this.drops.instanceMatrix.needsUpdate = true; }
    if (this.doorT && !this.trip && !(this.ai && this.ai.door) && this.actor.root.position.z > BZ + 1.5) this.doorT = 0;
    if (this.door) { this.doorA = damp(this.doorA, this.doorT, 8, dt); this.door.rotation.y = -this.doorA * 1.3; }
    if (this.trip) { this.peek(dt, t); return; }
    /* 카메라: 동물을 가운데에 두고 따라가요. 벽 밖이 보이지 않게 옆으로는 방 안에서만 움직여요 */
    const c = this.camera, e = this.ed = damp(this.ed || 0, this.edit ? 1 : 0, 5, dt), n = this.nr = damp(this.nr || 0, this.care && !this.edit ? 1 : 0, 5, dt), pm = this.party ? 1 : 0, ar = pm ? PC : this.actor.root.position;
    this.cz = damp(this.cz, this.edit ? CAM_Z + .5 : CAM_Z + (clamp(ar.z, AREA.z0, AREA.z1 + .5) - .4) * .45 - (this.ai && this.ai.door ? 2.4 : 0), 3, dt); const cz = this.cz - e * .2 - n * 1.6;
    this.lim = Math.max(0, W - (cz - BZ) * TAN * c.aspect * .66);
    if (this.edit && this.grab && this.pt) { const u = this.pt.x / this.pt.w; if (u < .12 || u > .88) { this.panX = clamp(this.panX + (u < .5 ? -1 : 1) * dt * 2.6, -this.lim, this.lim); this.drag(); } }
    if (!this.pt && (this.lookT -= dt) <= 0) this.look = damp(this.look, 0, 3.5, dt);
    const tx = this.edit ? clamp(this.panX, -this.lim, this.lim) : clamp(clamp(ar.x, -this.lim, this.lim) + this.look, -this.lim, this.lim); this.cx = damp(this.cx, tx, this.edit || this.pt ? 12 : 3.4, dt);
    c.position.set(this.cx, 3.55 + e * 2.3 + Math.sin(t * .4) * .03, cz); c.lookAt(this.cx, 1.12 - e * 1.75 - n * (1.8 + Math.max(0, ar.z) * .35) - pm * 2, cz - 10.05 + e * 1.1);   // 대기방에서는 아래 채팅 칸에 가리지 않게 조금 내려다봐요
    this.peek(dt, t);
  }
}
