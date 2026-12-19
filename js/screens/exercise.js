/* 하단 메뉴 「운동」과 집 문 밖 중간 공간: S-02 스토리 · S-03 도전 · S-04 미니게임 */
import { $, $$, bar, clearHist, cur, cur_, walkFade, draw, esc, go, head, here, ic, modal, needMoney, on, price, redrawSheet, screen, seg, sheet, stars, sw, th, toast, wallet } from '../ui.js';
import { S, MOCK, entriesLeft, nowStage, pay, save, stageOpen, totalStars, weekRange } from '../state.js';
import { CHALLENGES, CHAPTERS, GLOBAL_RANK, MOVE, MOVES, MOVE_PRICE, STAGE, STAGES, STAR_REWARD, STORY_FREE } from '../data.js';
import { T, eng, showScene } from '../three/core.js';
import { scenes, me, isNight } from '../scenes.js';
import { CHEST, MAP_LEN, PX, padPos } from '../three/map.js';
import { noEntry, startChallenge, startMini, startStage } from './play.js';
import { ON } from '../features.js';
import { setMood, sfx } from '../audio.js';

export const exSeg = v => seg(v, [['story', '스토리'], ['challenge', '도전'], ['mini', '미니게임']], 'tab');

/* ---------- 광장: 집 문을 나서면 나와요. 카메라가 동물을 따라다니고, 입구(건물 · 말풍선)를 누르면 걸어가서 들어가요 ---------- */
let goT = 0; const V3 = new T.Vector3();
const HUBS = [['story', 'flag', '스토리'], ['challenge', 'swords', '도전 경기장'], ['mini', 'dumbbell', '미니게임'], ['gacha', 'bag', '상점'], ['home', 'home', '집으로']];
screen('hub', {
  code: 'S-02', title: '광장', over: true, tab: 'home', cls: 'story hub',
  html: () => `<div class="map-l" id="hubl">${HUBS.map(([id, i, n]) => `<button class="pad3 hub3 ${id}" data-a="hub-go" data-v="${id}" aria-label="${id === 'home' ? '집으로 들어가기' : `${n} 들어가기`}" hidden><b>${ic(i)}${n}</b></button>`).join('')}</div>
    <header class="st-top"><div class="top"><h2>광장</h2>${wallet()}</div></header><p class="hub-wait" id="hubw" hidden>광장을 불러오는 중…</p>`,
  enter() { setMood('home'); here.id = 'hub'; const H = scenes.hub; H.onPlace = hubGo; H.onFloor = () => sfx('tap'); showScene(H, { ...me(), theme: S.room.theme, weather: MOCK.weather, night: isNight(), from: cur_.from, at: here.at }); eng.after = hubPlace; hubPlace(); },
  mount() { hubPlace(); }, leave() { const p = scenes.hub.pos; here.at = { x: p.x, z: p.z }; eng.after = null; clearTimeout(goT); goT = 0; walkFade(false); },
});
/* 말풍선: 동물이 그 입구 가까이에 갔을 때만 건물 위에 떠요. 광장 모델을 못 불러왔을 때만 모두 띄워서 들어갈 수 있게 해요 */
function hubPlace() {
  const H = scenes.hub; if (eng.cur !== H) return; const all = H.state === 'fail', L = $$('#hubl [data-v]').map(e => ({ e, on: H.near(e.dataset.v) || all, ...H.mark(e.dataset.v, eng.w, eng.h) })), w = $('#hubw');
  if (all) for (const s of ['l', 'r']) { let y = 0; for (const q of L.filter(q => q.side === s).sort((a, b) => a.y - b.y)) { if (y && q.y < y + 58) q.y = y + 58; y = q.y; } }
  for (const { e, on, x, y, side } of L) { e.hidden = !on || !all && !!side; if (e.hidden) continue; const c = `pad3 hub3 ${e.dataset.v}${side ? ' off ' + side : ''}`; if (e.className !== c) e.className = c; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${side === 'l' ? 0 : side === 'r' ? -100 : -50}%, -50%)`; }
  if (w) { w.hidden = H.state === 'ok'; if (H.state === 'fail') w.textContent = '광장 모습을 불러오지 못했어요. 말풍선을 누르면 그대로 들어갈 수 있어요.'; }
}
/* 입구에 닿으면 화면이 밝아지며 넘어가요. 집이면 광장 화면 그대로 홈에서 들어오는 장면이 이어져요 */
function hubEnter(id) { if (id === 'home' && scenes.hub.state === 'ok' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { clearHist(); go('home', { arrive: 1 }); return; } walkFade(true); goT = setTimeout(() => { goT = 0; if (cur_.id !== 'hub') return; if (id === 'home') { clearHist(); go('home', { arrive: 1 }); } else go(id); }, 380); }
/* 걷는 중에 한 번 더 누르면 바로 들어가요 */
export function hubGo(v) { const H = scenes.hub; if (goT) return; if (H.place === v && H.then) { H.then = null; hubEnter(v); return; } sfx('jump'); H.walkPlace(v, () => hubEnter(v)); }
on({ 'hub-go': hubGo });
/* 광장 화면 위의 손가락: 누르면 걷기 · 끌면 둘러보기 */
export const hubPointer = { down: (x, y) => { if (!goT) scenes.hub.down(x, y, eng.w, eng.h); }, move: (x, y) => scenes.hub.move(x, y), up: c => scenes.hub.up(c) };

/* ---------- S-02 스토리: 발판이 한 줄로 이어진 길 ---------- */
let pick = null, ch = 0;
const PADTOP = 330, chestState = c => S.boxes[c] ? 'open' : (S.stars[`${c + 1}-5`] || 0) > 0 ? 'ready' : 'lock';
const card = id => { const s = STAGE[id], st = S.stars[id] || 0, left = entriesLeft(); return `<div class="pop"><b>${id} ${s.boss ? CHAPTERS[s.ch - 1].bossName : '스테이지'}</b>${stars(st)}${s.boss ? '' : `<p>${s.len}m</p>`}<p class="tiny">${st < 3 ? `별 3개면 코인 ${STAR_REWARD[3] - STAR_REWARD[st]}` : '별을 모두 모았어요'}${s.open.filter(m => !S.moves.includes(m)).length ? ` · 새 동작 ${s.open.filter(m => !S.moves.includes(m)).length}개` : ''}</p><button class="btn sm wide" data-a="st-go" data-v="${id}">${left > 0 ? '시작 <small>입장 1번</small>' : '입장 횟수 늘리기'}</button></div>`; };
screen('story', {
  code: 'S-02', title: '스토리 모드', over: true, tab: 'ex', cls: 'story',
  html: () => { const c = CHAPTERS[ch], left = entriesLeft(); return `<div class="map-sc" id="map" aria-label="스테이지 길"><div class="map-l" id="mapl">${STAGES.map(s => { const st = S.stars[s.id] || 0, open = stageOpen(s.id); return `<button class="pad3 ${open ? (s.id === nowStage().id ? 'now' : 'ok') : 'lock'} ${s.boss ? 'boss' : ''}" data-a="st-pick" data-v="${s.id}" data-p="${s.k}" aria-label="${s.id} ${open ? `별 ${st}개` : '잠김'}"><b>${s.boss ? ic('swords') : ''}${s.id}</b>${open ? stars(st) : ic('lock')}</button>`; }).join('')}${[0, 1].map(i => `<button class="chest3 ${chestState(i)}" data-a="chest" data-v="${i}" data-c="${i}">${{ open: '열었어요', ready: '상자 열기', lock: `${i + 1}-5 깨면 열려요` }[chestState(i)]}</button>`).join('')}<div id="popw">${pick ? card(pick) : ''}</div></div><div style="height:${Math.round(MAP_LEN * PX) + 620}px"></div></div>
    <header class="st-top"><div class="top"><h2>운동</h2>${wallet()}</div>${exSeg('story')}<div class="banner c${c.n}"><div><small>챕터 ${c.n}</small><b>${c.name}</b></div><div class="ban-r"><button data-a="st-entry" aria-label="입장 횟수 ${left}번 남음">${ic('flag')}입장 <b>${left}</b> / ${STORY_FREE + S.daily.tickets + S.daily.adStory}</button><span>${ic('star')}별 <b>${totalStars(c.n)}</b> / 30</span></div></div></header>`; },
  init(p) { pick = p.pick || nowStage().id; ch = STAGE[pick].ch - 1; }, enter() { setMood('home'); showScene(scenes.map, { ...me(), stars: S.stars, now: nowStage().k, at: STAGE[pick].k, chest: [0, 1].map(chestState), weather: MOCK.weather, night: isNight() }); const m = $('#map'); m.scrollTop = zTop(STAGE[pick].k); this.sync(true); eng.after = place; },
  mount(p, first) { const m = $('#map'); if (!first && this.y != null) m.scrollTop = this.y; m.onscroll = () => this.sync(); place(); },
  sync(snap) { const m = $('#map'); if (!m) return; this.y = m.scrollTop; const z = this.y / PX - .5; scenes.map.scrollTo(z, snap); const c = z > 37.5 ? 1 : 0; if (c !== ch) { ch = c; const k = CHAPTERS[c], b = $('.banner'); b.className = `banner c${k.n}`; b.innerHTML = b.innerHTML.replace(/챕터 \d/, `챕터 ${k.n}`).replace(/<\/small><b>[^<]*<\/b>/, `</small><b>${k.name}</b>`).replace(/별 <b>\d+<\/b>/, `별 <b>${totalStars(k.n)}</b>`); } },
  leave() { eng.after = null; },
});
const zTop = k => Math.max(0, (padPos(k).z - .5) * PX);
function place() { // 글자표와 말풍선을 3D 발판 위치에 붙여요
  const M = scenes.map, at = (e, v, dy = 0) => { const p = M.screen(v), on = p.y > -80 && p.y < eng.h + 60; e.style.visibility = on ? '' : 'hidden'; if (on) e.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y + dy).toFixed(1)}px) translate(-50%, 0)`; };
  $$('#mapl [data-p]').forEach(e => at(e, V3.copy(padPos(+e.dataset.p)).setZ(padPos(+e.dataset.p).z + (STAGE[STAGES[+e.dataset.p].id].boss ? .95 : .72))));
  $$('#mapl [data-c]').forEach(e => at(e, V3.copy(CHEST(+e.dataset.c)).setZ(CHEST(+e.dataset.c).z + .5)));  const w = $('#popw'); if (w && pick) { const p = M.screen(V3.copy(padPos(STAGE[pick].k)).setY(1.15)), x = Math.max(108, Math.min(eng.w - 108, p.x)); w.style.visibility = p.y > 120 && p.y < eng.h + 120 ? '' : 'hidden'; w.style.transform = `translate(${x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`; w.style.setProperty('--ax', `${(p.x - x).toFixed(0)}px`); }
}
on({
  'st-pick': v => { if (!stageOpen(v)) { const k = STAGES[STAGE[v].k - 1]; toast(`${k.id}을(를) 깨면 열려요`); sfx('miss'); return; } pick = pick === v ? null : v; $('#popw').innerHTML = pick ? card(pick) : ''; place(); const m = $('#map'); if (pick) { m.scrollTo({ top: zTop(STAGE[v].k), behavior: 'smooth' }); scenes.map.walkTo(STAGE[v].k); sfx('jump'); } },
  'st-go': v => startStage(v),
  'st-entry': () => entriesLeft() > 0 ? modal({ title: `오늘 ${entriesLeft()}번 남았어요`, body: `하루 ${STORY_FREE}번 제한<br>광고 및 입장권으로 재입장 가능` }) : noEntry(),
  chest: v => { const i = +v, s = chestState(i); if (s === 'lock') { toast(`${i + 1}-5를 깨면 열 수 있어요`); return; } if (s === 'open') { toast('이미 연 상자예요'); return; } S.boxes[i] = 1; S.coin += 80; S.cloud += 3; save(); sfx('pop'); scenes.map.o.chest[i] = 'open'; modal({ title: '보물상자를 열었어요!', body: `<div class="rws"><div class="rw">${cur('coin')}<span>코인</span><b>+80</b></div><div class="rw">${cur('cloud')}<span>구름담요</span><b>+3</b></div></div>`, btns: [{ t: '받기', f: () => draw() }] }); },
});

/* ---------- S-03 도전: 종목별 3D 무대(레이싱 ↔ 한계 돌파). 순위는 작은 「순위」 버튼을 눌러야 보여요 ---------- */
const CH = ['race', 'limit']; let ck = 'race', rk = 'race';
const val = (k, v) => v == null ? '기록 없음' : k === 'race' ? `${(+v).toFixed(1)}초` : `${v}회`;
const chStage = (slide = 0) => showScene(scenes.show, { ...me(), stage: ck, pose: ck === 'race' ? 'run' : CHALLENGES.limit.move, bg: ck === 'race' ? 'sky' : 'gym', view: [.42, 7.4], auto: false, ry: ck === 'race' ? .5 : .25, slide });
const rankHtml = () => {
  const mine = S.challenge[rk], rows = GLOBAL_RANK[rk], beat = mine == null ? -1 : rows.findIndex(r => rk === 'race' ? mine < r[2] : mine > r[2]), all = rows.slice(); if (beat >= 0) all.splice(beat, 0, [S.name, S.animal, mine, 1]); const my = mine == null ? null : beat >= 0 ? beat + 1 : rk === 'race' ? Math.max(6, Math.round(6 + (mine - 49) * 13)) : Math.max(6, Math.round(6 + (81 - mine) * 6.1));
  return `<div class="row sb rk-h"><p class="week">${ic('clock')}이번 주 <b>${weekRange()}</b></p><div class="mini-seg">${CH.map(v => `<button class="${rk === v ? 'on' : ''}" data-a="ch-rk" data-v="${v}">${v === 'race' ? '레이싱' : '한계 돌파'}</button>`).join('')}</div></div><div class="rank">${all.slice(0, 5).map((r, i) => `<div class="${r[3] ? 'me' : ''}"><b>${i + 1}</b><span class="av xs">${th('a', r[1] + ':basic')}</span><span class="grow">${esc(r[0])}${r[3] ? ' (나)' : ''}</span><em>${val(rk, r[2])}</em></div>`).join('')}${beat < 0 ? `<div class="me"><b>${my ?? '-'}</b><span class="av xs">${th('a', S.animal + ':' + me().skin)}</span><span class="grow">${esc(S.name)} (나)</span><em>${val(rk, mine)}</em></div>` : ''}</div>`;
};
const openRank = () => { rk = ck; sheet('전체 순위', rankHtml); };
screen('challenge', {
  code: 'S-03', title: '도전 모드', over: true, tab: 'ex', cls: 'chal',
  html: () => {
    const C = CHALLENGES[ck], n = S.challenge[ck + 'Step'], i = CH.indexOf(ck), o = CHALLENGES[CH[1 - i]], nx = C.steps[n];
    return `<div class="g-top">${head('운동')}${exSeg('challenge')}<div class="ch-hd"><p class="week">${ic('clock')}이번 주 종목 <b>${weekRange()}</b></p><button class="ch-rk" data-a="ch-rank" aria-label="${C.name} 순위 보기">${ic('medal')}<span>순위</span></button></div><div class="g-name"><h3>${C.name}</h3><p>${C.sub}</p><div class="g-dots" role="img" aria-label="종목 2개 중 ${i + 1}번째">${CH.map(k => `<i class="${k === ck ? 'on' : ''}"></i>`).join('')}</div></div></div>
    <button class="g-arr l" data-a="ch-nav" data-v="-1" aria-label="이전 종목: ${o.name}">${ic('back')}</button><button class="g-arr r" data-a="ch-nav" data-v="1" aria-label="다음 종목: ${o.name}">${ic('next')}</button>
    <section class="g-bot ch-bot ${ck}"><div class="row sb"><span class="row ch-my">${ic('flag')}내 최고 기록</span><b class="num ch-best">${val(ck, S.challenge[ck])}</b></div><div class="ch-st">${C.steps.map((s, j) => `<i class="${j < n ? 'on' : j === n ? 'nx' : ''}">${j < n ? ic('check') : ''}<b>${s}${C.unit}</b><small>${cur('coin', 's')}${C.reward[j]}</small></i>`).join('')}</div><p class="tiny">${nx != null ? `다음 목표 <b>${nx}${C.unit}${ck === 'race' ? ' 안에 들어오기' : ' 넘기기'}</b> · 이루면 코인 ${C.reward[n]}` : '이번 주 목표를 모두 이뤘어요'}</p>${ON.ghost && ck === 'race' ? `<div class="row sb ch-gh"><span>지난 내 기록과 달리기</span>${sw(S.set.ghost, 'ch-ghost', '지난 내 기록과 달리기')}</div>` : ''}<button class="btn big wide ${ck === 'race' ? 'blue' : ''}" data-a="ch-go" data-v="${ck}">도전하기</button></section>`;
  },
  init(p) { if (p.k) ck = p.k; this.rank = !!p.rank; }, enter() { setMood('home'); chStage(); }, mount(p, first) { if (first && this.rank) { this.rank = false; openRank(); } },
});
on({ 'ch-ghost': () => { S.set.ghost = !S.set.ghost; save(); draw(); }, 'ch-go': v => startChallenge(v), 'ch-nav': v => { ck = CH[(CH.indexOf(ck) + +v + 2) % 2]; chStage(+v); sfx('tap'); draw(); }, 'ch-rank': openRank, 'ch-rk': v => { rk = v; redrawSheet(); } });

/* ---------- S-04 미니게임: 동작 고르기 ---------- */
const openAt = id => { const s = STAGES.find(x => x.open.includes(id)); return s ? s.id : null; };
screen('mini', {
  code: 'S-04', title: '미니게임 모드', tab: 'ex',
  html: () => { const open = MOVES.filter(m => S.moves.includes(m.id)), rest = MOVES.filter(m => !S.moves.includes(m.id)), soon = rest.slice(0, 6); return `${head('운동')}${exSeg('mini')}<div class="card tight"><div class="row sb"><h3>열린 동작</h3><b class="num">${open.length} / 50</b></div>${bar(open.length, 50, 'mint')}</div>
    <div class="g3">${open.map(m => `<button class="cell" data-a="mini-go" data-v="${m.id}"><span>${th('m', m.id)}</span><b>${m.name}</b><small>${m.part}</small></button>`).join('')}${soon.map(m => `<button class="cell lock" data-a="mini-lock" data-v="${m.id}"><span>${th('m', m.id)}${ic('lock')}</span><b>${m.name}</b><small>${openAt(m.id)} 클리어</small></button>`).join('')}${rest.length > 6 ? Array.from({ length: Math.min(rest.length - 6, 6) }, () => '<div class="cell no"><span><em>?</em></span><b>비밀 동작</b><small></small></div>').join('') : ''}</div>`; },
  enter() { setMood('home'); },
});
on({
  'mini-go': v => modal({ pic: th('m', v), title: MOVE[v].name, body: `${MOVE[v].part} · 30초`, btns: [{ t: '닫기', c: 'white' }, { t: '바로 하기', f: () => startMini(v) }] }),
  'mini-lock': v => modal({ pic: th('m', v), title: `${MOVE[v].name}은(는) 잠겨 있어요`.replace('은(는)', /[가-힣]$/.test(MOVE[v].name) && (MOVE[v].name.charCodeAt(MOVE[v].name.length - 1) - 44032) % 28 ? '은' : '는'), body: `스토리 ${openAt(v)}을 깨면 열려요.`, col: true, btns: [{ t: `${price('coin', MOVE_PRICE)} 으로 열기`, f: () => { if (!pay('coin', MOVE_PRICE)) { needMoney('coin'); return false; } S.moves.push(v); save(); sfx('pop'); draw(); toast(`${MOVE[v].name} 동작을 열었어요`); } }, { t: '닫기', c: 'white' }] }),
});
