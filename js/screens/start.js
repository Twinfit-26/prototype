/* 첫 화면(로그인) · S-17 회원가입(인터뷰식) · 튜토리얼 안내 */
import { $, cur, draw, esc, go, ic, modal, on, screen, toast, clearHist } from '../ui.js';
import { S, load, okWeight, startDemo, startNew, dkey, save } from '../state.js';
import { LEVELS, PLANS, BANNED } from '../data.js';
import { eng, showScene } from '../three/core.js';
import { scenes } from '../scenes.js';
import { setMood } from '../audio.js';
import { fullBtn } from '../full.js';
import { startStage } from './play.js';

screen('title', {
  code: '—', title: '첫 화면', over: true, noHist: true,
  html: () => `<div class="title-top"><p class="title-kick">나를 닮아 가는 운동 친구</p><h1 class="logo">트윈핏</h1></div>
    <div class="title-bot"><button class="btn big wide" data-a="login">구글 계정으로 시작하기</button>
    <button class="btn white wide" data-a="demo">체험 데이터로 둘러보기</button>${fullBtn()}</div>`,
  enter() { setMood('home'); showScene(scenes.run, { mode: 'demo', cam: 'title', theme: 'forest', animal: 'cat', skin: 'basic', speed: 6.4, kinds: ['jump', 'side', 'squat', 'punch'], seed: 5 }); },
});
on({
  login: () => modal({ title: '계정 고르기', col: true, btns: [{ t: 'twinfit.demo (예시 계정)', c: 'white', f: () => { if (load() && S) { go('home'); } else { J = fresh(); go('signup'); } } }, { t: '취소', c: 'link' }] }),
  demo: () => { startDemo(); clearHist(); go('home'); toast('체험 데이터로 시작했어요. 마음껏 눌러 보세요!'); },
});

/* ---------- S-17 회원가입: 한 화면에 하나씩 ---------- */
const fresh = () => ({ step: 0, name: '', age: '', height: '', kg: '', level: '', protect: false, plan: 3, err: '' });
let J = fresh();
const STEP = [
  { q: '이름이 뭐야?', s: '닉네임으로 쓸게. 2~10자로 알려 줘!', pose: 'wave' }, { q: '나이를 알려 줘!', s: '나이에 맞춰 난이도를 정할게.', pose: 'idle' }, { q: '키와 체중은?', s: '체형과 난이도에 쓰고, 나만 볼 수 있어.', pose: 'stretch' },
  { q: '운동은 얼마나 해 봤어?', s: '무릎이나 허리가 걱정되면 보호를 켜 줘.', pose: 'squat' }, { q: '일주일에 며칠 할까?', s: '나머지 날은 쉬는 날로 자동 인정돼.', pose: 'jack' },
];
const body = () => [
  () => `<input class="inp big" id="j-name" maxlength="10" placeholder="냥냥러너" value="${esc(J.name)}" aria-label="이름" autocomplete="off">`,
  () => `<input class="inp big" id="j-age" type="number" inputmode="numeric" placeholder="27" value="${esc(J.age)}" aria-label="나이"><p class="tiny center">14세 미만은 가입할 수 없어요</p>`,
  () => `<div class="two"><label class="field"><span>키 (cm)</span><input class="inp big" id="j-h" type="number" inputmode="decimal" placeholder="170" value="${esc(J.height)}"></label><label class="field"><span>체중 (kg)</span><input class="inp big" id="j-w" type="number" inputmode="decimal" placeholder="68.4" value="${esc(J.kg)}"></label></div>`,
  () => `<div class="stack">${LEVELS.map(l => `<button class="pick ${J.level === l.id ? 'on' : ''}" data-a="j-level" data-v="${l.id}" aria-pressed="${J.level === l.id}"><b>${l.name}</b><span class="tiny">${l.sub}</span></button>`).join('')}<div class="row sb pick-row"><div><b>무릎·허리 보호</b><span class="tiny">점프를 무릎 들기로 변경</span></div><button class="sw" role="switch" aria-checked="${J.protect}" aria-label="무릎·허리 보호" data-a="j-protect"></button></div></div>`,
  () => `<div class="stack">${PLANS.map(p => `<button class="pick ${J.plan === p.n ? 'on' : ''}" data-a="j-plan" data-v="${p.n}" aria-pressed="${J.plan === p.n}"><b>${p.name}</b><span class="days">${['일', '월', '화', '수', '목', '금', '토'].map((d, i) => `<i class="${p.days.includes(i) ? 'on' : ''}">${d}</i>`).join('')}</span></button>`).join('')}</div>`,
][J.step]();
const typing = () => J.step < 3, joinView = () => typing() ? { view: [.68, 5.6], cy: 1.5 } : { view: [.43, 5.6], cy: .85 };
screen('signup', {
  code: 'S-17', title: '회원가입', over: true, noHist: true,
  /* 글자를 쓰는 단계(이름 · 나이 · 키와 체중)는 자판에 가리지 않게 입력칸과 버튼까지 모두 위쪽 말풍선 안에 둬요 */
  html: () => {
    const s = STEP[J.step], ask = `<b>${s.q}</b><span>${s.s}</span>`, form = `<div class="jb">${body()}</div><p class="err" role="alert">${J.err}</p><button class="btn big wide" type="submit">${J.step === 4 ? '헬냥이 만나기' : '다음'}</button>`;
    const top = `<div class="row"><button class="back" data-a="j-prev" aria-label="이전">${ic('back')}</button><div class="grow"><div class="bar"><i style="width:${(J.step + 1) * 20}%"></i></div></div><b class="num">${J.step + 1} / 5</b></div>`;
    return typing() ? `<div class="join-top">${top}<form class="bubble big ask" id="jf">${ask}${form}</form></div>` : `<div class="join-top">${top}<div class="bubble big">${ask}</div></div><form class="join-bot" id="jf">${form}</form>`;
  },
  enter() { setMood('home'); showScene(scenes.show, { animal: 'cat', skin: 'basic', pose: 'wave', stage: 'c:forest', bg: 'mint', ...joinView(), auto: true }); },
  mount() { $('#jf').onsubmit = e => { e.preventDefault(); next(); }; const i = $('#jf input'); if (i && matchMedia('(min-width:900px)').matches) i.focus(); if (eng.cur === scenes.show && scenes.show.actor) { Object.assign(scenes.show.o, joinView()); scenes.show.actor.play(STEP[J.step].pose); } },
});
function keep() { const g = id => { const i = $('#' + id); return i ? i.value.trim() : null; }; if (J.step === 0) J.name = g('j-name'); if (J.step === 1) J.age = g('j-age'); if (J.step === 2) { J.height = g('j-h'); J.kg = g('j-w'); } }
function next() {
  keep(); J.err = '';
  if (J.step === 0 && (J.name.length < 2 || J.name.length > 10)) J.err = '이름은 2~10자로 써 주세요.';
  else if (J.step === 0 && BANNED.some(w => J.name.includes(w))) J.err = '쓸 수 없는 말이 들어 있어요.';
  else if (J.step === 1) { const a = +J.age; if (!Number.isInteger(a) || a < 1 || a > 110) J.err = '나이를 숫자로 써 주세요.'; else if (a < 14) { modal({ title: '아직 가입할 수 없어요', body: '트윈핏은 14세부터 쓸 수 있어요. 조금 더 크면 다시 만나요!', lock: true, btns: [{ t: '첫 화면으로', f: () => { J = fresh(); go('title'); } }] }); return; } }
  else if (J.step === 2) { const h = +J.height, w = +J.kg; if (!(h >= 80 && h <= 250)) J.err = '키를 80~250cm 사이로 써 주세요.'; else if (!okWeight(w)) J.err = '체중을 20~300kg 사이로 써 주세요.'; }
  else if (J.step === 3 && !J.level) J.err = '하나를 골라 주세요.';
  if (J.err) { draw(); return; }
  if (J.step < 4) { J.step++; draw(); return; }
  startNew({ name: J.name, age: +J.age, height: +J.height, level: J.level, protect: J.protect, plan: J.plan, weights: [{ d: dkey(), kg: +(+J.kg).toFixed(1), fat: null, mus: null }] }); clearHist(); go('tutorial');
}
on({
  'j-prev': () => { keep(); J.err = ''; if (J.step === 0) go('title'); else { J.step--; draw(); } },
  'j-level': v => { J.level = v; J.err = ''; draw(); }, 'j-protect': () => { J.protect = !J.protect; draw(); }, 'j-plan': v => { J.plan = +v; draw(); },
});

/* ---------- 튜토리얼 (UT-01): 기능 소개 → 동작 네 가지 → 스토리 1-1 ---------- */
let page = 0;
const PAGES = [
  { t: '헬냥이가 왔어요!', b: '운동하면 친밀도가 오르고, 내 몸을 닮아 체형도 바뀌어요.', pose: 'happy', html: () => `<div class="three"><div>${cur('bond')}<b>친밀도</b></div><div>${cur('coin')}<b>코인</b></div><div>${cur('exp')}<b>경험치</b></div></div>` },
  { t: '카메라가 동작을 세요', b: '휴대폰을 세워 두고 온몸이 보이게 서요. 영상은 휴대폰 안에서만 쓰고 저장하지 않아요.', pose: 'stretch', html: () => '<div class="camdemo"><svg viewBox="0 0 120 110" aria-hidden="true"><rect x="6" y="4" width="108" height="102" rx="14" fill="none" stroke="#35B58A" stroke-width="4" stroke-dasharray="18 10"/><g stroke="#3A2A22" stroke-width="5" stroke-linecap="round" fill="none"><circle cx="60" cy="26" r="9"/><path d="M60 37v30M60 44l-18 12M60 44l18 12M60 67l-12 26M60 67l12 26"/></g></svg></div>' },
  { t: '동작은 네 가지면 돼요', b: '누를 때가 되면 화면이 먼저 알려 줘요.', pose: 'run', html: () => `<div class="four"><div>${ic('side')}<b>옆으로<br>한 걸음</b></div><div>${ic('up')}<b>${S.protect ? '무릎 들어' : '점프해서'}<br>넘기</b></div><div>${ic('down')}<b>스쿼트로<br>지나가기</b></div><div>${ic('fist')}<b>펀치로<br>물리치기</b></div></div>` },
];
screen('tutorial', {
  code: 'UT-01', title: '튜토리얼', over: true, noHist: true,
  html: () => { const p = PAGES[page]; return `<div class="tut-card"><h2>${p.t}</h2>${p.html()}<p class="sub">${p.b}</p><div class="dots">${PAGES.map((_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('')}</div><button class="btn big wide" data-a="tut-next">${page === 2 ? '1-1 달려 보기' : '다음'}</button>${page ? '<button class="btn link" data-a="tut-prev">이전</button>' : ''}</div>`; },
  init() { page = 0; }, enter() { showScene(scenes.show, { animal: 'cat', skin: 'basic', pose: 'happy', stage: 'c:forest', bg: 'cream', view: [.27, 5.4], cy: .75, auto: true }); },
  mount(p, first) { if (!first) scenes.show.actor.play(PAGES[page].pose); },
});
on({ 'tut-next': () => { if (page < 2) { page++; draw(); } else { save(); startStage('1-1', { tutorial: true }); } }, 'tut-prev': () => { page--; draw(); } });
