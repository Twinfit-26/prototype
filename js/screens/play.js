/* S-18 운동 중 (스토리 · 도전 · 미니게임 · 보스 · 대결 · 협동) 과 S-16 결과 */
import { $, $$, bar, clearHist, closeModal, cur, draw, esc, fmt, go, ic, modal, on, price, screen, stars, th, toast, needMoney, back } from '../ui.js';
import { S, MOCK, adTicket, buyTicket, diffK, dkey, entriesLeft, finish, friendOf, nowStage, save, stageOpen, useEntry, markGuide, rewardText, sayAs } from '../state.js';
import { STAGE, STAGES, CHAPTERS, CHALLENGES, MOVE, MOVES, ANIMAL, AD_STORY_MAX, TICKET_PRICE, RARITY } from '../data.js';
import { eng, hideScene, hitStop, showScene, clamp } from '../three/core.js';
import { COMBO_HEX, comboStep } from '../three/run.js';
import { scenes, me } from '../scenes.js';
import { setMood, sfx, vibe } from '../audio.js';
import { countVoice, hush, speak } from '../voice.js';
import { hrInfo } from '../heart.js';
import { levelUp } from '../levelup.js';
import { shareCard } from '../share.js';

/* ---------- 시작하기 ---------- */
let G = null;                       // 지금 하는 운동
const KIND = { jump: { n: '점프', i: 'up' }, squat: { n: '스쿼트', i: 'down' }, punch: { n: '펀치', i: 'fist' }, side: { n: '옆으로', i: 'side' }, run: { n: '달리기', i: 'run' } };
const kName = k => k === 'jump' && S.protect ? '무릎 들기' : KIND[k].n, kIcon = k => k === 'jump' && S.protect ? 'knee' : KIND[k].i;

export function startStage(id, o = {}) {
  const st = STAGE[id]; if (!stageOpen(id)) { toast('앞 스테이지를 깨면 열려요'); return; }
  if (!o.tutorial && !o.free) { if (entriesLeft() <= 0) { noEntry(id); return; } useEntry(); }
  begin({ mode: 'story', stage: id, tutorial: o.tutorial, title: `스토리 ${id}`, kind: st.boss ? 'boss' : 'run', retry: o.retry || 0 });
}
export function noEntry(id) {
  const left = AD_STORY_MAX - S.daily.adStory;
  modal({ title: '오늘 입장 횟수를 다 썼어요', body: `스토리는 하루 3번 할 수 있어요. 입장권을 사거나 광고를 보면 1번 더 할 수 있어요.`, col: true, btns: [
    { t: `입장권 사기 ${price('coin', TICKET_PRICE)}`, f: () => { if (!buyTicket()) { needMoney('coin'); return false; } sfx('coin'); toast('입장권을 샀어요'); if (id) startStage(id); else draw(); } },
    { t: left > 0 ? `광고 보고 1번 더 (${left}번 남음)` : '오늘 광고는 다 봤어요', c: 'green', off: left <= 0, f: () => { watchAd(() => { adTicket(); if (id) startStage(id); else draw(); }); return false; } }, { t: '다음에 할게요', c: 'link' }] });
}
export function watchAd(done) { let n = 3; modal({ title: '광고 자리', lock: true, body: '<p>보상형 광고가 나오는 자리예요.</p><p class="num adn" id="adn">3</p>', btns: [{ t: '끝날 때까지 기다려요', c: 'white', off: true }] }); const t = setInterval(() => { n--; const e = $('#adn'); if (!e) { clearInterval(t); return; } e.textContent = n; if (n <= 0) { clearInterval(t); closeModal(); sfx('coin'); done(); } }, 700); }
export const startChallenge = k => begin({ mode: k, title: CHALLENGES[k].name, kind: k === 'race' ? 'run' : 'limit', move: CHALLENGES[k].move });
export const startMini = id => begin({ mode: 'mini', title: `미니게임 ${MOVE[id].name}`, kind: 'mini', move: id });
export const startDuel = fid => { const f = friendOf(fid); const pool = S.moves.length > 2 ? S.moves : ['squat', 'punch', 'jump'], a = pool[Math.floor(Math.random() * pool.length)], rest = pool.filter(m => m !== a); begin({ mode: 'duel', title: '대결', kind: 'duel', foe: f, moves: [a, rest[Math.floor(Math.random() * rest.length)]], round: 0, my: [0, 0, 0], op: [0, 0, 0], fromLobby: true }); };
export const startCoop = ids => begin({ mode: 'coop', title: '협동 보스', kind: 'coop', mates: ids.map(friendOf), fromLobby: true });
let seenSafe = false;
function begin(g) { G = { phase: 'ready', reps: 0, sec: 0, score: 0, combo: 0, ...g }; go('play'); }

/* ---------- 화면 ---------- */
const padBtn = (k, label, icon, c = '') => `<button class="pb ${c}" data-k="${k}" aria-label="${label}">${ic(icon)}<span>${label}</span></button>`;
const runPad = race => `<div class="pad">${padBtn('left', '왼쪽', 'left', 'arrow')}${padBtn('squat', '스쿼트', 'down', 'c-squat')}${race ? padBtn('run', '달리기', 'run', 'c-run') : padBtn('punch', '펀치', 'fist', 'c-punch')}${padBtn('jump', kName('jump'), kIcon('jump'), 'c-jump')}${padBtn('right', '오른쪽', 'right', 'arrow')}</div>`;
const repPad = (name, hint = '동작에 맞춰 눌러요') => `<div class="pad one"><button class="rep" data-k="rep"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle id="rr" cx="50" cy="50" r="46"/></svg><b>${name}</b></button><p class="pad-h">${hint}</p></div>`;
const camBox = () => `<button id="cam" data-a="cam-away" aria-label="카메라 칸. 누르면 화면 밖으로 나간 상황을 볼 수 있어요"><canvas width="132" height="170"></canvas><span>${ic('cam')}기기 안</span></button>`;
const topBar = mid => `<div class="h-top"><div class="h-name"><b>${G.title}</b><div id="h-sub"></div></div><div class="h-mid">${mid}</div><button class="h-quit" data-a="quit">그만하기</button></div>`;
screen('play', {
  code: 'S-18', title: '운동 중', over: true, noHist: true, cls: 'play',
  html: () => {
    const k = G.kind === 'duel' ? (G.round === 2 ? 'run' : 'duel') : G.kind; let top = '', pad = '', info = '';
    if (k === 'run') { const race = G.mode !== 'story'; top = topBar(G.mode === 'duel' ? duelScore() : `<b class="h-big" id="h-score">${race ? '0.0' : '0'}</b>${race ? '<small>초</small>' : '<div class="sline"><i id="h-sl"></i><em style="left:50%"></em><em style="left:78%"></em></div>'}`); pad = runPad(race); info = `<div class="h-info">동작 <b id="h-reps">0</b>회<i></i>남은 거리 <b id="h-left">-</b>m</div>${race ? '<div class="power"><span>속도</span><div><i id="h-pw"></i></div></div>' : ''}${G.mode === 'race' && S.set.ghost && S.challenge.race != null ? '<div class="gap" id="h-gap">지난 내 기록과 함께 달려요</div>' : ''}`; }
    else if (k === 'mini') { top = topBar('<b class="h-big" id="h-time">30</b><small>초</small>'); pad = repPad(MOVE[G.move].name); info = '<div class="h-count"><b id="h-reps">0</b><span>회</span></div>'; }
    else if (k === 'limit') { top = topBar('<div class="gauge"><i id="h-ga"></i></div>'); pad = repPad(MOVE[G.move].name, '게이지가 비기 전에 계속 눌러요'); info = `<div class="h-count"><b id="h-reps">0</b><span>회</span></div><div class="steps" id="h-steps">${CHALLENGES.limit.steps.map(s => `<i data-s="${s}">${s}</i>`).join('')}</div>`; }
    else if (k === 'duel') { top = topBar(duelScore()); pad = repPad(MOVE[G.moves[G.round]].name, `${G.round + 1}판 · 동작 한계 돌파`); info = '<div class="h-count small"><b id="h-time">15</b><span>초</span></div>'; }
    else if (k === 'coop') { top = topBar(`<div class="bosshp"><span>악몽 고래</span><div><i id="h-hp" style="width:100%"></i></div></div>`); pad = repPad('스쿼트', '모두 같은 동작을 반복해요'); info = `<div class="h-count small"><b id="h-time">45</b><span>초</span></div><div class="mates">${[{ name: '나', animal: S.animal, skin: me().skin }, ...G.mates].map((m, i) => `<div><span class="av xs">${th('a', m.animal + ':' + m.skin)}</span><b data-m="${i}">0</b></div>`).join('')}</div>`; }
    else if (k === 'boss') { const c = CHAPTERS[STAGE[G.stage].ch - 1]; top = topBar(`<div class="bosshp"><span>${c.bossName}</span><div><i id="h-hp" style="width:100%"></i></div></div>`); pad = '<div id="bpad"></div>'; info = ''; }
    return `${top}${camBox()}<div id="h-hr" class="hr" hidden></div><div id="next" hidden></div><div id="grade" aria-live="polite"></div>${info}${pad}<div id="ov"></div>`;
  },
  enter() { ready(); }, mount() { bindPad(); hearts(); },
  leave() { eng.after = null; clearTimeout(G && G.tm); held = null; hush(); },
});
const duelScore = () => `<div class="vs"><div><small>나</small><b id="v-my">${fmt(sum(G.my))}</b></div><i>${G.round + 1}판</i><div><small>${esc(G.foe.name)}</small><b id="v-op">${fmt(sum(G.op))}</b></div></div>`;
const sum = a => a.reduce((x, y) => x + y, 0), set = (q, v) => { const e = $(q); if (e && e.textContent !== String(v)) e.textContent = v; }, wid = (q, v) => { const e = $(q); if (!e) return; if (q === '#h-pw') e.style.setProperty('--c', (1 - clamp(v, 0, 1)) * 100 + '%'); else e.style.width = clamp(v, 0, 1) * 100 + '%'; };
function hearts() { const e = $('#h-sub'); if (!e) return; const n = G.kind === 'boss' ? G.hp : G.mode === 'story' && !G.tutorial ? (scenes.run.st ? scenes.run.st.hearts : 3) : null; e.innerHTML = n == null ? '' : `<span class="hearts" role="img" aria-label="하트 ${n}개">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">${ic('heart')}</span>`).join('')}</span>`; }

/* ---------- 장면 준비 ---------- */
/* 지난 내 최고 기록 (레이싱). 자세한 달리기 기록이 없으면 고른 빠르기로 달려요. 설정과 도전 화면에서 끌 수 있어요 */
const myGhost = () => G.mode === 'race' && S.set.ghost && S.challenge.race != null ? { best: S.challenge.race, tr: S.ghost && S.ghost.v === S.challenge.race ? S.ghost.tr : [0] } : null;
function setScene() {
  const k = G.kind === 'duel' ? (G.round === 2 ? 'run' : 'duel') : G.kind, A = scenes.arena, R = scenes.run;
  if (k === 'run') {
    const st = STAGE[G.stage], ch = st && CHAPTERS[st.ch - 1], o = { ...me(), protect: S.protect };
    if (G.mode === 'story') Object.assign(o, { mode: G.tutorial ? 'tutorial' : 'story', theme: st.theme, len: G.tutorial ? 128 : st.len, speed: (G.tutorial ? 6.4 : st.speed) * (.94 + diffK() * .06), seed: st.k * 7 + 3, monsters: ch.monster, teach: G.tutorial, kinds: G.tutorial ? ['side', 'jump', 'squat', 'punch'] : st.n < 2 ? ['jump', 'squat', 'punch'] : ['jump', 'squat', 'punch', 'side', 'punch'] });
    else Object.assign(o, { mode: G.mode === 'duel' ? 'duel' : 'race', theme: G.mode === 'duel' ? 'beach' : 'dusk', len: G.mode === 'duel' ? 180 : 400, speed: 7.2, seed: 31, kinds: ['jump', 'side', 'squat', 'side'], rival: G.mode === 'duel' ? G.foe : null });
    G.pb = G.mode === 'race' ? S.challenge.race : null; o.ghost = myGhost(); showScene(R, o); R.ev = runEvent; setMood('run'); return;
  }
  const m = me(), foe = G.foe, P = k === 'duel' ? [m, { animal: foe.animal, skin: foe.skin }] : k === 'coop' ? [m, ...G.mates.map(f => ({ animal: f.animal, skin: f.skin }))] : [m];
  showScene(A, { layout: { mini: 'solo', limit: 'solo', boss: 'boss', duel: 'duel', coop: 'coop' }[k], theme: k === 'boss' ? STAGE[G.stage].theme : k === 'coop' ? 'beach' : k === 'limit' ? 'dusk' : 'forest', players: P, boss: k === 'boss' ? CHAPTERS[STAGE[G.stage].ch - 1].boss : k === 'coop' ? 'whale' : null });
  setMood(k === 'boss' || k === 'coop' ? 'boss' : 'run');
}
const kindNow = () => G.kind === 'duel' ? (G.round === 2 ? 'run' : 'duel') : G.kind;
function ready() {
  setScene(); G.k = kindNow(); G.last = -9; G.away = false; eng.after = frame; if (G.kind === 'boss') { G.hp = 3; G.bhp = G.bmax = 300; G.cd = {}; G.turn = 0; hearts(); } G.phase = 'ready'; if (G.kind !== 'boss') hearts();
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
  $('#ov').innerHTML = `<div class="ovc"><h2>온몸이 보이게 서요</h2><div class="look" id="look"><canvas width="220" height="250"></canvas><i></i></div><ul class="chk">${L.map(t => `<li>${ic('check')}${t}</li>`).join('')}</ul><p class="tiny">영상은 휴대폰 안에서만 쓰고 저장하지 않아요</p></div>`;
  let n = 0; const c = $('#look canvas').getContext('2d'), t0 = performance.now(), me_ = G;
  const anim = () => { if (G !== me_ || !$('#look')) return; const p = Math.min(1, (performance.now() - t0) / 1500), fail = MOCK.camFail; c.clearRect(0, 0, 220, 250); man(c, 110, fail ? 210 : 150 + (1 - p) * 70, fail ? 1.9 : 1.02 + (1 - p) * .85, 'idle', performance.now() / 1000, fail ? '#FF8A7A' : p >= 1 ? '#8CFFC9' : '#FFE08A'); requestAnimationFrame(anim); }; anim();
  const step = () => { if (G !== me_ || !$('#look')) return; if (MOCK.camFail) { camFail(); return; } const l = $$('.chk li'); if (n < 3) { l[n].classList.add('ok'); sfx('step'); n++; G.tm = setTimeout(step, n === 3 ? 450 : 420); if (n === 3) $('#look').classList.add('ok'); } else warm(); }; G.tm = setTimeout(step, 1100);
}
/* 준비 운동 (20초): 앱을 켜고 처음 하는 운동 앞에 한 번만. 튜토리얼 · 친구와 하는 운동에서는 빼요. 설정에서 끌 수 있어요 */
const WARM = [['stretch', '기지개 켜기', '두 팔을 위로 쭉 뻗어요', .7], ['circle', '팔 돌리기', '어깨를 크게 천천히 돌려요', .6], ['twist', '몸통 비틀기', '허리를 좌우로 부드럽게 돌려요', .55], ['walk', '제자리 걷기', '무릎을 가볍게 들어요', .7]], WARM_SEC = 5;
let seenWarm = false;
function warm() {
  if (!S.set.warm || seenWarm || G.tutorial || G.fromLobby || G.mode === 'duel' || G.mode === 'coop') { count(); return; }
  seenWarm = true; const me_ = G, A = G.warmA = G.k === 'run' ? scenes.run.actor : scenes.arena.actors[0]; if (G.k === 'run') scenes.run.st.warm = 1; let i = -1, left = 0;
  const tick = () => {
    if (G !== me_ || !$('#ov')) return;
    if (left <= 0) { i++; if (i >= WARM.length) { count(); return; } left = WARM_SEC; const [pose, name, sub, speed] = WARM[i]; A.play(pose, { speed }); sfx('step'); speak(name);
      $('#ov').innerHTML = `<div class="warm"><p class="warm-k">준비 운동 ${i + 1} / ${WARM.length}</p><div class="row sb"><div><h2>${name}</h2><p class="sub">${sub}</p></div><b class="num" id="w-n">${left}</b></div><div class="warm-b">${WARM.map((_, j) => `<i class="${j < i ? 'on' : j === i ? 'now' : ''}"></i>`).join('')}</div><button class="btn white wide" data-a="warm-skip">건너뛰고 시작하기</button></div>`; }
    else set('#w-n', left);
    left--; G.tm = setTimeout(tick, 1000);
  }; tick();
}
function camFail() { $('#ov').innerHTML = `<div class="ovc"><h2>몸을 인식하지 못했어요</h2><p class="sub">지금은 운동을 시작할 수 없어요. 아래를 확인하고 다시 해 주세요.</p><ul class="safe"><li>${ic('cam')}<span>카메라 권한이 켜져 있나요?</span></li><li>${ic('star')}<span>방이 너무 어둡지 않나요?</span></li><li>${ic('target')}<span>두세 걸음 뒤로 물러설 수 있나요?</span></li></ul><button class="btn big wide" data-a="pl-check">다시 확인하기</button><button class="btn link" data-a="quit-now">나가기</button></div>`; sfx('fail'); }
function intro() { const n = G.round === 2 ? '레이싱' : MOVE[G.moves[G.round]].name; $('#ov').innerHTML = `<div class="rnd"><small>${G.round + 1}판</small><b>${n}</b></div>`; G.tm = setTimeout(count, 1300); }
function count() {
  if (G.warmA) { if (G.k === 'run') scenes.run.st.warm = 0; G.warmA.play(G.k === 'run' ? 'stretch' : 'idle'); G.warmA = null; }
  const me_ = G; let n = 3; const o = $('#ov'); const tick = () => { if (G !== me_ || !o.isConnected) return; if (n > 0) { o.innerHTML = `<div class="cnt"><b>${n}</b></div>`; sfx('count'); if (!MOCK.quick) speak(['', '하나', '둘', '셋'][n], { rate: 1.4 }); n--; G.tm = setTimeout(tick, MOCK.quick ? 260 : 720); } else { o.innerHTML = '<div class="cnt go"><b>출발!</b></div>'; sfx('go'); speak('출발!'); vibe(40); play(); G.tm = setTimeout(() => { if (o.isConnected && G === me_ && G.phase === 'play') o.innerHTML = ''; }, 650); } }; tick();
}
function play() {
  G.phase = 'play'; G.t = 0; G.last = -9; G.sec = G.sec || 0; const k = G.k = kindNow();
  if (k === 'run') { scenes.run.start(); if (G.mode === 'duel') G.t = 0; } if (k === 'limit') G.gauge = 1; if (k === 'coop') { G.bhp = G.bmax = 60 + G.mates.length * 34; G.counts = [0, ...G.mates.map(() => 0)]; G.bt = G.mates.map(() => 0); } if (k === 'boss') pick();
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
  if (k === 'coop') { set('#h-time', Math.ceil(Math.max(0, DUR.coop - G.t))); G.mates.forEach((m, i) => { G.bt[i] += dt; const iv = 1.05 / m.skill; if (G.bt[i] > iv) { G.bt[i] -= iv * (.8 + Math.random() * .4); coopHit(i + 1); } }); G.atk = (G.atk || 0) + dt; if (G.atk > 9) { G.atk = 0; scenes.arena.bossAttack(); } if (G.phase === 'play' && G.t >= DUR.coop) end({ win: false }); }
  if (k === 'boss') bossFrame(dt);
  const r = $('#rr'); if (r) r.style.strokeDashoffset = 289 * (1 - clamp((G.sec - G.last) / .34, 0, 1));
}
function runFrame() {
  const R = scenes.run, s = R.st; G.sec = s.t; const n = R.next(), e = $('#next');
  if (G.mode === 'story') { set('#h-score', fmt(s.score)); wid('#h-sl', s.score / s.max); } else if (G.mode === 'race') { set('#h-score', s.t.toFixed(1)); wid('#h-pw', s.power); } else { wid('#h-pw', s.power); G.my[2] = Math.round(s.dist) * 10; G.op[2] = Math.round(Math.min(s.len, R.rival.dist)) * 10; set('#v-my', fmt(sum(G.my))); set('#v-op', fmt(sum(G.op))); }
  set('#h-reps', s.reps); set('#h-left', Math.max(0, Math.round(s.len - s.dist)));
  if (R.gap != null && s.t > 1) { const g = R.gap, el = $('#h-gap'); set('#h-gap', Math.abs(g) < .1 ? '지난 기록과 나란히!' : g > 0 ? `지난 기록보다 ${g.toFixed(1)}초 앞서요` : `지난 기록보다 ${(-g).toFixed(1)}초 늦어요`); if (el) el.classList.toggle('lag', g < -.1); }
  if (!G.near && !s.over && s.len - s.dist < 45) G.near = speak(sayAs('거의 다 왔어!'), { low: true });
  if (!e) return; if (!n || n.d > 26 || s.over) { e.hidden = true; $$('.pb.hot').forEach(b => b.classList.remove('hot')); if (G.mode !== 'story' && !s.over) $('.pb.c-run').classList.add('hot'); return; }
  const dir = n.k === 'side' ? (n.free < n.lane ? 'left' : n.free > n.lane ? 'right' : null) : null, key = n.k === 'side' ? dir || 'ok' : n.k, sig = key + n.now;
  e.hidden = false; if (e.dataset.sig !== sig) { e.dataset.sig = sig; if (!n.now && key !== 'ok') speak(n.k === 'side' ? (dir === 'left' ? '왼쪽!' : '오른쪽!') : kName(n.k) + '!', { rate: 1.3 }); e.className = `${n.now ? 'now' : ''} k-${n.k}`; e.innerHTML = `<span class="ni">${ic(dir || (key === 'ok' ? 'check' : kIcon(n.k)))}</span><div><small>${n.now && key !== 'ok' ? '지금!' : '다음 동작'}</small><b>${n.k === 'side' ? (dir === 'left' ? '왼쪽으로' : dir === 'right' ? '오른쪽으로' : '그대로!') : kName(n.k)}</b></div><i></i>`; $$('.pb').forEach(b => b.classList.toggle('hot', n.now && b.dataset.k === key)); }
  e.lastElementChild.style.transform = `scaleX(${n.near})`;
}
const WORD = { perfect: '완벽해요!', good: '좋아요', miss: '앗!' };
function grade(g, extra = '') { const e = $('#grade'); if (!e) return; e.innerHTML = `<b class="${g}">${WORD[g]}</b>${extra}`; e.firstChild.getAnimations && e.firstChild.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 1, offset: .7 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 780, fill: 'forwards' }); }
/* 연속 성공 단계 글자 */
const comboTxt = (n, c, w = '번 연속') => `<span class="cb c${c}">${n}${w}!</span>`;
function runEvent(t, a, k) {
  const s = scenes.run.st; if (!G || G.phase !== 'play') return;
  if (t === 'act') sfx(a === 'left' || a === 'right' || a === 'run' ? 'step' : a);
  if (t === 'orb') sfx('orb');
  if (t === 'grade') {
    const c = a === 'miss' ? 0 : comboStep(s.combo); grade(a, c ? comboTxt(s.combo, c) : a !== 'miss' && s.combo > 1 ? `<span>${s.combo}번 연속</span>` : ''); sfx(a, a === 'miss' ? 0 : Math.min(7, s.combo >> 1)); if (c) { sfx('combo', (c - 1) * 3); vibe([20, 30, 40]); }
    if (G.mode === 'story' && (c || (k === 'punch' && a === 'perfect'))) hitStop(c ? .09 : .05);   // 시간을 재는 레이싱과 대결에서는 멈추지 않아요
    if (a === 'miss') { vibe(120); hearts(); }
  }
  if (t === 'over') { G.phase = 'done'; $('#next').hidden = true; sfx(a ? 'fail' : 'win'); const n = s.reps - Math.round((s.by.run || 0) * .9); G.reps = G.mode === 'duel' ? G.reps + n : n; G.by = s.by; G.tm = setTimeout(() => { if (G.mode === 'story') result({ stage: G.stage, star: a ? 0 : scenes.run.stars(), score: s.score, sec: s.t, reps: s.reps, by: s.by, combo: s.maxCombo }); else if (G.mode === 'race') result({ value: +s.t.toFixed(1), sec: s.t, reps: G.reps, by: s.by }); else { if (G.my[2] >= G.op[2]) G.my[2] += 500; else G.op[2] += 500; duelEnd(); } }, a ? 1300 : 2100); }
}
/* 동작 한 번 (미니게임 · 한계 돌파 · 대결 · 협동 · 보스) */
function rep() {
  if (!G || G.phase !== 'play' || G.away || G.k === 'run') return; if (G.k === 'boss') { bossRep(); return; }
  const gap = G.sec - G.last; if (gap < .34) return; G.last = G.sec; G.reps++; const mv = G.k === 'duel' ? G.moves[G.round] : G.k === 'coop' ? 'squat' : G.move;
  scenes.arena.rep(0, MOVE[mv].arch, .42); sfx('rep'); vibe(12); const good = gap > .4 && gap < .95; G.combo = good ? G.combo + 1 : 0; const c = G.combo ? comboStep(G.combo) : 0, ten = G.reps % 10 === 0;
  if (ten || c) { const q = c || Math.min(3, G.reps / 10); grade('perfect', ten ? comboTxt(G.reps, q, '회') : comboTxt(G.combo, q, '번 박자')); sfx('combo', (q - 1) * 3); scenes.arena.combo(0, q, COMBO_HEX[q]); } else if (G.combo && G.combo % 5 === 0) grade('good', `<span>${G.combo}번 박자</span>`); countVoice(G.reps);
  if (G.k === 'mini' || G.k === 'limit') set('#h-reps', G.reps); if (G.k === 'limit') { G.gauge = Math.min(1, G.gauge + .22); $$('#h-steps i').forEach(i => i.classList.toggle('on', G.reps >= +i.dataset.s)); }
  if (G.k === 'duel') { G.my[G.round] += 100; set('#v-my', fmt(sum(G.my))); } if (G.k === 'coop') coopHit(0);
}
function coopHit(i) { if (G.phase !== 'play') return; G.counts[i]++; const c = $(`[data-m="${i}"]`); if (c) c.textContent = G.counts[i]; if (i) scenes.arena.rep(i, 'squat', .44); scenes.arena.hitBoss(i, G.counts[i] % 8 === 0); if (i === 0) sfx('punch'); G.bhp--; wid('#h-hp', G.bhp / G.bmax); if (G.bhp <= 0) { G.phase = 'done'; scenes.arena.boss.die(); hitStop(.14); sfx('win'); scenes.arena.confetti(); scenes.arena.actors.forEach(a => a.play('happy')); G.tm = setTimeout(() => result({ win: true, sec: G.sec, reps: G.reps, counts: G.counts }), 2000); } }
function end(x) { G.phase = 'done'; sfx(x.win === false ? 'fail' : 'win'); scenes.arena.actors.forEach(a => a && a.play(x.win === false ? 'sad' : 'happy')); if (x.win !== false) scenes.arena.confetti(); $('#ov').innerHTML = `<div class="cnt go"><b>${x.win === false ? '시간 끝' : '그만!'}</b></div>`; G.tm = setTimeout(() => result({ sec: G.sec, reps: G.reps, counts: G.counts, ...x }), 1500); }
/* 대결: 1 · 2판 한계 돌파, 3판 레이싱 */
function nextRound() { G.phase = 'wait'; const a = G.my[G.round], b = G.op[G.round]; sfx(a >= b ? 'good' : 'miss'); scenes.arena.emote(a >= b ? 0 : 1, 'happy'); scenes.arena.emote(a >= b ? 1 : 0, 'sad'); $('#ov').innerHTML = `<div class="rnd"><small>${G.round + 1}판 ${a > b ? '이겼어요' : a < b ? '졌어요' : '비겼어요'}</small><b>${fmt(a)} : ${fmt(b)}</b></div>`; G.tm = setTimeout(nextTm, 1700); }
function duelEnd() { const a = sum(G.my), b = sum(G.op); result({ win: a > b, draw: a === b, my: G.my, op: G.op, foe: G.foe, sec: G.sec + 30, reps: G.reps }); }

/* ---------- 보스전 (1-10 · 2-10): 동작 고르기 → 공격 → 버티기 ---------- */
const SK = { squat: 34, punch: 28, jump: 30, knee: 26, lunge: 32, press: 27, jack: 29, twist: 25 }, WEAK = 'squat';
const skills = () => Object.keys(SK).filter(k => S.moves.includes(k) || ['squat', 'punch', 'jump'].includes(k)).filter(k => !(S.protect && ['jump', 'jack'].includes(k)));
function pick() {
  G.bp = 'pick'; G.turn++; G.sel = G.sel ?? 0; Object.keys(G.cd).forEach(k => { G.cd[k]--; if (G.cd[k] <= 0) delete G.cd[k]; }); const L = skills(); if (G.cd[L[G.sel]]) G.sel = L.findIndex(k => !G.cd[k]); drawPick();
}
function drawPick() {
  const L = skills(), n = L.length, at = i => L[((i % n) + n) % n], k = at(G.sel), side = i => `<div class="sk-s ${G.cd[at(i)] ? 'cd' : ''}">${th('m', at(i))}</div>`;
  $('#next').hidden = true; $('#bpad').innerHTML = `<div class="sk"><p class="sk-t">공격할 동작을 골라요</p><div class="sk-row">${side(G.sel - 1)}<button class="sk-a" data-a="sk" data-v="-1" aria-label="이전 동작">${ic('back')}</button><button class="sk-m ${G.cd[k] ? 'cd' : ''}" data-a="sk-go" aria-label="${MOVE[k].name} 고르기">${th('m', k)}${k === WEAK ? '<em>유리!</em>' : ''}${G.cd[k] ? `<span>${G.cd[k]}턴 쉬어요</span>` : ''}</button><button class="sk-a" data-a="sk" data-v="1" aria-label="다음 동작">${ic('next')}</button>${side(G.sel + 1)}</div><b class="sk-n">${MOVE[k].name}</b><p class="sk-d">${ic('clock')} 쉬는 턴 1<i></i>${ic('dumbbell')} 공격력 ${SK[k]}</p><button class="btn big" data-a="sk-go" ${G.cd[k] ? 'disabled' : ''}>이 동작으로 공격</button></div>`;
  import('../three/thumbs.js').then(m => m.fillThumbs($('#view')));
}
function bossRep() {
  if (G.bp === 'guard') return; if (G.bp !== 'atk') return; const gap = G.sec - G.last; if (gap < .36) return; G.last = G.sec; G.reps++; G.left--; const good = gap > .42 && gap < .95, g = good ? 'perfect' : 'good', d = SK[G.mv] / 6 * (good ? 1.25 : 1) * (G.mv === WEAK ? 1.5 : 1) * 1.55;
  scenes.arena.rep(0, MOVE[G.mv].arch, .42); scenes.arena.hitBoss(0, G.left === 0); sfx('punch', 6 - G.left); countVoice(6 - G.left); vibe(14); G.bhp -= d; G.score += Math.round(d * 12); grade(g, `<span>${Math.round(d)}</span>`); wid('#h-hp', G.bhp / G.bmax); set('#b-left', G.left);
  if (G.bhp <= 0) { G.phase = 'done'; scenes.arena.boss.die(); hitStop(.14); sfx('win'); scenes.arena.confetti(); scenes.arena.actors[0].play('happy'); $('#bpad').innerHTML = ''; G.tm = setTimeout(() => result({ stage: G.stage, star: clamp(G.hp, 1, 3), score: G.score + G.hp * 800, sec: G.sec, reps: G.reps }), 2200); return; }
  if (G.left <= 0) { G.bp = 'wait'; G.cd[G.mv] = 2; G.tm = setTimeout(guard, 900); }
}
function guard() { if (!G || G.phase !== 'play') return; G.bp = 'guard'; G.gt = 0; G.gh = 0; speak('버텨요!'); scenes.arena.actors[0].play('guard'); $('#bpad').innerHTML = `<div class="pad one"><p class="sk-t warn">공격이 와요! 꾹 눌러 버텨요</p><button class="rep hold" data-k="hold"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle id="rh" cx="50" cy="50" r="46"/></svg><b>버티기</b></button></div>`; bindPad(); }
function bossFrame(dt) {
  if (G.bp !== 'guard') return; G.gt += dt; if (held === 'hold') G.gh += dt; const r = $('#rh'); if (r) r.style.strokeDashoffset = 289 * (1 - clamp(G.gh / 1.6, 0, 1));
  if (G.gt > 2.1 && !G.hitDone) { G.hitDone = 1; scenes.arena.bossAttack(); }
  if (G.gt > 2.6) { G.hitDone = 0; G.bp = 'wait'; held = null; const ok = G.gh > 1.2; if (ok) { grade('perfect', '<span>잘 버텼어요</span>'); sfx('good'); } else { G.hp--; hearts(); grade('miss', '<span>하트 -1</span>'); sfx('miss'); vibe(150); scenes.arena.emote(0, 'hit', { once: true, dur: .6 }); } if (G.hp <= 0) { G.phase = 'done'; scenes.arena.actors[0].play('sad'); sfx('fail'); $('#bpad').innerHTML = ''; G.tm = setTimeout(() => result({ stage: G.stage, star: 0, score: G.score, sec: G.sec, reps: G.reps }), 1400); } else G.tm = setTimeout(() => { if (G.phase === 'play') { scenes.arena.emote(0, 'idle'); pick(); } }, 900); }
}
on({
  sk: v => { const n = skills().length; G.sel = (G.sel + +v + n) % n; drawPick(); },
  'sk-go': () => { const k = skills()[G.sel]; if (G.cd[k] || G.bp !== 'pick') return; G.mv = k; G.bp = 'atk'; G.left = 6; G.last = G.sec - 1; $('#bpad').innerHTML = `<p class="left6"><b id="b-left">6</b>번 남았어요</p>${repPad(MOVE[k].name, '박자에 맞춰 누르면 더 세요')}`; bindPad(); },
});

/* ---------- 조작: 버튼 · 밀기 · 키보드 ---------- */
let held = null;
function doKey(k) { if (!G || G.phase !== 'play') return; if (G.k === 'run') { if (k === 'rep') k = G.mode === 'story' ? 'punch' : 'run'; if (k !== 'hold') scenes.run.act(k); } else if (k !== 'hold') rep(); }
function bindPad() {
  $$('[data-k]').forEach(b => { if (b._b) return; b._b = 1; b.addEventListener('pointerdown', e => { e.preventDefault(); held = b.dataset.k; b.classList.add('dn'); doKey(b.dataset.k); if (b.dataset.k === 'squat') scenes.run.st && (scenes.run.st.hold = true); }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(t, () => { b.classList.remove('dn'); held = null; if (scenes.run.st) scenes.run.st.hold = false; }); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (e.detail === 0) doKey(b.dataset.k); }); });
}
export const playPointer = { down(x, y) { this.p = { x, y, t: performance.now(), done: false }; }, move(x, y) { const p = this.p; if (!p || p.done) return; const dx = x - p.x, dy = y - p.y; if (Math.hypot(dx, dy) > 34) { p.done = true; if (G && G.k === 'run') doKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'jump' : 'squat'); } }, up() { if (this.p && !this.p.done) doKey('rep'); this.p = null; } };
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'squat', KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'squat', Space: 'rep', KeyF: 'punch' };
export function playKey(e, dn) {
  const k = KEYS[e.code]; if (!k || !$('#view').classList.contains('play') || $('#modal').classList.contains('on')) return false; if (G && G.phase !== 'play') return false; e.preventDefault();
  if (!dn) { held = null; if (scenes.run.st) scenes.run.st.hold = false; return true; } if (e.repeat) return true; held = G.bp === 'guard' ? 'hold' : k; if (k === 'squat' && scenes.run.st) scenes.run.st.hold = true;
  if (G.k === 'boss' && G.bp === 'pick') { if (k === 'left' || k === 'right') { const n = skills().length; G.sel = (G.sel + (k === 'left' ? -1 : 1) + n) % n; drawPick(); } else if (k === 'rep') $('.sk .btn').click(); return true; }
  const b = $(`[data-k="${k === 'rep' && G.k === 'run' ? (G.mode === 'story' ? 'punch' : 'run') : k}"]`); if (b) { b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); } doKey(k); return true;
}
/* 사람이 화면 밖으로: 혼자 하면 자동 멈춤, 대결·협동은 점수만 안 올라요 */
function away(v) {
  if (!G || G.phase !== 'play') return; G.away = v; const solo = G.mode !== 'duel' && G.mode !== 'coop'; if (G.k === 'run') scenes.run.setAway(v); $('#cam').classList.toggle('out', v);
  $('#ov').innerHTML = v ? `<div class="ovc mini"><h2>${solo ? '잠깐 멈췄어요' : '화면에 안 보여요'}</h2><p class="sub">${solo ? '온몸이 보이면 이어서 할게요.' : '게임은 계속돼요. 보일 때까지 점수가 안 올라요.'}</p><button class="btn wide" data-a="cam-away">화면 안으로 들어오기</button></div>` : '';
}
on({
  'cam-away': () => away(!G.away), 'pl-check': check, 'warm-skip': () => { if (!G || G.phase !== 'ready') return; clearTimeout(G.tm); count(); },
  quit: () => { if (!G || G.phase === 'done') return; const run = G.k === 'run' && G.phase === 'play' && !G.away; if (run) scenes.run.st.paused = true; const ph = G.phase; G.phase = 'hold'; clearTimeout(G.tm); modal({ title: '그만할까요?', body: G.mode === 'story' && !G.tutorial ? '지금 나가면 별과 보상은 없고, 입장 횟수는 돌아오지 않아요.' : '지금 나가면 이번 기록은 남지 않아요.', lock: true, col: true, btns: [{ t: '계속하기', f: () => { G.phase = ph; if (run) scenes.run.st.paused = false; if (ph === 'ready') check(); else if (ph === 'wait') nextTm(); } }, ...(canEarly(ph) ? [{ t: '여기까지 하고 끝내기', c: 'green', f: finishEarly }] : []), { t: canEarly(ph) ? '기록 없이 그만하기' : '그만하기', c: 'white', f: leaveGame }] }); },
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
  if (G.k === 'run' && s) k = s.paused || !s.started ? 'idle' : s.jt >= 0 ? 'jump' : s.dt >= 0 ? 'squat' : s.pt >= 0 ? 'punch' : Math.abs(s.lane * 1.3 - s.x) > .25 ? (s.lane * 1.3 > s.x ? 'right' : 'left') : 'run'; else if (G.sec - G.last < .34) { const a = MOVE[G.k === 'duel' ? G.moves[G.round] : G.k === 'coop' ? 'squat' : G.k === 'boss' ? G.mv || 'squat' : G.move].arch; k = /jump|jack|press|tuck|cheer|raise/.test(a) ? 'jump' : /squat|lunge|hinge|guard/.test(a) ? 'squat' : /knee|run|butt|walk|climb/.test(a) ? 'run' : 'punch'; } else if (G.bp === 'guard') k = 'squat';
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
screen('result', {
  code: 'S-16', title: '운동 결과', over: true, noHist: true, cls: 'res',
  html: () => {
    if (!R) return '<div class="tut-card"><h2>아직 운동 결과가 없어요</h2><button class="btn wide" data-a="tab" data-v="story">운동하러 가기</button></div>';
    const st = R.mode === 'story', win = ok(), again = `<button class="btn white r-ag" data-a="r-again">다시 하기${st && !R.tutorial ? `<small class="${freeRetry() ? 'free' : ''}">${freeRetry() ? '첫 번째는 무료' : `입장 1번 사용 · ${entriesLeft()}번 남음`}</small>` : ''}</button>`; let mid = '', btn = '';
    if (st) { mid = win ? `<div class="bigstars">${[0, 1, 2].map(i => `<span class="${i < R.star ? 'on' : ''}" style="animation-delay:${.25 + i * .22}s">${ic('star')}</span>`).join('')}</div><p class="r-score num">${fmt(R.score)}점${R.best ? '<em>최고 기록</em>' : ''}</p>` : `<p class="sub">${R.early ? '끝까지 가지 않아 별은 없지만, 운동한 만큼 기록과 경험치는 남았어요.' : '코스 끝까지 가면 클리어예요. 다시 도전해 볼까요?'}</p>`; const nx = STAGES[STAGE[R.stage].k + 1]; btn = R.tutorial ? (win ? '<button class="btn big wide" data-a="r-home">홈으로 가기</button>' : '<button class="btn big wide" data-a="r-again">다시 하기</button>') : `${again}${win && nx ? `<button class="btn" data-a="r-next">다음 ${nx.id}</button>` : '<button class="btn" data-a="r-map">스테이지 보기</button>'}`; }
    else if (R.mode === 'race' || R.mode === 'limit') { const C = CHALLENGES[R.mode]; mid = R.value == null ? '<p class="sub">끝까지 달리지 않아 기록은 남지 않았어요. 운동한 만큼 경험치는 받았어요.</p>' : `<p class="r-val num">${R.mode === 'race' ? R.value.toFixed(1) : R.value}<small>${C.unit}</small>${R.best ? '<em>최고 기록</em>' : ''}</p><div class="r-steps">${C.steps.map((s, i) => `<i class="${i < S.challenge[R.mode + 'Step'] ? 'on' : ''}">${s}${C.unit}</i>`).join('')}</div>${R.steps ? `<p class="sub">새로 깬 단계 ${R.steps}개!</p>` : ''}${R.mode === 'race' ? vsPast() : ''}`; btn = '<button class="btn white" data-a="r-again">다시 하기</button><button class="btn" data-a="r-rank">순위 보기</button>'; }
    else if (R.mode === 'mini') { mid = `<p class="r-val num">${R.reps}<small>회</small></p><p class="sub">${MOVE[R.move].name} · ${MOVE[R.move].part} 운동</p>`; btn = '<button class="btn white" data-a="r-again">다시 하기</button><button class="btn" data-a="r-mini">다른 동작</button>'; }
    else if (R.mode === 'duel') { mid = `<table class="r-duel"><tr><th></th><th>나</th><th>${esc(R.foe.name)}</th></tr>${[0, 1, 2].map(i => `<tr><td>${i + 1}판 ${i < 2 ? MOVE[R.g.moves[i]].name : '레이싱'}</td><td class="${R.my[i] >= R.op[i] ? 'w' : ''}">${fmt(R.my[i])}</td><td class="${R.op[i] > R.my[i] ? 'w' : ''}">${fmt(R.op[i])}</td></tr>`).join('')}<tr class="t"><td>합계</td><td>${fmt(sum(R.my))}</td><td>${fmt(sum(R.op))}</td></tr></table>`; btn = '<button class="btn white" data-a="r-multi">나가기</button><button class="btn" data-a="r-again">다시 겨루기</button>'; }
    else { mid = `<div class="r-mates">${R.counts.map((c, i) => `<div><span class="av">${th('a', i ? R.g.mates[i - 1].animal + ':' + R.g.mates[i - 1].skin : S.animal + ':' + me().skin)}</span><b>${c}회</b><small>${i ? esc(R.g.mates[i - 1].name) : '나'}</small></div>`).join('')}</div>`; btn = '<button class="btn white" data-a="r-multi">나가기</button><button class="btn" data-a="r-again">다시 하기</button>'; }
    const by = R.by ? Object.entries(R.by).map(([k, n]) => `${kName(k)} ${n}`).join(' · ') : '';
    return `<div class="bubble rb"><b>${R.say}</b></div><div class="r-card"><p class="tiny">${R.title} 결과</p><h2>${resHead()}</h2>${mid}${R.offline ? `<div class="offl">${ic('wifi')}<span>인터넷이 끊겨 있어요. 기록은 남았고, 보상은 다시 연결되면 받아요.</span></div>` : ''}${reward() ? `<div class="rws ${R.offline ? 'pend' : ''}">${reward()}</div>` : R.mode === 'duel' ? '<p class="sub">경험치는 이긴 사람만 받아요.</p>' : ''}${by ? `<p class="tiny by">${by}</p>` : ''}${R.hr ? `<p class="tiny by">심박 평균 ${R.hr.avg} · 최고 ${R.hr.max} (흉내 값)</p>` : ''}<div class="r-btn">${btn}</div>${canShare() ? `<button class="btn white wide r-share" data-a="r-share">${ic('send')}자랑 카드 만들기</button>` : ''}${R.tutorial || R.mode === 'duel' || R.mode === 'coop' ? '' : `<button class="btn link wide r-exit" data-a="r-exit">${ic('out')}운동 끝내고 나가기</button>`}</div>`;
  },
  enter() {
    const win = R && ok(); setMood('home'); showScene(scenes.show, { ...(S ? me() : { animal: 'cat' }), pose: win ? 'happy' : 'sad', bg: win ? (R && R.star === 3 ? 'gold' : 'mint') : 'blue', view: [.245, 8.2], auto: true }); if (!R) return; speak(R.say);
    if (win) { scenes.show.confetti(); setTimeout(() => sfx('coin'), 500); if (R.mode === 'story') for (let i = 0; i < R.star; i++) setTimeout(() => sfx('star'), 260 + i * 220); }
    const q = []; if (R.opened && R.opened.length) q.push({ title: '새 동작이 열렸어요!', body: `<div class="newm">${R.opened.map(m => `<div>${th('m', m)}<b>${MOVE[m].name}</b></div>`).join('')}</div>미니게임에서 바로 해 볼 수 있어요.` }); if (R.badge) q.push({ title: `새 칭호 「${R.badge}」`, body: '내 정보에서 칭호를 바꿀 수 있어요.' }); if (R.lvUp) q.unshift({ lv: R.lvUp }); const pop = () => { if (!$('#view').classList.contains('res')) return; const n = q.shift(); if (n && n.lv) levelUp(n.lv, pop); else if (n) modal({ ...n, btns: [{ t: '좋아요', f: () => { setTimeout(pop, 60); } }] }); }; setTimeout(() => { if ($('#view').classList.contains('res')) { if (q.length && !q[0].lv) sfx('pop'); pop(); } }, 1250);
  },
});
on({
  'r-again': () => { const g = R.g; if (g.mode === 'story') startStage(g.stage, { tutorial: g.tutorial, free: freeRetry(), retry: (g.retry || 0) + 1 }); else if (g.mode === 'mini') startMini(g.move); else if (g.mode === 'duel') startDuel(g.foe.id); else if (g.mode === 'coop') startCoop(g.mates.map(m => m.id)); else startChallenge(g.mode); },
  'r-next': () => { const n = STAGES[STAGE[R.stage].k + 1]; startStage(n.id); }, 'r-map': () => go('story'), 'r-rank': () => go('challenge', { k: R.mode, rank: 1 }), 'r-mini': () => go('mini'), 'r-multi': () => go('multi'), 'r-home': () => go('home', { welcome: 1 }), 'r-exit': () => { sfx('good'); go('home'); toast('수고했어요! 오늘 기록은 기록 탭에서 볼 수 있어요'); },
  'app-exit': () => modal({ title: '앱을 끝낼까요?', body: coolDue() ? '끝내기 전에 22초 동안 숨을 골라요. 건너뛸 수도 있어요.' : '오늘 기록은 모두 저장돼 있어요.', btns: [{ t: '더 할래요', c: 'white' }, { t: '끝내기', f: () => { if (!coolDue()) { goodbye(); return; } S.daily.cooled = 1; save(); go('cool', {}, { replace: true }); } }] }),
  'r-share': () => { if (making || !R) return; making = true; shareCard(cardOf()).catch(e => { console.warn('자랑 카드', e); toast('카드를 만들지 못했어요'); }).finally(() => { making = false; }); }, 'cool-skip': () => goodbye(),
});
let making = false;
/* 정리 운동을 보여 줄 때: 오늘 운동을 했고, 오늘 아직 안 했고, 설정이 켜져 있을 때 */
const coolDue = () => S.set.warm && !S.daily.cooled && S.logs.some(l => l.d === dkey());
function goodbye() { sfx('good'); clearHist(); go('title'); toast('오늘도 수고했어요. 또 만나요!'); }

/* ---------- 정리 운동: 내 정보의 「앱 끝내기」를 누르면 하루에 한 번만 숨을 고르고 첫 화면으로 가요 (22초, 건너뛰기 · 설정에서 끄기) ---------- */
const COOL = [['들이쉬어요', 4, 'in', 'stretch', .25], ['천천히 내쉬어요', 4, 'out', 'idle', .7], ['들이쉬어요', 4, 'in', 'stretch', .25], ['천천히 내쉬어요', 4, 'out', 'idle', .7], ['옆구리를 늘려요', 6, 'side', 'bend', .35]];
let coolTm = 0;
screen('cool', {
  code: 'S-16', title: '정리 운동', over: true, noHist: true, cls: 'cool',
  html: () => `<div class="bubble rb"><b>${sayAs('숨을 고르자!')}</b></div><div class="r-card"><p class="tiny">정리 운동</p><div class="breath" id="br"><i></i><b class="num" id="br-n"></b></div><h2 id="br-t"></h2><button class="btn white wide" data-a="cool-skip">건너뛰고 끝내기</button></div>`,
  enter() {
    setMood('home'); showScene(scenes.show, { ...me(), pose: 'idle', bg: 'mint', view: [.245, 8.2], auto: false, ry: 0 }); clearTimeout(coolTm); let i = -1, left = 0;
    const tick = () => { if (!$('#br')) return; if (left <= 0) { i++; if (i >= COOL.length) { goodbye(); return; } const [t, n, c, pose, speed] = COOL[i]; left = n; set('#br-t', t); $('#br').className = `breath ${c}`; if (scenes.show.actor) scenes.show.actor.play(pose, { speed }); speak(t, { rate: .95 }); } set('#br-n', left); left--; coolTm = setTimeout(tick, 1000); };
    coolTm = setTimeout(tick, 350);
  },
  leave() { clearTimeout(coolTm); hush(); },
});
export const inPlay = () => !!G && $('#view').classList.contains('play');
