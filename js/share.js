/* 결과 자랑 카드: 결과 화면의 3D 캐릭터와 기록을 그림 한 장(1080 × 1350)으로 만들어요. 기기 안에서만 만들고 서버로 보내지 않아요 */
import { sfx } from './audio.js';
import { $, cur_, modal, toast } from './ui.js';
import { scenes, me } from './scenes.js';
import { STAGES, TITLES } from './data.js';
import { S, dkey, dayLabel } from './state.js';
import { T, eng } from './three/core.js';
const W = 1080, H = 1350, PW = 960, PH = 740;
/* 3D 그림은 그린 직후에만 옮길 수 있어서, 카드용 카메라로 그리고 바로 복사해요 */
function snap(scene = eng.cur && eng.cur.scene) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; if (!eng.r || !scene) return c;
  const r = eng.r, pr = r.getPixelRatio(); let w = eng.w, h = w * PH / PW; if (h > eng.h) { h = eng.h; w = h * PW / PH; }
  const cam = new T.PerspectiveCamera(30, PW / PH, .1, 200); cam.position.set(.35, .95, 4.3); cam.lookAt(0, .6, 0);
  r.setViewport(0, 0, w, h); r.render(scene, cam); c.getContext('2d').drawImage(r.domElement, 0, (eng.h - h) * pr, w * pr, h * pr, 0, 0, PW, PH); r.setViewport(0, 0, eng.w, eng.h);
  return c;
}
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
function fit(x, t, font, size, max) { do { x.font = font.replace('$', size); size -= 2; } while (x.measureText(t).width > max && size > 20); }
function star(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .48 : r; x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.closePath(); x.fill(); }
const J = '$px Jua, sans-serif', B = '700 $px "Pretendard Variable", sans-serif';
/* 카드 바탕: 테두리 · 3D 그림 · 로고. all = 카드에 쓸 글자(글꼴을 미리 받아요) */
async function frame(pic, all) {
  const fonts = document.fonts && document.fonts.load ? Promise.all(['40px Jua', '700 40px "Pretendard Variable"'].map(f => document.fonts.load(f, all))).catch(() => {}) : 0;
  const [logo] = await Promise.all([load('assets/logo.webp'), Promise.race([fonts, new Promise(r => setTimeout(r, 1500))])]);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFB25E'); g.addColorStop(1, '#F2703A'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FFF8EF'; round(x, 30, 30, W - 60, H - 60, 64); x.fill();
  x.save(); round(x, 60, 60, PW, PH, 46); x.clip(); x.drawImage(pic, 60, 60); x.restore();
  if (logo) { const h = 74, w = logo.width / logo.height * h; x.fillStyle = 'rgba(255,255,255,.88)'; round(x, 84, 84, w + 36, h + 20, 30); x.fill(); x.drawImage(logo, 102, 94, w, h); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  return { c, x };
}
/* 아래쪽 이름 · 날짜를 쓰고, 저장 · 공유 창을 열어요. still = 아직 같은 화면인지 */
async function finishCard({ c, x }, { title, alt, file: file0, still }) {
  x.fillStyle = '#7A6656'; const foot = `${S.name} · ${dayLabel(dkey())}`; fit(x, foot, B, 30, 900); x.fillText(foot, W / 2, 1290);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) { toast('카드를 만들지 못했어요'); return; } if (!still()) return; sfx('shutter');   // 그사이 다른 화면으로 갔으면 띄우지 않아요
  const name = `${file0}-${dkey()}.png`, file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null, can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })), url = URL.createObjectURL(blob);
  const keep = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); toast(`${title}를 저장했어요`); return false; };
  modal({ title, body: `<img class="sh-card" src="${c.toDataURL('image/jpeg', .85)}" alt="${alt.replace(/"/g, '')}">`, onClose: () => setTimeout(() => URL.revokeObjectURL(url), 4000), btns: [{ t: '닫기', c: 'white' }, { t: '저장', c: can ? 'white' : '', f: keep }, ...(can ? [{ t: '공유', f: () => { navigator.share({ files: [file], title: '트윈핏' }).catch(() => {}); return false; } }] : [])] });
}
/* o: {title 종목, head 한마디, value 기록, unit 단위, star 별(없으면 null), best 최고 기록인지, chips 아래 칸} */
export async function shareCard(o) {
  const { c, x } = await frame(snap(), [o.title, o.head, o.value, o.unit, S.name, ...o.chips, '최고 기록 트윈핏 0123456789월일.,:()'].join(''));
  x.fillStyle = '#7A6656'; fit(x, o.title, B, 34, 900); x.fillText(o.title, W / 2, 866);
  x.fillStyle = '#3A2A22'; fit(x, o.head, J, 62, 900); x.fillText(o.head, W / 2, 938);
  let y = 1074; if (o.star != null) for (let i = 0; i < 3; i++) star(x, W / 2 + (i - 1) * 92, 992, 40, i < o.star ? '#FFB81F' : '#E8DACA');
  if (o.star != null) y = 1144;
  x.fillStyle = '#D9541E'; const val = o.value + o.unit; fit(x, val, J, o.star != null ? 96 : 130, 900); x.fillText(val, W / 2, y);
  if (o.best) { x.fillStyle = '#D9541E'; round(x, W - 330, 700, 230, 66, 33); x.fill(); x.fillStyle = '#fff'; x.font = J.replace('$', 36); x.fillText('최고 기록', W - 215, 746); }
  const n = o.chips.length, cw = (PW - (n - 1) * 18) / n; o.chips.forEach((t, i) => { const a = 60 + i * (cw + 18); x.fillStyle = '#FFE6CC'; round(x, a, 1170, cw, 70, 26); x.fill(); x.fillStyle = '#7A3A12'; fit(x, t, J, 32, cw - 30); x.fillText(t, a + cw / 2, 1216); });
  await finishCard({ c, x }, { title: '자랑 카드', alt: `${o.title} 결과 자랑 카드`, file: 'twinfit', still: () => $('#view').classList.contains('res') });
}
/* 내 스펙 카드: 어디까지 깼는지와 최고 기록을 한 장에 모아요 (내 정보에서 받아요) */
export function specOf() {
  const done = STAGES.filter(s => (S.stars[s.id] || 0) > 0).at(-1), star = Object.values(S.stars).reduce((a, b) => a + b, 0), min = S.logs.reduce((a, l) => a + l.min, 0), c = S.challenge;
  return { name: `Lv.${S.lv} ${S.name}`, title: (TITLES.find(t => t.id === S.title) || { name: '' }).name, cells: [['스토리', done ? `${done.id} 클리어` : '도전 전'], ['모은 별', `${star} / ${STAGES.length * 3}`], ['연속 기록', `${S.streak}일`], ['레이싱 최고', c.race == null ? '기록 없음' : `${(+c.race).toFixed(1)}초`], ['한계 돌파 최고', c.limit == null ? '기록 없음' : `${c.limit}회`], ['모두 운동한 시간', min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`]] };
}
export async function specCard() {
  const o = specOf(), sc = scenes.show; sc.enter({ ...me(), pose: 'happy', stage: 'a:forest', bg: 'mint', view: [.42, 7.4], auto: false, ry: .2 }); sc.update(.05, 0); sc.update(.3, .3);
  const { c, x } = await frame(snap(sc.scene), [o.name, o.title, ...o.cells.flat()].join(''));
  x.fillStyle = '#7A6656'; fit(x, o.title, B, 34, 900); x.fillText(o.title, W / 2, 854); x.fillStyle = '#3A2A22'; fit(x, o.name, J, 62, 900); x.fillText(o.name, W / 2, 926);
  const cw = (PW - 36) / 3; o.cells.forEach(([n, v], i) => { const a = 60 + i % 3 * (cw + 18), b = 958 + Math.floor(i / 3) * 142; x.fillStyle = '#FFE6CC'; round(x, a, b, cw, 126, 26); x.fill(); x.fillStyle = '#7A3A12'; fit(x, n, B, 26, cw - 30); x.fillText(n, a + cw / 2, b + 44); x.fillStyle = '#D9541E'; fit(x, v, J, 42, cw - 28); x.fillText(v, a + cw / 2, b + 98); });
  await finishCard({ c, x }, { title: '내 스펙 카드', alt: `${o.name} 스펙 카드`, file: 'twinfit-spec', still: () => cur_.id === 'settings' });
}
