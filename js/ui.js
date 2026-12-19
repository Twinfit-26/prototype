/* 화면 공통: 아이콘 · 창 · 시트 · 알림 · 화면 이동 · 버튼 연결 */
import { S, readyRewards, needExp } from './state.js';
import { RARITY } from './data.js';
import { fillThumbs, th } from './three/thumbs.js';
import { sfx } from './audio.js';
export { th };

export const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Math.round(n).toLocaleString('ko-KR');
const P = {
  run: '<circle cx="15" cy="4.5" r="2"/><path d="M5 12l3.5-3.5L13 9l2.5 3.5H19M11 9l-2 6 4 2.5V22M9 15l-2 3H4"/>', dumbbell: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>', note: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M16 5.2a3.2 3.2 0 010 5.8M18 14.6c2 .8 3 2.8 3 5.4"/>', bag: '<path d="M5 8h14l1 13H4zM9 8V6.5a3 3 0 016 0V8"/>',
  door: '<path d="M6 21V4.500A1.500 1.500 0 017.500 3h9A1.500 1.500 0 0118 4.500V21M3 21h18M14.500 12.500v.01"/>', phone: '<path d="M4.500 10.500V9c0-4 15-4 15 0v1.500h-4.500V8.500H9v2zM7.500 12h9l2.500 8H5zM12 15.500v.01"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8 3v4M16 3v4M8.500 14.500l2 2 4-4"/>', bowl: '<path d="M3 11h18a9 9 0 01-18 0zM8.500 7.500c0-1.500 1.500-1.500 1.500-3.500M13.500 7.500c0-1.500 1.500-1.500 1.500-3.500"/>', swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  full: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>', star: '<path fill="currentColor" stroke="currentColor" stroke-width="1.6" d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.9 6.5 19.9l1.2-6.1L3.2 9.6l6.1-.8z"/>', heart: '<path fill="currentColor" d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.2a4.3 4.3 0 017.5 2.6C19.500 15.4 12 20 12 20z"/>',
  grid: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6l.8.8L6.300 5M4 12l.8.8 1.500-1.800M4 18l.8.8 1.500-1.800"/>', scale: '<rect x="4" y="5" width="16" height="15" rx="4"/><path d="M8.500 10.500a5 5 0 017 0M12 12l1.500-2.500"/>', flag: '<path d="M6 21V4M6 5h11l-2.500 4L17 13H6"/>', pen: '<path d="M5 19l1-4L16 5l3 3L9 18zM13.500 7.500l3 3"/>', sofa: '<path d="M6 11V8a2 2 0 012-2h8a2 2 0 012 2v3M4 11a2 2 0 012 2v2h12v-2a2 2 0 114 0v5H2v-5a2 2 0 012-2zM5 18v2M19 18v2"/>', book: '<path d="M4 5c3-1.200 5.500-.8 8 1 2.500-1.800 5-2.200 8-1v13c-3-1.200-5.500-.8-8 1-2.500-1.800-5-2.200-8-1zM12 6v13"/>', gift: '<rect x="4" y="10" width="16" height="10" rx="1.500"/><path d="M3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
  fire: '<path d="M12 2.800c.7 3.400 5 5.300 5 10.300a5 5 0 0 1-10 0c0-2 .8-3.400 1.900-4.500.3 1.600 1 2.500 2 2.900-.4-3.200.2-6.300 1.100-8.700z"/><path d="M12 17.800a2.200 2.200 0 0 0 2.200-2.200c0-1.300-1.100-2-1.500-3.200-.9.900-2.900 1.800-2.900 3.200a2.200 2.200 0 0 0 2.200 2.200z"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>', left: '<path d="M20 12H5M11 6l-6 6 6 6"/>', right: '<path d="M4 12h15M13 6l6 6-6 6"/>', fist: '<path d="M7 11V7.500a1.700 1.700 0 013.400 0M10.400 10V6.300a1.700 1.700 0 013.400 0V10M13.800 10V7.200a1.700 1.700 0 013.400 0V14c0 3.500-2 6-5.600 6S6 17.800 5 15l-.7-2.300c-.4-1.500 1.500-2.300 2.300-1l1.400 2.300"/>', cam: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.500" r="3.500"/><path d="M8 7l1.500-3h5L16 7"/>', turn: '<path d="M19 12a7 7 0 11-2.200-5.100M19 4v4h-4"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', link: '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1-1"/>', more: '<circle cx="6" cy="12" r="1.200" fill="currentColor"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/><circle cx="18" cy="12" r="1.200" fill="currentColor"/>', swords: '<path d="M5 4l10 11M19 4L9 15M6 14l4 4M18 14l-4 4M5 20l2.500-2.500M19 20l-2.500-2.500"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.500 2h-15zM10 20.500h4"/>', mail: '<rect x="3.500" y="6" width="17" height="12.500" rx="2.500"/><path d="M4 8l8 6 8-6"/>', shield: '<path d="M12 3l7.500 2.800V11c0 4.800-3 8.200-7.500 10-4.500-1.800-7.500-5.200-7.500-10V5.800z"/><path d="M9 11.500l2.200 2.200L15.200 9.500"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', play: '<path fill="currentColor" d="M8 5.500v13l11-6.500z"/>', wifi: '<path d="M4 10a12 12 0 0116 0M7 13.500a7.500 7.500 0 0110 0M10 17a3 3 0 014 0"/>', send: '<path d="M4 12l16-8-5 16-3.500-6.500z"/>', target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/>', medal: '<circle cx="12" cy="15" r="5"/><path d="M8.500 11L5 4h4l3 5 3-5h4l-3.500 7"/>', side: '<path d="M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', out: '<path d="M14 4H6v16h8M11 12h10M17 8l4 4-4 4"/>', knee: '<path d="M8 3v7l7 2-1 9M15 12h4"/>',
};
export const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.star}</svg>`;
/* 재화 그림: 발바닥 코인 · 구름담요 · 경험치 별 · 보호권 */
const CUR = {
  coin: '<circle cx="12" cy="12" r="11" fill="#D98A00"/><circle cx="12" cy="11.300" r="10.300" fill="#FFC83A"/><circle cx="12" cy="11.300" r="8" fill="#FFDD77"/><ellipse cx="12" cy="13.800" rx="3.600" ry="2.900" fill="#A86400"/><circle cx="7.900" cy="10.500" r="1.450" fill="#A86400"/><circle cx="10.500" cy="8.300" r="1.550" fill="#A86400"/><circle cx="13.500" cy="8.300" r="1.550" fill="#A86400"/><circle cx="16.100" cy="10.500" r="1.450" fill="#A86400"/>',
  cloud: '<path d="M6.500 19a5 5 0 01-.6-9.900 6.200 6.200 0 0111.900-.6A5.300 5.300 0 0117.500 19z" fill="#4F78D6"/><path d="M6.700 17.400a3.600 3.600 0 01-.3-7.100 4.900 4.900 0 019.500-.6 3.900 3.900 0 011.300 7.700z" fill="#C9DAFF"/><path d="M8 13.500q2 1.600 4 0t4 0" stroke="#4F78D6" stroke-width="1.500" fill="none" stroke-linecap="round"/>',
  exp: '<path d="M12 1.800l3 6.300 6.900.9-5 4.800 1.200 6.900L12 17.400l-6.100 3.300 1.200-6.900-5-4.800 6.900-.9z" fill="#2F8FE0"/><path d="M12 5.500l1.900 4 4.400.6-3.200 3 .8 4.400-3.900-2.100z" fill="#A8DBFF"/>',
  mile: '<rect x="2" y="5.500" width="20" height="13" rx="3.500" fill="#7F4ECC"/><circle cx="2" cy="12" r="2.200" fill="#fff"/><circle cx="22" cy="12" r="2.200" fill="#fff"/><path d="M12 8l1.300 2.600 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#FFD65C"/>',
  bond: '<path d="M12 21S3 15.500 3 9a5 5 0 019-3 5 5 0 019 3c0 6.500-9 12-9 12z" fill="#F0719A"/><path d="M7 8.500a2 2 0 012-2" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
};
export const cur = (k, s = '') => `<svg class="cur ${s}" viewBox="0 0 24 24" aria-hidden="true">${CUR[k]}</svg>`;
export const price = (k, n) => `<span class="price">${cur(k, 's')}${fmt(n)}</span>`;
export const stars = (n, max = 3) => `<span class="stars" role="img" aria-label="별 ${n}개">${Array.from({ length: max }, (_, i) => `<span class="${i < n ? 'on' : 'off'}">${ic('star')}</span>`).join('')}</span>`;
export const rar = r => `<span class="tag rar ${r}">${RARITY[r].name}</span>`;
export const bar = (v, max = 100, c = '') => `<div class="bar ${c}"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i></div>`;
export const seg = (cur, list, a) => `<div class="seg" role="tablist">${list.map(([v, n]) => `<button role="tab" aria-selected="${v === cur}" class="${v === cur ? 'on' : ''}" data-a="${a}" data-v="${v}">${n}</button>`).join('')}</div>`;
export const chips = (cur, list, a) => `<div class="chips">${list.map(([v, n]) => `<button class="chip ${v === cur ? 'on' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;
export const sw = (on, a, label) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${label}" data-a="${a}"></button>`;
export const wallet = () => `<div class="wallet"><button class="w-chip" data-a="cur-info" data-v="coin" aria-label="코인 ${S.coin}">${cur('coin')}${fmt(S.coin)}</button><button class="w-chip" data-a="cur-info" data-v="cloud" aria-label="구름담요 ${S.cloud}">${cur('cloud')}${fmt(S.cloud)}</button></div>`;
export const head = (title, back) => `<header class="top">${back ? `<div class="row"><button class="back" data-a="back" aria-label="뒤로">${ic('back')}</button><h2>${title}</h2></div>` : `<h2>${title}</h2>`}${wallet()}</header>`;

/* ---------- 버튼 연결 ---------- */
const acts = {};
/* 버튼 종류마다 다른 소리: 메뉴 이동 = tab · 닫기·뒤로 = back · 고르기·스위치 = toggle · 큰 주황 버튼 = ok · 나머지 = tap (안 되는 버튼 = deny) */
export const btnSnd = b => b.matches('.back, .h-quit') || b.dataset.a === 'back' ? 'back' : b.closest('#tabbar, .seg') ? 'tab' : b.matches('.sw, .chip, .pick, [aria-pressed]') ? 'toggle' : b.matches('.btn:not(.white, .link, .sm)') ? 'ok' : 'tap';
export const on = o => Object.assign(acts, o), run = (a, v) => acts[a](v);
export function initEvents() {
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = acts[b.dataset.a]; if (f) { if (!b.dataset.quiet) sfx(btnSnd(b)); f(b.dataset.v, b, e); } else console.warn('연결 안 된 버튼', b.dataset.a); });
}

/* ---------- 창 · 시트 · 알림 ---------- */
let closer = null, mid = 0;
export function modal({ pic = '', title, body = '', btns = [{ t: '확인' }], col = false, lock = false, onClose = null }) {
  const m = $('#modal'), id = ++mid; closer = onClose;
  m.innerHTML = `<div class="dim" ${lock ? '' : 'data-x="1"'}></div><div class="md" role="dialog" aria-modal="true" aria-label="${esc(title)}">${pic ? `<div class="pic">${pic}</div>` : ''}<h3>${title}</h3>${body ? `<div class="sub">${body}</div>` : ''}<div class="btns ${col ? 'col' : ''}">${btns.map((b, i) => `<button class="btn ${b.c || ''}" data-i="${i}" ${b.off ? 'disabled' : ''}>${b.t}</button>`).join('')}</div></div>`;
  m.classList.add('on'); fillThumbs(m);
  m.onclick = e => { if (e.target.dataset.x) { sfx('back'); closeModal(); return; } const b = e.target.closest('[data-i]'); if (b) { sfx(b.matches('.white, .link') ? 'back' : 'ok'); const q = btns[b.dataset.i], keep = q.f && q.f() === false; if (!keep && mid === id) closeModal(); } };
}
export function closeModal() { const m = $('#modal'); if (!m.classList.contains('on')) return; m.classList.remove('on'); m.innerHTML = ''; const c = closer; closer = null; if (c) c(); }
let sheetDraw = null;
export function sheet(title, html, { onClose } = {}) {
  const s = $('#sheet'); sheetDraw = typeof html === 'function' ? html : null; const body = sheetDraw ? sheetDraw() : html; s._close = onClose;
  s.innerHTML = `<div class="dim" data-x="1"></div><section class="sh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grip"></div>${title ? `<div class="row sb"><h3 class="t">${title}</h3><button class="back" data-x="1" aria-label="닫기" style="margin-top:-12px">${ic('x')}</button></div>` : ''}<div class="sbody">${body}</div></section>`;
  s.classList.add('on'); fillThumbs(s); s.onclick = e => { if (e.target.closest('[data-x]')) { sfx('back'); closeSheet(); } };
}
export function redrawSheet() { const b = $('#sheet .sbody'); if (b && sheetDraw) { b.innerHTML = sheetDraw(); fillThumbs(b); } }
export function closeSheet() { const s = $('#sheet'); if (!s.classList.contains('on')) return; s.classList.remove('on'); s.innerHTML = ''; sheetDraw = null; const c = s._close; s._close = null; if (c) c(); }
export function toast(t, ms = 2200) { const r = $('#toast'), d = document.createElement('div'); d.textContent = t; r.append(d); while (r.children.length > 2) r.firstChild.remove(); setTimeout(() => d.remove(), ms); }
export function needMoney(kind) { sfx('deny'); modal({ title: kind === 'coin' ? '코인이 모자라요' : '구름담요가 모자라요', body: '', btns: [{ t: '닫기', c: 'white' }, { t: '충전하기', f: () => { closeModal(); acts.charge(); return false; } }] }); }

/* ---------- 화면 이동 ---------- */
export const SC = {}; export const cur_ = { id: null, p: {} }; const hist = [];
export const screen = (id, o) => { SC[id] = { id, ...o }; };
/* 지금 집에 있는지 광장에 있는지. 다른 탭에 갔다가 홈을 누르면 있던 곳으로 돌아가요 (앱을 새로 켜면 집부터) · at = 광장에서 서 있던 자리 */
export const here = { id: 'home', at: null };
const listeners = new Set(); export const onGo = f => listeners.add(f);
export function go(id, p = {}, { replace = false, back = false } = {}) {
  const s = SC[id]; if (!s) return; closeSheet(); const old = SC[cur_.id]; if (old && old.leave) old.leave();
  if (!back && !replace && cur_.id && !SC[cur_.id].noHist) { hist.push({ id: cur_.id, p: cur_.p }); if (hist.length > 30) hist.shift(); }
  cur_.from = cur_.id; cur_.id = id; cur_.p = p; if (s.init) s.init(p); draw(true); listeners.forEach(f => f(s)); const h = '#' + id; if (location.hash !== h) history.replaceState(null, '', h);
}
export function back(def = 'home') { const h = hist.pop(); if (h && SC[h.id]) go(h.id, h.p, { back: true }); else go(def === 'home' ? here.id : def, {}, { back: true }); }
/* 문을 드나들 때 화면이 밝아졌다가 다음 화면이 나타나요 */
let fadeEl = null;
export function walkFade(v) {
  if (v) { if (fadeEl) return; fadeEl = document.createElement('div'); fadeEl.className = 'walk-fade'; $('#phone').append(fadeEl); return; }
  const el = fadeEl; fadeEl = null; if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 450); }
}
export const clearHist = () => { hist.length = 0; };
export function draw(first) {
  const s = SC[cur_.id], v = $('#view'); if (!s) return; const y = v.scrollTop; v.className = (s.over ? 'over' : 'page') + (first ? ' in' : '') + (s.cls ? ' ' + s.cls : '');
  v.innerHTML = s.html(cur_.p); v.scrollTop = first ? 0 : y; if (first && s.enter) s.enter(cur_.p); if (s.mount) s.mount(cur_.p, first); fillThumbs(v); tabbar();
}
const TABS = [['story', '운동', 'dumbbell', 'ex'], ['workout', '기록', 'note', 'rec'], ['home', '홈', 'home', 'home'], ['friends', '친구', 'people', 'fr'], ['gacha', '상점', 'bag', 'shop']];
export function tabbar() {
  const b = $('#tabbar'), s = SC[cur_.id]; b.hidden = !S || s.tab === undefined || s.noTab || !!(s.hideTab && s.hideTab()); if (b.hidden) return; const n = readyRewards().length, f = S.requests.length + S.invites.length;
  b.innerHTML = TABS.map(([id, name, icon, t]) => { const mid = t === 'home', c = mid ? n : t === 'fr' ? f : 0, o = s.tab === t; return `<button class="${o ? 'on' : ''}" data-a="${mid ? 'home-tab' : 'tab'}" data-v="${id}" ${o ? 'aria-current="page"' : ''}><span class="tk">${ic(icon)}</span><span class="nm">${name}</span>${c ? `<span class="n" aria-label="새 소식 ${c}개">${c}</span>` : ''}</button>`; }).join('');
}
export const expLine = () => `${fmt(S.exp)} / ${fmt(needExp(S.lv))}`;
