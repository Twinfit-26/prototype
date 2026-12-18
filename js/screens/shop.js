/* 하단 메뉴 「상점」: S-11 뽑기 · S-12 교환소(가구 · 소품 · 테마 · 먹이) · S-13 캐릭터 · 충전 창(구름담요 → 코인 교환 포함) */
import { $, bar, chips, closeModal, closeSheet, cur, draw, esc, fmt, go, head, ic, modal, needMoney, on, price, rar, redrawSheet, run, screen, seg, sheet, th, toast } from '../ui.js';
import { S, LIMIT_RATE, adCloud, curSkin, dayLabel, gachaPool, pay, pull, pullName, save, sayAs, voiceOf } from '../state.js';
import { AD_CLOUD_MAX, ANIMAL, ANIMALS, BANNED, BANNERS, BASE_ANIMALS, CLOUD_COIN, FOODS, ITEMS, PRODUCTS, RARITY, SKIN, THEMES, TAILS, TONES } from '../data.js';
import { eng, showScene } from '../three/core.js';
import { scenes, me } from '../scenes.js';
import { setMood, sfx, vibe } from '../audio.js';
import { watchAd } from './play.js';

const shSeg = v => seg(v, [['gacha', '뽑기'], ['interior', '교환소'], ['chars', '캐릭터']], 'tab');

/* ---------- S-11 뽑기: 좌우 화살표로 뽑기를 넘겨요. 한정 = 구름담요만 · 일반 = 코인만, 1회 또는 10회(레어 이상 1개 보장) ---------- */
let bid = 'lim-char', busy = false, res = null, flipT = null, navT = [];
const CYCLE = [['happy', 'wave', 'jack', 'happy', 'twist'], ['wave', 'punch', 'happy', 'kick'], ['happy', 'squat', 'wave', 'jack'], ['wave', 'twist', 'happy', 'punch']];
const TIER = { normal: 0, rare: 1, epic: 2, legend: 3 };
const B = () => BANNERS.find(b => b.id === bid), keyOf = k => k.includes(':') ? { animal: k.split(':')[0], skin: k.split(':')[1] } : { animal: k, skin: 'basic' }, showOf = b => keyOf(b.target || b.show), thOf = r => th('a', r.kind === 'char' ? r.id + ':basic' : r.id);
const stage3d = (slide = 0) => { const b = B(); showScene(scenes.show, { ...showOf(b), pose: slide ? 'wave' : 'happy', cycle: CYCLE[BANNERS.indexOf(b) % CYCLE.length], bg: b.limited ? 'dream' : 'mint', view: [.455, 8.4], auto: true, slide }); };
screen('gacha', {
  code: 'S-11', title: '뽑기', over: true, tab: 'shop', cls: 'gacha',
  html: () => {
    if (res) return res.list.length > 1 ? tenHtml() : resHtml(); if (busy) return `<button class="gskip" data-a="g-skip" data-quiet="1" aria-label="연출 건너뛰기"><span class="gskip-b">건너뛰기${ic('next')}${ic('next')}</span><em>화면 어디든 눌러도 건너뛸 수 있어요</em></button>`; const b = B(), i = BANNERS.indexOf(b), n = BANNERS.length, m = S.miles[bid] || 0, closed = S.closed[bid], c = b.cur, blue = c === 'cloud' ? 'blue' : '';
    return `<div class="g-top">${head('상점')}${shSeg('gacha')}<div class="g-kind ${b.limited ? 'lim' : ''}">${cur(c, 's')}<b>${b.limited ? '한정 뽑기' : '일반 뽑기'}</b><span>${c === 'cloud' ? '구름담요로만 뽑아요' : '코인으로만 뽑아요'}</span></div><div class="g-name"><h3>${b.limited ? `한정 ${b.name}` : b.name}</h3><p>${b.limited ? `${b.until}까지 · ` : ''}${b.limited ? `나올 확률 ${LIMIT_RATE}%` : b.kind === 'char' ? `동물 ${gachaPool(b).length}종` : `스킨 ${gachaPool(b).length}종`}</p><div class="g-dots" role="img" aria-label="뽑기 ${n}개 중 ${i + 1}번째">${BANNERS.map((x, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div></div>
    <button class="g-arr l" data-a="g-nav" data-v="-1" aria-label="이전 뽑기: ${BANNERS[(i + n - 1) % n].tab}">${ic('back')}</button><button class="g-arr r" data-a="g-nav" data-v="1" aria-label="다음 뽑기: ${BANNERS[(i + 1) % n].tab}">${ic('next')}</button>
    <section class="g-bot"><div class="row sb"><span class="row mile">${cur('mile')}마일리지</span><b class="num">${fmt(m)} / 1,000</b></div>${bar(m, 1000, 'gold')}<p class="tiny">${b.limited ? '같은 것이 또 나오면 쌓이고, 1,000이 되면 ' + b.name + '을 꼭 받아요.' : '같은 것이 또 나오면 쌓여요.'}</p>${closed ? `<p class="sub center"><b>${b.name}을 이미 받았어요!</b><br>이 한정 뽑기는 끝났어요.</p>` : `<div class="two"><button class="btn g-btn ${blue}" data-a="g-pull" data-v="1"><span>1회 뽑기</span><small>${cur(c, 's')}${fmt(b.price)}</small></button><button class="btn g-btn ten ${blue}" data-a="g-pull" data-v="10"><em>레어 이상 1개 보장</em><span>10회 뽑기</span><small>${cur(c, 's')}${fmt(b.price * 10)}</small></button></div>`}<div class="row g-l"><button class="btn link" data-a="g-rate">확률 보기</button><button class="btn link" data-a="g-log">뽑기 기록</button></div></section>`;
  },
  init(p) { busy = false; res = null; if (p.b) bid = p.b; }, enter() { setMood('home'); stage3d(); }, leave() { busy = false; res = null; clearTimeout(flipT); scenes.show.onBeat = null; },
});
/* 1회 결과 */
function resHtml() { const r = res.list[0], n = pullName(r.kind, r.id); return `<div class="g-res r-${r.rarity}"><div class="g-rt">${rar(r.rarity)}<h2>${n}</h2><p>${r.dup ? `이미 있어요 · 마일리지 +${r.mile}` : r.target ? '한정 대상이 나왔어요!' : '새로 만났어요!'}</p>${r.ceiling ? `<p class="ceil">마일리지 1,000! ${pullName(r.kind, r.ceiling)}도 함께 받았어요</p>` : ''}</div><div class="g-rb">${r.dup ? '' : `<button class="btn white" data-a="g-use" data-v="0">${r.kind === 'char' ? '대표로 정하기' : '바로 입히기'}</button>`}<button class="btn" data-a="g-ok">확인</button></div></div>`; }
/* 10회 결과: 카드 10장이 차례로 뒤집혀요. 희귀도가 높을수록 카드 테두리가 빛나요 */
function tenHtml() {
  const L = res.list, fresh = L.filter(r => !r.dup).length, mile = L.reduce((a, r) => a + r.mile, 0), ce = L.find(r => r.ceiling), done = res.n >= L.length;
  return `<div class="g-res ten"><div class="g-tt"><h2>${done ? '10회 뽑기 결과' : '카드를 골라 뒤집어요'}</h2><p id="g-sum">${done ? `새로 만남 ${fresh} · 마일리지 +${mile}` : `${res.n} / ${L.length}장 뒤집었어요 · 반짝이는 카드는 에픽 이상!`}</p>${ce && done ? `<p class="ceil">마일리지 1,000! ${pullName(ce.kind, ce.ceiling)}도 함께 받았어요</p>` : ''}</div>
    <div class="g-grid">${L.map((r, i) => `<button class="g-card ${r.rarity} ${res.open[i] ? 'on' : ''}" data-a="g-flip" data-v="${i}" data-quiet="1" aria-label="${res.open[i] ? `${pullName(r.kind, r.id)}, ${RARITY[r.rarity].name}` : `${i + 1}번 카드 뒤집기`}"><span class="bk">${ic('star')}</span><span class="ft">${thOf(r)}<b>${pullName(r.kind, r.id)}</b>${rar(r.rarity)}<small class="${r.dup ? '' : 'new'}">${r.dup ? `마일리지 +${r.mile}` : r.target ? '한정!' : 'NEW'}</small></span></button>`).join('')}</div>
    <div class="g-rb">${done ? '<button class="btn" data-a="g-ok">확인</button>' : '<button class="btn white" data-a="g-flipall" data-quiet="1">모두 뒤집기</button>'}</div></div>`;
}
function flip(i) {
  if (!res || res.open[i] || res.n >= res.list.length) return; res.open[i] = 1; res.n++; const r = res.list[i], c = document.querySelectorAll('.g-card')[i], t = TIER[r.rarity], L = res.list.length;
  if (c) { c.classList.add('on', 'now'); c.setAttribute('aria-label', `${pullName(r.kind, r.id)}, ${RARITY[r.rarity].name}`); } sfx(t >= 2 ? 'win' : t === 1 ? 'star' : 'tap'); if (t >= 2) vibe(80);
  const s = $('#g-sum'); if (s) s.textContent = res.n >= L ? '모두 뒤집었어요!' : `${res.n} / ${L}장 뒤집었어요 · 반짝이는 카드는 에픽 이상!`;
  if (res.n >= L) { clearTimeout(flipT); flipT = setTimeout(() => { if (res) { draw(); scenes.show.confetti(); } }, t >= 2 ? 950 : 550); }
}
function reveal() { busy = false; sfx('pop'); vibe(60); draw(); }
on({
  'g-nav': v => { if (busy) return; const n = BANNERS.length, d = +v, now = performance.now(); bid = BANNERS[(BANNERS.indexOf(B()) + d + n) % n].id; stage3d(d); sfx('tap'); draw();
    navT = navT.filter(x => now - x < 1250); navT.push(now); if (navT.length >= 3) { navT = []; scenes.show.tumble(); sfx('miss'); vibe(90); toast('으악, 어지러워…! 천천히 넘겨 주세요'); } },   // 1.25초 안에 3번 넘기면 캐릭터가 넘어져요
  'g-pull': v => {
    if (busy) return; const n = +v, b = B(), r = pull(bid, n); if (r.err === 'money') { needMoney(b.cur); return; } if (r.err) return; busy = true; res = null; sfx('roll');
    const L = r.list, tiers = L.map(x => TIER[x.rarity]), top = tiers.indexOf(Math.max(...tiers)), k = L[top];
    showScene(scenes.show, { ...showOf(b), bg: 'night', view: [.46, n > 1 ? 7.4 : 5.6], auto: true, mode: 'gacha', hide: true }); draw();
    scenes.show.onBeat = (w, t) => { if (w === 'fall') return; if (w === 'up') { sfx('star'); vibe(30); } else if (w === 'tick') sfx('tap'); else if (w === 'land') { sfx(t >= 2 ? 'win' : 'pop'); vibe(t >= 2 ? [60, 40, 120] : 50); } };
    scenes.show.gacha(keyOf(k.kind === 'char' ? k.id : k.id), tiers, () => { if (!busy) return; res = { list: L, top, n: 0, open: [] }; reveal(); });
  },
  'g-skip': () => scenes.show.skipGacha(), 'g-ok': () => { clearTimeout(flipT); res = null; stage3d(); draw(); },
  'g-flip': v => flip(+v),
  'g-flipall': () => { if (!res || res.n >= res.list.length) return; clearTimeout(flipT); const cs = document.querySelectorAll('.g-card'); let k = 0; res.list.forEach((r, i) => { if (res.open[i]) return; res.open[i] = 1; const c = cs[i]; setTimeout(() => c && c.classList.add('on'), 70 * k++); }); res.n = res.list.length; sfx('pop'); flipT = setTimeout(() => { if (res) { draw(); scenes.show.confetti(); } }, 70 * k + 520); },
  'g-use': () => { const r = res.list[0]; if (r.kind === 'char') S.animal = r.id; else { const [a, s] = r.id.split(':'); S.skin[a] = s; if (S.animals.includes(a)) S.animal = a; else toast(`${ANIMAL[a].name}를 만나면 입힐 수 있어요`); } save(); sfx('good'); res = null; go('home'); toast(r.kind === 'char' ? '대표 동물을 바꿨어요' : '스킨을 입혔어요'); },
  'g-rate': () => { const b = B(), P = gachaPool(b), rs = Object.keys(RARITY).filter(k => P.some(p => p.rarity === k)), tot = rs.reduce((a, k) => a + RARITY[k].rate, 0), left = b.limited ? 100 - LIMIT_RATE : 100; sheet('뽑기 확률', `<table class="rate"><tr><th>희귀도</th><th>확률</th><th>하나마다</th><th>겹치면</th></tr>${b.limited ? `<tr class="lim"><td>한정 ${b.name}</td><td>${LIMIT_RATE}%</td><td>${LIMIT_RATE}%</td><td>-</td></tr>` : ''}${rs.map(k => { const p = RARITY[k].rate / tot * left, n = P.filter(x => x.rarity === k).length; return `<tr><td>${rar(k)} ${n}종</td><td>${p.toFixed(1)}%</td><td>${(p / n).toFixed(2)}%</td><td>+${RARITY[k].mile}</td></tr>`; }).join('')}</table><p class="tiny">10회 뽑기는 값이 1회의 10배이고, 10개 가운데 적어도 1개는 레어 이상이 나와요(앞의 9개가 모두 노멀이면 마지막 1개를 레어 이상에서 뽑아요).</p><p class="tiny">${b.limited ? '한정 뽑기는 구름담요로만' : '일반 뽑기는 코인으로만'} 할 수 있어요. 목업에서 정한 예시 확률이에요. 유니콘 · 그리핀 · 꼬마 용은 한정 뽑기에서만 나와요.</p>`); },
  'g-log': () => sheet('뽑기 기록', S.pulls.length ? `<div class="list">${S.pulls.slice(0, 30).map(p => `<div class="li">${rar(p.rarity)}<div class="grow"><b>${esc(p.name)}</b><span class="tiny">${dayLabel(p.d)} · ${BANNERS.find(b => b.id === p.b).tab}</span></div>${p.dup ? '<span class="tag gr">마일리지</span>' : '<span class="tag">새로 얻음</span>'}</div>`).join('')}</div>` : '<p class="sub">아직 뽑은 적이 없어요.</p>'),
});

/* ---------- S-12 교환소 (화면 id는 interior 그대로) ---------- */
let cat = 'furniture';
const goods = () => cat === 'theme' ? THEMES.filter(t => t.price).map(t => ({ ...t, k: 't', have: S.themes.includes(t.id) })) : cat === 'food' ? FOODS.map(f => ({ ...f, k: 'f', n: S.foods[f.id] || 0 })) : ITEMS.filter(i => i.cat === cat && !i.basic).map(i => ({ ...i, k: 'i', n: S.owned[i.id] || 0 }));
screen('interior', {
  code: 'S-12', title: '교환소', tab: 'shop',
  html: () => `${head('상점')}${shSeg('interior')}${chips(cat, [['furniture', '가구'], ['prop', '소품'], ['theme', '테마'], ['food', '먹이']], 'it-cat')}<div class="g2">${goods().map(g => `<button class="good" data-a="it-buy" data-v="${g.id}" ${g.have ? 'disabled' : ''}><span class="gp">${th(g.k, g.id)}</span><b>${g.name}</b><span class="row sb">${g.have ? '<em class="tag">가지고 있어요</em>' : price('coin', g.price)}${g.n ? `<small>${g.n}개 있음</small>` : g.fill ? `<small>포만감 +${g.fill}</small>` : ''}</span></button>`).join('')}</div><section class="card cta"><div class="row sb"><div><b>산 물건은 보관함에 있어요</b><p class="tiny">홈의 꾸미기에서 방에 놓아요</p></div><button class="btn sm green" data-a="go-deco">꾸미기</button></div></section><button class="btn wide blue" data-a="charge">${ic('plus')}재화 충전</button>`,
  init(p) { if (p.cat) cat = p.cat; }, enter() { setMood('home'); },
});
on({
  'it-cat': v => { cat = v; draw(); }, 'go-deco': () => go('home', { edit: 1 }),
  'it-buy': v => { const g = goods().find(x => x.id === v); modal({ pic: th(g.k, v), title: g.name, body: `${price('coin', g.price)}${g.fill ? ` · 포만감 +${g.fill}` : ''}<br><span class="tiny">지금 코인 ${fmt(S.coin)}</span>`, btns: [{ t: '닫기', c: 'white' }, { t: '사기', f: () => { if (!pay('coin', g.price)) { needMoney('coin'); return false; } if (g.k === 't') S.themes.push(v); else if (g.k === 'f') S.foods[v] = (S.foods[v] || 0) + 1; else S.owned[v] = (S.owned[v] || 0) + 1; save(); sfx('coin'); draw(); toast(g.k === 'f' ? '먹이를 샀어요' : g.k === 't' ? '테마를 샀어요. 꾸미기에서 바꿔 보세요' : '보관함에 넣었어요'); } }] }); },
  charge: () => { xn = Math.max(1, Math.min(xn, S.cloud || 1)); sheet('재화 충전', () => `<p class="mock-note">목업이에요. 실제로 결제되지 않고, 가격은 예시예요.</p>${xchgHtml()}<h4 class="sh-h">충전</h4><div class="stack">${PRODUCTS.map(p => `<button class="prod" data-a="pay" data-v="${p.id}">${cur(p.cloud ? 'cloud' : 'coin')}<b>${p.name}</b>${p.tag ? `<span class="tag or">${p.tag}</span>` : ''}<em>${p.won}</em></button>`).join('')}<button class="prod ad" data-a="ad-cloud" ${S.daily.adCloud >= AD_CLOUD_MAX ? 'disabled' : ''}>${ic('play')}<b>광고 보고 구름담요 2</b><em>${AD_CLOUD_MAX - S.daily.adCloud} / ${AD_CLOUD_MAX}</em></button></div>`); },
  xc: v => { xn = v === 'max' ? Math.max(1, S.cloud) : Math.max(1, Math.min(Math.max(1, S.cloud), xn + +v)); redrawSheet(); },
  'xc-do': () => { const n = Math.min(xn, S.cloud); if (n < 1) { toast('구름담요가 없어요'); return; } S.cloud -= n; S.coin += n * CLOUD_COIN; save(); sfx('coin'); xn = 1; redrawSheet(); draw(); toast(`구름담요 ${n}개를 코인 ${fmt(n * CLOUD_COIN)}으로 바꿨어요`); },
  pay: v => { const p = PRODUCTS.find(x => x.id === v); modal({ title: `${p.name} 충전`, body: `${p.won} (예시 가격)<br>실제 앱에서는 스토어 결제 창이 열려요. 목업에서는 결제 없이 바로 채워 드려요.`, btns: [{ t: '취소', c: 'white' }, { t: '채우기', f: () => { S.coin += p.coin || 0; S.cloud += p.cloud || 0; save(); sfx('coin'); closeSheet(); draw(); toast(`${p.name}을 채웠어요`); } }] }); },
  'ad-cloud': () => watchAd(() => { adCloud(); draw(); redrawSheet(); toast('구름담요 2개를 받았어요'); }),
  'cur-info': v => modal({ title: v === 'coin' ? `코인 ${fmt(S.coin)}` : `구름담요 ${fmt(S.cloud)}`, body: v === 'coin' ? '운동 별 보상, 도전 단계, 퀘스트, 출석으로 모아요. 구름담요를 코인으로 바꿀 수도 있어요. 가구와 먹이, 일반 뽑기, 입장권에 써요.' : `충전하거나 출석, 광고, 친구 초대로 모아요. 한정 뽑기와 특별한 동물을 만날 때 쓰고, 1개를 코인 ${CLOUD_COIN}으로 바꿀 수 있어요.`, btns: [{ t: '닫기', c: 'white' }, { t: '충전하기', f: () => { closeModal(); run('charge'); return false; } }] }),
});

/* 구름담요 → 코인 교환 (재화 충전 창 맨 위) */
let xn = 1;
const xchgHtml = () => { const n = Math.min(xn, Math.max(1, S.cloud)); return `<section class="xchg"><div class="row sb"><b>${cur('cloud')}구름담요 ${ic('right')} ${cur('coin')}코인 교환</b><span class="tag">1개 = 코인 ${CLOUD_COIN}</span></div><div class="xq"><button data-a="xc" data-v="-1" aria-label="1개 줄이기">−</button><b class="num" aria-live="polite">${n}<small>개</small></b><button data-a="xc" data-v="1" aria-label="1개 늘리기">+</button><button data-a="xc" data-v="10">+10</button><button data-a="xc" data-v="max">최대</button></div><button class="btn wide" data-a="xc-do" ${S.cloud < 1 ? 'disabled' : ''}>${cur('cloud', 's')}${n} ${ic('right')} ${cur('coin', 's')}${fmt(n * CLOUD_COIN)} 받기</button><p class="tiny">가진 구름담요 ${fmt(S.cloud)}개 · 코인을 구름담요로 되바꿀 수는 없어요.</p></section>`; };

/* ---------- S-13 캐릭터 ---------- */
let fl = 'all', who = null, wear = null;
const own = id => S.animals.includes(id), skinsOf = a => [{ id: 'basic', name: '기본', rarity: a.rarity, have: true }, ...(a.skins || []).map(s => ({ ...s, have: S.skins.includes(`${a.id}:${s.id}`) }))];
screen('chars', {
  code: 'S-13', title: '캐릭터', over: true, tab: 'shop', cls: 'chars',
  html: () => {
    const A = ANIMAL[who], has = own(who), lead = S.animal === who, list = [...BASE_ANIMALS, ...ANIMALS.filter(a => a.limited && own(a.id))].filter(a => fl === 'all' || a.rarity === fl).sort((a, b) => (own(b.id) || !!b.buy) - (own(a.id) || !!a.buy)), n = S.animals.length, sk = skinsOf(A), ws = sk.find(s => s.id === wear), bo = Math.max(RARITY[A.rarity].bonus, ws && ws.id !== 'basic' ? RARITY[ws.rarity].bonus : 0);
    return `<div class="g-top">${head('상점')}${shSeg('chars')}</div><section class="c-bot"><div class="c-info"><div class="row sb"><div class="row"><h3>${A.name}</h3>${rar(A.rarity)}</div><span class="sub">${bo ? `운동 보상 +${bo}%` : '보너스 없음'}</span></div>${has ? `<button class="c-vo" data-a="c-voice">${ic('pen')}<span>말투 <b>${TONES.find(t => t.id === voiceOf(who).tone).name}${voiceOf(who).tail ? ` · ~${esc(voiceOf(who).tail)}` : ''}</b></span><em>“${esc(sayAs('오늘도 달려 볼까?', who))}”</em></button>` : ''}${sk.length > 1 ? `<div class="row c-sk">${sk.map(s => `<button class="${wear === s.id ? 'on' : ''} ${s.have ? '' : 'no'}" data-a="c-skin" data-v="${s.id}">${s.have ? '' : ic('lock')}${s.name}</button>`).join('')}</div>` : ''}${!has ? (A.buy ? `<button class="btn blue wide" data-a="c-buy">${price('cloud', A.buy)} 구름담요로 데려오기</button>` : '<button class="btn wide white" data-a="tab" data-v="gacha">뽑기에서 만날 수 있어요</button>') : ws && !ws.have ? '<button class="btn wide white" data-a="c-gskin">스킨 뽑기로 가기</button>' : `<button class="btn wide" data-a="c-set" ${lead && curSkin() === wear ? 'disabled' : ''}>${lead && curSkin() === wear ? '지금 대표예요' : lead ? '이 스킨 입히기' : '대표로 정하기'}</button>`}</div>
      <div class="c-list scroll"><div class="row sb"><b>내 동물 ${n} / 40</b><div class="mini-seg">${[['all', '전체'], ['rare', '레어'], ['epic', '에픽'], ['legend', '전설']].map(([v, t]) => `<button class="${fl === v ? 'on' : ''}" data-a="c-fl" data-v="${v}">${t}</button>`).join('')}</div></div><div class="g4c">${list.map(a => own(a.id) || a.buy ? `<button class="${a.id === who ? 'on' : ''} ${own(a.id) ? '' : 'buy'}" data-a="c-pick" data-v="${a.id}"><span>${th('a', `${a.id}:${own(a.id) ? S.skin[a.id] || 'basic' : 'basic'}`)}</span><b>${a.name}</b>${a.id === S.animal ? '<em>대표</em>' : own(a.id) ? '' : '<em class="b">구매</em>'}</button>` : `<button class="no" data-a="c-no" data-v="${a.rarity}"><span>?</span><b>${RARITY[a.rarity].name}</b></button>`).join('')}</div></div></section>`;
  },
  init() { fl = 'all'; who = S.animal; wear = curSkin(); this.y = 0; }, enter() { setMood('home'); show3d(); }, mount(p, first) { const l = $('.c-list'); if (!first) l.scrollTop = this.y || 0; l.onscroll = () => { this.y = l.scrollTop; }; },
});
/* 캐릭터별 말투: 말투 고르기 + 말끝 직접 입력 (캐릭터마다 따로 저장돼요) */
const VO_PV = ['오늘도 달려 볼까?', '오늘 최고였어!', '배에서 꼬르륵 소리가 나…'];
const voPv = () => VO_PV.map(t => `<p>“${esc(sayAs(t, who))}”</p>`).join('');
const voSet = o => { S.voice[who] = { ...voiceOf(who), ...o }; if (S.voice[who].tone === 'basic' && !S.voice[who].tail) delete S.voice[who]; save(); };
const voSheet = () => sheet(`${ANIMAL[who].name} 말투`, () => { const v = voiceOf(who); return `<p class="sub">캐릭터마다 말투를 따로 정할 수 있어요. 홈 말풍선과 운동 결과에 쓰여요.</p><div class="vo-pv" id="vo-pv">${voPv()}</div><h4 class="vo-h">말투</h4><div class="vo-t">${TONES.map(t => `<button class="${v.tone === t.id ? 'on' : ''}" data-a="vo-tone" data-v="${t.id}"><b>${t.name}</b><small>${t.sub}</small></button>`).join('')}</div><h4 class="vo-h">말끝 <small>문장 끝에 붙여요 (3글자까지)</small></h4><div class="row vo-in"><input class="inp" id="vo-tail" maxlength="3" value="${esc(v.tail)}" placeholder="예: 냥" aria-label="말끝" autocomplete="off"><button class="btn sm white" data-a="vo-tail" data-v="">없애기</button></div><div class="row vo-c">${TAILS.map(t => `<button class="${v.tail === t ? 'on' : ''}" data-a="vo-tail" data-v="${t}">~${t}</button>`).join('')}</div><button class="btn wide" data-a="vo-ok">이 말투로 정하기</button>`; }, { onClose: () => draw() });
document.addEventListener('input', e => { if (e.target.id !== 'vo-tail') return; const t = e.target.value.replace(/[\s<>&"']/g, '').slice(0, 3); if (BANNED.some(w => t.includes(w))) { e.target.value = ''; voSet({ tail: '' }); toast('쓸 수 없는 말이에요'); } else voSet({ tail: t }); const p = $('#vo-pv'); if (p) p.innerHTML = voPv(); });
const show3d = () => showScene(scenes.show, { animal: who, skin: wear, body: who === S.animal ? me().body : 0, pose: 'wave', bg: { normal: 'cream', rare: 'blue', epic: 'dream', legend: 'gold' }[ANIMAL[who].rarity], view: [.31, 6.9], auto: false });
on({
  'c-voice': voSheet, 'vo-tone': v => { voSet({ tone: v }); sfx('tap'); redrawSheet(); }, 'vo-tail': v => { voSet({ tail: v }); sfx('tap'); redrawSheet(); }, 'vo-ok': () => { closeSheet(); draw(); sfx('meow'); scenes.show.actor.play('happy'); toast(`“${sayAs('오늘도 달려 볼까?', who)}”`); },
  'c-fl': v => { fl = v; draw(); }, 'c-pick': v => { who = v; wear = own(v) ? S.skin[v] || 'basic' : 'basic'; show3d(); draw(); }, 'c-no': v => toast(`아직 못 만난 ${RARITY[v].name} 동물이에요. 뽑기에서 만나요`), 'c-skin': v => { wear = v; scenes.show.swap({ animal: who, skin: v }); draw(); },
  'c-set': () => { const was = S.animal; S.animal = who; S.skin[who] = wear; save(); sfx('meow'); scenes.show.actor.play('happy'); scenes.show.confetti(); draw(); toast(was === who ? '스킨을 입혔어요' : `${ANIMAL[who].name}이(가) 대표가 됐어요`.replace('이(가)', (ANIMAL[who].name.charCodeAt(ANIMAL[who].name.length - 1) - 44032) % 28 ? '이' : '가')); },
  'c-gskin': () => go('gacha', { b: 'nor-skin' }), 'c-buy': () => { const A = ANIMAL[who]; modal({ pic: th('a', who + ':basic'), title: `${A.name}를 데려올까요?`, body: `${price('cloud', A.buy)} 을 써요.`, btns: [{ t: '취소', c: 'white' }, { t: '데려오기', f: () => { if (!pay('cloud', A.buy)) { needMoney('cloud'); return false; } S.animals.push(who); save(); sfx('pop'); scenes.show.confetti(); draw(); toast(`${A.name}를 만났어요!`); } }] }); },
});
export const showPointer = { down(x) { this.x = x; }, move(x) { if (this.x != null) { scenes.show.turn(x - this.x); this.x = x; } }, up() { this.x = null; } };
