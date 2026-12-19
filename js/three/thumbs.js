/* 3D 썸네일: 동물·동작·가구·몬스터를 작은 그림으로 찍어 화면 곳곳에 써요 (그림 파일 없이 실행할 때 만들어요) */
import { T, eng, VCS, clay, G, mesh } from './core.js';
import { makeActor } from './actors.js';
import { Monster } from './monsters.js';
import { itemGeo, itemsReady } from './furniture.js';
import { MOVE, ITEM, THEME, FOOD } from '../data.js';

let r, scene, cam, slot; const cache = new Map(), queue = []; let busy = false;
function init() {
  if (r || !eng.ok) return !!r;
  const c = document.createElement('canvas'); c.width = c.height = 200;
  try { r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (e) { return false; }
  r.setSize(200, 200, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.08;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, .1, 50); slot = new T.Group(); scene.add(slot, new T.HemisphereLight(0xffffff, 0xd8b89a, 1.9)); const d = new T.DirectionalLight(0xfff2dc, 2.4); d.position.set(2.5, 4, 4); scene.add(d); const b = new T.DirectionalLight(0xcfe0ff, .9); b.position.set(-3, 2, -3); scene.add(b); return true;
}
/* 카메라 높이가 1 넘는 물건은 크기에 맞춰 물러나요 */
function aim(box, yaw = .5, pitch = .28, fill = 1.12) { const s = new T.Vector3(), c = new T.Vector3(); box.getSize(s); box.getCenter(c); const rad = Math.max(s.x * .62 + s.z * .25, s.y * .56, s.z * .5) * fill, dist = rad / Math.tan(13 * Math.PI / 180); cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(c); }
const POSE_P = { squat: .5, punch: .25, jump: .5, lunge: .25, jack: .5, knee: .25, hook: .25, press: .5, sideLunge: .25, run: .3, twist: .25, raise: .5, calf: .5, clap: .2, bend: .25, butt: .25, circle: .3, burpee: .46, plank: .3, upper: .25, kick: .25, pushup: .5, tuck: .5, climber: .25, hinge: .5, balance: .25, sideKick: .25, skate: .25, front: .5, row: .5, swim: .3, situp: .5, bridge: .5, superman: .5, crawl: .25, guard: .2, walk: .25, cheer: .25, stretch: .25 };
const SIDE = new Set(['squat', 'lunge', 'plank', 'pushup', 'climber', 'hinge', 'balance', 'situp', 'bridge', 'superman', 'crawl', 'row', 'kick', 'knee', 'butt', 'run', 'swim', 'burpee', 'walk', 'tuck']);
function shoot(key) {
  const [kind, a, b] = key.split(':'); let obj = null, actor = null;
  if (kind === 'a' || kind === 'b' || kind === 'm') {
    actor = makeActor(kind === 'm' ? 'cat' : a, kind === 'm' ? 'basic' : b || 'basic', 0); obj = actor.root; actor.shadow.visible = false; slot.add(obj); scene.updateMatrixWorld(true);
    if (kind === 'm') { const ar = MOVE[a].arch; actor.freeze(ar, POSE_P[ar] ?? .3); actor.tilt.position.y *= .3; obj.rotation.y = SIDE.has(ar) ? .95 : .12; aim(new T.Box3(new T.Vector3(-.62, -.02, -.62), new T.Vector3(.62, 1.22, .62)), 0, .16, .6); if (['plank', 'pushup', 'climber', 'situp', 'bridge', 'superman', 'crawl'].includes(ar)) { cam.position.y -= .3; cam.position.x += .28; } if (['jump', 'tuck', 'jack', 'burpee'].includes(ar)) cam.position.y += .1, cam.lookAt(0, .68, 0); }
    else { actor.freeze('idle', 0); if (kind === 'a') { cam.position.set(.42, .98, 2.95); cam.lookAt(0, .74, 0); } else aim(new T.Box3(new T.Vector3(-.36, 0, -.3), new T.Vector3(.36, 1.14, .3)), .32, .12, .98); }
  } else if (kind === 'i') { obj = new T.Mesh(itemGeo(a), VCS); slot.add(obj); aim(new T.Box3().setFromObject(obj), .55, .32); }
  else if (kind === 'x') { const m = new Monster(a, 1); obj = m.root; m.root.children[1].visible = false; slot.add(obj); m.update(.01); aim(new T.Box3().setFromObject(m.in), .3, .12); m.dispose2 = () => m.dispose(); }
  else if (kind === 'f') { obj = new T.Group(); const c = FOOD[a].color; if (a === 'kibble' || itemsReady()) obj.add(new T.Mesh(itemGeo(a === 'kibble' ? 'bowl' : 'fd_' + a), VCS)); else if (a === 'snack') obj.add(mesh(G.rbox(.16, .5, .07, .03), clay(c), { p: [0, .27, 0], r: [0, 0, -.35] }), mesh(G.rbox(.162, .12, .072, .02), clay(0xfff2dd), { p: [.07, .46, 0], r: [0, 0, -.35] })); else if (a === 'salmon') { obj.add(mesh(G.cyl(.34, .28, .05, 28), clay(0xffffff), { p: [0, .03, 0] })); for (let i = 0; i < 4; i++) obj.add(mesh(G.rbox(.1, .1, .3, .04), clay(i % 2 ? 0xffa27a : c), { p: [-.15 + i * .1, .1, 0], r: [0, .2, 0] })); } else { obj.add(mesh(G.cyl(.28, .3, .1, 24), clay(c), { p: [0, .06, 0] })); for (let i = 0; i < 6; i++) obj.add(mesh(G.sph(8, 6), clay(0x6b3f24), { p: [Math.cos(i * 1.1) * .16, .12, Math.sin(i * 1.1) * .16], s: .035 })); } slot.add(obj); aim(new T.Box3().setFromObject(obj), .4, .55); }
  else if (kind === 't') { const th = THEME[a]; obj = new T.Group(); obj.add(mesh(G.rbox(1.3, .08, 1.1, .02), clay(th.floor)), mesh(G.rbox(1.3, 1.1, .08, .02), clay(th.wall), { p: [0, .55, -.52] }), mesh(G.rbox(.08, 1.1, 1.1, .02), clay(th.wall), { p: [-.63, .55, 0] }), mesh(G.rbox(1.28, .34, .05, .01), clay(th.wall2), { p: [0, .2, -.47] }), mesh(G.rbox(.05, .34, 1.06, .01), clay(th.wall2), { p: [-.58, .2, 0] }), mesh(G.rbox(.52, .44, .04, .01), clay(th.trim), { p: [.16, .68, -.47] }), mesh(G.rbox(.44, .36, .04, .01), clay({ forest: 0x9ed8a8, city: 0xa9d6ec, beach: 0x4fc3e8, night: 0x3c3f86 }[th.out], { emissive: 0x333333 }), { p: [.16, .68, -.455] })); slot.add(obj); aim(new T.Box3().setFromObject(obj), .5, .42, .98); }
  r.render(scene, cam); const url = r.domElement.toDataURL('image/webp', .9);
  if (actor) actor.dispose(); else if (obj) obj.removeFromParent();
  return url;
}
function work() { const t = performance.now(); while (queue.length && performance.now() - t < 14) { const { key, imgs } = queue.shift(); if (!cache.has(key)) { try { cache.set(key, shoot(key)); } catch (e) { console.warn('썸네일', key, e); cache.set(key, ''); } } imgs.forEach(i => { i.src = cache.get(key); i.classList.add('ok'); }); } if (queue.length) requestAnimationFrame(work); else busy = false; }
/* 화면에 있는 <img data-th="종류:이름"> 을 채워요 */
export function fillThumbs(root) {
  if (!init()) return; const want = new Map(); root.querySelectorAll('img[data-th]:not(.ok)').forEach(i => { const k = i.dataset.th; if (cache.has(k)) { i.src = cache.get(k); i.classList.add('ok'); } else { if (!want.has(k)) want.set(k, []); want.get(k).push(i); } });
  want.forEach((imgs, key) => { const q = queue.find(x => x.key === key); if (q) q.imgs.push(...imgs); else queue.push({ key, imgs }); }); if (queue.length && !busy) { busy = true; requestAnimationFrame(work); }
}
/* 모델이 바뀐 동물의 그림은 다시 찍게 지워요 */
export function forgetThumbs(test) { for (const k of [...cache.keys()]) if (test(k)) cache.delete(k); }
/* kind: a 얼굴 · b 전신 · m 동작 · i 가구 · x 몬스터 · f 먹이 · t 테마 */
export const th = (kind, id, cls = '', alt = '') => `<img class="th ${cls}" data-th="${kind}:${id}" alt="${alt}" draggable="false" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`;
