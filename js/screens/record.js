/* 하단 메뉴 「기록」: S-05 몸 기록 · S-06 운동 기록 · S-07 회고록 */
import { $, closeSheet, draw, esc, fmt, go, head, ic, modal, on, redrawSheet, screen, seg, sheet, stars, sw, toast } from '../ui.js';
import { S, addDays, addWeight, dayLabel, dkey, fromKey, markDaily, markGuide, okWeight, pad, planDays, save } from '../state.js';
import { PLANS } from '../data.js';
import { setMood, sfx } from '../audio.js';

export const recSeg = v => seg(v, [['workout', '운동 기록'], ['body', '몸 기록'], ['journal', '회고록']], 'tab');
const last = () => S.weights.at(-1), WD = ['일', '월', '화', '수', '목', '금', '토'];

/* ---------- S-05 몸 기록 ---------- */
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
const dl = k => { const d = fromKey(k); return `${d.getMonth() + 1}/${d.getDate()}`; };
screen('body', {
  code: 'S-05', title: '나의 몸 기록', tab: 'rec',
  html: () => { const w = last(), td = w && w.d === dkey(), diff = w && S.goal ? +(w.kg - S.goal).toFixed(1) : null, p = w && S.goal && S.startW !== S.goal ? (S.startW - w.kg) / (S.startW - S.goal) * 100 : 0; return `${head('기록')}${recSeg('body')}
    <section class="card wt"><div class="row sb"><div><small>${td ? '오늘' : w ? dayLabel(w.d) : '아직 기록이 없어요'}</small><p class="num">${w ? w.kg.toFixed(1) : '-'}<i>kg</i></p></div><div class="wt-g"><small>목표</small><p class="num">${S.goal ? S.goal.toFixed(1) : '-'}<i>kg</i></p></div></div><div class="bar"><i style="width:${Math.max(3, Math.min(100, p))}%"></i></div><div class="row sb"><span class="sub">${diff == null ? '목표를 정하면 동물의 체형도 같이 바뀌어요' : Math.abs(diff) < .05 ? '목표에 닿았어요!' : `목표까지 ${Math.abs(diff)}kg`}</span><button class="btn sm white" data-a="goal">목표 ${S.goal ? '바꾸기' : '정하기'}</button></div></section>
    <div class="two"><button class="btn" data-a="w-add">${ic('plus')}몸 기록</button><button class="btn green" data-a="ocr">${ic('cam')}결과지 사진</button></div>
    <section class="card"><div class="row sb"><div class="mini-seg">${Object.entries(KEYN).map(([k, v]) => `<button class="${key === k ? 'on' : ''}" data-a="ct-key" data-v="${k}">${v[0]}</button>`).join('')}</div><div class="mini-seg">${[['week', '주'], ['month', '월'], ['all', '전체']].map(([k, v]) => `<button class="${span === k ? 'on' : ''}" data-a="ct-span" data-v="${k}">${v}</button>`).join('')}</div></div>${chart()}</section>
    <section class="card"><div class="row sb"><h3>인바디</h3><span class="tag gr">안 적어도 돼요</span></div><div class="two ib"><div><small>체지방률</small><b class="num">${w && w.fat != null ? w.fat.toFixed(1) : '-'}<i>%</i></b></div><div><small>골격근량</small><b class="num">${w && w.mus != null ? w.mus.toFixed(1) : '-'}<i>kg</i></b></div></div></section>
    <section class="card"><div class="row sb"><div><b>친구에게 체중 보이기</b><p class="tiny">끄면 나만 볼 수 있어요</p></div>${sw(S.share.weight, 'sh-w', '친구에게 체중 보이기')}</div></section><p class="tiny center">몸 기록을 남기면 일일 퀘스트 보상을 받아요.</p>`; },
  init() { tip = null; }, enter(p) { setMood('home'); if (p.add) wSheet(); },
  mount() { const s = $('.ct'); if (!s) return; const f = e => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 330, xs = s.dataset.xs.split(',').map(Number); let k = 0; xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[k] - x)) k = i; }); if (k !== tip) { tip = k; const d = document.createElement('div'); d.innerHTML = chart(); s.innerHTML = d.firstChild.innerHTML; } }; s.onpointermove = s.onpointerdown = f; },
});
function wSheet(v = {}) {
  const w = last() || {}, d = dkey(); sheet(v.ocr ? '읽은 값을 확인해요' : '몸 기록', `${v.ocr ? '<p class="sub">틀린 숫자가 있으면 고친 뒤 저장해요.</p>' : ''}<form id="wf" class="stack"><label class="field"><span>날짜</span><input class="inp" id="w-d" type="date" max="${d}" value="${d}"></label><label class="field"><span>체중 (kg)</span><input class="inp big" id="w-k" type="number" inputmode="decimal" step="0.1" value="${v.kg ?? w.kg ?? ''}"></label><div class="two"><label class="field"><span>체지방률 (%)</span><input class="inp" id="w-f" type="number" inputmode="decimal" step="0.1" value="${v.fat ?? ''}" placeholder="안 적어도 돼요"></label><label class="field"><span>골격근량 (kg)</span><input class="inp" id="w-m" type="number" inputmode="decimal" step="0.1" value="${v.mus ?? ''}" placeholder="안 적어도 돼요"></label></div><p class="err" id="w-e" role="alert"></p><button class="btn big wide" type="submit">저장하기</button></form>`);
  $('#wf').onsubmit = e => { e.preventDefault(); const n = i => $(i).value === '' ? null : +$(i).value, k = n('#w-k'), f = n('#w-f'), m = n('#w-m'), day = $('#w-d').value; const er = !day || day > d ? '오늘까지의 날짜만 고를 수 있어요.' : !okWeight(k) ? '체중은 20~300kg 사이로 써 주세요.' : f != null && (f < 1 || f > 70) ? '체지방률을 다시 확인해 주세요.' : m != null && (m < 5 || m > 100) ? '골격근량을 다시 확인해 주세요.' : ''; if (er) { $('#w-e').textContent = er; return; } addWeight(day, +k.toFixed(1), f, m); closeSheet(); tip = null; sfx('good'); draw(); toast('몸 기록을 저장했어요'); };
}
on({
  'w-add': () => wSheet(), 'ct-key': v => { key = v; tip = null; draw(); }, 'ct-span': v => { span = v; tip = null; draw(); }, 'sh-w': () => { S.share.weight = !S.share.weight; save(); draw(); },
  goal: () => { sheet('목표 체중', `<form id="gf" class="stack"><p class="sub">목표에 가까워질수록 대표 동물의 체형도 바뀌어요.</p><input class="inp big" id="g-k" type="number" inputmode="decimal" step="0.1" value="${S.goal ?? ''}" placeholder="62.0" aria-label="목표 체중"><p class="err" id="g-e" role="alert"></p><button class="btn big wide">정하기</button></form>`); $('#gf').onsubmit = e => { e.preventDefault(); const k = +$('#g-k').value; if (!okWeight(k)) { $('#g-e').textContent = '20~300kg 사이로 써 주세요.'; return; } S.goal = +k.toFixed(1); S.startW = last() ? last().kg : k; markGuide('g-goal'); save(); closeSheet(); sfx('good'); draw(); toast('목표 체중을 정했어요'); }; },
  ocr: () => { const w = last() || { kg: 68.4 }; sheet('결과지 사진', `<div class="ocr"><div class="paper"><b>체성분 결과지</b><p><span>체중</span><em>${w.kg.toFixed(1)}</em></p><p><span>골격근량</span><em>28.1</em></p><p><span>체지방률</span><em>23.9</em></p><i></i></div></div><p class="sub center" id="ocr-t">숫자를 읽고 있어요…</p><p class="tiny center">목업이라 예시 결과지를 써요. 사진은 올라가지 않아요.</p>`); setTimeout(() => { if ($('#ocr-t')) { sfx('good'); wSheet({ ocr: 1, kg: w.kg.toFixed(1), fat: 23.9, mus: 28.1 }); } }, 2100); },
});

/* ---------- S-06 운동 기록 ---------- */
let ym = null, day = null;
const restDay = k => !planDays().includes(fromKey(k).getDay());
screen('workout', {
  code: 'S-06', title: '나의 운동 기록', tab: 'rec',
  html: () => {
    const y = ym.getFullYear(), m = ym.getMonth(), pre = `${y}-${pad(m + 1)}`, logs = S.logs.filter(l => l.d.startsWith(pre)), by = {}; logs.forEach(l => { by[l.d] = (by[l.d] || 0) + l.min; }); const n = new Date(y, m + 1, 0).getDate(), off = new Date(y, m, 1).getDay(), today = dkey(), L = S.logs.filter(l => l.d === day), now = new Date(), isNow = y === now.getFullYear() && m === now.getMonth();
    return `${head('기록')}${recSeg('workout')}<section class="card"><div class="row sb cal-h"><button class="back" data-a="mon" data-v="-1" aria-label="이전 달">${ic('back')}</button><div class="center"><h3>${m + 1}월</h3><p class="tiny">운동한 날 ${Object.keys(by).length}일 · ${fmt(Object.values(by).reduce((a, b) => a + b, 0))}분</p></div><button class="back" data-a="mon" data-v="1" aria-label="다음 달" ${isNow ? 'disabled' : ''}>${ic('next')}</button></div>
    <div class="cal">${WD.map(w => `<small>${w}</small>`).join('')}${'<i></i>'.repeat(off)}${Array.from({ length: n }, (_, i) => { const k = `${pre}-${pad(i + 1)}`, v = by[k], f = k > today; return `<button class="${v ? (v >= 30 ? 'l3' : v >= 18 ? 'l2' : 'l1') : ''} ${k === today ? 'td' : ''} ${k === day ? 'sel' : ''}" data-a="cal" data-v="${k}" ${f ? 'disabled' : ''} aria-label="${i + 1}일 ${v ? `${v}분` : restDay(k) ? '쉬는 날' : '기록 없음'}"><span>${i + 1}</span><b>${v ? v + '분' : !f && restDay(k) ? '쉼' : ''}</b></button>`; }).join('')}</div></section>
    <div class="two st2"><div>${ic('flag')}<span>연속 기록<b class="num">${S.streak}일</b></span></div><div>${ic('shield')}<span>보호권<b class="num">${S.saver} / 3</b></span></div></div>
    <section class="card"><div class="row sb"><h3>${dayLabel(day)}</h3>${restDay(day) ? '<span class="tag">쉬는 날</span>' : '<span class="tag or">운동하는 날</span>'}</div>${L.length ? `<div class="list">${L.map(l => `<div class="li"><span class="q-i ready">${ic({ story: 'flag', race: 'run', limit: 'target', mini: 'dumbbell', duel: 'swords', coop: 'people' }[l.kind])}</span><div class="grow"><b>${l.name}</b><span class="tiny">${l.min}분 · 동작 ${l.reps}회</span></div>${l.star ? stars(l.star) : ''}</div>`).join('')}</div>` : `<p class="sub">${restDay(day) ? '쉬는 날이라 연속 기록이 이어져요.' : '이날은 운동 기록이 없어요.'}</p>`}${(() => { const w = S.weights.find(x => x.d === day), j = S.journals[day]; return w || j ? `<div class="day-x">${w ? `<button data-a="tab" data-v="body">${ic('scale')}체중 ${w.kg}kg</button>` : ''}${j ? `<button data-a="jr-open" data-v="${day}">${ic('pen')}회고록 보기</button>` : ''}</div>` : ''; })()}</section>
    <section class="card"><div class="row sb"><div><h3>운동 플랜 ${PLANS.find(p => p.n === S.plan).name}</h3><p class="tiny">${planDays().map(d => WD[d]).join(' · ')}${S.planNext ? ` · 다음 주부터 ${PLANS.find(p => p.n === S.planNext).name}` : ''}</p></div><button class="btn sm white" data-a="plan">바꾸기</button></div></section>`;
  },
  init(p) { setMood('home'); ym = new Date(); ym.setDate(1); day = p.day || dkey(); },
});
export function planSheet() { sheet('운동 플랜', () => `<p class="sub">바꾸면 다음 주 월요일부터 적용돼요.</p><div class="stack">${PLANS.map(p => `<button class="pick ${(S.planNext || S.plan) === p.n ? 'on' : ''}" data-a="plan-set" data-v="${p.n}"><b>${p.name}</b><span class="days">${WD.map((d, i) => `<i class="${p.days.includes(i) ? 'on' : ''}">${d}</i>`).join('')}</span></button>`).join('')}</div>`); }
on({
  mon: v => { const d = new Date(ym); d.setMonth(d.getMonth() + +v); if (d > new Date()) return; ym = d; draw(); }, cal: v => { day = v; draw(); }, plan: planSheet,
  'plan-set': v => { S.planNext = +v === S.plan ? null : +v; save(); closeSheet(); draw(); toast(S.planNext ? '다음 주 월요일부터 바뀌어요' : '지금 플랜을 그대로 써요'); }, 'jr-open': v => go('journal', { day: v }),
});

/* ---------- S-07 회고록 ---------- */
let jd = null;
screen('journal', {
  code: 'S-07', title: '나의 회고록', tab: 'rec',
  html: () => { const tx = S.journals[jd] || '', old = Object.keys(S.journals).filter(k => k !== jd).sort().reverse().slice(0, 14); return `${head('기록')}${recSeg('journal')}<section class="card jr"><div class="row sb"><h3>${dayLabel(jd)}</h3>${jd === dkey() ? '<span class="tag">오늘</span>' : '<button class="btn sm white" data-a="jr-open" data-v="' + dkey() + '">오늘로</button>'}</div><textarea class="inp" id="jt" maxlength="1000" rows="8" placeholder="오늘 운동은 어땠어요? 한 줄만 남겨도 좋아요." aria-label="회고록">${esc(tx)}</textarea><div class="row sb"><span class="tiny num" id="jn">${tx.length} / 1000</span><button class="btn" data-a="jr-save">저장하기</button></div></section>${old.length ? `<section class="card"><h3>지난 회고록</h3><div class="list">${old.map(k => `<button class="li" data-a="jr-open" data-v="${k}"><div class="grow"><b>${dayLabel(k)}</b><span class="tiny ell">${esc(S.journals[k])}</span></div>${ic('next')}</button>`).join('')}</div></section>` : ''}<p class="tiny center">하루에 한 편 · ${S.share.journal ? '친구도 볼 수 있어요' : '나만 볼 수 있어요'}</p>`; },
  init(p) { setMood('home'); jd = p.day || dkey(); }, mount() { const t = $('#jt'); t.oninput = () => { $('#jn').textContent = `${t.value.length} / 1000`; }; },
});
on({ 'jr-save': () => { const v = $('#jt').value.trim(); if (!v) { toast('한 글자라도 적어 주세요'); return; } S.journals[jd] = v; if (jd === dkey()) markDaily('d-journal'); save(); sfx('good'); draw(); toast('회고록을 저장했어요'); } });
