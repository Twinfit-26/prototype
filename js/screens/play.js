/* S-18 운동 중 (스토리 · 도전 · 미니게임 · 보스 · 대결 · 협동) 과 S-16 결과 */
import { $, $$, bar, clearHist, closeModal, cur, draw, esc, fmt, go, ic, modal, on, price, screen, stars, th, toast, needMoney, back } from '../ui.js';
import { S, MOCK, adTicket, buyTicket, diffK, dkey, entriesLeft, finish, friendOf, nowStage, save, stageOpen, useEntry, markGuide, rewardText, sayAs, ghostOn, touch } from '../state.js';
import { FRIENDS, STAGE, STAGES, CHAPTERS, CHALLENGES, MOVE, MOVES, ANIMAL, AD_STORY_MAX, TICKET_PRICE, RARITY } from '../data.js';
import { eng, hideScene, hitStop, showScene, clamp } from '../three/core.js';
import { COMBO_HEX, comboStep } from '../three/run.js';
import { scenes, me } from '../scenes.js';
import { setEnergy, setMood, sfx, vibe } from '../audio.js';
import { buildLevel, timeLeft } from '../level.js';
import { BossFight, POWER } from '../boss.js';
import { Coop, friendAt } from '../gimmick.js';
import { countVoice, hush, speak } from '../voice.js';
import { hrInfo } from '../heart.js';
import { levelUp } from '../levelup.js';
import { shareCard } from '../share.js';

/* ---------- 시작하기 ---------- */
let G = null;                       // 지금 하는 운동
const KIND = { jump: { n: '점프', i: 'up' }, squat: { n: '스쿼트', i: 'down' }, punch: { n: '펀치', i: 'fist' }, side: { n: '옆으로', i: 'side' }, run: { n: '달리기', i: 'run' } };
const kName = k => k === 'jump' && S.protect ? '무릎 들기' : KIND[k].n, kIcon = k => k === 'jump' && S.protect ? 'knee' : KIND[k].i;

export function startStage(id, o = {}) {
  const st = STAGE[id]; if (!stageOpen(id)) { sfx('deny'); toast('앞 스테이지를 깨면 열려요'); return; }
  if (!o.tutorial && !o.free) { if (entriesLeft() <= 0) { noEntry(id); return; } useEntry(); }
  begin({ mode: 'story', stage: id, tutorial: o.tutorial, title: `스토리 ${id}`, kind: st.boss ? 'boss' : 'run', retry: o.retry || 0 });
}
export function noEntry(id) {
  sfx('deny');
  const left = AD_STORY_MAX - S.daily.adStory;
  modal({ title: '오늘 입장 횟수를 다 썼어요', body: `하루 3번 제한<br>광고 및 입장권으로 재입장 가능`, col: true, btns: [
    { t: `입장권 사기 ${price('coin', TICKET_PRICE)}`, f: () => { if (!buyTicket()) { needMoney('coin'); return false; } sfx('coin'); toast('입장권을 샀어요'); if (id) startStage(id); else draw(); } },
    { t: left > 0 ? `광고 보고 1번 더 (${left}번 남음)` : '오늘 광고는 다 봤어요', c: 'green', off: left <= 0, f: () => { watchAd(() => { adTicket(); if (id) startStage(id); else draw(); }); return false; } }, { t: '다음에 할게요', c: 'link' }] });
}
export function watchAd(done) { let n = 3; modal({ title: '광고 자리', lock: true, body: '<p class="num adn" id="adn">3</p>', btns: [{ t: '끝날 때까지 기다려요', c: 'white', off: true }] }); const t = setInterval(() => { n--; const e = $('#adn'); if (!e) { clearInterval(t); return; } e.textContent = n; if (n <= 0) { clearInterval(t); closeModal(); sfx('coin'); done(); } }, 700); }
export const startChallenge = k => begin({ mode: k, title: CHALLENGES[k].name, kind: k === 'race' ? 'run' : 'limit', move: CHALLENGES[k].move });
export const startMini = id => begin({ mode: 'mini', title: `미니게임 ${MOVE[id].name}`, kind: 'mini', move: id });
export const startDuel = fid => { const f = friendOf(fid); const pool = S.moves.length > 2 ? S.moves : ['squat', 'punch', 'jump'], a = pool[Math.floor(Math.random() * pool.length)], rest = pool.filter(m => m !== a); begin({ mode: 'duel', title: '대결', kind: 'duel', foe: f, moves: [a, rest[Math.floor(Math.random() * rest.length)]], round: 0, my: [0, 0, 0], op: [0, 0, 0], fromLobby: true }); };
export const startCoop = ids => begin({ mode: 'coop', title: '협동 보스', kind: 'coop', mates: ids.map(friendOf), fromLobby: true });
let seenSafe = false;
const pals = () => FRIENDS.filter(f => f.animal !== S.animal);   // 같이 뛰어 주는 동물 친구들 (레이싱 앞 친구 · 한계 돌파)
function begin(g) { G = { phase: 'ready', reps: 0, sec: 0, score: 0, combo: 0, ...g }; go('play'); }

/* ---------- 화면 ---------- */
const padBtn = (k, label, icon, c = '') => `<button class="pb ${c}" data-k="${k}" aria-label="${label}">${ic(icon)}<span>${label}</span></button>`;
const runPad = race => `<div class="pad">${padBtn('left', '왼쪽', 'left', 'arrow')}${padBtn('squat', '스쿼트', 'down', 'c-squat')}${race ? padBtn('run', '달리기', 'run', 'c-run') : padBtn('punch', '펀치', 'fist', 'c-punch')}${padBtn('jump', kName('jump'), kIcon('jump'), 'c-jump')}${padBtn('right', '오른쪽', 'right', 'arrow')}</div>`;
const repPad = (name, hint = '') => `<div class="pad one"><button class="rep" data-k="rep"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle id="rr" cx="50" cy="50" r="46"/></svg><b>${name}</b></button>${hint ? `<p class="pad-h">${hint}</p>` : ''}</div>`;
const camBox = () => `<button id="cam" data-a="cam-away" aria-label="카메라 칸. 누르면 화면 밖으로 나간 상황을 볼 수 있어요"><canvas width="132" height="170"></canvas><span>${ic('cam')}기기 안</span></button>`;
const topBar = mid => `<div class="h-top"><div class="h-name"><b>${G.title}</b><div id="h-sub"></div></div><div class="h-mid">${mid}</div><button class="h-quit" data-a="quit">그만하기</button></div>`;
screen('play', {
  code: 'S-18', title: '운동 중', over: true, noHist: true, cls: 'play',
  html: () => {
    const k = G.kind === 'duel' ? (G.round === 2 ? 'run' : 'duel') : G.kind; let top = '', pad = '', info = '';
    if (k === 'run') { const race = G.mode !== 'story', long = !race && !G.tutorial; top = topBar(G.mode === 'duel' ? duelScore() : `<b class="h-big" id="h-score">${race ? '0.0' : '0'}</b>${race ? '<small>초</small>' : '<div class="sline"><i id="h-sl"></i><em style="left:50%"></em><em style="left:78%"></em></div>'}`); pad = runPad(race); info = `<div class="h-info">동작 <b id="h-reps">0</b>회<i></i>${long ? '남은 시간 <b id="h-left">-</b>' : '남은 거리 <b id="h-left">-</b>m'}</div>${long ? `<div class="phs" id="h-phs"></div><div id="ph-b" aria-live="polite"></div>` : ''}${race ? `<div class="draft"><span>뒤따르기</span><div><i id="h-dr"></i></div></div><button class="dash" id="h-dash" data-k="punch" hidden>${ic('fist')}치고 나가기</button>` : ''}${race ? '<div class="power"><span>속도</span><div><i id="h-pw"></i></div></div>' : ''}${G.mode === 'race' && ghostOn() && S.challenge.race != null ? '<div class="gap" id="h-gap">지난 내 기록과 함께 달려요</div>' : ''}`; }
    else if (k === 'mini') { top = topBar('<b class="h-big" id="h-time">30</b><small>초</small>'); pad = repPad(MOVE[G.move].name); info = '<div class="h-count"><b id="h-reps">0</b><span>회</span></div>'; }
    else if (k === 'limit') { top = topBar('<div class="gauge"><i id="h-ga"></i></div>'); pad = repPad(MOVE[G.move].name); info = `<div class="h-count"><b id="h-reps">0</b><span>회</span></div><div class="steps" id="h-steps">${CHALLENGES.limit.steps.map(s => `<i data-s="${s}">${s}</i>`).join('')}</div>`; }
    else if (k === 'duel') { top = topBar(duelScore()); pad = repPad(MOVE[G.moves[G.round]].name, `${G.round + 1}판 · 동작 한계 돌파`); info = '<div class="h-count small"><b id="h-time">15</b><span>초</span></div>'; }
    else if (k === 'coop') { top = topBar(`<div class="bosshp"><span>악몽 고래</span><div><i id="h-hp" style="width:100%"></i></div></div>`); pad = `<div id="bpad">${repPad('스쿼트')}</div>`; info = `<div class="h-count small"><b id="h-time">45</b><span>초</span></div><div class="mates">${[{ name: '나', animal: S.animal, skin: me().skin }, ...G.mates].map((m, i) => `<div><span class="av xs">${th('a', m.animal + ':' + m.skin)}</span><b data-m="${i}">0</b></div>`).join('')}<div class="sync" id="h-sync">합체<i></i><i></i><i></i><i></i></div></div>`; }
    else if (k === 'boss') { const c = CHAPTERS[STAGE[G.stage].ch - 1]; top = topBar(`<div class="bosshp"><span>${c.bossName}</span><div><i id="h-hp" style="width:100%"></i><u></u></div></div>`); pad = '<div id="bpad"></div>'; info = ''; }
    return `${top}${camBox()}<div id="h-hr" class="hr" hidden></div><div id="next" hidden></div><div id="grade" aria-live="polite"></div>${info}${pad}<div id="ov"></div>`;
  },
  enter() { ready(); }, mount() { bindPad(); hearts(); },
  leave() { eng.after = null; clearTimeout(G && G.tm); held = null; hush(); },
});
const duelScore = () => `<div class="vs"><div><small>나</small><b id="v-my">${fmt(sum(G.my))}</b></div><i>${G.round + 1}판</i><div><small>${esc(G.foe.name)}</small><b id="v-op">${fmt(sum(G.op))}</b></div></div>`;
const sum = a => a.reduce((x, y) => x + y, 0), set = (q, v) => { const e = $(q); if (e && e.textContent !== String(v)) e.textContent = v; }, wid = (q, v) => { const e = $(q); if (!e) return; if (q === '#h-pw') e.style.setProperty('--c', (1 - clamp(v, 0, 1)) * 100 + '%'); else e.style.width = clamp(v, 0, 1) * 100 + '%'; };
function hearts() { const e = $('#h-sub'); if (!e) return; const n = G.kind === 'boss' ? (G.F ? G.F.hearts : 3) : G.mode === 'story' && !G.tutorial ? (scenes.run.st ? scenes.run.st.hearts : 3) : null; e.innerHTML = n == null ? '' : `<span class="hearts" role="img" aria-label="하트 ${n}개">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">${ic('heart')}</span>`).join('')}</span>`; }

/* ---------- 장면 준비 ---------- */
/* 지난 내 최고 기록 (레이싱). 자세한 달리기 기록이 없으면 고른 빠르기로 달려요. 설정과 도전 화면에서 끌 수 있어요 */
const myGhost = () => G.mode === 'race' && ghostOn() && S.challenge.race != null ? { best: S.challenge.race, tr: S.ghost && S.ghost.v === S.challenge.race ? S.ghost.tr : [0] } : null;
function setScene() {
  const k = G.kind === 'duel' ? (G.round === 2 ? 'run' : 'duel') : G.kind, A = scenes.arena, R = scenes.run;
  if (k === 'run') {
    const st = STAGE[G.stage], ch = st && CHAPTERS[st.ch - 1], o = { ...me(), protect: S.protect };
    const sp = G.mode === 'story' ? (G.tutorial ? 6.4 : st.speed) * (.94 + diffK() * .06) : 7.2, lv = G.mode === 'story' && !G.tutorial ? buildLevel({ speed: sp, n: st.n, ch: st.ch, seed: st.k * 7 + 3, monsters: ch.monster, scale: MOCK.quick ? .1 : 1 }) : null;   // 10분 한 판의 짜임 (목업의 '준비 화면 건너뛰기'를 켜면 1분)
    if (G.mode === 'story') Object.assign(o, { level: lv, mode: G.tutorial ? 'tutorial' : 'story', theme: st.theme, len: lv ? lv.len : 128, speed: sp, seed: st.k * 7 + 3, monsters: ch.monster, teach: G.tutorial, kinds: G.tutorial ? ['side', 'jump', 'squat', 'punch'] : st.n < 2 ? ['jump', 'squat', 'punch'] : ['jump', 'squat', 'punch', 'side', 'punch'] });
    else Object.assign(o, { mode: G.mode === 'duel' ? 'duel' : 'race', theme: G.mode === 'duel' ? 'beach' : 'dusk', len: G.mode === 'duel' ? 180 : 400, speed: 7.2, seed: 31, kinds: ['jump', 'side', 'squat', 'side'], rival: G.mode === 'duel' ? G.foe : null, pace: G.mode === 'race' ? pals()[0] : null, draft: true });
    G.pb = ghostOn() && G.mode === 'race' ? S.challenge.race : null; o.ghost = myGhost(); showScene(R, o); R.ev = runEvent; setMood('run'); return;
  }
  const m = me(), foe = G.foe, P = k === 'duel' ? [m, { animal: foe.animal, skin: foe.skin }] : k === 'coop' ? [m, ...G.mates.map(f => ({ animal: f.animal, skin: f.skin }))] : [m];
  showScene(A, { layout: { mini: 'solo', limit: 'solo', boss: 'boss', duel: 'duel', coop: 'coop' }[k], theme: k === 'boss' ? STAGE[G.stage].theme : k === 'coop' ? 'beach' : k === 'limit' ? 'dusk' : 'forest', players: P, boss: k === 'boss' ? CHAPTERS[STAGE[G.stage].ch - 1].boss : k === 'coop' ? 'whale' : null });
  setMood(k === 'boss' || k === 'coop' ? 'boss' : 'run');
}
const kindNow = () => G.kind === 'duel' ? (G.round === 2 ? 'run' : 'duel') : G.kind;
function ready() {
  setScene(); G.k = kindNow(); G.last = -9; G.away = false; eng.after = frame; if (G.kind === 'boss') { G.F = null; hearts(); } G.phase = 'ready'; if (G.kind !== 'boss') hearts();
  if (G.kind === 'duel' && G.round > 0) { intro(); return; }
  if (MOCK.quick) { count(); return; }
  if (seenSafe || G.fromLobby) check(); else safe();
}
/* 안전 안내 (EX-12) */
function safe() {
  $('#ov').innerHTML = `<div class="ovc"><h2>시작하기 전에</h2><ul class="safe"><li>${ic('target')}<span>주변 1.5m 안에 부딪칠 물건이 없는지 봐요</span></li><li>${ic('shield')}<span>미끄럽지 않은 바닥에서 해요</span></li><li>${ic('heart')}<span>아프거나 어지러우면 바로 멈춰요</span></li></ul>${S.protect ? '<p class="tag">무릎·허리 보호 켜짐: 점프 대신 무릎 들기</p>' : ''}<button class="btn big wide" data-a="pl-check">카메라 확인하기</button><button class="btn link" data-a="quit-now">나가기</button></div>`;
}
/* 카메라 인식 확인 (EX-01): 전신이 보여야 시작해요 */
function check() {
  seenSafe = true; const L = ['온몸이 보여요', '밝기가 좋아요', '공간이 넉넉해요'];
  $('#ov').innerHTML = `<div class="ovc"><h2>온몸이 보이게 서요</h2><div class="look" id="look"><canvas width="220" height="250"></canvas><i></i></div><ul class="chk">${L.map(t => `<li>${ic('check')}${t}</li>`).join('')}</ul></div>`;
  let n = 0; const c = $('#look canvas').getContext('2d'), t0 = performance.now(), me_ = G;
  const anim = () => { if (G !== me_ || !$('#look')) return; const p = Math.min(1, (performance.now() - t0) / 1500), fail = MOCK.camFail; c.clearRect(0, 0, 220, 250); man(c, 110, fail ? 210 : 150 + (1 - p) * 70, fail ? 1.9 : 1.02 + (1 - p) * .85, 'idle', performance.now() / 1000, fail ? '#FF8A7A' : p >= 1 ? '#8CFFC9' : '#FFE08A'); requestAnimationFrame(anim); }; anim();
  const step = () => { if (G !== me_ || !$('#look')) return; if (MOCK.camFail) { camFail(); return; } const l = $$('.chk li'); if (n < 3) { l[n].classList.add('ok'); sfx('step'); n++; G.tm = setTimeout(step, n === 3 ? 450 : 420); if (n === 3) $('#look').classList.add('ok'); } else warm(); }; G.tm = setTimeout(step, 1100);
}
/* 준비 운동 (20초): 앱을 끈 뒤 4시간이 지나고 처음 하는 운동 앞에만. 끝내거나 건너뛰면 자정이 지나도 이어서 할 때는 안 나와요.
   튜토리얼 · 친구와 하는 운동에서는 빼요. 설정에서 끌 수 있어요 */
const WARM = [['stretch', '기지개 켜기', '두 팔을 위로 쭉 뻗어요', .7], ['circle', '팔 돌리기', '어깨를 크게 천천히 돌려요', .6], ['twist', '몸통 비틀기', '허리를 좌우로 부드럽게 돌려요', .55], ['walk', '제자리 걷기', '무릎을 가볍게 들어요', .7]], WARM_SEC = 5;
function warm() {
  touch(); if (!S.set.warm || S.warmed || G.tutorial || G.fromLobby || G.mode === 'duel' || G.mode === 'coop') { count(); return; }
  const me_ = G, A = G.warmA = G.k === 'run' ? scenes.run.actor : scenes.arena.actors[0]; if (G.k === 'run') scenes.run.st.warm = 1; let i = -1, left = 0;
  const tick = () => {
    if (G !== me_ || !$('#ov')) return;
    if (left <= 0) { i++; if (i >= WARM.length) { count(); return; } left = WARM_SEC; const [pose, name, sub, speed] = WARM[i]; A.play(pose, { speed }); sfx('step'); speak(name);
      $('#ov').innerHTML = `<div class="warm"><p class="warm-k">준비 운동 ${i + 1} / ${WARM.length}</p><div class="row sb"><div><h2>${name}</h2><p class="sub">${sub}</p></div><b class="num" id="w-n">${left}</b></div><div class="warm-b">${WARM.map((_, j) => `<i class="${j < i ? 'on' : j === i ? 'now' : ''}"></i>`).join('')}</div><button class="btn white wide" data-a="warm-skip">건너뛰고 시작하기</button></div>`; }
    else set('#w-n', left);
    left--; G.tm = setTimeout(tick, 1000);
  }; tick();
}
function camFail() { $('#ov').innerHTML = `<div class="ovc"><h2>몸을 인식하지 못했어요</h2><ul class="safe"><li>${ic('cam')}<span>카메라 권한이 켜져 있나요?</span></li><li>${ic('star')}<span>방이 너무 어둡지 않나요?</span></li><li>${ic('target')}<span>두세 걸음 뒤로 물러설 수 있나요?</span></li></ul><button class="btn big wide" data-a="pl-check">다시 확인하기</button><button class="btn link" data-a="quit-now">나가기</button></div>`; sfx('fail'); }
function intro() { const n = G.round === 2 ? '레이싱' : MOVE[G.moves[G.round]].name; $('#ov').innerHTML = `<div class="rnd"><small>${G.round + 1}판</small><b>${n}</b></div>`; G.tm = setTimeout(count, 1300); }
function count() {
  if (G.warmA) { S.warmed = true; save(); if (G.k === 'run') scenes.run.st.warm = 0; G.warmA.play(G.k === 'run' ? 'stretch' : 'idle'); G.warmA = null; }
  const me_ = G; let n = 3; const o = $('#ov'); const tick = () => { if (G !== me_ || !o.isConnected) return; if (n > 0) { o.innerHTML = `<div class="cnt"><b>${n}</b></div>`; sfx('count'); if (!MOCK.quick) speak(['', '하나', '둘', '셋'][n], { rate: 1.4 }); n--; G.tm = setTimeout(tick, MOCK.quick ? 260 : 720); } else { o.innerHTML = '<div class="cnt go"><b>출발!</b></div>'; sfx('go'); speak('출발!'); vibe(40); play(); G.tm = setTimeout(() => { if (o.isConnected && G === me_ && G.phase === 'play') o.innerHTML = ''; }, 650); } }; tick();
}
function play() {
  G.phase = 'play'; G.t = 0; G.last = -9; G.sec = G.sec || 0; const k = G.k = kindNow();
  if (k === 'run') { scenes.run.start(); if (G.mode === 'duel') G.t = 0; } if (k === 'limit') G.gauge = 1; if (k === 'coop') { G.bhp = G.bmax = 66 + G.mates.length * 42; G.C = new Coop(coopEvent); sfx('boss_in'); G.counts = [0, ...G.mates.map(() => 0)]; G.bt = G.mates.map(() => 0); } if (k === 'boss') bossStart();
  eng.after = frame;
}

/* ---------- 매 프레임 ---------- */
const DUR = { mini: 30, duel: 15, coop: 45 };
/* 심박수 흉내: 안내판에서 켜면 카메라 칸 아래에 보이고, 달리기 속도가 달라져요 (친구와 겨루는 판은 속도는 그대로) */
function hrFrame(dt) {
  const e = $('#h-hr'), b = MOCK.hr, st = G.k === 'run' ? scenes.run.st : null; if (st) st.hrm = b == null || G.mode === 'duel' ? 1 : hrInfo(b).mul; if (!e) return; e.hidden = b == null; if (b == null) return;
  const z = hrInfo(b); if (e.dataset.v !== String(b)) { e.dataset.v = b; e.className = `hr z${z.k}`; e.innerHTML = `${ic('heart')}<b class="num">${b}</b><small>${z.name}</small>`; e.firstChild.style.animationDuration = `${(60 / b).toFixed(2)}s`; }
  if (G.phase !== 'play') return; G.hrT = (G.hrT || 0) + dt; G.hrS = (G.hrS || 0) + b * dt; G.hrM = Math.max(G.hrM || 0, b);
}
function frame(dt) {
  if (!G) return; const k = G.k; camDraw(); hrFrame(dt);
  if (G.phase !== 'play') return;
  if (k === 'run') { runFrame(dt); return; }
  if (G.away && k !== 'duel' && k !== 'coop') return; G.t += dt; G.sec += dt;
  if (k === 'mini') { set('#h-time', Math.ceil(Math.max(0, DUR.mini - G.t))); if (!G.near && G.t >= DUR.mini - 10) G.near = speak(sayAs('10초 남았어!'), { low: true }); if (G.t >= DUR.mini) end({ move: G.move }); }
  if (k === 'limit') { G.gauge -= dt * (.15 + G.reps * .0042) / diffK(); wid('#h-ga', G.gauge); $('#h-ga').classList.toggle('low', G.gauge < .3); if (G.gauge <= 0) end({ value: G.reps }); }
  if (k === 'duel') { set('#h-time', Math.ceil(Math.max(0, DUR.duel - G.t))); G.ot = (G.ot || 0) + dt; const iv = .72 / G.foe.skill; if (G.ot > iv) { G.ot -= iv * (.8 + Math.random() * .4); G.op[G.round] += 100; scenes.arena.rep(1, MOVE[G.moves[G.round]].arch, .44); set('#v-op', fmt(sum(G.op))); } if (G.t >= DUR.duel) nextRound(); }
  if (k === 'coop') { set('#h-time', Math.ceil(Math.max(0, DUR.coop - G.t))); G.mates.forEach((m, i) => { G.bt[i] += dt; const iv = 1.05 / m.skill; if (G.bt[i] > iv) { G.bt[i] -= iv * (.8 + Math.random() * .4); coopHit(i + 1); } }); if (G.phase === 'play') coopFrame(dt); if (G.phase === 'play' && G.t >= DUR.coop) end({ win: false }); }
  if (k === 'boss') bossFrame(dt);
  const r = $('#rr'); if (r) r.style.strokeDashoffset = 289 * (1 - clamp((G.sec - G.last) / .34, 0, 1));
}
function runFrame() {
  const R = scenes.run, s = R.st; G.sec = s.t; const n = R.next(), e = $('#next');
  if (G.mode === 'story') { set('#h-score', fmt(s.score)); wid('#h-sl', s.score / s.max); } else if (G.mode === 'race') { set('#h-score', s.t.toFixed(1)); wid('#h-pw', s.power); } else { wid('#h-pw', s.power); G.my[2] = Math.round(s.dist) * 10; G.op[2] = Math.round(Math.min(s.len, R.rival.dist)) * 10; set('#v-my', fmt(sum(G.my))); set('#v-op', fmt(sum(G.op))); }
  set('#h-reps', s.reps); if (s.level) { const q = Math.ceil(timeLeft(s.level.phases, s.dist)); set('#h-left', `${q / 60 | 0}:${String(q % 60).padStart(2, '0')}`); } else set('#h-left', Math.max(0, Math.round(s.len - s.dist)));
  if (s.draft) { const d = s.draft, b = $('#h-dash'); wid('#h-dr', d.g); if (b && b.hidden === d.g >= 1) { b.hidden = d.g < 1; if (d.g >= 1) { sfx('good'); speak('펀치!', { low: true }); } } }
  if (R.gap != null && s.t > 1) { const g = R.gap, el = $('#h-gap'); set('#h-gap', Math.abs(g) < .1 ? '지난 기록과 나란히!' : g > 0 ? `지난 기록보다 ${g.toFixed(1)}초 앞서요` : `지난 기록보다 ${(-g).toFixed(1)}초 늦어요`); if (el) el.classList.toggle('lag', g < -.1); }
  if (!G.near && !s.over && s.len - s.dist < 45) G.near = speak(sayAs('거의 다 왔어!'), { low: true });
  if (!e) return; if (!n || n.d > (n.k === 'fork' ? 60 : 26) || s.over) { e.hidden = true; $$('.pb.hot').forEach(b => b.classList.remove('hot')); if (G.mode !== 'story' && !s.over) $('.pb.c-run').classList.add('hot'); return; }
  if (n.k === 'fork') { const q = 'fork' + s.lane; e.hidden = false; if (e.dataset.sig !== q) { if (!/^fork/.test(e.dataset.sig || '')) speak('갈림길이에요. 왼쪽은 쉬운 길, 오른쪽은 별이 많은 길!'); e.dataset.sig = q; e.className = 'k-side now'; e.innerHTML = `<span class="ni">${ic('side')}</span><div><small>갈림길 · ${s.lane > 0 ? '별 많은 길' : '쉬운 길'}</small><b>← 쉬운 길<br>별 많은 길 →</b></div><i></i>`; } e.lastElementChild.style.transform = `scaleX(${n.near})`; return; }
  const dir = n.k === 'side' ? (n.free < n.lane ? 'left' : n.free > n.lane ? 'right' : null) : null, key = n.k === 'side' ? dir || 'ok' : n.k, sig = key + n.now;
  e.hidden = false; if (e.dataset.sig !== sig) { e.dataset.sig = sig; if (!n.now && key !== 'ok') speak(n.k === 'side' ? (dir === 'left' ? '왼쪽!' : '오른쪽!') : kName(n.k) + '!', { rate: 1.3 }); e.className = `${n.now ? 'now' : ''} k-${n.k}`; e.innerHTML = `<span class="ni">${ic(dir || (key === 'ok' ? 'check' : kIcon(n.k)))}</span><div><small>${n.now && key !== 'ok' ? '지금!' : '다음 동작'}</small><b>${n.k === 'side' ? (dir === 'left' ? '왼쪽으로' : dir === 'right' ? '오른쪽으로' : '그대로!') : kName(n.k)}</b></div><i></i>`; $$('.pb').forEach(b => b.classList.toggle('hot', n.now && b.dataset.k === key)); }
  e.lastElementChild.style.transform = `scaleX(${n.near})`;
}
const WORD = { perfect: '완벽해요!', good: '좋아요', miss: '앗!' };
function grade(g, extra = '') { const e = $('#grade'); if (!e) return; e.innerHTML = `<b class="${g}">${WORD[g]}</b>${extra}`; e.firstChild.getAnimations && e.firstChild.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 1, offset: .7 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 780, fill: 'forwards' }); }
/* 구간 이름: 화면 위쪽에 잠깐 떴다 사라져요 */
function banner(t, sub = '') { const e = $('#ph-b'); if (e) e.innerHTML = `<b>${t}</b>${sub ? `<span>${sub}</span>` : ''}`; }
function phaseShow(p) { const L = scenes.run.st.level.phases, e = $('#h-phs'); if (e) e.innerHTML = L.map(q => `<i class="${q.i < p.i ? 'on' : q.i === p.i ? 'now' : ''} ${q.rest ? 'r' : ''}" style="flex:${q.s}"></i>`).join(''); }
/* 연속 성공 단계 글자 */
const comboTxt = (n, c, w = '번 연속') => `<span class="cb c${c}">${n}${w}!</span>`;
function runEvent(t, a, k) {
  const s = scenes.run.st; if (!G || G.phase !== 'play') return;
  if (t === 'act') sfx(a === 'left' || a === 'right' || a === 'run' ? 'step' : a);
  if (t === 'orb') sfx('orb');
  if (t === 'phase') { setEnergy(a.e); phaseShow(a); hearts(); if (a.i) { banner(a.n, a.rest ? '하트 +1' : ''); speak(a.n); sfx(a.rest ? 'good' : a.id === 'peak' ? 'go' : 'count'); } }
  if (t === 'heal') { hearts(); banner('하트 +1'); sfx('star'); }
  if (t === 'fork') { grade('good', `<span>${a === 'b' ? '별 많은 길' : '쉬운 길'}</span>`); sfx('good'); }
  if (t === 'again') { banner('다시 한 번!', `구간 처음부터 · ${a}번 남음`); speak('괜찮아요, 다시 한 번!'); }
  if (t === 'dash') { sfx('punch'); sfx('go'); vibe(60); grade('perfect', '<span>치고 나가요!</span>'); }
  if (t === 'grade') {
    const c = a === 'miss' ? 0 : comboStep(s.combo); grade(a, c ? comboTxt(s.combo, c) : a !== 'miss' && s.combo > 1 ? `<span>${s.combo}번 연속</span>` : ''); sfx(a === 'miss' && G.mode === 'story' && !G.tutorial ? 'heart_lost' : a, a === 'miss' ? 0 : Math.min(7, s.combo >> 1)); if (c) { sfx('combo', (c - 1) * 3); vibe([20, 30, 40]); }
    if (G.mode === 'story' && (c || (k === 'punch' && a === 'perfect'))) hitStop(c ? .09 : .05);   // 시간을 재는 레이싱과 대결에서는 멈추지 않아요
    if (a === 'miss') { vibe(120); hearts(); }
  }
  if (t === 'over') { G.phase = 'done'; $('#next').hidden = true; sfx(a ? 'fail' : 'win'); const n = s.reps - Math.round((s.by.run || 0) * .9); G.reps = G.mode === 'duel' ? G.reps + n : n; G.by = s.by; G.tm = setTimeout(() => { if (G.mode === 'story') result({ stage: G.stage, star: a ? 0 : scenes.run.stars(), score: s.score, sec: s.t, reps: s.reps, by: s.by, combo: s.maxCombo }); else if (G.mode === 'race') result({ value: +s.t.toFixed(1), sec: s.t, reps: G.reps, by: s.by }); else { if (G.my[2] >= G.op[2]) G.my[2] += 500; else G.op[2] += 500; duelEnd(); } }, a ? 1300 : 2100); }
}
/* 동작 한 번 (미니게임 · 한계 돌파 · 대결 · 협동 · 보스) */
function rep() {
  if (!G || G.phase !== 'play' || G.away || G.k === 'run') return; if (G.k === 'boss') { bossRep(); return; } if (G.k === 'coop' && (G.C.warn > 0 || G.C.stun > 0)) return;
  const gap = G.sec - G.last; if (gap < .34) return; G.last = G.sec; G.reps++; const mv = G.k === 'duel' ? G.moves[G.round] : G.k === 'coop' ? 'squat' : G.move;
  scenes.arena.rep(0, MOVE[mv].arch, .42); sfx('rep'); vibe(12); const good = gap > .4 && gap < .95; G.combo = good ? G.combo + 1 : 0; const c = G.combo ? comboStep(G.combo) : 0, ten = G.reps % 10 === 0;
  if (ten || c) { const q = c || Math.min(3, G.reps / 10); grade('perfect', ten ? comboTxt(G.reps, q, '회') : comboTxt(G.combo, q, '번 박자')); sfx('combo', (q - 1) * 3); scenes.arena.combo(0, q, COMBO_HEX[q]); } else if (G.combo && G.combo % 5 === 0) grade('good', `<span>${G.combo}번 박자</span>`); countVoice(G.reps);
  if (G.k === 'mini' || G.k === 'limit') set('#h-reps', G.reps); if (G.k === 'limit') { G.gauge = Math.min(1, G.gauge + .22); $$('#h-steps i').forEach(i => i.classList.toggle('on', G.reps >= +i.dataset.s)); for (let i = 1; i < scenes.arena.actors.length; i++) scenes.arena.rep(i, MOVE[mv].arch, .44); const q = friendAt(G.reps); if (q) { scenes.arena.friend(q, pals()[q - 1]); sfx('meow'); } }
  if (G.k === 'duel') { G.my[G.round] += 100; set('#v-my', fmt(sum(G.my))); } if (G.k === 'coop') coopHit(0);
}
function coopHit(i) { if (G.phase !== 'play') return; let dmg = 1; if (i) dmg = G.C.mate(i); else G.C.my(); if (G.phase !== 'play') return; G.counts[i]++; const c = $(`[data-m="${i}"]`); if (c) c.textContent = G.counts[i]; if (i) scenes.arena.rep(i, 'squat', .44); scenes.arena.hitBoss(i, G.counts[i] % 8 === 0); if (i === 0) sfx('punch'); coopDmg(dmg); }
function coopDmg(n) { G.bhp -= n; wid('#h-hp', G.bhp / G.bmax); if (G.bhp <= 0) { G.phase = 'done'; scenes.arena.boss.die(); hitStop(.14); sfx('win'); scenes.arena.confetti(); scenes.arena.actors.forEach(a => a.play('happy')); G.tm = setTimeout(() => result({ win: true, sec: G.sec, reps: G.reps, counts: G.counts }), 2000); } }
/* 협동 기믹: 친구와 박자를 네 번 맞추면 합체 공격 · 보스가 덤비면 내가 버티는 동안 친구들이 2배로 공격해요 (규칙은 gimmick.js) */
function coopEvent(t, a) {
  if (!G || G.phase !== 'play') return; const A = scenes.arena;
  if (t === 'sync') $$('#h-sync i').forEach((e, i) => e.classList.toggle('on', i < a));
  if (t === 'union') { $$('#h-sync i').forEach(e => e.classList.remove('on')); A.union(); grade('perfect', '<span>합체 공격!</span>'); sfx('combo', 5); vibe([30, 30, 60]); hitStop(.08); coopDmg(6); }
  if (t === 'warn') { held = null; tell('shield', '고래가 덤벼요', '버텨서 친구를 지켜요', 'k-side'); speak('버텨요!'); A.emote(0, 'guard'); padOf(holdPad('버티기')); }
  if (t === 'attack') A.bossAttack();
  if (t === 'judge') { held = null; tell(); A.tell(null); padOf(repPad('스쿼트')); A.emote(0, 'idle'); if (a) { grade('perfect', '<span>친구 공격 2배!</span>'); sfx('good'); } else { grade('miss', '<span>잠깐 휘청!</span>'); sfx('miss'); vibe(120); A.emote(0, 'hit', { once: true, dur: .6 }); } }
}
function coopFrame(dt) { const C = G.C; C.tick(dt, held === 'hold' && !G.away); if (C.warn > 0) { const u = clamp(1 - C.warn / 2.2, 0, 1); tellNear(u); scenes.arena.tell('guard', u); ring(C.hold / .6); } }
function end(x) { G.phase = 'done'; sfx(x.win === false ? 'fail' : 'win'); scenes.arena.actors.forEach(a => a && a.play(x.win === false ? 'sad' : 'happy')); if (x.win !== false) scenes.arena.confetti(); $('#ov').innerHTML = `<div class="cnt go"><b>${x.win === false ? '시간 끝' : '그만!'}</b></div>`; G.tm = setTimeout(() => result({ sec: G.sec, reps: G.reps, counts: G.counts, ...x }), 1500); }
/* 대결: 1 · 2판 한계 돌파, 3판 레이싱 */
function nextRound() { G.phase = 'wait'; const a = G.my[G.round], b = G.op[G.round]; sfx(a >= b ? 'good' : 'miss'); scenes.arena.emote(a >= b ? 0 : 1, 'happy'); scenes.arena.emote(a >= b ? 1 : 0, 'sad'); $('#ov').innerHTML = `<div class="rnd"><small>${G.round + 1}판 ${a > b ? '이겼어요' : a < b ? '졌어요' : '비겼어요'}</small><b>${fmt(a)} : ${fmt(b)}</b></div>`; G.tm = setTimeout(nextTm, 1700); }
function duelEnd() { const a = sum(G.my), b = sum(G.op); result({ win: a > b, draw: a === b, my: G.my, op: G.op, foe: G.foe, sec: G.sec + 30, reps: G.reps }); }

/* ---------- 보스전 (1-10 · 2-10): 동작 고르기 → 공격 → 보스 차례. 규칙은 boss.js, 여기서는 보여 주기만 해요 ---------- */
const skills = () => Object.keys(POWER).filter(k => S.moves.includes(k) || ['squat', 'punch', 'jump'].includes(k)).filter(k => !(S.protect && ['jump', 'jack'].includes(k)));
const bossMode = () => G && G.k === 'boss' && G.F ? G.F.mode : '';
const isHold = () => ['guard', 'stomp'].includes(bossMode()) || !!(G && G.k === 'coop' && G.C && G.C.warn > 0);
/* 위쪽 안내 카드(달리기의 '다음 동작' 카드)를 보스 예고에도 써요. 아래 막대가 차면 닿는 순간이에요 */
function tell(icon, small, text, c = 'k-squat') { const e = $('#next'); if (!e) return; e.hidden = !icon; e.dataset.sig = ''; if (icon) { e.className = c; e.innerHTML = `<span class="ni">${ic(icon)}</span><div><small>${small}</small><b>${text}</b></div><i></i>`; } }
function tellNear(u) { const e = $('#next'); if (!e || e.hidden) return; e.classList.toggle('now', u > .65); e.lastElementChild.style.transform = `scaleX(${u})`; }
const ring = u => { const r = $('#rh'); if (r) r.style.strokeDashoffset = 289 * (1 - clamp(u, 0, 1)); };
const padOf = h => { const e = $('#bpad'); if (e) { e.innerHTML = h; bindPad(); } };
const holdPad = n => `<div class="pad one"><button class="rep hold" data-k="hold"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle id="rh" cx="50" cy="50" r="46"/></svg><b>${n}</b></button></div>`;
const sixPad = k => `<p class="left6"><b id="b-left">6</b>번 남았어요</p>${repPad(MOVE[k].name)}`;
function bossStart() { G.sel = 0; sfx('boss_in'); vibe(80); padOf(''); const f = G.F = new BossFight({ kind: STAGE[G.stage].ch === 1 ? 'blanket' : 'nap', moves: skills(), protect: S.protect, on: bossEvent }); hearts(); f.wait(1.6, () => f.start()); }
function drawPick() {
  const f = G.F, L = skills(), n = L.length, at = i => L[((i % n) + n) % n], k = at(G.sel), side = i => `<div class="sk-s ${f.cd[at(i)] ? 'cd' : ''}">${th('m', at(i))}</div>`;
  padOf(`<div class="sk"><div class="sk-row">${side(G.sel - 1)}<button class="sk-a" data-a="sk" data-v="-1" aria-label="이전 동작">${ic('back')}</button><button class="sk-m ${f.cd[k] ? 'cd' : ''}" data-a="sk-go" aria-label="${MOVE[k].name} 고르기">${th('m', k)}${k === f.weak ? '<em>유리!</em>' : ''}${f.cd[k] ? `<span>${f.cd[k]}턴 쉬어요</span>` : ''}</button><button class="sk-a" data-a="sk" data-v="1" aria-label="다음 동작">${ic('next')}</button>${side(G.sel + 1)}</div><b class="sk-n">${MOVE[k].name}</b><p class="sk-d">${ic('clock')} 쉬는 턴 1<i></i>${ic('dumbbell')} 공격력 ${POWER[k]}${f.boost ? ' × 1.6' : ''}</p><button class="btn big" data-a="sk-go" ${f.cd[k] ? 'disabled' : ''}>이 동작으로 공격</button></div>`);
  import('../three/thumbs.js').then(m => m.fillThumbs($('#view')));
}
function bossRep() { const f = G.F; if (f && f.rep()) { G.last = G.sec; G.reps = f.reps; } }
const waveTell = () => { const l = G.F.side < 0, to = l ? 'right' : 'left'; tell(to, l ? '왼쪽에서 파도!' : '오른쪽에서 파도!', l ? '오른쪽으로' : '왼쪽으로', 'k-side'); speak(l ? '오른쪽!' : '왼쪽!', { rate: 1.3 }); $$('#bpad .pb').forEach(b => b.classList.toggle('hot', b.dataset.k === to)); };
function bossEvent(t, a, b, c) {
  if (!G || !G.F || G.phase !== 'play') return; const f = G.F, A = scenes.arena; G.score = f.score; G.mv = f.mv;
  if (t === 'pick') { tell(); A.tell(null); A.dodge(0); A.emote(0, 'idle'); setEnergy(f.rage ? .85 : .6); const L = skills(); if (f.cd[L[G.sel]] || !L[G.sel]) G.sel = L.findIndex(k => !f.cd[k]); drawPick(); }
  if (t === 'atk' || t === 'strip') { setEnergy(1); padOf(sixPad(f.mv)); if (t === 'strip') { A.wrap(a); sfx('place'); tell('side', '이불을 덮어썼어요', `${MOVE[f.mv].name} 6번으로 벗기기`); speak(`이불을 벗겨요! ${MOVE[f.mv].name}!`); } else tell(); }
  if (t === 'tug') { A.rep(0, MOVE[f.mv].arch, .42); A.tug(1 - a / 6); sfx('rep'); countVoice(6 - a); vibe(14); grade(b ? 'perfect' : 'good'); set('#b-left', a); tellNear(1 - a / 6); }
  if (t === 'bare') { A.unwrap(); sfx('pop'); hitStop(.07); tell(); padOf(''); grade('perfect', '<span>이불을 벗겼어요</span>'); }
  if (t === 'hit') { A.rep(0, MOVE[f.mv].arch, .42); A.hitBoss(0, c === 0); sfx('punch', 6 - c); countVoice(6 - c); vibe(14); grade(b ? 'perfect' : 'good', `<span>${Math.round(a)}</span>`); wid('#h-hp', f.hp / f.max); set('#b-left', c); if (c === 0) padOf(''); }
  if (t === 'rage') { A.rage(); sfx('boss_in'); vibe([60, 40, 120]); setEnergy(1); tell('heart', '체력 30%', '마지막 힘!', 'k-punch now'); speak('마지막 힘이에요! 잘 버티면 반격 기회!'); }
  if (t === 'turn') {
    held = null; const first = f.easy ? '연습 · 하트 그대로' : '보스 차례'; setEnergy(a === 'lull' ? .15 : 1); A.emote(0, a === 'guard' ? 'guard' : 'idle');
    if (a === 'guard') { padOf(holdPad('버티기')); tell('shield', first, '버텨요!', 'k-side'); speak('버텨요!'); }
    if (a === 'stomp') { padOf(holdPad('앉기')); tell('down', first, '앉아서 피해요!'); speak('앉아요!'); }
    if (a === 'lull') { padOf(`<div class="doze" id="b-dz"></div><div class="lullg"><span>졸음</span><div class="gauge"><i id="b-sl"></i></div></div>${repPad('제자리 달리기')}`); tell('run', first, '달려서 잠 깨기', 'k-punch'); speak('졸음을 깨요! 제자리 달리기!'); }
    if (a === 'wave') { padOf(`<div class="pad two">${padBtn('left', '왼쪽', 'left', 'arrow')}${padBtn('right', '오른쪽', 'right', 'arrow')}</div>`); waveTell(); }
  }
  if (t === 'attack') { if (a === 'stomp') A.stomp(); else A.bossAttack(); }
  if (t === 'again') { held = null; sfx('count'); tell('down', '한 번 더!', '앉아서 피해요!'); speak('한 번 더!'); padOf(holdPad('앉기')); }
  if (t === 'step') { A.rep(0, MOVE.run.arch, .3); sfx('step'); }
  if (t === 'dodge') { A.dodge(a); sfx('step'); }
  if (t === 'splash') A.splash(a);
  if (t === 'waved') { if (a) { grade('good'); sfx('good'); } else { grade('miss'); sfx('miss'); A.emote(0, 'hit', { once: true, dur: .5 }); } A.dodge(0); }
  if (t === 'wave') waveTell();
  if (t === 'judge') {
    held = null; tell(); A.tell(null); padOf(''); if (a) { grade('perfect', `<span>${f.boost ? '반격 기회! 다음 공격 1.6배' : { guard: '잘 버텼어요', stomp: '잘 피했어요', lull: '잠이 확 깼어요', wave: '잘 피했어요' }[b]}</span>`); sfx('good'); if (b !== 'wave') A.emote(0, 'idle'); }
    else { hearts(); grade('miss', `<span>${c ? '다음에는 하트가 줄어요' : '하트 -1'}</span>`); sfx(c ? 'miss' : 'heart_lost'); vibe(150); A.emote(0, 'hit', { once: true, dur: .6 }); }
  }
  if (t === 'win') { G.phase = 'done'; tell(); wid('#h-hp', 0); A.boss.die(); hitStop(.14); sfx('win'); A.confetti(); A.actors[0].play('happy'); padOf(''); G.tm = setTimeout(() => result({ stage: G.stage, star: clamp(f.hearts, 1, 3), score: f.score + f.hearts * 800, sec: G.sec, reps: f.reps }), 2200); }
  if (t === 'lose') { G.phase = 'done'; tell(); A.actors[0].play('sad'); sfx('fail'); padOf(''); G.tm = setTimeout(() => result({ stage: G.stage, star: 0, score: f.score, sec: G.sec, reps: f.reps }), 1400); }
}
function bossFrame(dt) {
  const f = G.F; if (!f) return; f.tick(dt, held === 'hold'); if (G.phase !== 'play') return; const m = f.mode;
  if (m === 'guard' || m === 'stomp' || m === 'wave') { tellNear(f.near); scenes.arena.tell(m, f.near, f.side); ring(f.hold / .5); }
  if (m === 'lull') { wid('#b-sl', f.sleep); const e = $('#b-sl'), d = $('#b-dz'); if (e) e.classList.toggle('low', f.sleep > .7); if (d) d.style.opacity = f.sleep * .6; }
}
on({
  sk: v => { if (bossMode() !== 'pick') return; const n = skills().length; G.sel = (G.sel + +v + n) % n; sfx('tap'); drawPick(); },
  'sk-go': () => { if (bossMode() === 'pick') G.F.choose(skills()[G.sel]); },
});

/* ---------- 조작: 버튼 · 밀기 · 키보드 ---------- */
let held = null;
function doKey(k) { if (!G || G.phase !== 'play') return; if (G.k === 'run') { if (k === 'rep') k = G.mode === 'story' ? 'punch' : 'run'; if (k !== 'hold') scenes.run.act(k); } else if (bossMode() === 'wave') { if (k === 'left' || k === 'right') G.F.act(k === 'left' ? -1 : 1); } else if (k !== 'hold') rep(); }
function bindPad() {
  $$('[data-k]').forEach(b => { if (b._b) return; b._b = 1; b.addEventListener('pointerdown', e => { e.preventDefault(); held = b.dataset.k; b.classList.add('dn'); doKey(b.dataset.k); if (b.dataset.k === 'squat') scenes.run.st && (scenes.run.st.hold = true); }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(t, () => { b.classList.remove('dn'); held = null; if (scenes.run.st) scenes.run.st.hold = false; }); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (e.detail === 0) doKey(b.dataset.k); }); });
}
export const playPointer = { down(x, y) { this.p = { x, y, t: performance.now(), done: false }; }, move(x, y) { const p = this.p; if (!p || p.done) return; const dx = x - p.x, dy = y - p.y; if (Math.hypot(dx, dy) > 34) { p.done = true; if (G && (G.k === 'run' || bossMode() === 'wave')) doKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'jump' : 'squat'); } }, up() { if (this.p && !this.p.done) doKey('rep'); this.p = null; } };
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'squat', KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'squat', Space: 'rep', KeyF: 'punch' };
export function playKey(e, dn) {
  const k = KEYS[e.code]; if (!k || !$('#view').classList.contains('play') || $('#modal').classList.contains('on')) return false; if (G && G.phase !== 'play') return false; e.preventDefault();
  if (!dn) { held = null; if (scenes.run.st) scenes.run.st.hold = false; return true; } if (e.repeat) return true; held = isHold() ? 'hold' : k; if (k === 'squat' && scenes.run.st) scenes.run.st.hold = true;
  if (bossMode() === 'pick') { if (k === 'left' || k === 'right') { const n = skills().length; G.sel = (G.sel + (k === 'left' ? -1 : 1) + n) % n; drawPick(); } else if (k === 'rep') $('.sk .btn').click(); return true; }
  const b = $(`[data-k="${k === 'rep' && G.k === 'run' ? (G.mode === 'story' ? 'punch' : 'run') : k}"]`); if (b) { b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); } doKey(k); return true;
}
/* 사람이 화면 밖으로: 혼자 하면 자동 멈춤, 대결·협동은 점수만 안 올라요 */
function away(v) {
  if (!G || G.phase !== 'play') return; G.away = v; const solo = G.mode !== 'duel' && G.mode !== 'coop'; if (G.k === 'run') scenes.run.setAway(v); $('#cam').classList.toggle('out', v);
  $('#ov').innerHTML = v ? `<div class="ovc mini"><h2>${solo ? '잠깐 멈췄어요' : '화면에 안 보여요'}</h2><p class="sub">${solo ? '온몸이 보이게 서요' : '점수가 멈췄어요'}</p><button class="btn wide" data-a="cam-away">화면 안으로 들어오기</button></div>` : '';
}
on({
  'cam-away': () => away(!G.away), 'pl-check': check, 'warm-skip': () => { if (!G || G.phase !== 'ready') return; clearTimeout(G.tm); count(); },
  quit: () => { if (!G || G.phase === 'done') return; const run = G.k === 'run' && G.phase === 'play' && !G.away; if (run) scenes.run.st.paused = true; const ph = G.phase; G.phase = 'hold'; clearTimeout(G.tm); modal({ title: '그만할까요?', body: G.mode === 'story' && !G.tutorial ? '중도 포기 시 보상 및 입장 횟수가 소멸되며, 이번 기록은 저장되지 않습니다.' : '중도 포기 시 이번 기록은 저장되지 않습니다.', lock: true, col: true, btns: [{ t: '계속하기', f: () => { G.phase = ph; if (run) scenes.run.st.paused = false; if (ph === 'ready') check(); else if (ph === 'wait') nextTm(); } }, ...(canEarly(ph) ? [{ t: '여기까지 하고 끝내기', c: 'green', f: finishEarly }] : []), { t: canEarly(ph) ? '기록 없이 그만하기' : '그만하기', c: 'white', f: leaveGame }] }); },
  'quit-now': () => leaveGame(),
});
function nextTm() { if (G && G.kind === 'duel') { G.round = Math.min(2, G.round + 1); G.ot = 0; G.phase = 'ready'; draw(); ready(); } }
/* 운동 도중에 끝내기: 지금까지 한 만큼 기록(과 경험치)을 남기고 결과 화면으로 가요. 친구와 하는 대결·협동과 튜토리얼에서는 못 써요 */
const canEarly = ph => G && ph === 'play' && !G.tutorial && ['story', 'race', 'limit', 'mini'].includes(G.mode);
function finishEarly() {
  const g = G, s = g.k === 'run' ? scenes.run.st : null; clearTimeout(g.tm); g.phase = 'done';
  if (g.mode === 'story') result({ stage: g.stage, star: 0, early: true, score: s ? s.score : g.score, sec: s ? s.t : g.sec, reps: s ? s.reps : g.reps, by: s ? s.by : undefined, combo: s ? s.maxCombo : 0 });
  else if (g.mode === 'race') result({ fail: true, early: true, value: null, sec: s.t, reps: Math.max(0, s.reps - Math.round((s.by.run || 0) * .9)), by: s.by });
  else if (g.mode === 'limit') result({ value: g.reps, early: true, sec: g.sec, reps: g.reps });
  else result({ move: g.move, early: true, sec: g.sec, reps: g.reps });
}
const freeRetry = () => !!R && R.mode === 'story' && !R.tutorial && (R.g.retry || 0) < 1;
function leaveGame() { const g = G; clearTimeout(g.tm); eng.after = null; G = null; go({ story: 'story', race: 'challenge', limit: 'challenge', mini: 'mini', duel: 'multi', coop: 'multi' }[g.mode], {}, { replace: true }); }

/* ---------- 카메라 칸: 자세 선 그림 ---------- */
let camA = { k: 'run', t: 0 };
function man(c, x, y, s, k, t, col) {
  const sw = Math.sin(t * 11), L = { run: { a: sw * .9, b: -sw * .9, l: sw * .7, r: -sw * .7, d: 0 }, jump: { a: 2.6, b: 2.6, l: .35, r: .35, d: -22, side: 1 }, squat: { a: 1.5, b: 1.5, l: .9, r: .9, d: 24, side: 1 }, punch: { a: 1.6, b: .9, l: .3, r: .3, d: 2 }, idle: { a: .25 + Math.sin(t * 2) * .05, b: .25 + Math.sin(t * 2) * .05, l: .16, r: .16, d: 0, side: 1 }, left: { a: .6, b: .3, l: .5, r: .1, d: 0, side: 1, x: -14 }, right: { a: .3, b: .6, l: .1, r: .5, d: 0, side: 1, x: 14 } }[k] || {}; c.save(); c.translate(x + (L.x || 0) * s, y + L.d * s); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
  const ln = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }, lk = (px, py, a, dir, l, bend) => { const ax = px + Math.sin(a) * l * dir, ay = py + Math.cos(a) * l, bx = ax + Math.sin(a * bend) * l * dir, by = ay + Math.cos(a * bend) * l; ln(px, py, ax, ay, bx, by); };
  c.beginPath(); c.arc(0, -66, 11, 0, 7); c.fill(); ln(0, -50, 0, -12); ln(-13, -46, 13, -46); ln(-9, -12, 9, -12); lk(13, -46, Math.abs(L.a), L.side || L.a > 0 ? 1 : -1, 17, 1.15); lk(-13, -46, Math.abs(L.b), L.side || L.b < 0 ? -1 : 1, 17, 1.15); lk(8, -12, L.l, 1, 22, L.side ? -.6 : .2); lk(-8, -12, L.r, L.side ? -1 : 1, 22, L.side ? -.6 : .2); c.restore();
}
function camDraw() {
  const q = $('#cam canvas'); if (!q) return; const c = q.getContext('2d'), s = scenes.run.st, t = eng.t; c.clearRect(0, 0, 132, 170); if (G.away) return; let k = 'idle';
  if (G.k === 'run' && s) k = s.paused || !s.started ? 'idle' : s.jt >= 0 ? 'jump' : s.dt >= 0 ? 'squat' : s.pt >= 0 ? 'punch' : Math.abs(s.lane * 1.3 - s.x) > .25 ? (s.lane * 1.3 > s.x ? 'right' : 'left') : 'run'; else if (G.sec - G.last < .34) { const a = MOVE[G.k === 'duel' ? G.moves[G.round] : G.k === 'coop' ? 'squat' : G.k === 'boss' ? G.mv || 'squat' : G.move].arch; k = /jump|jack|press|tuck|cheer|raise/.test(a) ? 'jump' : /squat|lunge|hinge|guard/.test(a) ? 'squat' : /knee|run|butt|walk|climb/.test(a) ? 'run' : 'punch'; } else if (isHold()) k = 'squat'; else if (bossMode() === 'wave' && G.F.dodge) k = G.F.dodge < 0 ? 'left' : 'right';
  man(c, 66, 108, .98, k, t, '#8CFFC9');
}

/* ---------- S-16 결과 ---------- */
let R = null;
function result(x) { if (!G) return; eng.after = null; const g = G, dk = g.mode === 'story' ? { mode: 'story' } : { mode: g.mode, move: g.move }; const f = finish({ ...dk, ...x }); if (g.mode === 'race' && f.best && scenes.run.st) { S.ghost = { v: S.challenge.race, tr: scenes.run.st.tr }; save(); } if (g.hrT > 1) f.hr = { avg: Math.round(g.hrS / g.hrT), max: g.hrM }; f.say = resSay(f); R = { ...f, badge: f.title, title: g.title, tutorial: g.tutorial, g }; if (g.tutorial && R.star > 0) { S.tutorial = true; save(); } go('result', {}, { replace: true }); }
const reward = () => { const a = [], b = R.bonus ? `<small>(희귀도 +${R.bonus}%)</small>` : ''; if (R.mode === 'story' && R.star) a.push([cur('coin'), '코인', `+${R.coin}`, R.first ? '첫 클리어' : R.coin ? '별 차액' : '별이 그대로예요']); else if (R.coin) a.push([cur('coin'), '코인', `+${R.coin}`, '단계 보상']); if (R.exp) a.push([cur('exp'), '경험치', `+${R.exp}`, R.bonus ? `희귀도 +${R.bonus}%` : '']); if (R.bond) a.push([cur('bond'), '친밀도', `+${R.bond}`, '']); if (R.streak) a.push([ic('flag', 'fl'), '연속 기록', `${S.streak}일`, '+1']); return a.map(r => `<div class="rw">${r[0]}<span>${r[1]}${r[3] ? `<small>${r[3]}</small>` : ''}</span><b>${r[2]}</b></div>`).join(''); };
const okOf = r => r.mode === 'story' ? r.star > 0 : r.mode === 'duel' || r.mode === 'coop' ? r.win : true, ok = () => okOf(R);
const resSay = r => sayAs(r.early ? '오늘은 여기까지! 수고했어' : okOf(r) ? ['오늘 최고였어!', '우리 좀 멋진데?', '다리가 튼튼해졌어!'][Math.floor(r.reps % 3)] : '괜찮아, 한 번 더 하자!');
const resHead = () => { const st = R.mode === 'story'; return R.early ? '여기까지!' : st ? (ok() ? (R.stage.endsWith('-10') ? '보스를 물리쳤어요!' : '클리어!') : '아쉬워요') : R.mode === 'duel' ? (R.win ? '이겼어요!' : R.draw ? '비겼어요' : '졌어요') : R.mode === 'coop' ? (R.win ? '고래를 깨웠어요!' : '시간이 모자랐어요') : R.best ? '신기록이에요!' : '잘했어요!'; };
/* 지난 최고 기록과의 차이 (레이싱) */
const vsPast = () => { const d = R.g.pb == null || R.value == null ? null : R.g.pb - R.value; return d == null ? '' : `<p class="sub">${Math.abs(d) < .05 ? '지난 최고 기록과 똑같아요!' : d > 0 ? `지난 최고 기록보다 ${d.toFixed(1)}초 빨랐어요!` : `지난 최고 기록까지 ${(-d).toFixed(1)}초 남았어요`}</p>`; };
/* 자랑 카드: 잘 끝낸 운동에서만 만들 수 있어요 */
const canShare = () => ok() && !R.early && !R.tutorial;
function cardOf() {
  const st = R.mode === 'story', [value, unit] = st ? [fmt(R.score), '점'] : R.mode === 'race' ? [R.value.toFixed(1), '초'] : R.mode === 'limit' ? [String(R.value), '회'] : R.mode === 'duel' ? [`${fmt(sum(R.my))} : ${fmt(sum(R.op))}`, ''] : R.mode === 'coop' ? [String(sum(R.counts)), '회'] : [String(R.reps), '회'];
  return { title: R.title, head: resHead(), value, unit, star: st ? R.star : null, best: !!R.best, chips: [`연속 ${S.streak}일`, `Lv.${S.lv}`, R.hr ? `평균 심박 ${R.hr.avg}` : `동작 ${fmt(R.reps)}회`] };
}
/* 결과를 보여 줄 자리 = 방금 운동한 곳. 달린 운동은 그 코스의 도착 문 앞(c:), 제자리 운동은 그 전투장(a:) */
const resAt = () => { const g = R && R.g, st = g && STAGE[g.stage], th = st ? st.theme : 'forest'; return !g ? 'c:forest' : g.mode === 'story' ? (g.kind === 'boss' ? 'a:' : 'c:') + th : { race: 'c:dusk', duel: 'c:beach', limit: 'a:dusk', coop: 'a:beach' }[g.mode] || 'a:forest'; };
screen('result', {
  code: 'S-16', title: '운동 결과', over: true, noHist: true, cls: 'res',
  html: () => {
    if (!R) return '<div class="tut-card"><h2>아직 운동 결과가 없어요</h2><button class="btn wide" data-a="tab" data-v="story">운동하러 가기</button></div>';
    const st = R.mode === 'story', win = ok(), again = `<button class="btn white r-ag" data-a="r-again">다시 하기${st && !R.tutorial ? `<small class="${freeRetry() ? 'free' : ''}">${freeRetry() ? '첫 번째는 무료' : `입장 1번 사용 · ${entriesLeft()}번 남음`}</small>` : ''}</button>`; let mid = '', btn = '';
    if (st) { mid = win ? `<div class="bigstars">${[0, 1, 2].map(i => `<span class="${i < R.star ? 'on' : ''}" style="animation-delay:${.25 + i * .22}s">${ic('star')}</span>`).join('')}</div><p class="r-score num">${fmt(R.score)}점${R.best ? '<em>최고 기록</em>' : ''}</p>` : `<p class="sub">${R.early ? '완주하지 못했어요 · 경험치만 획득' : '완주하지 못했어요'}</p>`; const nx = STAGES[STAGE[R.stage].k + 1]; btn = R.tutorial ? (win ? '<button class="btn big wide" data-a="r-home">홈으로 가기</button>' : '<button class="btn big wide" data-a="r-again">다시 하기</button>') : `${again}${win && nx ? `<button class="btn" data-a="r-next">다음 ${nx.id}</button>` : '<button class="btn" data-a="r-map">스테이지 보기</button>'}`; }
    else if (R.mode === 'race' || R.mode === 'limit') { const C = CHALLENGES[R.mode]; mid = R.value == null ? '<p class="sub">완주하지 못했어요 · 경험치만 획득</p>' : `<p class="r-val num">${R.mode === 'race' ? R.value.toFixed(1) : R.value}<small>${C.unit}</small>${R.best ? '<em>최고 기록</em>' : ''}</p><div class="r-steps">${C.steps.map((s, i) => `<i class="${i < S.challenge[R.mode + 'Step'] ? 'on' : ''}">${s}${C.unit}</i>`).join('')}</div>${R.steps ? `<p class="sub">새로 깬 단계 ${R.steps}개!</p>` : ''}${R.mode === 'race' ? vsPast() : ''}`; btn = '<button class="btn white" data-a="r-again">다시 하기</button><button class="btn" data-a="r-rank">순위 보기</button>'; }
    else if (R.mode === 'mini') { mid = `<p class="r-val num">${R.reps}<small>회</small></p><p class="sub">${MOVE[R.move].name} · ${MOVE[R.move].part} 운동</p>`; btn = '<button class="btn white" data-a="r-again">다시 하기</button><button class="btn" data-a="r-mini">다른 동작</button>'; }
    else if (R.mode === 'duel') { mid = `<table class="r-duel"><tr><th></th><th>나</th><th>${esc(R.foe.name)}</th></tr>${[0, 1, 2].map(i => `<tr><td>${i + 1}판 ${i < 2 ? MOVE[R.g.moves[i]].name : '레이싱'}</td><td class="${R.my[i] >= R.op[i] ? 'w' : ''}">${fmt(R.my[i])}</td><td class="${R.op[i] > R.my[i] ? 'w' : ''}">${fmt(R.op[i])}</td></tr>`).join('')}<tr class="t"><td>합계</td><td>${fmt(sum(R.my))}</td><td>${fmt(sum(R.op))}</td></tr></table>`; btn = '<button class="btn white" data-a="r-multi">나가기</button><button class="btn" data-a="r-again">다시 겨루기</button>'; }
    else { mid = `<div class="r-mates">${R.counts.map((c, i) => `<div><span class="av">${th('a', i ? R.g.mates[i - 1].animal + ':' + R.g.mates[i - 1].skin : S.animal + ':' + me().skin)}</span><b>${c}회</b><small>${i ? esc(R.g.mates[i - 1].name) : '나'}</small></div>`).join('')}</div>`; btn = '<button class="btn white" data-a="r-multi">나가기</button><button class="btn" data-a="r-again">다시 하기</button>'; }
    const by = R.by ? Object.entries(R.by).map(([k, n]) => `${kName(k)} ${n}`).join(' · ') : '';
    return `<div class="bubble rb"><b>${R.say}</b></div><div class="r-card"><p class="tiny">${R.title} 결과</p><h2>${resHead()}</h2>${mid}${R.offline ? `<div class="offl">${ic('wifi')}<span>인터넷이 끊겨 있어요. 기록은 남았고, 보상은 다시 연결되면 받아요.</span></div>` : ''}${reward() ? `<div class="rws ${R.offline ? 'pend' : ''}">${reward()}</div>` : ''}${by ? `<p class="tiny by">${by}</p>` : ''}${R.hr ? `<p class="tiny by">심박 평균 ${R.hr.avg} · 최고 ${R.hr.max} (흉내 값)</p>` : ''}<div class="r-btn">${btn}</div>${canShare() ? `<button class="btn white wide r-share" data-a="r-share">${ic('send')}자랑 카드 만들기</button>` : ''}${R.tutorial || R.mode === 'duel' || R.mode === 'coop' ? '' : `<button class="btn link wide r-exit" data-a="r-exit">${ic('out')}운동 끝내고 나가기</button>`}</div>`;
  },
  enter() {
    const win = R && ok(), at = resAt(); setMood('home'); showScene(scenes.show, { ...(S ? me() : { animal: 'cat' }), pose: win ? 'happy' : 'sad', stage: at, mood: !win ? (at === 'c:dusk' || at === 'a:dusk' ? 'soft' : 'sad') : R && R.star === 3 ? 'gold' : null, cy: .75, bg: win ? (R && R.star === 3 ? 'gold' : 'mint') : 'blue', view: [.245, 8.2], auto: true }); if (!R) return; speak(R.say);
    if (win && R.best) setTimeout(() => { if ($('#view').classList.contains('res')) sfx('record_new'); }, 950);
    if (win) { scenes.show.confetti(); setTimeout(() => sfx('coin'), 500); if (R.mode === 'story') for (let i = 0; i < R.star; i++) setTimeout(() => sfx('star'), 260 + i * 220); }
    const q = []; if (R.opened && R.opened.length) q.push({ title: '새 동작이 열렸어요!', body: `<div class="newm">${R.opened.map(m => `<div>${th('m', m)}<b>${MOVE[m].name}</b></div>`).join('')}</div>` }); if (R.badge) q.push({ title: `새 칭호 「${R.badge}」`, body: '' }); if (R.lvUp) q.unshift({ lv: R.lvUp }); const pop = () => { if (!$('#view').classList.contains('res')) return; const n = q.shift(); if (n && n.lv) levelUp(n.lv, pop); else if (n) modal({ ...n, btns: [{ t: '좋아요', f: () => { setTimeout(pop, 60); } }] }); }; setTimeout(() => { if ($('#view').classList.contains('res')) { if (q.length && !q[0].lv) sfx('pop'); pop(); } }, 1250);
  },
});
on({
  'r-again': () => { const g = R.g; if (g.mode === 'story') startStage(g.stage, { tutorial: g.tutorial, free: freeRetry(), retry: (g.retry || 0) + 1 }); else if (g.mode === 'mini') startMini(g.move); else if (g.mode === 'duel') startDuel(g.foe.id); else if (g.mode === 'coop') startCoop(g.mates.map(m => m.id)); else startChallenge(g.mode); },
  'r-next': () => { const n = STAGES[STAGE[R.stage].k + 1]; startStage(n.id); }, 'r-map': () => go('story'), 'r-rank': () => go('challenge', { k: R.mode, rank: 1 }), 'r-mini': () => go('mini'), 'r-multi': () => go('multi'), 'r-home': () => go('home', { welcome: 1 }), 'r-exit': () => { sfx('good'); go('home'); toast('수고했어요!'); },
  'app-exit': () => modal({ title: '앱을 끝낼까요?', body: '', btns: [{ t: '더 할래요', c: 'white' }, { t: '끝내기', f: goodbye }] }),
  'r-share': () => { if (making || !R) return; making = true; shareCard(cardOf()).catch(e => { console.warn('자랑 카드', e); toast('카드를 만들지 못했어요'); }).finally(() => { making = false; }); },
});
let making = false;
function goodbye() { touch(); sfx('good'); clearHist(); go('title'); toast('오늘도 수고했어요. 또 만나요!'); }

export const inPlay = () => !!G && $('#view').classList.contains('play');
