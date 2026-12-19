/* S-15 내 정보 · 설정 */
import { $, bar, clearHist, closeSheet, draw, esc, expLine, go, head, ic, modal, on, redrawSheet, screen, sheet, sw, th, toast } from '../ui.js';
import { S, bodyName, needExp, planDays, save, wipe } from '../state.js';
import { PLANS, TITLES } from '../data.js';
import { me } from '../scenes.js';
import { setMood, sfx } from '../audio.js';
import { hush, speak } from '../voice.js';
import { ON } from '../features.js';
import { specCard } from '../share.js';
import { fullCard } from '../full.js';
import { planSheet } from './record.js';

const WD = ['일', '월', '화', '수', '목', '금', '토'], title = () => TITLES.find(t => t.id === S.title);
const row = (a, icon, n, v) => `<button class="li" data-a="${a}"><span class="q-i">${ic(icon)}</span><div class="grow"><b>${n}</b>${v ? `<span class="tiny">${v}</span>` : ''}</div>${ic('next')}</button>`;
/* 켜고 끄는 운동 설정 */
const TOG = [['voice', 'bell', '음성 구령', ''], ['ghost', 'run', '지난 내 기록과 달리기', ''], ['warm', 'clock', '준비 운동', '']].filter(t => t[0] !== 'ghost' || ON.ghost);
let making = false;
screen('settings', {
  code: 'S-15', title: '내 정보 · 설정', tab: 'home',
  html: () => `${head('내 정보', 1)}<section class="card prof"><span class="av l">${th('a', S.animal + ':' + me().skin)}</span><div class="grow"><small class="tag or">${title().name}</small><h3>Lv.${S.lv} ${esc(S.name)}</h3><p class="tiny">${bodyName()} 체형 · 친구 코드 ${S.code}</p>${bar(S.exp, needExp(S.lv), 'blue')}<p class="tiny num">경험치 ${expLine()} · 다음 레벨에 코인 50</p></div><button class="sp-ic" data-a="spec-card" aria-label="내 스펙 카드 이미지 받기">${ic('send')}</button></section>
    <section class="card"><h3>칭호</h3><div class="titles">${TITLES.map(t => S.titles.includes(t.id) ? `<button class="${S.title === t.id ? 'on' : ''}" data-a="title" data-v="${t.id}" aria-pressed="${S.title === t.id}">${ic('medal')}${t.name}</button>` : `<button class="no" data-a="title-no" data-v="${t.how}">${ic('lock')}?</button>`).join('')}</div></section>
    ${fullCard()}
    <section class="card"><h3>소리</h3>${[['bgm', '배경음'], ['sfx', '효과음'], ['amb', '환경음']].map(([k, n]) => `<label class="vol"><span>${n}</span><input type="range" min="0" max="100" value="${S.set[k]}" data-vol="${k}"><b class="num">${S.set[k]}</b></label>`).join('')}</section>
    <section class="card"><h3>운동</h3><div class="list">${row('alarm', 'bell', '운동 알림', S.set.alarm ? `매일 ${S.set.time} · ${planDays().map(d => WD[d]).join(' ')}` : '꺼져 있어요')}${row('plan', 'flag', '운동 플랜', `${PLANS.find(p => p.n === S.plan).name}${S.planNext ? ` → 다음 주부터 ${PLANS.find(p => p.n === S.planNext).name}` : ` (${planDays().map(d => WD[d]).join(' · ')})`}`)}<div class="li"><span class="q-i">${ic('shield')}</span><div class="grow"><b>무릎·허리 보호</b><span class="tiny">점프를 무릎 들기로 변경</span></div>${sw(S.protect, 'protect', '무릎·허리 보호')}</div>${TOG.map(([k, i, n, t]) => `<div class="li"><span class="q-i">${ic(i)}</span><div class="grow"><b>${n}</b>${t ? `<span class="tiny">${t}</span>` : ''}</div>${sw(S.set[k], 'set-' + k, n)}</div>`).join('')}</div></section>
    <section class="card"><h3>개인 정보 · 도움</h3><div class="list">${row('share', 'people', '기록 공개', [['weight', '체중'], ['workout', '운동'], ['journal', '회고록']].filter(([k]) => S.share[k]).map(x => x[1]).join(' · ') || '아무것도 공개하지 않아요')}${row('ask', 'mail', '문의 · 건의', S.inquiries.length ? `보낸 문의 ${S.inquiries.length}개` : '')}</div></section>
    <button class="btn white wide" data-a="app-exit">${ic('out')}앱 끝내기</button><div class="row out"><button class="btn link" data-a="logout">로그아웃</button><button class="btn link red" data-a="quit-acc">탈퇴</button></div>`,
  enter() { setMood('home'); }, mount() { document.querySelectorAll('[data-vol]').forEach(i => { i.oninput = () => { S.set[i.dataset.vol] = +i.value; i.nextElementSibling.textContent = i.value; }; i.onchange = () => { save(); sfx('good'); }; }); },
});
on({
  ...Object.fromEntries(TOG.map(([k, , n]) => ['set-' + k, () => { S.set[k] = !S.set[k]; save(); draw(); if (k === 'voice') { if (S.set.voice) speak('하나, 둘! 같이 운동해요'); else hush(); } toast(`${n}: ${S.set[k] ? '켰어요' : '껐어요'}`); }])),
  'spec-card': () => { if (making) return; making = true; specCard().catch(e => { console.warn('스펙 카드', e); toast('카드를 만들지 못했어요'); }).finally(() => { making = false; }); },
  title: v => { S.title = v; save(); sfx('good'); draw(); }, 'title-no': v => toast(`받는 법: ${v}`), protect: () => { S.protect = !S.protect; save(); draw(); toast(S.protect ? '점프가 무릎 들기로 바뀌어요' : '점프를 그대로 써요'); },
  share: () => sheet('기록 공개', () => `<p class="sub">친구만 볼 수 있음</p><div class="list">${[['weight', '체중'], ['workout', '운동 기록'], ['journal', '회고록']].map(([k, n]) => `<div class="li"><b class="grow">${n}</b>${sw(S.share[k], 'share-' + k, n + ' 공개')}</div>`).join('')}</div>`), ...Object.fromEntries(['weight', 'workout', 'journal'].map(k => ['share-' + k, () => { S.share[k] = !S.share[k]; save(); redrawSheet(); draw(); }])),
  alarm: () => { sheet('운동 알림', () => `<div class="list"><div class="li"><div class="grow"><b>운동하는 날 알려 주기</b><span class="tiny">${planDays().map(d => WD[d]).join(' · ')}요일</span></div>${sw(S.set.alarm, 'al-on', '운동 알림')}</div><label class="li"><b class="grow">알림 시각</b><input class="inp" style="width:140px" type="time" id="al-t" value="${S.set.time}"></label><div class="li"><div class="grow"><b>오래 쉬면 알려 주기</b></div>${sw(S.set.comeback, 'al-cb', '오래 쉬면 알림')}</div></div><button class="btn wide" data-a="al-test" style="margin-top:12px">알림 미리 보기</button>`); document.querySelector('#sheet').onchange = e => { if (e.target.id === 'al-t' && e.target.value) { S.set.time = e.target.value; save(); draw(); } }; },
  'al-on': () => { S.set.alarm = !S.set.alarm; save(); redrawSheet(); draw(); }, 'al-cb': () => { S.set.comeback = !S.set.comeback; save(); redrawSheet(); },
  'al-test': () => { closeSheet(); const d = document.createElement('div'); d.className = 'push'; d.innerHTML = `<img src="assets/icon-192.png?v=4" alt=""><div class="grow"><b>트윈핏</b><p class="tiny">${esc(S.name)}, 오늘 운동하는 날이야! 5분만 달려 볼까?</p></div><small class="tiny">지금</small>`; $('#phone').append(d); sfx('good'); setTimeout(() => d.remove(), 3200); },
  ask: () => { sheet('문의 · 건의', `<form id="af" class="stack"><textarea class="inp" id="a-t" rows="5" maxlength="500" placeholder="불편한 점이나 바라는 점을 적어 주세요" aria-label="문의 내용"></textarea><button class="btn wide">보내기</button></form>${S.inquiries.length ? `<div class="list" style="margin-top:10px">${S.inquiries.map(q => `<div class="li"><div class="grow"><b class="ell">${esc(q.t)}</b><span class="tiny">답변을 기다리고 있어요</span></div></div>`).join('')}</div>` : ''}`); $('#af').onsubmit = e => { e.preventDefault(); const t = $('#a-t').value.trim(); if (t.length < 2) { toast('두 글자 이상 적어 주세요'); return; } S.inquiries.unshift({ t }); save(); closeSheet(); draw(); toast('문의를 보냈어요'); }; },
  logout: () => modal({ title: '로그아웃할까요?', body: '', btns: [{ t: '취소', c: 'white' }, { t: '로그아웃', f: () => { save(); clearHist(); go('title'); } }] }),
  'quit-acc': () => modal({ title: '정말 삭제할꺼냥?', btns: [{ t: '그만두기', c: 'white' }, { t: '탈퇴하기', f: () => { wipe(); clearHist(); go('title'); toast('탈퇴했어요. 목업에 저장된 값도 지웠어요'); } }] }),
});
