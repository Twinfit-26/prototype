/* S-01 홈(3D 방 · 돌봄 · 꾸미기 · 손님) · 친구 방 구경 · S-14 퀘스트와 출석 */
import { $, bar, back, closeModal, closeSheet, cur, draw, esc, fmt, go, head, ic, modal, on, redrawSheet, screen, seg, sheet, tabbar, th, toast, walkFade, wallet } from '../ui.js';
import { S, MOCK, addDays, needExp, sayAs, friendRoom, attend, attendedToday, bodyName, claimAll, claimQuest, curAnimal, dkey, feed, friendOf, markDaily, markGuide, planDays, questState, readyRewards, rewardText, save, spare } from '../state.js';
import { ANIMAL, ATTEND, DAILY, FOODS, GUIDE, ITEM, ITEMS, SAY, THEME, THEMES, TITLES } from '../data.js';
import { eng, showScene } from '../three/core.js';
import { scenes, me, isNight } from '../scenes.js';
import { setMood, sfx } from '../audio.js';
import { levelUp } from '../levelup.js';

/* 연속 기록: 하루에 한 번, 앱에 들어와 홈이 열릴 때 화면 가운데에 크게 보여 줘요 (눌러서 닫거나 3초 뒤 사라져요) */
const WDS = ['일', '월', '화', '수', '목', '금', '토'];
function streakFx() {
  if (!S.streak || S.daily.streakFx) return; S.daily.streakFx = 1; save();
  const t = new Date(), has = new Set(S.logs.map(l => l.d)), plan = planDays(), days = Array.from({ length: 7 }, (_, i) => { const d = addDays(t, i - 6); return { n: WDS[d.getDay()], on: has.has(dkey(d)), rest: !plan.includes(d.getDay()), td: i === 6 }; });
  const el = document.createElement('div'); el.className = 'stk-fx'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="stk-c"><span class="stk-ic">${ic('fire')}</span><p class="stk-n"><b class="num">${S.streak}</b>일</p><h3>연속 기록 중!</h3><div class="stk-w">${days.map(d => `<i class="${d.on ? 'on' : d.rest ? 'rs' : ''} ${d.td ? 'td' : ''}"><small>${d.n}</small><em>${d.on ? ic('check') : d.rest ? '쉼' : ''}</em></i>`).join('')}</div><p class="tiny">${S.daily.streaked ? '오늘 기록도 채웠어요. 내일 또 만나요!' : `오늘 운동하면 ${S.streak + 1}일이 돼요`}</p></div>`;
  const close = () => { if (!el.isConnected || el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 320); };
  el.onclick = close; $('#phone').append(el); setTimeout(() => sfx('star'), 260); setTimeout(close, 3400);
}

/* 방 안의 입구: 문 = 운동 · 달력 = 기록 · 전화기 = 친구 */
const SPOTS = [['door', '운동', 'dumbbell'], ['calendar', '기록', 'cal'], ['phone', '친구', 'phone']], SPOT_GO = { door: 'story', calendar: 'workout', phone: 'multi' };
const USE_SAY = { bed: '쿨쿨… 5분만 더…', sofa: '역시 소파가 최고야~', desk: '운동 계획 짜는 중!', treadmill: '헛둘, 헛둘!', cattower: '여기가 제일 높아!', gymball: '통통, 균형 잡기!', cushion: '폭신폭신~', mat: '하나, 둘, 셋…!', bag: '원투, 원투!', mirror: '오늘도 멋진걸?', rack: '으쌰, 번쩍!', kettle: '으쌰!', fridge: '뭐 먹을 거 없나…', campfire: '따뜻하다~', aquarium: '안녕, 물고기야!', trophy: '내가 1등!', shelf: '무슨 책 읽을까?' };
/* 상단 상태 카드: 프로필 · 레벨과 경험치 · 재화 · 포만감과 친밀도를 한 장에 */
function cardHtml() {
  const need = needExp(S.lv), chip = (k, v, n) => `<button data-a="cur-info" data-v="${k}" aria-label="${n} ${v}">${cur(k)}<b>${fmt(v)}</b><i>+</i></button>`;
  return `<header class="hm-card"><button class="hm-me" data-a="tab" data-v="settings" aria-label="내 정보 열기"><span class="av">${th('a', S.animal + ':' + me().skin)}<i>Lv.${S.lv}</i></span><span class="hm-id"><b>${esc(S.name)}</b><small>${TITLES.find(t => t.id === S.title).name} · ${bodyName()} 체형</small><span class="hm-exp">${bar(S.exp, need, 'blue')}<em>${fmt(S.exp)} / ${fmt(need)}</em></span></span></button>
    <div class="hm-cur">${chip('coin', S.coin, '코인')}${chip('cloud', S.cloud, '구름담요')}</div>
    <div class="hm-st"><div class="fu"><i>${ic('bowl')}</i><span>포만감</span>${bar(S.full, 100, 'gold')}<b id="g-full">${S.full}</b></div><div class="bo"><i>${cur('bond')}</i><span>친밀도</span>${bar(S.bond, 100, 'pink')}<b>${S.bond}</b></div></div></header>`;
}
const pickOne = a => a[Math.floor(Math.random() * a.length)];
let fab = false, care = false, edit = false, leaving = false, sel = null, say = '', sayT = 0, box = 'item', seenGuest = false;
const GUESTS = ['fox', 'penguin', 'duck', 'koala', 'deer', 'otter', 'owl', 'panda'];
const speak = (list, t = 4) => { say = sayAs(typeof list === 'string' ? list : pickOne(list)); sayT = t; const b = $('#say'); if (b) { b.textContent = say; b.hidden = false; } };

screen('home', {
  code: 'S-01', title: '홈 (3D 방)', over: true, tab: 'home', cls: 'home', hideTab: () => edit || leaving,
  html: () => leaving ? `<button class="walk-skip" data-a="door-skip" aria-label="이동 장면 건너뛰기"><span>누르면 건너뛰어요</span></button>` : edit ? editHtml() : `${cardHtml()}
    ${SPOTS.map(([id, n, i]) => `<button class="spot" id="sp-${id}" data-a="spot" data-v="${id}" hidden>${ic(i)}<span>${n}</span></button>`).join('')}
    <div id="say" class="bubble small" ${say ? '' : 'hidden'}>${esc(say)}</div><button id="gst" class="gst" data-a="guest" hidden>${ic('gift')}<span>손님</span></button>
    ${care ? careHtml() : ''}
    ${readyRewards().length && !care ? `<button class="claim" data-a="claim-all">${ic('gift')}모아 받기 <b>${readyRewards().length}</b></button>` : ''}
    ${care ? '' : `<div class="fab ${fab ? 'open' : ''}">${fab ? `<div class="fabs">${[...(S.remote ? [['remote', '원격 기능', 'link']] : []), ['today', '오늘 할 일', 'list'], ['weight', '체중', 'scale'], ['quest', '퀘스트', 'flag'], ['diary', '일기', 'pen'], ['deco', '꾸미기', 'sofa'], ['dex', '도감', 'book']].map(([v, n, i]) => `<button data-a="short" data-v="${v}"><span>${n}</span><i>${ic(i)}</i></button>`).join('')}</div>` : ''}<button class="fabb" data-a="fab" aria-expanded="${fab}" aria-label="바로가기">${ic(fab ? 'x' : 'grid')}<small>${fab ? '닫기' : '바로가기'}</small></button></div>`}`,
  init(p) { fab = care = edit = false; leaving = !!p.arrive; sel = null; say = ''; },
  enter(p) {
    setMood('home'); const R = scenes.room, arrive = p.arrive; delete p.arrive;   // 한 번만 보여 줘요 (날씨를 바꾸거나 뒤로 와도 되풀이하지 않게)
    if (!seenGuest || Math.random() < .35) { if (!S.guest) S.guest = pickOne(GUESTS.filter(g => g !== S.animal)); seenGuest = true; }
    showScene(R, { ...me(), theme: S.room.theme, weather: MOCK.weather, night: isNight(), items: S.room.items, guest: S.guest, pose: p.welcome ? 'happy' : null });
    R.onTap = (w, a) => { if (edit) return; if (w === 'animal') { care = true; fab = false; R.react('wave', 1.4); sfx('meow'); draw(); } else if (w === 'guest') greet(); else if (w === 'door-open') { sfx('pop'); leaving = true; care = fab = false; say = ''; draw(); } else if (w === 'door-fade') walkFade(true); else if (w === 'home-in') { sfx('pop'); leaving = false; draw(); speak('다녀왔어! 역시 집이 최고야~', 4); streakFx(); } else if (SPOT_GO[w]) { sfx('good'); go(SPOT_GO[w]); } else if (w === 'use') { if (USE_SAY[a]) speak(USE_SAY[a], 5); } else if (care || fab) { care = fab = false; draw(); } };
    R.onSelect = it => { sel = it; if (edit) draw(); }; R.onMoved = () => { save(); if (edit) draw(); }; R.onBlocked = why => toast({ door: '문 앞 빨간 구역에는 가구를 놓을 수 없어요', wall: '창과 문, 다른 물건 위에는 걸 수 없어요' }[why] || '다른 물건과 겹쳐요');
    if (R.tidied) { const t = R.tidied; if (t.out.length) S.room.items = S.room.items.filter(d => !t.out.includes(d)); save(); toast(t.out.length ? '문 앞에 있던 가구를 보관함에 넣었어요' : '문 앞에 있던 가구를 옆으로 옮겼어요', 3200); }
    speak(p.welcome ? SAY.happy : S.full < 25 ? SAY.hungry : planDays().includes(new Date().getDay()) ? SAY.idle : SAY.rest, 6); eng.after = follow; if (S.guest) tabbar();
    walkFade(false); if (arrive) { R.arrive(); return; }
    if (p.edit) { startEdit(); } if (p.welcome) setTimeout(() => toast('튜토리얼 끝! 이제 마음껏 돌아다녀요'), 500); else if (!p.edit) streakFx();
  },
  leave() { eng.after = null; leaving = false; walkFade(false); if (edit) { edit = false; scenes.room.setEdit(false); save(); } const r = scenes.room; care = r.care = false; r.onTap = r.onSelect = r.onMoved = r.onBlocked = null; },
});
function follow(dt) { // 말풍선과 손님 단추가 동물을 따라다녀요
  scenes.room.care = care;
  if (leaving) return; const R = scenes.room, b = $('#say'); sayT -= dt; if (sayT <= 0) { if (say) { say = ''; sayT = 5 + Math.random() * 6; } else if (!edit) speak(S.full < 25 ? SAY.hungry : SAY.idle); }
  if (b) b.hidden = !say || fab;
  if (b && say) { const p = R.headPos(), w = b.offsetWidth / 2 + 10; b.style.transform = `translate(${Math.max(w, Math.min(eng.w - w, p.x))}px, ${Math.max(186, p.y - 8)}px) translate(-50%, -100%)`; }
  const offN = { l: 0, r: 0 };   // 화면 밖 입구는 가장자리에 차례로 세워서 서로 겹치지 않게 해요
  for (const [id] of SPOTS) { const el = $('#sp-' + id); if (!el) continue; const q = !care && !fab && !edit && R.spot(id); el.hidden = !q; if (!q) continue; const side = q.x < 44 ? 'l' : q.x > eng.w - 44 ? 'r' : '', off = side ? ' off ' + side : ''; if (el.dataset.o !== off) { el.dataset.o = off; el.className = 'spot' + off; } el.style.transform = side ? `translate(${side === 'l' ? 40 : eng.w - 40}px, ${252 + offN[side]++ * 44}px) translate(-50%, -50%)` : `translate(${Math.max(44, Math.min(eng.w - 44, q.x))}px, ${Math.max(178, Math.min(eng.h - 150, q.y))}px) translate(-50%, -100%)`; }
  const g = $('#gst'), q = R.guestPos(); if (g) { g.hidden = !q || care || edit; if (q) g.style.transform = `translate(${Math.max(34, q.x)}px, ${q.y - 6}px) translate(-50%, -100%)`; }
}
function greet() {
  const g = S.guest; if (!g) return; const A = ANIMAL[g], first = !S.dex[g]; S.dex[g] = (S.dex[g] || 0) + 1; const R = scenes.room; R.guest.play('happy'); R.hearts(); sfx('coin'); const coin = first ? 20 : 5; S.coin += coin; save();
  modal({ pic: th('b', g + ':basic'), title: `${A.name} 손님이 왔어요!`, body: first ? `도감에 새로 적었어요. 선물로 코인 ${coin}개를 두고 갔어요.` : `${S.dex[g]}번째 방문이에요. 코인 ${coin}개를 두고 갔어요.`, btns: [{ t: '또 놀러 와!' }], onClose: () => { S.guest = null; save(); if (eng.cur === scenes.room) { scenes.room.setGuest(null); draw(); } } });
}
/* 돌봄 카드: 먹이 주기 · 쓰다듬기 · 놀아주기 (HM-04 · 07) */
function careHtml() {
  const A = curAnimal(); return `<section class="care"><div class="row sb"><div class="row"><b class="care-n">${A.name}</b><span class="tag">${bodyName()} 체형</span></div><button class="back" data-a="care-x" aria-label="닫기">${ic('x')}</button></div>
    <div class="care-f">${FOODS.map(f => `<button data-a="feed" data-v="${f.id}" ${S.foods[f.id] ? '' : 'class="none"'}><span>${th('f', f.id)}</span><b>${f.name}</b><small>${S.foods[f.id] ? `${S.foods[f.id]}개 · +${f.fill}` : '없어요'}</small></button>`).join('')}</div>
    <div class="row care-b"><button class="btn sm white grow" data-a="pet">쓰다듬기</button><button class="btn sm white grow" data-a="ball">놀아주기</button><button class="btn sm grow" data-a="tab" data-v="chars">대표 바꾸기</button></div></section>`;
}
on({
  'door-skip': () => scenes.room.skipTrip(),
  fab: () => { fab = !fab; draw(); }, spot: v => { if (scenes.room.visit(v)) { sfx('tap'); speak({ door: '운동하러 가자!', calendar: '기록 보러 갈까?', phone: '친구한테 전화해 볼까?' }[v], 3); } }, 'care-x': () => { care = false; draw(); }, guest: greet,
  feed: v => { if (!S.foods[v]) { modal({ title: '먹이가 없어요', body: '상점 교환소의 먹이 칸에서 살 수 있어요.', btns: [{ t: '닫기', c: 'white' }, { t: '먹이 사러 가기', f: () => go('interior', { cat: 'food' }) }] }); return; } if (S.full >= 100) { speak('배불러서 더는 못 먹어!'); return; } feed(v); speak('냠냠…', 3); scenes.room.feedAt(() => { speak(SAY.fed); sfx('good'); }); draw(); },
  pet: () => { scenes.room.react('pet', 2); speak(SAY.pet); sfx('meow'); }, ball: () => { scenes.room.react('ball', 3.4); speak(SAY.ball); sfx('jump'); },
  'claim-all': () => { const r = claimAll(); if (!r.n) return; sfx('win'); draw(); modal({ onClose: r.lv ? () => levelUp(r.lv) : null, title: `보상 ${r.n}개를 받았어요`, body: `<div class="rws">${r.coin ? `<div class="rw">${cur('coin')}<span>코인</span><b>+${r.coin}</b></div>` : ''}${r.cloud ? `<div class="rw">${cur('cloud')}<span>구름담요</span><b>+${r.cloud}</b></div>` : ''}${r.exp ? `<div class="rw">${cur('exp')}<span>경험치</span><b>+${r.exp}</b></div>` : ''}</div>`, btns: [{ t: '좋아요' }] }); redrawSheet(); },
  short: v => { fab = false; ({ remote: () => go('remote'), today: todaySheet, weight: () => go('body', { add: 1 }), quest: () => go('quest'), diary: () => go('day', { focus: 'jr' }), deco: startEdit, dex: () => go('dex') })[v](); if (v === 'today') draw(); },
});
/* 오늘 할 일: 홈에서 한눈에 보고 바로 받기 (HM-12) */
function todaySheet() {
  sheet('오늘 할 일', () => `<p class="tiny">보상은 퀘스트 화면에서 받는 것과 같아요.</p><div class="list">${qRow({ id: 'attend', name: `출석 ${S.attend.n % 7 + (attendedToday() ? 0 : 1)}일째`, sub: rewardText(ATTEND[(S.attend.n - (attendedToday() ? 1 : 0) + 7) % 7]) }, attendedToday() ? 'got' : 'ready', 'attend')}${DAILY.map(q => qRow(q, questState(q), 'daily')).join('')}</div>${readyRewards().length ? `<button class="btn wide" data-a="claim-all" style="margin-top:12px">모두 받기</button>` : ''}`);
}
const qRow = (q, st, kind) => `<div class="li"><span class="q-i ${st}">${ic(st === 'got' ? 'check' : kind === 'attend' ? 'flag' : 'list')}</span><div class="grow"><b>${q.name}</b><span class="tiny">${q.sub || `${rewardText(q)} · ${st === 'todo' ? '0 / 1' : '1 / 1'}`}</span></div>${st === 'ready' ? `<button class="btn sm" data-a="q-claim" data-v="${kind}:${q.id}">받기</button>` : st === 'got' ? '<span class="tag gr">받음</span>' : `<button class="btn sm white" data-a="tab" data-v="${q.go}">가기</button>`}</div>`;

/* ---------- 꾸미기 (HM-02 · 03) ---------- */
const bag = () => ITEMS.filter(i => S.owned[i.id]);
function editHtml() {
  return `<div class="ed-top"><b>방 꾸미기</b><span>${sel ? `${ITEM[sel.d.id].name} 고름 · 끌어서 옮겨요` : '물건을 누르거나 끌어서 옮겨요'}</span><button class="btn sm green" data-a="ed-done">다 했어요</button></div>
    <section class="ed-bot">${sel ? `<div class="row ed-act"><button class="btn sm grow" data-a="ed-turn">${ic('turn')}돌리기</button><button class="btn sm white grow" data-a="ed-put">${ic('box')}보관함에 넣기</button></div>` : ''}${seg(box, [['item', '보관함'], ['theme', '방 테마']], 'ed-tab')}
    <div class="ed-row">${box === 'item' ? (bag().map(i => `<button data-a="ed-add" data-v="${i.id}" ${spare(i.id) > 0 ? '' : 'disabled'}><span>${th('i', i.id)}</span><b>${i.name}</b><small>${spare(i.id) > 0 ? `${spare(i.id)}개` : '모두 놓음'}</small></button>`).join('') || '<p class="sub">보관함이 비었어요.</p>') + '<button data-a="ed-shop"><span class="plus">' + ic('plus') + '</span><b>더 사기</b><small>상점</small></button>' : THEMES.map(t => `<button data-a="ed-theme" data-v="${t.id}" class="${S.room.theme === t.id ? 'on' : ''}"><span>${th('t', t.id)}</span><b>${t.name}</b><small>${S.themes.includes(t.id) ? (S.room.theme === t.id ? '쓰는 중' : '바꾸기') : `코인 ${t.price}`}</small></button>`).join('')}</div></section>`;
}
function startEdit() { edit = true; care = fab = false; box = 'item'; say = ''; sayT = 99; scenes.room.setEdit(true); draw(); }
const edDraw = () => { const r = $('.ed-row'), x = r ? r.scrollLeft : 0; draw(); const q = $('.ed-row'); if (q) q.scrollLeft = x; };
on({
  'ed-done': () => { edit = false; sel = null; scenes.room.setEdit(false); sayT = 0; save(); draw(); toast('방을 저장했어요'); speak('와, 방이 멋져졌어!'); },
  'ed-tab': v => { box = v; draw(); }, 'ed-turn': () => { scenes.room.turnSel(); if (!scenes.room.valid(sel)) { for (let i = 0; i < 7 && !scenes.room.valid(sel); i++) scenes.room.turnSel(); } save(); },
  'ed-put': () => { const it = sel; S.room.items = S.room.items.filter(d => d !== it.d); scenes.room.remove(it); sel = null; save(); edDraw(); },
  'ed-add': v => { const d = { id: v, x: +(scenes.room.cx || 0).toFixed(2), z: .6, r: 0 }; S.room.items.push(d); if (!scenes.room.add(d)) { S.room.items.pop(); scenes.room.remove(sel); sel = null; toast('놓을 자리가 없어요. 물건을 조금 치워 주세요'); } else { sfx('good'); markGuide('g-deco'); } save(); edDraw(); },
  'ed-shop': () => go('interior'),
  'ed-theme': v => { const t = THEME[v]; if (!S.themes.includes(v)) { modal({ pic: th('t', v), title: t.name, body: `아직 없는 테마예요. 코인 ${fmt(t.price)}개에 살 수 있어요.`, btns: [{ t: '닫기', c: 'white' }, { t: '상점으로', f: () => go('interior', { cat: 'theme' }) }] }); return; } S.room.theme = v; save(); scenes.room.build(v, MOCK.weather, isNight()); scenes.room.lampOn(); sfx('good'); edDraw(); },
});
export const roomPointer = { down: (x, y) => scenes.room.down(x, y, eng.w, eng.h), move: (x, y) => scenes.room.move(x, y), up: () => scenes.room.up() };
export const isEditing = () => edit;

/* ---------- 친구 방 구경 (FR-05) ---------- */
let V = null;
screen('visit', {
  code: 'FR-05', title: '친구 방 구경', over: true, tab: 'fr', noTab: true,
  html: ({ id }) => { const f = friendOf(id) || S.friends[0]; return `<div class="hm-top"><div class="row"><button class="back" data-a="back" aria-label="뒤로">${ic('back')}</button><div class="vs-n"><b>${esc(f.name)}의 방</b><small>Lv.${f.lv} · ${ANIMAL[f.animal].name}</small></div></div></div><div id="say" class="bubble small" hidden></div><div class="vs-b"><button class="btn white" data-a="vs-hi">인사하기</button><button class="btn" data-a="duel-req" data-v="${f.id}">대결 신청</button></div>`; },
  enter({ id }) {
    const f = V = friendOf(id) || S.friends[0], { items } = friendRoom(f); setMood('home');
    say = `어서 와, ${S.name}!`; sayT = 6; showScene(scenes.room, { theme: f.theme, weather: MOCK.weather, night: isNight(), items, animal: f.animal, skin: f.skin, body: 0, guest: S.animal, friend: true, pose: 'wave' }); eng.after = dt => { follow(dt); if (sayT <= 0) { say = ''; sayT = 99; } }; const b = $('#say'); b.textContent = say; b.hidden = false; markDaily('d-visit'); save();
  },
  leave() { eng.after = null; },
});
on({ 'vs-hi': () => { scenes.room.react('happy', 2); scenes.room.guest.play('wave'); say = '반가워! 다음엔 같이 운동하자'; sayT = 4; const b = $('#say'); b.textContent = say; b.hidden = false; sfx('meow'); } });

/* ---------- 손님 도감 (HM-11) ---------- */
screen('dex', { code: 'HM-11', title: '손님 도감', tab: 'home', html: () => `${head('손님 도감', 1)}<div class="card"><p class="sub">방에 놀러 온 손님을 만나면 적혀요. 지금까지 ${GUESTS.filter(g => S.dex[g]).length} / ${GUESTS.length}종을 만났어요.</p></div><div class="g3">${GUESTS.map(g => `<div class="cell ${S.dex[g] ? '' : 'no'}"><span>${S.dex[g] ? th('b', g + ':basic') : '<em>?</em>'}</span><b>${S.dex[g] ? ANIMAL[g].name : '아직 몰라요'}</b><small>${S.dex[g] ? `${S.dex[g]}번 방문` : ''}</small></div>`).join('')}</div>` });

/* ---------- S-14 퀘스트 · 출석 ---------- */
let qt = 'daily';
screen('quest', {
  code: 'S-14', title: '퀘스트 · 출석', tab: 'home',
  html: () => {
    const n = S.attend.n, today = attendedToday(), base = today ? Math.floor((n - 1) / 7) * 7 : Math.floor(n / 7) * 7, list = qt === 'daily' ? DAILY : GUIDE, done = list.filter(q => questState(q, qt === 'guide') !== 'todo').length;
    return `${head('퀘스트', 1)}${seg(qt, [['daily', '일일'], ['guide', '안내'], ['attend', '출석']], 'q-tab')}${qt === 'attend' ? '' : `<div class="card"><div class="row sb"><h3>${qt === 'daily' ? '오늘의 퀘스트' : '처음이라면 이것부터'}</h3><b class="num">${done} / ${list.length}</b></div>${bar(done, list.length)}<div class="list">${list.map(q => qRow(q, questState(q, qt === 'guide'), qt)).join('')}</div>${qt === 'daily' ? '<p class="tiny">일일 퀘스트는 매일 0시에 새로 시작해요.</p>' : ''}</div>`}
    ${qt === 'attend' ? `<div class="card"><div class="row sb"><h3>출석 ${today ? n : n + 1}일째</h3>${today ? '<span class="tag">오늘 도장 완료</span>' : ''}</div><div class="att">${ATTEND.map((r, i) => { const st = base + i < n ? 'got' : base + i === n && !today ? 'now' : ''; return `<div class="${st} ${i === 6 ? 'w' : ''}"><small>${i + 1}일</small><span>${r.cloud ? cur('cloud') : r.food ? th('f', r.food) : cur('coin')}</span><b>${rewardText(r).replace('구름담요', '구름').replace(' 1개', '')}</b>${st === 'got' ? `<i>${ic('check')}</i>` : ''}</div>`; }).join('')}</div><button class="btn wide" data-a="attend" ${today ? 'disabled' : ''}>${today ? '내일 또 만나요' : '도장 찍기'}</button></div>` : ''}<p class="tiny center">같은 보상은 홈의 모아 받기에서도 한 번에 받을 수 있어요.</p>`;
  },
});
on({
  'q-tab': v => { qt = v; draw(); }, attend: () => { const r = attend(); if (r) { sfx('coin'); toast(`${rewardText(r)} 받았어요`); draw(); } },
  'q-claim': v => { const [k, id] = v.split(':'); const r = k === 'attend' ? attend() : claimQuest((k === 'guide' ? GUIDE : DAILY).find(q => q.id === id), k === 'guide'); if (!r) return; sfx('coin'); toast(`${rewardText(r)} 받았어요`); draw(); redrawSheet(); if (r.lv) levelUp(r.lv); },
});
