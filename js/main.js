/* 부팅 · 손가락과 키보드 · 목업 안내판 */
import { $, SC, back, clearHist, cur_, draw, go, ic, initEvents, modal, on, onGo, sheet, closeSheet, sw, tabbar, toast } from './ui.js';
import { S, MOCK, load, save, settlePending, startDemo, wipe } from './state.js';
import { eng, initEngine } from './three/core.js';
import { loadCat } from './three/actors.js';
import { scenes, isNight } from './scenes.js';
import { unlock } from './audio.js';
import './screens/start.js';
import { inPlay, playKey, playPointer, startStage } from './screens/play.js';
import { roomPointer } from './screens/home.js';
import './screens/exercise.js';
import './screens/record.js';
import './screens/friends.js';
import { showPointer } from './screens/shop.js';
import './screens/settings.js';

on({ tab: v => { if (!S && v !== 'title') return; closeSheet(); if (cur_.id === v) { draw(true); return; } if (['home', 'story', 'workout', 'multi', 'gacha'].includes(v)) clearHist(); go(v); }, back: () => back() });

/* ---------- 목업 안내판: PC는 왼쪽, 휴대폰은 '목업' 손잡이 ---------- */
const JUMP = [['home', 'S-01', '홈'], ['story', 'S-02', '스토리'], ['challenge', 'S-03', '도전'], ['mini', 'S-04', '미니게임'], ['body', 'S-05', '몸 기록'], ['workout', 'S-06', '운동 기록'], ['journal', 'S-07', '회고록'], ['multi', 'S-08', '멀티플레이'], ['friends', 'S-09', '친구 관리'], ['rank', 'S-10', '주간 랭킹'], ['gacha', 'S-11', '뽑기'], ['interior', 'S-12', '인테리어'], ['chars', 'S-13', '캐릭터'], ['quest', 'S-14', '퀘스트·출석'], ['settings', 'S-15', '내 정보'], ['result', 'S-16', '운동 결과'], ['signup', 'S-17', '회원가입'], ['play', 'S-18', '운동 중'], ['lobby', 'S-19', '대기방']];
const tools = () => `<h2 class="side-t">화면 바로가기</h2><div class="jump">${JUMP.map(([v, c, n]) => `<button data-a="jump" data-v="${v}" class="${cur_.id === v ? 'on' : ''}"><small>${c}</small>${n}</button>`).join('')}</div>
  <h2 class="side-t">상황 바꿔 보기</h2><div class="list mocks">${[['offline', '인터넷 끊김', '보상을 보관했다가 연결되면 정산'], ['camFail', '카메라 인식 실패', '운동을 시작할 수 없는 화면'], ['quick', '준비 화면 건너뛰기', '안전 안내와 카메라 확인 생략']].map(([k, n, s]) => `<div class="li"><div class="grow"><b>${n}</b><span class="tiny">${s}</span></div>${sw(MOCK[k], 'mk-' + k, n)}</div>`).join('')}<div class="li"><div class="grow"><b>창밖 날씨</b></div><div class="mini-seg">${[['clear', '맑음'], ['rain', '비'], ['snow', '눈']].map(([v, n]) => `<button class="${MOCK.weather === v ? 'on' : ''}" data-a="mk-weather" data-v="${v}">${n}</button>`).join('')}</div></div><div class="li"><div class="grow"><b>방 시간</b></div><div class="mini-seg">${[['day', '낮'], ['night', '밤']].map(([v, n]) => `<button class="${isNight() === (v === 'night') ? 'on' : ''}" data-a="mk-time" data-v="${v}">${n}</button>`).join('')}</div></div></div>
  <div class="side-btns"><button class="btn sm white" data-a="mk-demo">체험 데이터로 되돌리기</button><button class="btn sm white" data-a="mk-new">처음부터 시작하기</button></div>`;
function side() { $('#side').innerHTML = `<div class="side-h"><img src="assets/logo.webp" alt="" width="58" height="58"><div><h1>트윈핏 3D 목업</h1><p>눌러 보면서 확인하는 프로토타입</p></div></div><p class="side-p">오른쪽 휴대폰을 직접 눌러 보세요. 카메라 대신 버튼, 밀기, 키보드로 운동 동작을 넣어요.</p><h2 class="side-t">키보드</h2><div class="keys"><span><kbd>←</kbd> <kbd>→</kbd></span><span>옆으로 한 걸음</span><span><kbd>↑</kbd></span><span>점프 (보호 켜짐: 무릎 들기)</span><span><kbd>↓</kbd></span><span>스쿼트</span><span><kbd>스페이스</kbd></span><span>펀치 · 달리기 · 동작 한 번</span></div>${tools()}`; }
const redo = () => { side(); const b = $('#sheet .sbody'); if (b && b.querySelector('.jump')) b.innerHTML = tools(); };
const flip = k => () => { MOCK[k] = !MOCK[k]; if (k === 'offline') { if (MOCK.offline) toast('인터넷이 끊긴 상황이에요'); else { const r = S && settlePending(); if (r) { toast(`연결됐어요. 운동 ${r.n}번 보상을 받았어요`); draw(); } else toast('다시 연결됐어요'); } } redo(); };
const roomAgain = () => { redo(); if (cur_.id === 'home' || cur_.id === 'visit') go(cur_.id, cur_.p, { replace: true }); };
on({
  'mock-open': () => sheet('목업 메뉴', tools()), 'mk-offline': flip('offline'), 'mk-camFail': flip('camFail'), 'mk-quick': flip('quick'), 'mk-weather': v => { MOCK.weather = v; roomAgain(); }, 'mk-time': v => { MOCK.night = v === 'night'; roomAgain(); },
  'mk-demo': () => { startDemo(); clearHist(); go('home'); toast('체험 데이터로 되돌렸어요'); }, 'mk-new': () => modal({ title: '처음부터 시작할까요?', body: '이 브라우저에 저장한 목업 기록을 지우고 첫 화면으로 가요.', btns: [{ t: '취소', c: 'white' }, { t: '처음부터', f: () => { wipe(); clearHist(); go('title'); } }] }),
  jump: v => { closeSheet(); if (v === 'signup') { go('signup'); return; } if (!S) startDemo(); if (v === 'play') { startStage(S.stars['1-2'] ? '1-3' : '1-1', { free: true }); return; } if (v === 'lobby') { if (!S.friends.length) startDemo(); go('lobby', { kind: 'duel', ids: ['f1'] }); return; } go(v); },
});

/* ---------- 3D 화면 위의 손가락 ---------- */
function pointer() {
  const st = $('#stage'); let P = null; const xy = e => { const b = st.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * eng.w, (e.clientY - b.top) / b.height * eng.h]; };
  const who = () => inPlay() ? playPointer : eng.cur === scenes.room ? roomPointer : eng.cur === scenes.show ? showPointer : null;
  st.addEventListener('pointerdown', e => { P = who(); if (P) { P.down(...xy(e)); try { st.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } } }); st.addEventListener('pointermove', e => { if (P) P.move(...xy(e)); }); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { if (P) P.up(); P = null; });
}
async function boot() {
  const b = $('.boot-bar i'); initEvents(); side(); pointer(); fullscreen(); onGo(redo); for (const t of ['pointerdown', 'keydown']) addEventListener(t, unlock, { passive: true });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (playKey(e, true)) return; if (e.key === 'Escape') { if ($('#modal').classList.contains('on')) { const x = $('#modal [data-x]'); if (x) x.click(); } else closeSheet(); } }); addEventListener('keyup', e => playKey(e, false));
  b.style.width = '40%'; const ok = initEngine($('#gl')); if (!ok) { $('#boot p').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요.'; return; }
  try { await Promise.race([loadCat(), new Promise((_, n) => setTimeout(() => n(new Error('시간 초과')), 30000))]); } catch (e) { console.error(e); $('#boot p').innerHTML = '3D 파일을 불러오지 못했어요.<br>인터넷을 확인하고 새로고침해 주세요.'; return; }
  b.style.width = '85%'; if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('20px Jua', '트윈핏'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const had = load(), h = location.hash.slice(1); go(had && SC[h] && !SC[h].noHist && !['visit'].includes(h) ? h : had ? 'home' : 'title'); b.style.width = '100%'; setTimeout(() => $('#boot').classList.add('off'), 180); setTimeout(() => $('#boot').remove(), 700);
}
boot();
if (new URLSearchParams(location.search).has('debug')) window.__tf = { eng, scenes, go, SC, get S() { return S; }, MOCK };
/* 전체 화면 버튼 (목업용 임시). 폰에서만 보이고, 아이폰처럼 기능이 없는 브라우저에서는 숨겨요 */
function fullscreen() {
  const b = $('#fsbtn'), d = document, el = d.documentElement;
  if (!d.fullscreenEnabled || !matchMedia('(pointer: coarse)').matches) return;
  b.hidden = false; el.classList.add('hasfs');
  b.onclick = () => { b.blur(); (d.fullscreenElement ? d.exitFullscreen() : el.requestFullscreen({ navigationUI: 'hide' })).catch(() => toast('이 브라우저에서는 전체 화면을 열 수 없어요')); };
  d.addEventListener('fullscreenchange', () => { const f = !!d.fullscreenElement, t = f ? '전체 화면 끝내기' : '전체 화면'; el.classList.toggle('fs', f); b.title = t; b.setAttribute('aria-label', t); });
}
