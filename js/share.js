/* 결과 자랑 카드: 결과 화면의 3D 캐릭터와 기록을 그림 한 장(1080 × 1350)으로 만들어요. 기기 안에서만 만들고 서버로 보내지 않아요 */
import { $, modal, toast } from './ui.js';
import { S, dkey, dayLabel } from './state.js';
import { T, eng } from './three/core.js';
const W = 1080, H = 1350, PW = 960, PH = 740;
/* 3D 그림은 그린 직후에만 옮길 수 있어서, 카드용 카메라로 그리고 바로 복사해요 */
function snap() {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; if (!eng.r || !eng.cur) return c;
  const r = eng.r, pr = r.getPixelRatio(); let w = eng.w, h = w * PH / PW; if (h > eng.h) { h = eng.h; w = h * PW / PH; }
  const cam = new T.PerspectiveCamera(30, PW / PH, .1, 200); cam.position.set(.35, .95, 4.3); cam.lookAt(0, .6, 0);
  r.setViewport(0, 0, w, h); r.render(eng.cur.scene, cam); c.getContext('2d').drawImage(r.domElement, 0, (eng.h - h) * pr, w * pr, h * pr, 0, 0, PW, PH); r.setViewport(0, 0, eng.w, eng.h);
  return c;
}
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
function fit(x, t, font, size, max) { do { x.font = font.replace('$', size); size -= 2; } while (x.measureText(t).width > max && size > 20); }
function star(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .48 : r; x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.closePath(); x.fill(); }
/* o: {title 종목, head 한마디, value 기록, unit 단위, star 별(없으면 null), best 최고 기록인지, chips 아래 칸} */
export async function shareCard(o) {
  const pic = snap(), all = [o.title, o.head, o.value, o.unit, S.name, ...o.chips, '최고 기록 트윈핏 0123456789월일.,:()'].join('');
  const fonts = document.fonts && document.fonts.load ? Promise.all(['40px Jua', '700 40px "Pretendard Variable"'].map(f => document.fonts.load(f, all))).catch(() => {}) : 0;
  const [logo] = await Promise.all([load('assets/logo.webp'), Promise.race([fonts, new Promise(r => setTimeout(r, 1500))])]);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), J = '$px Jua, sans-serif', B = '700 $px "Pretendard Variable", sans-serif';
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFB25E'); g.addColorStop(1, '#F2703A'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FFF8EF'; round(x, 30, 30, W - 60, H - 60, 64); x.fill();
  x.save(); round(x, 60, 60, PW, PH, 46); x.clip(); x.drawImage(pic, 60, 60); x.restore();
  if (logo) { const h = 74, w = logo.width / logo.height * h; x.fillStyle = 'rgba(255,255,255,.88)'; round(x, 84, 84, w + 36, h + 20, 30); x.fill(); x.drawImage(logo, 102, 94, w, h); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillStyle = '#7A6656'; fit(x, o.title, B, 34, 900); x.fillText(o.title, W / 2, 866);
  x.fillStyle = '#3A2A22'; fit(x, o.head, J, 62, 900); x.fillText(o.head, W / 2, 938);
  let y = 1074; if (o.star != null) for (let i = 0; i < 3; i++) star(x, W / 2 + (i - 1) * 92, 992, 40, i < o.star ? '#FFB81F' : '#E8DACA');
  if (o.star != null) y = 1144;
  x.fillStyle = '#D9541E'; const val = o.value + o.unit; fit(x, val, J, o.star != null ? 96 : 130, 900); x.fillText(val, W / 2, y);
  if (o.best) { x.fillStyle = '#D9541E'; round(x, W - 330, 700, 230, 66, 33); x.fill(); x.fillStyle = '#fff'; x.font = J.replace('$', 36); x.fillText('최고 기록', W - 215, 746); }
  const n = o.chips.length, cw = (PW - (n - 1) * 18) / n; o.chips.forEach((t, i) => { const a = 60 + i * (cw + 18); x.fillStyle = '#FFE6CC'; round(x, a, 1170, cw, 70, 26); x.fill(); x.fillStyle = '#7A3A12'; fit(x, t, J, 32, cw - 30); x.fillText(t, a + cw / 2, 1216); });
  x.fillStyle = '#7A6656'; const foot = `${S.name} · ${dayLabel(dkey())}`; fit(x, foot, B, 30, 900); x.fillText(foot, W / 2, 1290);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) { toast('카드를 만들지 못했어요'); return; } if (!$('#view').classList.contains('res')) return;   // 그사이 다른 화면으로 갔으면 띄우지 않아요
  const name = `twinfit-${dkey()}.png`, file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null, can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })), url = URL.createObjectURL(blob);
  const keep = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); toast('자랑 카드를 저장했어요'); return false; };
  modal({ title: '자랑 카드', body: `<img class="sh-card" src="${c.toDataURL('image/jpeg', .85)}" alt="${o.title.replace(/"/g, '')} 결과 자랑 카드">`, onClose: () => setTimeout(() => URL.revokeObjectURL(url), 4000), btns: [{ t: '닫기', c: 'white' }, { t: '저장', c: can ? 'white' : '', f: keep }, ...(can ? [{ t: '공유', f: () => { navigator.share({ files: [file], title: '트윈핏' }).catch(() => {}); return false; } }] : [])] });
}
