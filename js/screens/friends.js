/* 하단 메뉴 「친구」: S-08 멀티플레이 · S-09 친구 관리 · S-10 주간 랭킹 · S-19 대기방 */
import { $, $$, closeModal, closeSheet, cur, draw, esc, fmt, go, head, ic, modal, on, redrawSheet, screen, seg, sheet, tabbar, th, toast } from '../ui.js';
import { S, friendOf, giveTitle, markGuide, save, weekRange } from '../state.js';
import { ANIMAL, BANNED, STRANGERS } from '../data.js';
import { eng, showScene } from '../three/core.js';
import { scenes, me } from '../scenes.js';
import { setMood, sfx } from '../audio.js';
import { startCoop, startDuel } from './play.js';

const frSeg = v => seg(v, [['multi', '멀티플레이'], ['friends', '친구 관리'], ['rank', '주간 랭킹']], 'tab');
const ago = h => h === 0 ? '지금 접속 중' : h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`, av = (f, c = '') => `<span class="av ${c}">${th('a', `${f.animal}:${f.skin || 'basic'}`)}${f.on === 0 ? '<i class="on"></i>' : ''}</span>`;

/* ---------- S-08 ---------- */
screen('multi', {
  code: 'S-08', title: '멀티플레이', tab: 'fr',
  html: () => `${head('친구')}${frSeg('multi')}<section class="mode duel"><div class="m-pic">${th('x', 'slime')}${th('m', 'punch')}</div><div class="m-in"><h3>대결 모드</h3><p>친구와 3판. 점수를 모두 더해 이긴 사람이 경험치를 받아요.</p><button class="btn" data-a="duel-pick">친구에게 신청</button></div></section>
    <section class="mode coop"><div class="m-pic">${th('x', 'whale')}</div><div class="m-in"><h3>협동 모드</h3><p>2~4명이 같은 동작으로 악몽 고래를 깨워요.</p><button class="btn blue" data-a="coop-make">방 만들기</button></div></section>
    <section class="card"><h3>받은 초대 ${S.invites.length || ''}</h3>${S.invites.length ? `<div class="list">${S.invites.map(i => { const f = friendOf(i.from); return f ? `<div class="li">${av(f)}<div class="grow"><b>${esc(f.name)}</b><span class="tiny">${i.kind === 'duel' ? '대결 신청' : '협동 2 / 4명'}</span></div><button class="btn sm white" data-a="inv-no" data-v="${i.id}">거절</button><button class="btn sm" data-a="inv-ok" data-v="${i.id}">${i.kind === 'duel' ? '수락' : '참가'}</button></div>` : ''; }).join('')}</div>` : '<p class="sub">받은 초대가 없어요. 먼저 신청해 볼까요?</p>'}</section>`,
  enter() { setMood('home'); },
});
const noFriend = () => modal({ title: '친구가 아직 없어요', body: '친구 코드나 닉네임으로 친구를 먼저 추가해요.', btns: [{ t: '닫기', c: 'white' }, { t: '친구 추가하기', f: () => go('friends') }] });
on({
  'duel-pick': () => { if (!S.friends.length) { noFriend(); return; } sheet('누구와 겨룰까요?', `<div class="list">${[...S.friends].sort((a, b) => a.on - b.on).map(f => `<div class="li">${av(f)}<div class="grow"><b>${esc(f.name)}</b><span class="tiny">Lv.${f.lv} · ${ago(f.on)}</span></div><button class="btn sm ${f.on ? 'white' : ''}" data-a="duel-req" data-v="${f.id}">신청</button></div>`).join('')}</div>`); },
  'duel-req': v => { const f = friendOf(v); closeSheet(); if (f.on > 0) { toast(`${f.name}에게 알림을 보냈어요. 접속하면 대기방이 열려요`); return; } go('lobby', { kind: 'duel', ids: [v] }); },
  'coop-make': () => { if (!S.friends.length) { noFriend(); return; } go('lobby', { kind: 'coop', ids: [] }); },
  'inv-no': v => { S.invites = S.invites.filter(i => i.id !== v); save(); draw(); toast('초대를 거절했어요'); }, 'inv-ok': v => { const i = S.invites.find(x => x.id === v); S.invites = S.invites.filter(x => x !== i); save(); go('lobby', { kind: i.kind, ids: [i.from] }); },
});

/* ---------- S-19 대기방 ---------- */
let L = null; const CHAT = ['오늘은 안 져!', '준비됐어?', '물 한 잔 마시고 왔어', '나 요즘 스쿼트 잘해', '가자가자!', '천천히 해도 돼~'];
const mask = t => BANNED.reduce((a, w) => a.split(w).join('*'.repeat(w.length)), t);
screen('lobby', {
  code: 'S-19', title: '대기방', over: true, tab: 'fr', noTab: true, noHist: true, cls: 'lobby',
  html: () => { const duel = L.kind === 'duel', P = L.ids.map(friendOf), all = P.length >= 1 && L.ready && P.every(f => L.rd[f.id]); return `<div class="lb-top"><div class="row"><button class="back" data-a="lb-out" aria-label="나가기">${ic('back')}</button><h2>대기방 · ${duel ? '대결' : '협동'}</h2></div><p class="tiny">${duel ? '1 · 2판 동작 한계 돌파, 3판 레이싱' : `같은 동작을 반복해 보스를 깨워요 · ${P.length + 1} / 4명`}</p></div>
    <div class="lb-names" id="lbn">${[{ name: S.name, me: 1 }, ...P].map((f, i) => `<div data-i="${i}"><b>${esc(f.name)}</b><span class="tag ${(f.me ? L.ready : L.rd[f.id]) ? '' : 'gr'}">${(f.me ? L.ready : L.rd[f.id]) ? '준비 완료' : '준비 중'}</span></div>`).join('')}${!duel && P.length < 3 ? `<button class="lb-add" data-i="${P.length + 1}" data-a="lb-inv">${ic('plus')}초대</button>` : ''}</div>
    <div class="lb-bot"><div class="chat" id="chat" aria-live="polite">${L.chat.map(chatLine).join('')}</div><form class="row" id="cf"><input class="inp" id="ci" maxlength="60" placeholder="메시지 입력" aria-label="메시지" autocomplete="off"><button class="btn blue" aria-label="보내기">${ic('send')}</button></form><button class="btn big wide ${L.ready ? 'white' : ''}" data-a="lb-ready" ${L.cnt || !P.length ? 'disabled' : ''}>${L.cnt ? `${L.cnt}초 뒤 시작해요` : !P.length ? '친구를 먼저 초대해요' : L.ready ? '준비 취소' : '준비하기'}</button></div>`; },
  init({ kind = 'duel', ids = [] }) { L = { kind, ids: [...ids], rd: {}, ready: false, chat: [{ sys: 1, t: '채팅은 시작하기 전까지만 할 수 있어요' }], tm: [], cnt: 0 }; },
  enter({ ids = [] }) {
    setMood('home'); scene(); eng.after = names; names();
    ids.forEach((id, i) => botReady(id, 2200 + i * 900)); later(1300, () => ids[0] && botSay(ids[0]));
  },
  mount() { $('#cf').onsubmit = e => { e.preventDefault(); const t = $('#ci').value.trim(); if (!t) return; L.chat.push({ me: 1, t: mask(t) }); $('#ci').value = ''; addChat(); scenes.arena.emote(0, 'wave', { once: true, dur: 1.2 }); if (L.ids.length) later(1500 + Math.random() * 900, () => botSay(L.ids[Math.floor(Math.random() * L.ids.length)], BANNED.some(w => t.includes(w)) ? '고운 말 쓰자~' : null)); }; const c = $('#chat'); c.scrollTop = 1e5; names(); },
  leave() { L.tm.forEach(clearTimeout); clearInterval(L.iv); L.tm = []; eng.after = null; },
});
const chatLine = c => c.sys ? `<p class="sys">${c.t}</p>` : `<p class="${c.me ? 'me' : ''}">${c.me ? '' : `<b>${esc(c.n)}</b>`}<span>${esc(c.t)}</span></p>`;
const addChat = () => { const c = $('#chat'); if (c) { c.innerHTML = L.chat.map(chatLine).join(''); c.scrollTop = 1e5; } };
const later = (ms, f) => { const me_ = L; L.tm.push(setTimeout(() => { if (L === me_ && $('#view').classList.contains('lobby')) f(); }, ms)); };
const scene = () => showScene(scenes.arena, { layout: 'lobby', theme: 'beach', big: L.kind === 'coop', players: [me(), ...L.ids.map(id => { const f = friendOf(id); return { animal: f.animal, skin: f.skin }; })], boss: null });
const keepDraw = () => { const v = $('#ci') ? $('#ci').value : '', f = document.activeElement === $('#ci'); draw(); $('#ci').value = v; if (f) $('#ci').focus(); };
function botSay(id, t) { const f = friendOf(id); if (!f) return; L.chat.push({ n: f.name, t: t || CHAT[Math.floor(Math.random() * CHAT.length)] }); addChat(); sfx('step'); scenes.arena.emote(L.ids.indexOf(id) + 1, 'wave', { once: true, dur: 1.2 }); }
function botReady(id, ms) { later(ms, () => { L.rd[id] = 1; keepDraw(); scenes.arena.emote(L.ids.indexOf(id) + 1, 'happy', { once: true, dur: 1.4 }); sfx('good'); tryStart(); }); }
function names() { const A = scenes.arena; if (eng.cur !== A) return; $$('#lbn [data-i]').forEach(e => { const pd = A.pads[+e.dataset.i]; if (!pd) return; const v = pd.position.clone(); v.y = e.classList.contains('lb-add') ? .55 : +e.dataset.i > 1 ? 1.62 : 1.34; v.project(A.camera); e.style.transform = `translate(${((v.x * .5 + .5) * eng.w).toFixed(1)}px, ${((-v.y * .5 + .5) * eng.h).toFixed(1)}px) translate(-50%, -100%)`; }); }
function tryStart() {
  if (!L.ready || !L.ids.length || !L.ids.every(i => L.rd[i]) || L.cnt) return; L.cnt = 3; keepDraw(); sfx('count'); const me_ = L;
  L.iv = setInterval(() => { if (L !== me_ || !$('#view').classList.contains('lobby')) { clearInterval(me_.iv); return; } L.cnt--; if (L.cnt > 0) { sfx('count'); keepDraw(); return; } clearInterval(L.iv); if (L.kind === 'duel') startDuel(L.ids[0]); else startCoop(L.ids); }, 800);
}
on({
  'lb-ready': () => { L.ready = !L.ready; if (L.ready) { scenes.arena.emote(0, 'happy', { once: true, dur: 1.4 }); sfx('good'); } keepDraw(); tryStart(); }, 'lb-out': () => go('multi'),
  'lb-inv': () => { const on_ = S.friends.filter(f => !L.ids.includes(f.id)).sort((a, b) => a.on - b.on); sheet('친구 초대', `<div class="list">${on_.map(f => `<div class="li">${av(f)}<div class="grow"><b>${esc(f.name)}</b><span class="tiny">${ago(f.on)}</span></div><button class="btn sm ${f.on ? 'white' : ''}" data-a="lb-add" data-v="${f.id}">초대</button></div>`).join('')}</div>`); },
  'lb-add': v => { const f = friendOf(v); if (f.on > 3) { toast(`${f.name}에게 알림을 보냈어요`); return; } closeSheet(); toast(`${f.name}에게 초대를 보냈어요`); later(1400, () => { if (L.ids.length >= 3 || L.ids.includes(v)) return; L.ids.push(v); scenes.arena.join(L.ids.length, { animal: f.animal, skin: f.skin }); scenes.arena.emote(L.ids.length, 'wave', { once: true, dur: 1.4 }); L.chat.push({ sys: 1, t: `${esc(f.name)}님이 들어왔어요` }); keepDraw(); sfx('pop'); botReady(v, 1700); }); },
});

/* ---------- S-09 친구 관리 ---------- */
let q = '', found = null;
screen('friends', {
  code: 'S-09', title: '친구 관리', tab: 'fr',
  html: () => `${head('친구')}${frSeg('friends')}<form class="row" id="sf"><input class="inp" id="sq" value="${esc(q)}" placeholder="친구 코드나 닉네임" aria-label="친구 찾기" autocomplete="off"><button class="btn" aria-label="찾기">${ic('search')}</button></form>
    ${found ? `<section class="card found">${found.length ? found.map(f => `<div class="li">${av(f)}<div class="grow"><b>${esc(f.name)}</b><span class="tiny">Lv.${f.lv} · ${f.code}</span></div>${S.sent.includes(f.id) ? '<span class="tag gr">보냄</span>' : `<button class="btn sm" data-a="fr-req" data-v="${f.id}">친구 요청</button>`}</div>`).join('') : '<p class="sub">찾는 사람이 없어요. 코드를 다시 확인해 주세요.</p>'}</section>` : ''}
    <section class="card code"><div class="row sb"><div><small>내 친구 코드</small><b class="num">${S.code}</b></div><div class="row"><button class="btn sm white" data-a="copy" data-v="${S.code}">복사</button><button class="btn sm green" data-a="invite">${ic('link')}초대 링크</button></div></div><p class="tiny">초대한 친구가 가입하면 구름담요 5개를 받아요.</p></section>
    ${S.requests.length ? `<section class="card"><h3>받은 요청 ${S.requests.length}</h3><div class="list">${S.requests.map(f => `<div class="li">${av(f)}<div class="grow"><b>${esc(f.name)}</b><span class="tiny">Lv.${f.lv} · ${ANIMAL[f.animal].name}</span></div><button class="btn sm white" data-a="rq-no" data-v="${f.id}">거절</button><button class="btn sm" data-a="rq-ok" data-v="${f.id}">수락</button></div>`).join('')}</div></section>` : ''}
    <section class="card"><div class="row sb"><h3>친구</h3><b class="num">${S.friends.length} / 30</b></div>${S.friends.length ? `<div class="list" id="fl">${[...S.friends].sort((a, b) => a.on - b.on).map(f => `<div class="li" data-f="${f.id}">${av(f)}<div class="grow"><b>${esc(f.name)}</b><span class="tiny">${ago(f.on)}</span></div><button class="btn sm white" data-a="fr-visit" data-v="${f.id}">방 구경</button><button class="more" data-a="fr-more" data-v="${f.id}" aria-label="${esc(f.name)} 관리">${ic('more')}</button></div>`).join('')}</div><p class="tiny">길게 누르거나 점 세 개를 누르면 끊기 · 차단 · 신고를 할 수 있어요.</p>` : '<p class="sub">아직 친구가 없어요. 위에서 닉네임 「구름양」을 찾아보세요.</p>'}</section>
    ${S.blocked.length ? `<section class="card"><h3>차단한 사람 ${S.blocked.length}</h3><div class="list">${S.blocked.map(f => `<div class="li">${av({ ...f, on: 9 })}<div class="grow"><b>${esc(f.name)}</b></div><button class="btn sm white" data-a="unblock" data-v="${f.id}">차단 풀기</button></div>`).join('')}</div></section>` : ''}`,
  init() { q = ''; found = null; }, enter() { setMood('home'); },
  mount() {
    $('#sf').onsubmit = e => { e.preventDefault(); q = $('#sq').value.trim(); if (q.length < 2) { toast('두 글자 이상 써 주세요'); return; } found = STRANGERS.filter(s => s.code.toLowerCase() === q.toLowerCase() || s.name.includes(q)).filter(s => !friendOf(s.id) && !S.blocked.some(b => b.id === s.id)); draw(); };
    const l = $('#fl'); if (l) { let t = 0, y = 0; l.onpointerdown = e => { const r = e.target.closest('[data-f]'); if (!r || e.target.closest('button')) return; y = e.clientY; t = setTimeout(() => moreSheet(r.dataset.f), 480); }; l.onpointerup = l.onpointercancel = l.onpointerleave = () => clearTimeout(t); l.onpointermove = e => { if (Math.abs(e.clientY - y) > 8) clearTimeout(t); }; }
  },
});
function moreSheet(id) { const f = friendOf(id); if (!f) return; sheet(esc(f.name), `<div class="stack"><button class="btn white wide" data-a="fr-cut" data-v="${id}">친구 끊기</button><button class="btn white wide" data-a="fr-block" data-v="${id}">차단하기</button><button class="btn white wide danger" data-a="fr-report" data-v="${id}">신고하기</button></div>`); }
const joinFriend = f => { S.friends.push(f); if (S.friends.length >= 10) { const t = giveTitle('social'); if (t) toast(`칭호 「${t}」을 받았어요`); } };
const drop = id => { S.friends = S.friends.filter(f => f.id !== id); S.invites = S.invites.filter(i => i.from !== id); save(); closeSheet(); draw(); };
on({
  'fr-req': v => { S.sent.push(v); markGuide('g-friend'); save(); sfx('good'); draw(); const s = STRANGERS.find(x => x.id === v); toast(`${s.name}에게 요청을 보냈어요`); setTimeout(() => { if (!S || !S.sent.includes(v)) return; S.sent = S.sent.filter(x => x !== v); joinFriend({ ...s, skin: 'basic', on: 0, exp: 300 + s.lv * 40, theme: 'wood', skill: .85 }); found = null; save(); tabbar(); if ($('#sf')) draw(); toast(`${s.name}님이 친구 요청을 받아 줬어요`); }, 4000); },
  copy: v => { if (navigator.clipboard) navigator.clipboard.writeText(v).catch(() => {}); toast('복사했어요'); }, invite: () => modal({ title: '초대 링크', body: '<p class="link-box">twinfit.example/i/TF-7K2Q</p>목업이라 실제로 열리는 주소는 아니에요.', btns: [{ t: '닫기', c: 'white' }, { t: '링크 복사', f: () => { if (navigator.clipboard) navigator.clipboard.writeText('twinfit.example/i/TF-7K2Q').catch(() => {}); toast('링크를 복사했어요'); } }] }),
  'rq-ok': v => { const f = S.requests.find(r => r.id === v); if (S.friends.length >= 30) { toast('친구는 30명까지예요'); return; } S.requests = S.requests.filter(r => r !== f); joinFriend(f); save(); sfx('good'); draw(); toast(`${f.name}님과 친구가 됐어요`); }, 'rq-no': v => { S.requests = S.requests.filter(r => r.id !== v); save(); draw(); toast('요청을 거절했어요'); },
  'fr-visit': v => go('visit', { id: v }), 'fr-more': moreSheet, unblock: v => { S.blocked = S.blocked.filter(b => b.id !== v); save(); draw(); toast('차단을 풀었어요'); },
  'fr-cut': v => { const f = friendOf(v); modal({ title: `${esc(f.name)}님과 친구를 끊을까요?`, body: '상대에게 알리지 않아요.', btns: [{ t: '취소', c: 'white' }, { t: '끊기', f: () => { drop(v); toast('친구를 끊었어요'); } }] }); },
  'fr-block': v => { const f = friendOf(v); modal({ title: `${esc(f.name)}님을 차단할까요?`, body: '서로 찾을 수 없고, 초대와 채팅도 받지 않아요.', btns: [{ t: '취소', c: 'white' }, { t: '차단', f: () => { S.blocked.push(f); drop(v); toast('차단했어요'); } }] }); },
  'fr-report': v => { const f = friendOf(v); closeSheet(); sheet(`${esc(f.name)}님 신고`, `<p class="sub">운영자가 확인한 뒤 처리해요.</p><div class="stack">${['거친 말을 했어요', '닉네임이 불쾌해요', '나쁜 방법으로 기록을 올려요', '다른 이유예요'].map(t => `<button class="pick" data-a="rp-go"><b>${t}</b></button>`).join('')}</div>`); }, 'rp-go': () => { closeSheet(); toast('신고를 보냈어요. 알려 줘서 고마워요'); },
});

/* ---------- S-10 주간 랭킹 ---------- */
screen('rank', {
  code: 'S-10', title: '주간 랭킹', tab: 'fr',
  html: () => { const L = [...S.friends, { id: 'me', name: S.name, animal: S.animal, skin: me().skin, exp: S.weekExp, lv: S.lv }].sort((a, b) => b.exp - a.exp), top = L.slice(0, 3), my = L.findIndex(f => f.id === 'me'); return `${head('친구')}${frSeg('rank')}<p class="week">${ic('clock')}이번 주 <b>${weekRange()}</b></p>${L.length > 2 ? `<section class="podium">${[1, 0, 2].map(i => `<div class="p${i + 1} ${top[i].id === 'me' ? 'me' : ''}"><span>${th('b', `${top[i].animal}:${top[i].skin || 'basic'}`)}</span><div><b>${i + 1}</b><p>${esc(top[i].name)}</p><em>${fmt(top[i].exp)}</em></div></div>`).join('')}</section>` : ''}
    <section class="card"><div class="rank">${L.map((f, i) => `<div class="${f.id === 'me' ? 'me' : ''}"><b>${i + 1}</b>${av({ ...f, on: 9 }, 'xs')}<span class="grow">${esc(f.name)}${f.id === 'me' ? ' (나)' : ''}</span><em>${fmt(f.exp)}</em></div>`).join('')}</div><p class="tiny">${my > 0 ? `${esc(L[my - 1].name)}님까지 경험치 ${fmt(L[my - 1].exp - S.weekExp + 1)} 남았어요. ` : ''}이번 주에 운동으로 얻은 경험치 순서예요. 월요일 0시에 새로 시작해요.</p></section>`; },
  enter() { setMood('home'); },
});
