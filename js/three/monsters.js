/* 악몽 몬스터 (트윈핏 앱의 몬스터 이름·설정을 그대로 써요): 뒹굴 슬라임 · 늦잠 베개 · 웅덩이 개구리 · 야식 유령 · 이불 대왕(보스) · 악몽 고래(협동 보스) */
import { T, G, Kit, VCS, blobShadow } from './core.js';
import { DARK } from './actors.js';
import { worldReady, geo } from './world.js';

const eyes = (k, w, y, z, s = 1) => {
  for (const e of [-1, 1]) k.add(G.sph(14, 10), 0xffffff, { p: [e * w, y, z], s: [.11 * s, .12 * s, .05 * s], top: 0xffffff }).add(G.sph(10, 8), DARK, { p: [e * w * .92, y - .01 * s, z + .04 * s], s: [.045 * s, .055 * s, .025 * s] }).add(G.cap(.02, .14, 6), DARK, { p: [e * w, y + .11 * s, z + .04 * s], r: [0, 0, Math.PI / 2 + e * .38], s });
};
const dot = (k, c, x, y, z, s, top) => k.add(G.sph(12, 8), c, { p: [x, y, z], s, top: top ?? null });
const MON = {
  slime(k) { k.add(G.sph(26, 18), 0x7a4fd0, { p: [0, .36, 0], s: [.55, .4, .5], top: 0xb79bff }).add(G.sph(20, 12), 0x6b43bd, { p: [0, .06, 0], s: [.66, .08, .6] }); dot(k, 0xffffff, -.2, .64, .2, [.09, .05, .05], 0xffffff); eyes(k, .17, .42, .46); k.add(G.cap(.016, .1, 6), DARK, { p: [0, .25, .5], r: [0, 0, Math.PI / 2] }); },
  pillow(k) { k.add(G.rbox(1.05, .8, .36, .16, 4), 0x8fb4ea, { p: [0, .5, 0], r: [-.08, 0, 0], top: 0xe6f0ff }); for (const [x, y] of [[-.52, .88], [.52, .88], [-.52, .12], [.52, .12]]) dot(k, 0xffd98a, x, y, 0, .08); eyes(k, .2, .56, .2, 1.1); dot(k, DARK, 0, .32, .19, [.08, .05, .03]); },
  frog(k) { k.add(G.sph(22, 16), 0x2f9b62, { p: [0, .32, 0], s: [.46, .34, .42], top: 0x8fe08a }).add(G.sph(18, 12), 0xeaf7c8, { p: [0, .24, .12], s: [.34, .24, .34] }); for (const s of [-1, 1]) { dot(k, 0x43b06f, s * .24, .64, .1, .15); dot(k, 0x2f9b62, s * .42, .12, .12, [.16, .12, .24]); } eyes(k, .24, .66, .2, .85); k.add(G.cap(.016, .34, 6), DARK, { p: [0, .36, .42], r: [0, 0, Math.PI / 2] }); },
  snack(k) { k.add(G.sph(22, 16), 0xcfc2f7, { p: [0, .62, 0], s: [.42, .46, .38], top: 0xffffff }); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; dot(k, 0xc4b6f2, Math.cos(t) * .28, .22, Math.sin(t) * .24, [.13, .17, .13]); } eyes(k, .15, .7, .35); dot(k, 0x5a2b4a, 0, .5, .36, [.09, .11, .04]); dot(k, 0xff7c94, 0, .46, .38, [.055, .045, .03]); },
  blanketKing(k) {
    k.add(new T.LatheGeometry([[0, 1.75], [.35, 1.72], [.62, 1.5], [.78, 1.1], [.92, .6], [1.16, .22], [1.3, .02]].map(q => new T.Vector2(q[0], q[1])).reverse(), 30), 0x4b5fc4, { top: 0x9db2ff });
    for (let i = 0; i < 16; i++) { const t = i / 16 * 6.283, c = [0xffd166, 0xff8fab, 0x7fe0c3, 0xfff1d6][i % 4], y = .5 + (i % 3) * .28, r = .97 - (y - .5) * .3; k.add(G.rbox(.3, .28, .05, .04), c, { p: [Math.sin(t) * r, y, Math.cos(t) * r], r: [-.22, t, 0] }); }
    for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; dot(k, 0xfff1d6, Math.sin(t) * 1.22, .08, Math.cos(t) * 1.22, .17); }
    k.add(G.sph(20, 14), 0xffe9d2, { p: [0, 1.22, .42], s: [.46, .34, .26] }); eyes(k, .2, 1.28, .66, 1.25); dot(k, 0x5a2b4a, 0, 1.06, .67, [.1, .06, .04]);
    k.add(G.cyl(.36, .4, .2, 20), 0xffb92e, { p: [0, 1.78, .02], top: 0xffe07a }); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; k.add(G.cone(6), 0xffc93d, { p: [Math.sin(t) * .34, 1.96, Math.cos(t) * .34], s: [.1, .24, .06] }); dot(k, 0xff5d73, Math.sin(t) * .39, 1.79, Math.cos(t) * .39, .05); }
  },
  whale(k) {
    k.add(G.sph(30, 20), 0x2f3f8f, { p: [0, 1.1, -.1], s: [1.25, .95, 1.5], top: 0x7f8df0 }).add(G.sph(26, 16), 0xb9c6f2, { p: [0, .82, .12], s: [1.06, .72, 1.34], top: 0xe8edff });
    for (let i = -4; i < 5; i++) k.add(G.cap(.018, .5, 5), 0x93a2e0, { p: [i * .16, .45 + Math.abs(i) * .035, 1.28 - Math.abs(i) * .05], r: [.9, 0, 0] });
    eyes(k, .62, 1.2, 1.08, 1.5); k.add(G.cap(.03, 1.0, 6), DARK, { p: [0, .86, 1.4], r: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) k.add(G.sph(16, 10), 0x4252b0, { p: [s * 1.3, .72, .2], r: [.2, 0, s * -.6], s: [.5, .1, .26] }).add(G.sph(16, 10), 0x5a6bd0, { p: [s * .42, 2.0, -1.75], r: [.3, s * -.5, s * .35], s: [.48, .1, .26] });
    k.add(G.cyl(.1, .3, 1.1, 10), 0x3a4aa4, { p: [0, 1.6, -1.5], r: [-.7, 0, 0] });
    for (let i = 0; i < 7; i++) k.add(G.ico(0), [0xffe07a, 0x9be8ff, 0xffa6cf][i % 3], { p: [Math.sin(i * 2.1) * .7, 1.98 + Math.cos(i) * .05, -.1 + Math.cos(i * 1.7) * .5], s: .07, flat: true });
  },
};
const arm = k => k.add(G.rbox(.62, .42, .34, .15, 4), 0xd9d4f2, { p: [0, -.1, .1], top: 0xffffff }).add(G.sph(12, 8), 0x6e83e0, { p: [0, .12, -.06], s: [.2, .22, .18] });
const bank = {};
/* 새 세계 모델(world.glb 의 m_이름)을 쓰고, 아직 못 받았으면 아래의 예전 모양으로 대신 그려요 */
const geoOf = kind => (worldReady() && geo('m_' + kind)) || bank[kind] || (bank[kind] = (() => { const k = new Kit(); (kind === 'arm' ? arm : MON[kind])(k); return k.geo(); })());
export class Monster {
  constructor(kind, scale = 1) {
    this.kind = kind; this.root = new T.Group(); this.in = new T.Group(); this.root.add(this.in); this.t = Math.random() * 5; this.hitT = 0; this.atkT = 0; this.dead = 0; this.scale = scale; this.root.scale.setScalar(scale);
    this.mat = VCS.clone(); const m = new T.Mesh(geoOf(kind), this.mat); m.castShadow = true; this.in.add(m);
    if (kind === 'blanketKing') this.arms = [-1, 1].map(s => { const j = new T.Group(), q = new T.Mesh(geoOf('arm'), this.mat); q.castShadow = true; j.position.set(s * 1.12, .98, .2); j.add(q); this.in.add(j); return j; });
    this.big = kind === 'blanketKing' || kind === 'whale';
    this.root.add(blobShadow(this.big ? 3.6 : 1.5, .4));
  }
  hit() { this.hitT = .35; }
  attack() { this.atkT = .8; }
  die() { this.dead = .001; }
  update(dt) {
    this.t += dt; const t = this.t, I = this.in, sq = Math.sin(t * (this.big ? 2 : 3.4));
    this.hitT = Math.max(0, this.hitT - dt); this.atkT = Math.max(0, this.atkT - dt);
    const h = this.hitT / .35, a = this.atkT ? Math.sin((1 - this.atkT / .8) * Math.PI) : 0;
    I.scale.set(1 + sq * .03 + h * .16, 1 - sq * .035 - h * .2, 1 + sq * .03 + h * .1);
    I.position.z = -h * .35 + a * 1.1; I.position.y = (this.kind === 'whale' ? .5 + Math.sin(t * 1.4) * .14 : 0) + a * .25;
    I.rotation.z = Math.sin(t * 1.7) * .035 + Math.sin(h * 20) * .06; I.rotation.x = a * .28;
    this.mat.emissive.setRGB(h * .55, h * .18, h * .18);
    if (this.arms) this.arms.forEach((j, i) => { j.rotation.x = -.3 + Math.sin(t * 2 + i * 2) * .18 - a * 1.6; j.position.y = .98 + Math.sin(t * 2 + i) * .05 + a * .5; });
    if (this.dead) { this.dead += dt; const k = Math.max(0, 1 - this.dead * 1.7); this.root.scale.setScalar(Math.max(.0001, this.scale * k)); I.rotation.y += dt * 12; I.position.y = (1 - k) * 1.2; }
  }
  dispose() { this.root.removeFromParent(); this.mat.dispose(); }
}
