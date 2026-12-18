/* 하단 메뉴 「기록」: 달력(S-06)에서 날짜를 누르면 그날의 운동 · 몸 기록 · 회고록을 한 화면에서 봐요.
   S-05 몸 변화(그래프 · 목표 · 인바디)와 S-07 회고록 모음은 달력 아래에서 들어가요 */
import { $, closeSheet, draw, esc, fmt, go, head, ic, modal, on, redrawSheet, screen, sheet, stars, sw, toast } from '../ui.js';
import { S, addDays, addWeight, dayLabel, dkey, fromKey, inbodyFill, markDaily, markGuide, okWeight, pad, planDays, save, attendedToday, calColor } from '../state.js';
import { PLANS, CAL_COLORS, CAL_PALETTE, DAILY } from '../data.js';
import { setMood, sfx } from '../audio.js';

const last = () => S.weights.at(-1), WD = ['일', '월', '화', '수', '목', '금', '토'];
const dl = k => { const d = fromKey(k); return `${d.getMonth() + 1}/${d.getDate()}`; };
const restDay = k => !planDays().includes(fromKey(k).getDay());
const KIND_IC = { story: 'flag', race: 'run', limit: 'target', mini: 'dumbbell', duel: 'swords', coop: 'people' };

/* ---------- 인바디: 결과지(체성분분석 · 골격근·지방분석 · 비만분석 · 부위별근육분석 · 연구항목 · 체중조절) 양식을 그대로 따라요 ---------- */
const stdW = () => 22 * (S.height / 100) ** 2;                         // 적정체중 (BMI 22)
const EV = ['표준이하', '표준', '표준이상'], SEG = ['왼팔', '오른팔', '몸통', '왼다리', '오른다리'];
const IB_F = [['fatKg', '체지방량', 'kg', .1], ['water', '체수분', 'L', .1], ['protein', '단백질', 'kg', .1], ['mineral', '무기질', 'kg', .01], ['bmi', 'BMI', '', .1], ['score', '인바디점수', '점', 1], ['bmr', '기초대사량', 'kcal', 1], ['visc', '내장지방레벨', '', 1], ['whr', '복부지방률', '', .01]];
const sign = v => (v > 0 ? '+' : '') + v.toFixed(1);
function zone(name, v, unit, lo, hi) { // 표준이하 · 표준 · 표준이상 막대
  const pos = Math.max(4, Math.min(96, 35 + (v - lo) / (hi - lo) * 30)), st = v < lo ? 0 : v > hi ? 2 : 1;
  return `<div class="ibz"><span>${name}</span><div class="z" role="img" aria-label="${name} ${v}${unit} ${EV[st]}"><em style="left:${pos.toFixed(0)}%"></em></div><b class="num">${v}<i>${unit}</i></b><small class="s${st}">${EV[st]}</small></div>`;
}
function inbodyHtml(w) {
  const ib = w.ib, s = stdW(), fatKg = ib.fatKg ?? +(w.kg * (w.fat || 0) / 100).toFixed(1), cw = s - w.kg, cf = s * .15 - fatKg, tile = (n, v, u) => v == null ? '' : `<div><small>${n}</small><b class="num">${v}<i>${u}</i></b></div>`;
  return `<div class="ib-box">
    <div class="ib-top"><div class="ib-sc" style="--p:${ib.score ?? 0}"><b class="num">${ib.score ?? '-'}</b><small>/ 100점</small></div><div><b>인바디점수</b><p class="tiny">검사일 ${dayLabel(w.d)} · 키 ${S.height}cm 기준</p></div></div>
    <h4>골격근 · 지방분석</h4><div class="ib-zh"><i>표준이하</i><i>표준</i><i>표준이상</i></div>${zone('체중', w.kg, 'kg', s * .85, s * 1.15)}${w.mus != null ? zone('골격근량', w.mus, 'kg', s * .445 * .9, s * .445 * 1.1) : ''}${zone('체지방량', fatKg, 'kg', s * .15 * .8, s * .15 * 1.6)}
    <h4>비만분석</h4>${ib.bmi != null ? zone('BMI', ib.bmi, '', 18.5, 25) : ''}${w.fat != null ? zone('체지방률', w.fat, '%', 10, 20) : ''}
    <h4>체성분분석</h4><div class="ib-t4">${tile('체수분', ib.water, 'L')}${tile('단백질', ib.protein, 'kg')}${tile('무기질', ib.mineral, 'kg')}${tile('체지방', fatKg, 'kg')}</div>
    ${ib.seg ? `<h4>부위별 근육분석</h4><div class="ib-seg">${[1, 2, 0, 4, 3].map((i, n) => `<div class="p${n} s${ib.seg[i]}"><small>${SEG[i]}</small><b>${EV[ib.seg[i]]}</b></div>`).join('')}</div>` : ''}
    <h4>연구항목</h4><div class="ib-t4 t3">${tile('기초대사량', ib.bmr, 'kcal')}${tile('내장지방레벨', ib.visc, '')}${tile('복부지방률', ib.whr, '')}</div>
    <h4>체중조절</h4><div class="ib-ctl"><div><small>적정체중</small><b class="num">${s.toFixed(1)}<i>kg</i></b></div><div><small>체중조절</small><b class="num">${sign(cw)}<i>kg</i></b></div><div><small>지방조절</small><b class="num">${sign(cf)}<i>kg</i></b></div><div><small>근육조절</small><b class="num">${sign(cw - cf)}<i>kg</i></b></div></div>
    ${S.goal !== +s.toFixed(1) ? `<button class="btn sm white wide" data-a="goal-std" data-v="${s.toFixed(1)}">적정체중 ${s.toFixed(1)}kg을 목표로 삼기</button>` : ''}</div>`;
}
/* 그날의 몸 기록: 체중 · 골격근량 · 체지방률 + (있으면) 인바디 */
const bodyHtml = w => `<div class="ib-t4 t3 key"><div><small>체중</small><b class="num">${w.kg.toFixed(1)}<i>kg</i></b></div><div><small>골격근량</small><b class="num">${w.mus != null ? w.mus.toFixed(1) : '-'}<i>kg</i></b></div><div><small>체지방률</small><b class="num">${w.fat != null ? w.fat.toFixed(1) : '-'}<i>%</i></b></div></div>${w.ib ? inbodyHtml(w) : `<p class="tiny">인바디 결과지가 있으면 사진으로 나머지 항목도 한 번에 채울 수 있어요.</p><button class="btn sm green wide" data-a="ocr" data-v="${w.d}">${ic('cam')}인바디 결과지 사진으로 채우기</button>`}`;

/* 몸 기록 적기 (직접 · 결과지 사진을 읽은 뒤 확인) */
function wSheet(v = {}) {
  const today = dkey(), d0 = v.d || today, old = S.weights.find(x => x.d === d0) || {}, w = last() || {}, ib = v.ib || old.ib || {}, val = x => x ?? '';
  sheet(v.ocr ? '읽은 값을 확인해요' : '몸 기록', `${v.ocr ? '<p class="sub">결과지에서 읽은 숫자예요. 틀린 곳이 있으면 고친 뒤 저장해요.</p>' : ''}<form id="wf" class="stack"><label class="field"><span>검사일 (날짜)</span><input class="inp" id="w-d" type="date" max="${today}" value="${d0}"></label>
    <label class="field"><span>체중 (kg)</span><input class="inp big" id="w-k" type="number" inputmode="decimal" step="0.1" value="${val(v.kg ?? old.kg ?? w.kg)}"></label>
    <div class="two"><label class="field"><span>골격근량 (kg)</span><input class="inp" id="w-m" type="number" inputmode="decimal" step="0.1" value="${val(v.mus ?? old.mus)}"></label><label class="field"><span>체지방률 (%)</span><input class="inp" id="w-f" type="number" inputmode="decimal" step="0.1" value="${val(v.fat ?? old.fat)}"></label></div>
    <details class="ib-more" ${v.ocr || old.ib ? 'open' : ''}><summary>인바디 결과지 항목 더 적기</summary><div class="ib-in">${IB_F.map(([k, n, u, st]) => `<label class="field"><span>${n}${u ? ` (${u})` : ''}</span><input class="inp" data-ib="${k}" type="number" inputmode="decimal" step="${st}" value="${val(ib[k])}"></label>`).join('')}</div>
      <p class="field"><span>부위별 근육분석</span></p><div class="ib-in s5">${SEG.map((n, i) => `<label class="field"><span>${n}</span><select class="inp" data-seg="${i}">${EV.map((e, j) => `<option value="${j}" ${(ib.seg ? ib.seg[i] : 1) === j ? 'selected' : ''}>${e}</option>`).join('')}</select></label>`).join('')}</div></details>
    <p class="err" id="w-e" role="alert"></p><button class="btn big wide" type="submit">저장하기</button></form>`);
  $('#wf').onsubmit = e => {
    e.preventDefault(); const n = i => $(i).value === '' ? null : +$(i).value, k = n('#w-k'), f = n('#w-f'), m = n('#w-m'), day = $('#w-d').value, out = {}; let any = false;
    document.querySelectorAll('#wf [data-ib]').forEach(i => { if (i.value !== '') { out[i.dataset.ib] = +i.value; any = true; } });
    const er = !day || day > today ? '오늘까지의 날짜만 고를 수 있어요.' : !okWeight(k) ? '체중은 20~300kg 사이로 써 주세요.' : f != null && (f < 1 || f > 70) ? '체지방률을 다시 확인해 주세요.' : m != null && (m < 5 || m > 100) ? '골격근량을 다시 확인해 주세요.' : out.score != null && (out.score < 0 || out.score > 100) ? '인바디점수는 0~100점이에요.' : ''; if (er) { $('#w-e').textContent = er; return; }
    if (any) out.seg = [...document.querySelectorAll('#wf [data-seg]')].map(s => +s.value);
    addWeight(day, +k.toFixed(1), f, m, any ? out : null); closeSheet(); tip = null; sfx('good'); draw(); toast(any ? '몸 기록과 인바디를 저장했어요' : '몸 기록을 저장했어요');
  };
}
/* 인바디 결과지 사진 읽기 (목업: 예시 결과지) */
function ocrSheet(d) {
  const w = S.weights.find(x => x.d === d) || last() || { kg: 68.4 }, kg = w.kg, mus = 28.1, fat = 23.9, ib = inbodyFill(kg, fat, mus, S.height), row = (n, v, u) => `<p><span>${n}</span><em>${v}</em><small>${u}</small></p>`;
  sheet('인바디 결과지 사진', `<div class="ocr"><div class="paper"><b>체성분 결과지 <small>예시</small></b><h5>체성분분석</h5>${row('체수분', ib.water, 'L')}${row('단백질', ib.protein, 'kg')}${row('무기질', ib.mineral, 'kg')}${row('체지방', ib.fatKg, 'kg')}${row('체중', kg.toFixed(1), 'kg')}<h5>골격근 · 지방분석</h5>${row('골격근량', mus, 'kg')}${row('체지방률', fat, '%')}${row('BMI', ib.bmi, '')}<h5>인바디점수</h5>${row('점수', ib.score, '/100')}<i></i></div></div><p class="sub center" id="ocr-t">결과지의 숫자를 읽고 있어요…</p><p class="tiny center">어느 곳의 인바디 결과지든 양식이 같아서 같은 자리의 숫자를 읽어요. 목업이라 예시 결과지를 쓰고, 사진은 올라가지 않아요.</p>`);
  setTimeout(() => { if ($('#ocr-t')) { sfx('good'); wSheet({ ocr: 1, d, kg: kg.toFixed(1), fat, mus, ib }); } }, 2300);
}

/* ---------- S-06 기록 달력 ---------- */
let ym = null;
/* 달력 표시 색 (사용자가 바꿀 수 있어요) */
const CC = [['at', '출석 테두리'], ['ex', '운동한 날'], ['bd', '몸 기록 표시'], ['jr', '회고록 표시']];
const calVars = () => CC.map(([k]) => `--c-${k}:${calColor(k)}`).join(';');
const ccSheet = () => sheet('달력 표시 색', () => `<p class="sub">달력에 표시되는 색을 마음대로 바꿔요.</p><div class="cc-pv cal-lg" style="${calVars()}"><span><i class="at"></i>출석</span><span><i class="ex"></i>운동</span><span><i class="bd"></i>몸 기록</span><span><i class="jr"></i>회고록</span></div>${CC.map(([k, n]) => `<div class="cc-row"><b>${n}</b><div class="cc-sw" role="radiogroup" aria-label="${n} 색">${CAL_PALETTE.map(c => `<button class="${calColor(k).toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="--c:${c}" data-a="cc-set" data-v="${k}:${c}" role="radio" aria-checked="${calColor(k).toLowerCase() === c.toLowerCase()}" aria-label="${c}"></button>`).join('')}</div></div>`).join('')}<button class="btn white wide" data-a="cc-reset">처음 색으로 되돌리기</button>`);
/* 오늘 한 활동: 출석 · 운동 · 몸 기록 · 회고록 · 퀘스트를 한눈에 */
const TD_MAX = 5;   // 오늘 한 활동 카드에는 최근 5개까지만 보여요. 나머지는 '오늘 기록 보기 · 쓰기'에서 봐요
function todayHtml() {
  const t = dkey(), L = S.logs.filter(l => l.d === t), min = L.reduce((a, l) => a + l.min, 0), reps = L.reduce((a, l) => a + l.reps, 0), w = S.weights.find(x => x.d === t), j = S.journals[t], at = attendedToday(), q = DAILY.filter(x => S.daily.done[x.id]).length;
  const tile = (on, icon, name, v, a, av) => `<button class="${on ? 'on' : ''}" data-a="${a}" data-v="${av}"><span class="ti">${ic(on ? 'check' : icon)}</span><small>${name}</small><b>${v}</b></button>`, done = [at, L.length, w, j].filter(Boolean).length;
  return `<section class="card today"><div class="row sb"><h3>오늘 한 활동</h3><span class="tag ${done === 4 ? '' : 'gr'}">${done} / 4</span></div><div class="td-g">${tile(at, 'cal', '출석', at ? '도장 찍음' : '아직', 'tab', 'quest')}${tile(L.length, 'dumbbell', '운동', L.length ? `${min}분` : '아직', 'cal', t)}${tile(w, 'scale', '몸 기록', w ? `${w.kg.toFixed(1)}kg` : '아직', 'cal', t)}${tile(j, 'pen', '회고록', j ? '썼어요' : '아직', 'cal', t)}</div>${L.length ? `<ul class="td-l">${L.slice(-TD_MAX).map(l => `<li><i></i><span class="grow">${l.name}</span><em class="num">${l.min}분 · ${l.reps}회</em></li>`).join('')}${L.length > TD_MAX ? `<li class="more"><span class="grow">이전 기록 ${L.length - TD_MAX}개 더 있어요</span><em>아래 버튼에서 모두 보기</em></li>` : ''}<li class="sum"><span class="grow">오늘 모두</span><em class="num">${min}분 · 동작 ${fmt(reps)}회</em></li></ul>` : `<p class="tiny">${restDay(t) ? '오늘은 쉬는 날이에요. 쉬어도 연속 기록은 이어져요.' : '아직 오늘 운동 기록이 없어요.'}</p>`}<div class="row sb td-f"><span class="tiny">일일 퀘스트 ${q} / ${DAILY.length}</span><button class="btn sm" data-a="cal" data-v="${t}">${ic('pen')}오늘 기록 보기 · 쓰기</button></div></section>`;
}
screen('workout', {
  code: 'S-06', title: '기록 (달력)', tab: 'rec',
  html: () => {
    const y = ym.getFullYear(), m = ym.getMonth(), pre = `${y}-${pad(m + 1)}`, by = {}; S.logs.filter(l => l.d.startsWith(pre)).forEach(l => { by[l.d] = (by[l.d] || 0) + l.min; }); const n = new Date(y, m + 1, 0).getDate(), off = new Date(y, m, 1).getDay(), today = dkey(), now = new Date(), isNow = y === now.getFullYear() && m === now.getMonth();
    const ws = new Set(S.weights.map(w => w.d)), at = new Set(S.attendDays), fresh = at.has(today) && S.daily.atSeen !== 1, w = last(), p = w && S.goal && S.startW !== S.goal ? (S.startW - w.kg) / (S.startW - S.goal) * 100 : 0, jn = Object.keys(S.journals).length;
    return `${head('기록')}${todayHtml()}<section class="card"><div class="row sb cal-h"><button class="back" data-a="mon" data-v="-1" aria-label="이전 달">${ic('back')}</button><div class="center"><h3>${y}년 ${m + 1}월</h3><p class="tiny">운동한 날 ${Object.keys(by).length}일 · ${fmt(Object.values(by).reduce((a, b) => a + b, 0))}분</p></div><button class="back" data-a="mon" data-v="1" aria-label="다음 달" ${isNow ? 'disabled' : ''}>${ic('next')}</button></div>
    <div class="cal" style="${calVars()}">${WD.map(d => `<small>${d}</small>`).join('')}${'<i></i>'.repeat(off)}${Array.from({ length: n }, (_, i) => { const k = `${pre}-${pad(i + 1)}`, v = by[k], f = k > today, hw = ws.has(k), hj = !!S.journals[k]; return `<button class="${v ? (v >= 30 ? 'l3' : v >= 18 ? 'l2' : 'l1') : ''} ${k === today ? 'td' : ''} ${at.has(k) ? 'at' : ''} ${k === today && fresh ? 'at-new' : ''}" data-a="cal" data-v="${k}" ${f ? 'disabled' : ''} aria-label="${i + 1}일 ${at.has(k) ? '출석, ' : ''}${v ? `운동 ${v}분` : restDay(k) ? '쉬는 날' : '운동 기록 없음'}${hw ? ', 몸 기록 있음' : ''}${hj ? ', 회고록 있음' : ''}"><span>${i + 1}</span><b>${v ? v + '분' : !f && restDay(k) ? '쉼' : ''}</b><em>${hw ? '<i class="bd"></i>' : ''}${hj ? '<i class="jr"></i>' : ''}</em></button>`; }).join('')}</div>
    <div class="cal-lg" style="${calVars()}"><span><i class="at"></i>출석</span><span><i class="ex"></i>운동</span><span><i class="bd"></i>몸 기록</span><span><i class="jr"></i>회고록</span><button class="cal-cc" data-a="cc-open" aria-label="달력 표시 색 바꾸기">${ic('pen')}색</button></div><p class="tiny center">출석한 날은 테두리가 진해져요. 날짜를 누르면 그날의 기록을 볼 수 있어요.</p></section>
    <div class="two st2"><div>${ic('flag')}<span>연속 기록<b class="num">${S.streak}일</b></span></div><div>${ic('shield')}<span>보호권<b class="num">${S.saver} / 3</b></span></div></div>
    <button class="card wt wt-s" data-a="tab" data-v="body"><div class="row sb"><div><small>최근 체중${w ? ` · ${dl(w.d)}` : ''}</small><p class="num">${w ? w.kg.toFixed(1) : '-'}<i>kg</i></p></div><div class="wt-g"><small>목표</small><p class="num">${S.goal ? S.goal.toFixed(1) : '-'}<i>kg</i></p></div></div><div class="bar"><i style="width:${Math.max(3, Math.min(100, p))}%"></i></div><div class="row sb"><span class="sub">몸 변화 그래프 · 목표 · 인바디</span>${ic('next')}</div></button>
    <button class="card li-c" data-a="tab" data-v="journal">${ic('pen')}<div class="grow"><b>회고록 모아 보기</b><span class="tiny">${jn ? `${jn}편을 썼어요` : '아직 쓴 글이 없어요'}</span></div>${ic('next')}</button>
    <section class="card"><div class="row sb"><div><h3>운동 플랜 ${PLANS.find(q => q.n === S.plan).name}</h3><p class="tiny">${planDays().map(d => WD[d]).join(' · ')}${S.planNext ? ` · 다음 주부터 ${PLANS.find(q => q.n === S.planNext).name}` : ''}</p></div><button class="btn sm white" data-a="plan">바꾸기</button></div></section>`;
  },
  init() { setMood('home'); ym = new Date(); ym.setDate(1); },
  mount() { if (S.attendDays.includes(dkey()) && S.daily.atSeen !== 1) { S.daily.atSeen = 1; save(); } },   // 오늘 출석 테두리가 그려지는 효과는 한 번만
});
export function planSheet() { sheet('운동 플랜', () => `<p class="sub">바꾸면 다음 주 월요일부터 적용돼요.</p><div class="stack">${PLANS.map(p => `<button class="pick ${(S.planNext || S.plan) === p.n ? 'on' : ''}" data-a="plan-set" data-v="${p.n}"><b>${p.name}</b><span class="days">${WD.map((d, i) => `<i class="${p.days.includes(i) ? 'on' : ''}">${d}</i>`).join('')}</span></button>`).join('')}</div>`); }
on({
  'cc-open': ccSheet, 'cc-set': v => { const [k, c] = v.split(':'); if (c.toLowerCase() === CAL_COLORS[k].toLowerCase()) delete S.calColor[k]; else S.calColor[k] = c; save(); redrawSheet(); draw(); }, 'cc-reset': () => { S.calColor = {}; save(); redrawSheet(); draw(); toast('처음 색으로 되돌렸어요'); },
  mon: v => { const d = new Date(ym); d.setMonth(d.getMonth() + +v); if (d > new Date()) return; ym = d; draw(); }, cal: v => go('day', { d: v }), plan: planSheet,
  'plan-set': v => { S.planNext = +v === S.plan ? null : +v; save(); closeSheet(); draw(); toast(S.planNext ? '다음 주 월요일부터 바뀌어요' : '지금 플랜을 그대로 써요'); },
});

/* ---------- 날짜별 기록: 그날의 운동 · 몸 기록 · 회고록 ---------- */
let dd = null;
screen('day', {
  code: 'S-06', title: '날짜별 기록', tab: 'rec',
  html: () => {
    const today = dkey(), L = S.logs.filter(l => l.d === dd), w = S.weights.find(x => x.d === dd), tx = S.journals[dd] || '', prev = dkey(addDays(fromKey(dd), -1)), next = dkey(addDays(fromKey(dd), 1)), min = L.reduce((a, l) => a + l.min, 0), reps = L.reduce((a, l) => a + l.reps, 0);
    return `${head(dayLabel(dd), 1)}<div class="day-nav"><button class="btn sm white" data-a="day-go" data-v="${prev}">${ic('back')}전날</button><div>${dd === today ? '<span class="tag">오늘</span>' : ''}${restDay(dd) ? '<span class="tag gr">쉬는 날</span>' : '<span class="tag or">운동하는 날</span>'}</div><button class="btn sm white" data-a="day-go" data-v="${next}" ${next > today ? 'disabled' : ''}>다음 날${ic('next')}</button></div>
    <section class="card"><div class="row sb"><h3>${ic('dumbbell')} 운동</h3>${L.length ? `<span class="tiny num">${min}분 · 동작 ${fmt(reps)}회</span>` : ''}</div>${L.length ? `<div class="list">${L.map(l => `<div class="li"><span class="q-i ready">${ic(KIND_IC[l.kind])}</span><div class="grow"><b>${l.name}</b><span class="tiny">${l.min}분 · 동작 ${l.reps}회</span></div>${l.star ? stars(l.star) : ''}</div>`).join('')}</div>` : `<p class="sub">${restDay(dd) ? '쉬는 날이라 연속 기록이 이어져요.' : '이날은 운동 기록이 없어요.'}</p>${dd === today ? `<button class="btn sm wide" data-a="tab" data-v="story">${ic('run')}운동하러 가기</button>` : ''}`}</section>
    <section class="card"><div class="row sb"><h3>${ic('scale')} 몸 기록</h3>${w ? `<button class="btn sm white" data-a="w-add" data-v="${dd}">고치기</button>` : ''}</div>${w ? bodyHtml(w) : `<p class="sub">이날은 몸 기록이 없어요.</p><div class="two"><button class="btn" data-a="w-add" data-v="${dd}">${ic('plus')}직접 적기</button><button class="btn green" data-a="ocr" data-v="${dd}">${ic('cam')}인바디 결과지</button></div>`}</section>
    <section class="card jr" id="jr"><div class="row sb"><h3>${ic('pen')} 회고록</h3>${tx ? '<span class="tag">썼어요</span>' : ''}</div><textarea class="inp" id="jt" maxlength="1000" rows="6" placeholder="이날 운동은 어땠어요? 한 줄만 남겨도 좋아요." aria-label="회고록">${esc(tx)}</textarea><div class="row sb"><span class="tiny num" id="jn">${tx.length} / 1000</span><button class="btn" data-a="jr-save">저장하기</button></div></section>
    <p class="tiny center">하루에 한 편 · 회고록은 ${S.share.journal ? '친구도 볼 수 있어요' : '나만 볼 수 있어요'}</p>`;
  },
  init(p) { setMood('home'); dd = p.d && p.d <= dkey() ? p.d : dkey(); jd = dd; },
  mount(p, first) { const t = $('#jt'); t.oninput = () => { $('#jn').textContent = `${t.value.length} / 1000`; }; if (first && p.focus === 'jr') setTimeout(() => { const s = $('#jr'); if (s) s.scrollIntoView({ block: 'center' }); }, 60); },
});
on({ 'day-go': v => { if (v > dkey()) return; go('day', { d: v }, { replace: true }); } });

/* ---------- S-05 몸 변화: 체중 · 목표 · 그래프 · 인바디 ---------- */
let span = 'month', key = 'kg', tip = null;
const KEYN = { kg: ['체중', 'kg', '#C9521F'], fat: ['체지방률', '%', '#1E8C70'], mus: ['골격근량', 'kg', '#3A66B8'] };
function chart() {
  const from = span === 'all' ? null : dkey(addDays(new Date(), span === 'week' ? -13 : -31)), L = S.weights.filter(w => (!from || w.d >= from) && w[key] != null); const [name, unit, col] = KEYN[key];
  if (L.length < 2) return `<div class="ct-empty">${ic('scale')}<p>${L.length ? `${dayLabel(L[0].d)}에 ${L[0][key]}${unit}을 적었어요.<br>한 번 더 적으면 그래프가 그려져요.` : `아직 ${name} 기록이 없어요.`}</p></div>`;
  const W = 330, H = 178, l = 36, r = 12, t = 16, b = 24, t0 = fromKey(L[0].d) * 1, t1 = fromKey(L.at(-1).d) * 1 || t0 + 1, vs = L.map(x => x[key]); let lo = Math.min(...vs), hi = Math.max(...vs); const pd = Math.max(.6, (hi - lo) * .18); lo -= pd; hi += pd;
  const X = d => l + (W - l - r) * (fromKey(d) - t0) / Math.max(1, t1 - t0), Y = v => t + (H - t - b) * (1 - (v - lo) / (hi - lo)), step = [.5, 1, 2, 5, 10].find(s => (hi - lo) / s <= 5) || 20, ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const i = tip != null && tip < L.length ? tip : L.length - 1, c = L[i], cx = X(c.d), cy = Y(c[key]), lb = `${c[key]}${unit}`, tx = Math.max(l + 38, Math.min(W - 44, cx));
  const goal = key === 'kg' && S.goal && S.goal > lo && S.goal < hi ? `<line x1="${l}" x2="${W - r}" y1="${Y(S.goal)}" y2="${Y(S.goal)}" stroke="#1E8C70" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W - r}" y="${Y(S.goal) - 5}" text-anchor="end" class="gl">목표 ${S.goal}</text>` : '';
  return `<svg class="ct" viewBox="0 0 ${W} ${H}" role="img" aria-label="${name} 그래프. ${dayLabel(L[0].d)} ${L[0][key]}${unit}에서 ${dayLabel(L.at(-1).d)} ${L.at(-1)[key]}${unit}" data-n="${L.length}" data-xs="${L.map(x => X(x.d).toFixed(1)).join(',')}">${ticks.map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#F1E4D6"/><text x="${l - 7}" y="${Y(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text>`).join('')}${goal}<polyline points="${L.map(x => `${X(x.d).toFixed(1)},${Y(x[key]).toFixed(1)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><line x1="${cx}" x2="${cx}" y1="${t}" y2="${H - b}" stroke="${col}" stroke-opacity=".28"/><circle cx="${cx}" cy="${cy}" r="5" fill="${col}" stroke="#fff" stroke-width="2"/><text x="${l}" y="${H - 6}">${dl(L[0].d)}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${dl(L.at(-1).d)}</text><g transform="translate(${tx},${cy < 52 ? cy + 14 : cy - 38})"><rect x="-40" width="80" height="26" rx="9" fill="#3B2A22"/><text y="17.500" text-anchor="middle" class="tp">${dl(c.d)} · ${lb}</text></g></svg>`;
}
screen('body', {
  code: 'S-05', title: '몸 변화 (체중 · 인바디)', tab: 'rec',
  html: () => { const w = last(), td = w && w.d === dkey(), diff = w && S.goal ? +(w.kg - S.goal).toFixed(1) : null, p = w && S.goal && S.startW !== S.goal ? (S.startW - w.kg) / (S.startW - S.goal) * 100 : 0, wi = [...S.weights].reverse().find(x => x.ib); return `${head('몸 변화', 1)}
    <section class="card wt"><div class="row sb"><div><small>${td ? '오늘' : w ? dayLabel(w.d) : '아직 기록이 없어요'}</small><p class="num">${w ? w.kg.toFixed(1) : '-'}<i>kg</i></p></div><div class="wt-g"><small>목표</small><p class="num">${S.goal ? S.goal.toFixed(1) : '-'}<i>kg</i></p></div></div><div class="bar"><i style="width:${Math.max(3, Math.min(100, p))}%"></i></div><div class="row sb"><span class="sub">${diff == null ? '목표를 정하면 동물의 체형도 같이 바뀌어요' : Math.abs(diff) < .05 ? '목표에 닿았어요!' : `목표까지 ${Math.abs(diff)}kg`}</span><button class="btn sm white" data-a="goal">목표 ${S.goal ? '바꾸기' : '정하기'}</button></div></section>
    <div class="two"><button class="btn" data-a="w-add">${ic('plus')}몸 기록</button><button class="btn green" data-a="ocr">${ic('cam')}인바디 결과지</button></div>
    <section class="card"><div class="row sb"><div class="mini-seg">${Object.entries(KEYN).map(([k, v]) => `<button class="${key === k ? 'on' : ''}" data-a="ct-key" data-v="${k}">${v[0]}</button>`).join('')}</div><div class="mini-seg">${[['week', '주'], ['month', '월'], ['all', '전체']].map(([k, v]) => `<button class="${span === k ? 'on' : ''}" data-a="ct-span" data-v="${k}">${v}</button>`).join('')}</div></div>${chart()}</section>
    <section class="card"><div class="row sb"><h3>인바디</h3>${wi ? `<button class="btn sm white" data-a="cal" data-v="${wi.d}">${dl(wi.d)} 기록 열기</button>` : ''}</div>${wi ? inbodyHtml(wi) : `<p class="sub">인바디 결과지를 사진으로 찍으면 점수와 근육 · 지방 분석이 여기에 정리돼요.</p><button class="btn sm green wide" data-a="ocr">${ic('cam')}결과지 사진으로 채우기</button>`}</section>
    <section class="card"><div class="row sb"><div><b>친구에게 체중 보이기</b><p class="tiny">끄면 나만 볼 수 있어요</p></div>${sw(S.share.weight, 'sh-w', '친구에게 체중 보이기')}</div></section><p class="tiny center">몸 기록을 남기면 일일 퀘스트 보상을 받아요.</p>`; },
  init() { tip = null; }, enter(p) { setMood('home'); if (p.add) wSheet(); },
  mount() { const s = $('.ct'); if (!s) return; const f = e => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 330, xs = s.dataset.xs.split(',').map(Number); let k = 0; xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[k] - x)) k = i; }); if (k !== tip) { tip = k; const d = document.createElement('div'); d.innerHTML = chart(); s.innerHTML = d.firstChild.innerHTML; } }; s.onpointermove = s.onpointerdown = f; },
});
const setGoal = k => { S.goal = +k.toFixed(1); S.startW = last() ? last().kg : k; markGuide('g-goal'); save(); sfx('good'); draw(); toast('목표 체중을 정했어요'); };
on({
  'w-add': v => wSheet(v ? { d: v } : {}), ocr: v => ocrSheet(v || dkey()), 'ct-key': v => { key = v; tip = null; draw(); }, 'ct-span': v => { span = v; tip = null; draw(); }, 'sh-w': () => { S.share.weight = !S.share.weight; save(); draw(); },
  goal: () => { sheet('목표 체중', `<form id="gf" class="stack"><p class="sub">목표에 가까워질수록 대표 동물의 체형도 바뀌어요. 키 ${S.height}cm의 적정체중은 ${stdW().toFixed(1)}kg이에요.</p><input class="inp big" id="g-k" type="number" inputmode="decimal" step="0.1" value="${S.goal ?? ''}" placeholder="${stdW().toFixed(1)}" aria-label="목표 체중"><p class="err" id="g-e" role="alert"></p><button class="btn big wide">정하기</button></form>`); $('#gf').onsubmit = e => { e.preventDefault(); const k = +$('#g-k').value; if (!okWeight(k)) { $('#g-e').textContent = '20~300kg 사이로 써 주세요.'; return; } closeSheet(); setGoal(k); }; },
  'goal-std': v => modal({ title: `목표를 ${v}kg으로 정할까요?`, body: '인바디 결과지의 적정체중이에요. 목표는 언제든 바꿀 수 있어요.', btns: [{ t: '닫기', c: 'white' }, { t: '목표로 정하기', f: () => setGoal(+v) }] }),
});

/* ---------- S-07 회고록 모음 ---------- */
let jd = null;
screen('journal', {
  code: 'S-07', title: '회고록 모음', tab: 'rec',
  html: () => { const tx = S.journals[jd] || '', old = Object.keys(S.journals).filter(k => k !== jd).sort().reverse().slice(0, 14); return `${head('회고록', 1)}<section class="card jr"><div class="row sb"><h3>${dayLabel(jd)}</h3>${jd === dkey() ? '<span class="tag">오늘</span>' : '<button class="btn sm white" data-a="jr-open" data-v="' + dkey() + '">오늘로</button>'}</div><textarea class="inp" id="jt" maxlength="1000" rows="8" placeholder="오늘 운동은 어땠어요? 한 줄만 남겨도 좋아요." aria-label="회고록">${esc(tx)}</textarea><div class="row sb"><span class="tiny num" id="jn">${tx.length} / 1000</span><button class="btn" data-a="jr-save">저장하기</button></div></section>${old.length ? `<section class="card"><h3>지난 회고록</h3><div class="list">${old.map(k => `<button class="li" data-a="cal" data-v="${k}"><div class="grow"><b>${dayLabel(k)}</b><span class="tiny ell">${esc(S.journals[k])}</span></div>${ic('next')}</button>`).join('')}</div></section>` : ''}<p class="tiny center">하루에 한 편 · ${S.share.journal ? '친구도 볼 수 있어요' : '나만 볼 수 있어요'} · 지난 글을 누르면 그날의 기록이 열려요</p>`; },
  init(p) { setMood('home'); jd = p.day || dkey(); }, mount() { const t = $('#jt'); t.oninput = () => { $('#jn').textContent = `${t.value.length} / 1000`; }; },
});
on({
  'jr-open': v => go('journal', { day: v }),
  'jr-save': () => { const v = $('#jt').value.trim(); if (!v) { toast('한 글자라도 적어 주세요'); return; } S.journals[jd] = v; if (jd === dkey()) markDaily('d-journal'); save(); sfx('good'); draw(); toast('회고록을 저장했어요'); },
});
