/* 부팅 · 손가락과 키보드 · 목업 안내판 */
import { $, SC, back, clearHist, cur_, draw, go, here, ic, initEvents, modal, on, onGo, run, sheet, closeSheet, sw, tabbar, toast } from './ui.js';
import { S, MOCK, load, save, settlePending, skipRest, startDemo, touch, wipe } from './state.js';
import { eng, initEngine } from './three/core.js';
import { loadCat, loadToys, TOYS } from './three/actors.js';
import { loadWorld } from './three/world.js';
import { loadItems } from './three/furniture.js';
import { forgetThumbs } from './three/thumbs.js';
import { scenes, isNight } from './scenes.js';
import * as hub3 from './three/hub.js';
import { setAmb, unlock } from './audio.js';
import './music.js';
import { hrInfo } from './heart.js';
import { ON } from './features.js';
import { levelUp } from './levelup.js';
import './screens/start.js';
import { inPlay, playKey, playPointer, startStage } from './screens/play.js';
import { roomPointer } from './screens/home.js';
import * as exercise from './screens/exercise.js';
import './screens/record.js';
import './screens/friends.js';
import { showPointer } from './screens/shop.js';
import './screens/settings.js';

/* 아래 홈 버튼: 있던 곳(집 · 광장)으로 가요. 이미 광장이면 집으로 걸어가요 */
on({ 'home-tab': () => { if (!S) return; if (cur_.id === 'hub') { closeSheet(); exercise.hubGo('home'); } else run('tab', here.id); }, tab: v => { if (!S && v !== 'title') return; closeSheet(); if (cur_.id === v) { draw(true); return; } if (['home', 'hub', 'story', 'workout', 'friends', 'gacha'].includes(v)) clearHist(); go(v); }, back: () => back() });

/* ---------- 목업 안내판: PC는 왼쪽, 휴대폰은 '목업' 손잡이 ---------- */
const JUMP = [['home', 'S-01', '홈'], ['hub', 'S-02', '광장'], ['story', 'S-02', '스토리'], ['challenge', 'S-03', '도전'], ['mini', 'S-04', '미니게임'], ['body', 'S-05', '몸 변화'], ['workout', 'S-06', '기록 달력'], ['journal', 'S-07', '회고록'], ['multi', 'S-08', '멀티플레이'], ['friends', 'S-09', '친구 관리'], ['rank', 'S-10', '주간 랭킹'], ['gacha', 'S-11', '뽑기'], ['interior', 'S-12', '교환소'], ['chars', 'S-13', '캐릭터'], ['quest', 'S-14', '퀘스트·출석'], ['settings', 'S-15', '내 정보'], ['result', 'S-16', '운동 결과'], ['signup', 'S-17', '회원가입'], ['play', 'S-18', '운동 중'], ['lobby', 'S-19', '대기방']];
const tools = () => `<h2 class="side-t">화면 바로가기</h2><div class="jump">${JUMP.map(([v, c, n]) => `<button data-a="jump" data-v="${v}" class="${cur_.id === v ? 'on' : ''}"><small>${c}</small>${n}</button>`).join('')}</div>
  <h2 class="side-t">상황 바꿔 보기</h2><div class="list mocks">${[['offline', '인터넷 끊김', '보상을 보관했다가 연결되면 정산'], ['camFail', '카메라 인식 실패', '운동을 시작할 수 없는 화면'], ['quick', '준비 화면 건너뛰기', '안전 안내와 카메라 확인 생략 · 스토리는 1분으로']].map(([k, n, s]) => `<div class="li"><div class="grow"><b>${n}</b><span class="tiny">${s}</span></div>${sw(MOCK[k], 'mk-' + k, n)}</div>`).join('')}<div class="li"><div class="grow"><b>바깥 날씨</b></div><div class="mini-seg">${[['clear', '맑음'], ['rain', '비'], ['snow', '눈']].map(([v, n]) => `<button class="${MOCK.weather === v ? 'on' : ''}" data-a="mk-weather" data-v="${v}">${n}</button>`).join('')}</div></div><div class="li"><div class="grow"><b>낮 · 밤</b></div><div class="mini-seg">${[['day', '낮'], ['night', '밤']].map(([v, n]) => `<button class="${isNight() === (v === 'night') ? 'on' : ''}" data-a="mk-time" data-v="${v}">${n}</button>`).join('')}</div></div>${ON.heart ? `<div class="li"><div class="grow"><b>심박수 흉내</b><span class="tiny">워치 대신 막대로 바꿔요. 달리는 속도가 달라져요</span></div>${sw(MOCK.hr != null, 'mk-hr', '심박수 흉내')}</div>` : ''}${MOCK.hr == null ? '' : `<label class="vol hr-r"><span data-hr-n>${hrInfo(MOCK.hr).name}</span><input type="range" min="70" max="200" value="${MOCK.hr}" data-hr aria-label="심박수"><b class="num">${MOCK.hr}</b></label>`}</div>
  <div class="side-btns"><button class="btn sm white" data-a="mk-demo">체험 데이터로 되돌리기</button><button class="btn sm white" data-a="mk-rest">앱을 끈 지 4시간 지난 것처럼</button><button class="btn sm white" data-a="mk-new">처음부터 시작하기</button></div>`;
function side() { $('#side').innerHTML = `<div class="side-h"><img src="assets/icon-192.png?v=4" alt="" width="58" height="58"><div><h1>트윈핏 3D 목업</h1><p>눌러 보면서 확인하는 프로토타입</p></div></div><h2 class="side-t">키보드</h2><div class="keys"><span><kbd>←</kbd> <kbd>→</kbd></span><span>옆으로 한 걸음</span><span><kbd>↑</kbd></span><span>점프 (보호 켜짐: 무릎 들기)</span><span><kbd>↓</kbd></span><span>스쿼트</span><span><kbd>스페이스</kbd></span><span>펀치 · 달리기 · 동작 한 번</span></div>${tools()}`; }
const redo = () => { side(); const b = $('#sheet .sbody'); if (b && b.querySelector('.jump')) b.innerHTML = tools(); };
const flip = k => () => { MOCK[k] = !MOCK[k]; if (k === 'offline') { if (MOCK.offline) toast('인터넷이 끊긴 상황이에요'); else { const r = S && settlePending(); if (r) { toast(`연결됐어요. 운동 ${r.n}번 보상을 받았어요`); draw(); if (r.lv) levelUp(r.lv); } else toast('다시 연결됐어요'); } } redo(); };
const roomAgain = () => { redo(); if (cur_.id === 'home' || cur_.id === 'visit') go(cur_.id, cur_.p, { replace: true }); else if (cur_.id === 'story' || cur_.id === 'hub') scenes[cur_.id === 'hub' ? 'hub' : 'map'].sky(MOCK.weather, isNight()); };
on({
  'mk-rest': () => { if (!S) return; skipRest(); toast('다음 운동 앞에 준비 운동이 나와요'); },
  'mk-hr': () => { MOCK.hr = MOCK.hr == null ? 130 : null; redo(); },
  'mock-open': () => sheet('목업 메뉴', tools()), 'mk-offline': flip('offline'), 'mk-camFail': flip('camFail'), 'mk-quick': flip('quick'), 'mk-weather': v => { MOCK.weather = v; roomAgain(); }, 'mk-time': v => { MOCK.night = v === 'night'; roomAgain(); },
  'mk-demo': () => { startDemo(); clearHist(); go('home'); toast('체험 데이터로 되돌렸어요'); }, 'mk-new': () => modal({ title: '처음부터 시작할까요?', body: '이 브라우저에 저장한 목업 기록을 지우고 첫 화면으로 가요.', btns: [{ t: '취소', c: 'white' }, { t: '처음부터', f: () => { wipe(); clearHist(); go('title'); } }] }),
  jump: v => { closeSheet(); if (v === 'signup') { go('signup'); return; } if (!S) startDemo(); if (v === 'play') { startStage(S.stars['1-2'] ? '1-3' : '1-1', { free: true }); return; } if (v === 'lobby') { if (!S.friends.length) startDemo(); go('lobby', { kind: 'duel', ids: ['f1'] }); return; } go(v); },
});

/* ---------- 3D 화면 위의 손가락 ---------- */
function pointer() {
  const st = $('#stage'); let P = null; const xy = e => { const b = st.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * eng.w, (e.clientY - b.top) / b.height * eng.h]; };
  const who = () => inPlay() ? playPointer : eng.cur === scenes.room ? roomPointer : eng.cur === scenes.hub ? exercise.hubPointer : eng.cur === scenes.show ? showPointer : null;
  st.addEventListener('pointerdown', e => { P = who(); if (P) { P.down(...xy(e)); try { st.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } } }); st.addEventListener('pointermove', e => { if (P) P.move(...xy(e)); }); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { if (P) P.up(t === 'pointercancel'); P = null; });
}
/* 심박수 막대: 안내판은 화면을 옮길 때마다 다시 그려져서, 문서 한 곳에서만 받아요 */
document.addEventListener('input', e => { const i = e.target; if (!i.matches || !i.matches('[data-hr]')) return; MOCK.hr = +i.value; i.nextElementSibling.textContent = i.value; i.previousElementSibling.textContent = hrInfo(MOCK.hr).name; });
/* 환경 소리: 지금 보이는 풍경(방 창밖 · 운동 지도 · 달리는 곳)에 맞춰요 */
function ambience() {
  const c = eng.cur, id = cur_.id; if (!S || !c) { setAmb(null); return; } const sky = { weather: MOCK.weather, night: isNight() };
  if (['home', 'visit', 'lobby'].includes(id) && c.o) setAmb({ out: 'forest', weather: sky.weather, night: sky.night || c.o.theme === 'night', lv: .75 });   // 창밖이 광장이라 광장과 같은 소리예요
  else if (id === 'story' || id === 'hub') setAmb({ out: 'forest', ...sky, lv: 1 });
  else if (id === 'play' && c.themeId) setAmb({ out: c.themeId, weather: 'clear', night: false, lv: .7 });
  else setAmb(null);
}
/* 시작한 뒤에는 광장 모델(hub.glb)도 뒤에서 미리 받아 둬요 */
async function boot() {
  setInterval(ambience, 600);
  /* 앱을 쓰고 있는 시각을 남겨요 (준비 운동을 다시 할지 정할 때 써요). 앱을 끝내고 첫 화면에 있을 때는 멈춰요 */
  const beat = () => { if (cur_.id && cur_.id !== 'title') touch(); }; setInterval(() => { if (!document.hidden) beat(); }, 20000); document.addEventListener('visibilitychange', beat); addEventListener('pagehide', beat);
  const b = $('.boot-bar i'); initEvents(); side(); pointer(); onGo(redo); for (const t of ['pointerdown', 'keydown']) addEventListener(t, unlock, { passive: true });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (playKey(e, true)) return; if (e.key === 'Escape') { if ($('#modal').classList.contains('on')) { const x = $('#modal [data-x]'); if (x) x.click(); } else closeSheet(); } }); addEventListener('keyup', e => playKey(e, false));
  b.style.width = '40%'; const ok = initEngine($('#gl')); if (!ok) { $('#boot p').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요.'; return; }
  const items = loadItems().then(() => forgetThumbs(k => /^[if]:/.test(k))).catch(e => console.error(e));   // 방 물건 (첫 화면인 집에서 바로 보여서 먼저 받기 시작해요)
  try { await Promise.race([loadCat(), new Promise((_, n) => setTimeout(() => n(new Error('시간 초과')), 30000))]); } catch (e) { console.error(e); $('#boot p').innerHTML = '3D 파일을 불러오지 못했어요.<br>인터넷을 확인하고 새로고침해 주세요.'; return; }
  /* 다른 동물 모델은 뒤에서 받아요. 6초 안에 오면 기다렸다 시작하고, 늦으면 먼저 시작해요(그때까지는 도형 모델) */
  b.style.width = '65%'; await Promise.race([loadToys().then(() => forgetThumbs(k => /^[ab]:/.test(k) && k.split(':')[1] !== 'cat' && !!TOYS[k.split(':')[1]])), new Promise(r => setTimeout(r, 6000))]);
  b.style.width = '85%'; if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('20px Jua', '트윈핏'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  b.style.width = '85%'; await Promise.race([Promise.all([items, loadWorld().catch(e => console.error(e))]), new Promise(r => setTimeout(r, 12000))]);   // 스토리 세계 모델 (늦으면 예전 모양으로 먼저 시작해요)
  const had = load(), h = location.hash.slice(1); go(had && SC[h] && !SC[h].noHist && !['visit', 'hub'].includes(h) ? h : had ? 'home' : 'title'); b.style.width = '100%'; setTimeout(() => $('#boot').classList.add('off'), 180); setTimeout(() => hub3.loadHub && hub3.loadHub().catch(() => {}), 1500); setTimeout(() => $('#boot').remove(), 700);
}
/* 원격 기능은 켜 두었을 때만 파일을 불러와요 */
async function loadRemote() { for (const src of ['js/lib/qrcode.js', 'js/lib/jsQR.js']) await new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = ok; document.head.append(s); }); await import('./remote/screens.js?v=18'); }
(ON.remote ? loadRemote().catch(e => console.warn('원격 기능', e)) : Promise.resolve()).then(boot);
if (new URLSearchParams(location.search).has('debug')) window.__tf = { eng, scenes, go, SC, get S() { return S; }, MOCK };
