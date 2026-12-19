/* 원격 기능 (임시) · 휴대폰이 큰 화면(PC) 앱의 리모컨이 돼요.
   · PC: 지금 화면(#view·#sheet·#modal·#tabbar)과 3D 장면 그림을 휴대폰에 보내고, 휴대폰의 손가락 조작을 같은 자리에 전달해요.
   · 휴대폰: 받은 화면을 그대로 보여 주고, 누르기·끌기·스크롤·글자 입력을 PC로 보내요.
   · 연결된 동안 PC의 휴대폰 틀을 실제 휴대폰 크기로 맞춰서 3D 위의 이름표·버튼 자리가 양쪽에서 같아요.
   연결은 linktest의 link.js(WebRTC 데이터 통로, js/remote/link.js 복사본), 처음 인사는 serve.py의 /signal 이나 Supabase Realtime(signal.js)으로 해요. 같은 와이파이끼리만 이어져요.
   3D는 PC에서만 계산하고, 휴대폰에는 작은 그림을 이어서 보여 줘요. */
import { $, cur_, draw, esc, go, ic, on, onGo, screen, SC, toast, clearHist } from '../ui.js';
import { S, save, startDemo } from '../state.js';
import { eng, hideScene } from '../three/core.js';
import { fillThumbs } from '../three/thumbs.js';
import { LOBBY, RS, isCode, makeCode, openPipe, padUrlNow, qrSvg, resolveQrBase } from './core.js?v=17';
import { createLink, httpSignal } from './link.js?v=18';
import { RT } from './config.js?v=18';
import { realtimeSignal } from './signal.js?v=18';

const NOTE = '임시 흐름이에요 · 카메라 QR은 https 주소에서 켜져요';
const q = new URLSearchParams(location.search);
const TMP_BOX = 'border:2px dashed #E2A27A;border-radius:14px;padding:14px;text-align:center;background:rgba(255,255,255,.6)';

/* ---------- 두 화면이 같이 쓰는 것: 화면 조각과 그 안의 자리 ---------- */
const ROOTS = { view: '#view', sheet: '#sheet', modal: '#modal', tab: '#tabbar', stage: '#stage' };
const SHOWN = ['view', 'sheet', 'modal', 'tab'];
const FIELDS = 'input, textarea, select';
const inAll = sel => SHOWN.flatMap(c => [...$(ROOTS[c]).querySelectorAll(sel)]);
const sigOf = el => [el.tagName, el.id, ...['a', 'v', 'k', 'i', 'x', 'f'].map(k => el.dataset ? el.dataset[k] ?? '' : '')].join('|');
/* 누른 요소 → {조각, 몇 번째, 생김새}. 그 사이 화면이 바뀌었으면 생김새가 같은 것을 찾아요 */
function refOf(el) {
  const c = Object.keys(ROOTS).find(k => el.closest(ROOTS[k])), root = $(ROOTS[c]);
  if (el === root || c === 'stage') return { c, i: -1 };
  const all = [...root.querySelectorAll('*')], g = sigOf(el);
  return { c, i: all.indexOf(el), g, n: all.filter(e => sigOf(e) === g).indexOf(el) };
}
function elOf(r) {
  const root = r && ROOTS[r.c] && $(ROOTS[r.c]); if (!root) return null;
  if (r.i < 0) return root;
  const all = [...root.querySelectorAll('*')], e = all[r.i];
  return e && sigOf(e) === r.g ? e : all.filter(x => sigOf(x) === r.g)[r.n] || null;
}

/* 처음 인사를 주고받는 길: 연결 서버(serve.py)가 있으면 그것, 없으면(배포 주소) Supabase */
const canLink = () => RS.server || !!(RT.url && RT.key);
const pickSignal = code => (RS.server ? httpSignal(code) : realtimeSignal(RT, code));

/* ================= 큰 화면(PC) ================= */
let link = null, linked = false, lobby = null, lobbyTimer = 0, snapTimer = 0, lastSnap = '', netState = '';

function announce() {
  if (!lobby) lobby = openPipe(LOBBY, () => {});
  if (!lobby || lobbyTimer) return;
  const send = () => { if (!linked && lobby) lobby.send({ kind: 'code', code: RS.code }); };
  send(); lobbyTimer = setInterval(send, 1000);
}
function stopAnnounce() { clearInterval(lobbyTimer); lobbyTimer = 0; if (lobby) { lobby.close(); lobby = null; } }

/* 지금 화면을 휴대폰에 보내요. 바뀔 때만, 잠깐 모아서 보내요.
   작은 3D 그림(data-th)은 휴대폰이 직접 찍으니 빼고, 매 순간 바뀌는 자리(style)는 아래 live 로 따로 보내요 */
const slim = h => h.replace(/(<img[^>]*?data-th=[^>]*? src=")data:[^"]*"/g, '$1"');
const bare = h => h.replace(/ style="[^"]*"/g, '');
function pushSnap(force = false) {
  if (force) lastSnap = '';
  if (snapTimer) return;
  snapTimer = setTimeout(() => {
    snapTimer = 0;
    if (!link || !linked) return;
    const s = { id: cur_.id, cls: {}, html: {}, off: $('#tabbar').hidden, vals: inAll(FIELDS).map(e => [e.value, !!e.checked]) };
    for (const c of SHOWN) { const e = $(ROOTS[c]); s.cls[c] = e.className; s.html[c] = slim(e.innerHTML); }
    const j = bare(JSON.stringify({ ...s, html: Object.values(s.html).map(bare) }));
    if (j !== lastSnap) { lastSnap = j; link.send('snap', s); }
  }, 80);
}
const observePc = new MutationObserver(() => pushSnap());
const observeToast = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (link && linked) link.send('toast', n.textContent); })));

/* 3D 장면은 캔버스 영상(WebRTC, 1초 60장)으로 보내고, 이름표 자리는 화면 주기마다 보내요.
   휴대폰에서 영상이 안 나오면(videoOk=false) 예전처럼 작은 그림(JPEG)을 1초에 약 12번 보내요 */
let liveRaf = 0, liveAt = 0, slowAt = 0, liveCv = null, liveLast = '', videoOk = false, glStream = null, oldRatio = 0;
const getStream = () => { const c = $('#gl'); return glStream || (glStream = c && c.captureStream ? c.captureStream() : null); };
/* 브라우저의 그래픽 가속이 꺼져 있으면 3D를 CPU로 그려서 PC와 휴대폰이 모두 느려요 */
let soft = null;
function softGpu() {
  if (soft === null && eng.r) {
    const g = eng.r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info');
    soft = /basic render|swiftshader|llvmpipe|software/i.test(String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)));
  }
  return !!soft;
}
const softNote = () => (softGpu() ? '<p class="tiny" style="color:#A8420F;margin-top:8px"><b>이 브라우저는 그래픽 가속이 꺼져 있어서 화면이 끊겨요.</b> 크롬 설정 → 시스템 → "가능한 경우 그래픽 가속 사용"을 켜고 크롬을 다시 시작해 주세요.</p>' : '');
/* 휴대폰은 화면이 촘촘해서, 연결된 동안 3D를 두 배로 선명하게 그려요 (느려지면 엔진이 알아서 낮춰요) */
function sharp(v) {
  if (!eng.r || softGpu()) return;
  if (v) { oldRatio = eng.r.getPixelRatio(); eng.r.setPixelRatio(2); } else if (oldRatio) { eng.r.setPixelRatio(oldRatio); oldRatio = 0; }
}
/* 휴대폰이 2초마다 알려 주는 실제 장수. 계속 모자라면 해상도를 한 단계씩 낮춰서 60장을 지켜요 */
const SCALES = [1, 1.25, 1.5, 2];
let pcN = 0, pcAt = 0, scaleI = 0, lowN = 0, padFps = null;
function onPerf(p) {
  const now = performance.now(), pc = pcAt ? pcN * 1000 / (now - pcAt) : 0; pcN = 0; pcAt = now;
  padFps = { shown: Math.round(+p.shown || 0), pc: Math.round(pc) };
  lowN = p.got > 0 && pc >= 57 && p.got < 55 ? lowN + 1 : 0;
  if (lowN >= 3 && scaleI < SCALES.length - 1) { lowN = 0; link.videoScale(SCALES[++scaleI]); }
  showFps();
}
const fpsText = () => (linked && padFps ? `휴대폰 화면 1초에 ${padFps.shown}장 · PC ${padFps.pc}장` : '');
function showFps() { document.querySelectorAll('.rq-fps').forEach(e => { e.textContent = fpsText(); }); }
function live(now) {
  if (!linked || !link) { liveRaf = 0; return; }
  liveRaf = requestAnimationFrame(live); pcN++;
  if (now - liveAt < 14) return;
  liveAt = now;
  const src = $('#gl'), m = { on: !!eng.cur, st: inAll('[style]').map(e => e.style.cssText) };
  const slow = now - slowAt >= 80;
  if (slow) {
    slowAt = now;
    m.cv = inAll('canvas').map(e => e.width && e.height ? e.toDataURL('image/png') : '');
    if (!videoOk && eng.cur && src && src.width) {
      if (!liveCv) liveCv = document.createElement('canvas');
      const w = 480, h = Math.max(1, Math.round(src.height * w / src.width));
      if (liveCv.width !== w || liveCv.height !== h) { liveCv.width = w; liveCv.height = h; }
      liveCv.getContext('2d').drawImage(src, 0, 0, w, h); /* 같은 화면 주기 안, 3D를 그린 바로 뒤예요 */
      m.f = liveCv.toDataURL('image/jpeg', 0.65);
    }
  }
  const k = JSON.stringify([m.on, m.st]);
  if (k === liveLast && !(slow && (m.f || m.cv.length)) && now % 1000 > 20) return; /* 바뀐 게 없으면 가끔만 */
  liveLast = k;
  link.sendPose(m);
}

/* PC의 휴대폰 틀을 실제 휴대폰 크기로 맞춰요. PC 창보다 크면 줄여서 보여 줘요 */
let padSize = null;
function fitPhone() {
  const st = $('#phone').style;
  if (!linked || !padSize) { for (const k of ['width', 'height', 'maxWidth', 'flex', 'transform']) st[k] = ''; return; }
  const side = $('#side').offsetWidth || 0, z = Math.min(1, (innerHeight - 44) / padSize.h, (innerWidth - side - 24) / padSize.w);
  st.width = padSize.w + 'px'; st.height = padSize.h + 'px'; st.maxWidth = 'none'; st.flex = 'none'; st.transform = `scale(${z})`;
}
addEventListener('resize', () => { if (linked) fitPhone(); });

/* 휴대폰의 조작을 PC의 같은 자리에 전달해요 */
const PTR = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
function onPcMsg(kind, p) {
  if (kind === 'size') {
    const w = +(p && p.w), h = +(p && p.h);
    if (w >= 240 && w <= 1400 && h >= 240 && h <= 2000) padSize = { w, h };
    setLinked(true); fitPhone(); pushSnap(true); return;
  }
  if (kind === 'video') { videoOk = !!(p && p.ok); return; }
  if (kind === 'perf') { if (linked && p) onPerf(p); return; }
  if (kind === 'bye') { setLinked(false); if (cur_.id === 'remote') draw(); return; }
  if (!linked || !p) return;
  const el = elOf(p.r); if (!el) return;
  if (kind === 'tap') { if (el.click) el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }
  else if (kind === 'ptr' && PTR.includes(p.t)) {
    const b = $('#phone').getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(p.t, { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: b.left + p.x * b.width, clientY: b.top + p.y * b.height }));
  } else if (kind === 'scroll') { el.scrollTop = +p.y || 0; el.scrollLeft = +p.x || 0; }
  else if (kind === 'field' && el.matches(FIELDS)) {
    el.value = String(p.v ?? ''); el.dispatchEvent(new Event(p.t === 'change' ? 'change' : 'input', { bubbles: true }));
  } else if (kind === 'submit' && el.requestSubmit) el.requestSubmit();
  pushSnap();
}

let opening = false;
async function openPc() {
  if (link || opening) return; /* 이미 열려 있으면 그대로 둬요 (다른 화면을 봐도 연결은 유지) */
  netState = '휴대폰을 기다리는 중'; opening = true;
  await resolveQrBase(); opening = false;
  if (canLink()) {
    link = createLink({
      role: 'pc', signal: pickSignal(RS.code), getStream,
      cb: {
        onState: s => {
          netState = { connecting: '연결하는 중', ok: '휴대폰과 연결됨', lost: '연결이 끊겼어요. 다시 잇는 중', closed: '닫힘' }[s] || s;
          setLinked(s === 'ok');
          if (cur_.id === 'remote') draw();
        },
        onMsg: onPcMsg,
      },
    });
    announce();
  }
  if (cur_.id === 'remote') draw();
}
function closePc() {
  if (link && linked) { try { link.send('bye', {}); } catch (e) { /* 무시 */ } }
  const l = link; link = null;
  setLinked(false); stopAnnounce();
  if (l) { try { l.close(); } catch (e) { /* 무시 */ } }
}
function setLinked(v) {
  if (v === linked) return;
  linked = v;
  if (v) {
    stopAnnounce(); fitPhone(); sharp(true); videoOk = false; scaleI = lowN = pcN = pcAt = 0; padFps = null; link.videoScale(1);
    for (const c of SHOWN) observePc.observe($(ROOTS[c]), { subtree: true, childList: true, characterData: true, attributes: true });
    observeToast.observe($('#toast'), { childList: true });
    if (!liveRaf) liveRaf = requestAnimationFrame(live);
    if (cur_.id === 'remote') go(S ? 'home' : 'title'); /* QR 화면 대신 바로 게임을 보여 줘요 */
    pushSnap(true);
  } else {
    observePc.disconnect(); observeToast.disconnect();
    cancelAnimationFrame(liveRaf); liveRaf = 0; clearTimeout(snapTimer); snapTimer = 0; lastSnap = '';
    sharp(false); fitPhone(); showFps();
    if (link) announce();
  }
}

screen('remote', {
  code: 'S-20', title: '원격 기능 (임시)', noTab: true,
  html: () => linked
    ? `<header class="top"><div class="row"><button class="back" data-a="back" aria-label="뒤로">${ic('back')}</button><h2>원격 기능</h2></div><p class="tiny" style="color:#A8420F">휴대폰이 이 화면을 리모컨으로 쓰고 있어요</p></header>
      <section class="card"><h3>휴대폰과 연결됨</h3><p class="sub">지금 여는 화면이 휴대폰에 그대로 보여요. 휴대폰에서 누른 버튼이 여기서 눌린 것처럼 동작해요.</p>
      <button class="btn wide white" data-a="remote-off">연결 끊기</button></section>`
    : !canLink() ? `<header class="top"><div class="row"><button class="back" data-a="back" aria-label="뒤로">${ic('back')}</button><h2>원격 기능</h2></div></header>
      <section class="card"><h3>이 주소에서는 연결할 수 없어요</h3><p class="sub">휴대폰과 이어 주는 연결 서버가 이 주소에는 없어요. 지금은 PC에서 연결 서버를 켜고 그 주소로 열었을 때만 쓸 수 있어요.</p></section>`
    : `<header class="top"><div class="row"><button class="back" data-a="back" aria-label="뒤로">${ic('back')}</button><h2>원격 기능</h2></div></header>
      <section class="card"><p class="tiny" style="color:#A8420F"><b>임시 QR</b> · ${NOTE}</p>
        <h3>연결 대기 중</h3><p class="tiny">${esc(netState)}</p>${softNote()}
        <div style="${TMP_BOX}"><b>임시 QR</b><div style="width:180px;margin:8px auto">${qrSvg(padUrlNow())}</div><p class="tiny">휴대폰 카메라로 찍으면 리모컨이 열리고 자동으로 이어져요. 휴대폰과 PC는 같은 와이파이에 있어야 해요.</p>
          <p class="tiny num">코드 ${RS.code}</p><p class="tiny" style="word-break:break-all">${esc(padUrlNow())}</p></div>
      </section>`,
  enter() { openPc(); },
  /* 화면을 떠나도 연결은 유지해요. 끊기는 '연결 끊기' 버튼으로만 해요 */
});

/* ================= 휴대폰 ================= */
let padLink = null, padState = 'join', padTimer = 0, padCode = isCode(q.get('c')) ? q.get('c').trim() : '', scanning = false, camStream = null, camRaf = 0, padNote = '', mirror = null, fieldReset = false;

/* 큰 화면의 3D를 휴대폰 #stage에 깔아요. 영상이 먼저고, 영상이 2초 넘게 멈추면 그림으로 바꿔요 */
const LAYER = 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none';
let padStream = null, vidAt = 0, vidOk = false, sceneOn = false, vidTimer = 0;
function setFrame(src) {
  let img = $('#rp-frame');
  if (!src) { if (img) img.remove(); return; }
  if (!img) { img = document.createElement('img'); img.id = 'rp-frame'; img.alt = ''; img.draggable = false; img.style.cssText = LAYER; $('#stage').append(img); }
  img.src = src;
}
function setVidOk(v) {
  if (v === vidOk) return; vidOk = v;
  if (v) setFrame('');
  if (padLink && padState === 'pad') padLink.send('video', { ok: v });
}
/* 영상은 js/remote/pacer.js(워커)가 화면 주기에 맞춰 1초 60장으로 그려요. 여기서는 몇 장 그렸는지만 받아요 */
let pacer = null, shownN = 0, gotN = 0;
function startPacer(track, cv) {
  const w = new Worker('js/remote/pacer.js?v=16'), rd = new MediaStreamTrackProcessor({ track }).readable, off = cv.transferControlToOffscreen();
  let a = { shown: 0, got: 0 };
  w.onmessage = ({ data: d }) => { if (d.shown > a.shown) vidAt = performance.now(); shownN += d.shown - a.shown; gotN += d.got - a.got; a = cv.pace = d; };
  w.postMessage({ readable: rd, canvas: off }, [rd, off]);
  return { stop: () => w.terminate() };
}
const canPace = () => typeof MediaStreamTrackProcessor === 'function' && typeof Worker === 'function' && !!HTMLCanvasElement.prototype.transferControlToOffscreen;
function setVideo(st) {
  const old = $('#rp-video3d');
  clearInterval(vidTimer); vidTimer = 0; vidOk = false; vidAt = 0;
  if (pacer) { pacer.stop(); pacer = null; }
  if (old) { old.srcObject = null; old.remove(); }
  if (!st) return;
  const paced = canPace(), v = document.createElement(paced ? 'canvas' : 'video');
  v.id = 'rp-video3d'; v.style.cssText = LAYER; $('#stage').append(v);
  if (paced) pacer = startPacer(st.getVideoTracks()[0], v);
  else { /* 이 기능이 없는 브라우저(아이폰 등)는 영상을 그대로 틀어요 */
    v.muted = true; v.autoplay = true; v.playsInline = true; v.disablePictureInPicture = true;
    if (v.requestVideoFrameCallback) { const f = () => { vidAt = performance.now(); shownN++; gotN++; if (v.isConnected) v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
    else v.ontimeupdate = () => { vidAt = performance.now(); };
    v.srcObject = st; v.play().catch(() => {});
  }
  let n = 0, at = performance.now(); shownN = gotN = 0;
  vidTimer = setInterval(() => {
    if (document.hidden || !sceneOn) { n = 0; at = performance.now(); shownN = gotN = 0; return; }
    setVidOk(!!vidAt && performance.now() - vidAt < 2000);
    if (++n % 7) return;
    const s = (performance.now() - at) / 1000; at = performance.now();
    if (padLink && padState === 'pad') padLink.send('perf', { shown: shownN / s, got: gotN / s });
    shownN = gotN = 0;
  }, 300);
}
/* 바뀐 곳만 고쳐요. 통째로 바꾸면 스크롤·글자 입력·누르고 있던 버튼이 끊겨요 */
function morph(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => {
    const o = x[i];
    if (!o) { a.append(n); return; }
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.id || '') !== (n.id || '')) { o.replaceWith(n); return; }
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (n.dataset && n.dataset.th) { if (o.dataset.th === n.dataset.th) return; o.replaceWith(n); return; }
    for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name);
    for (const t of [...n.attributes]) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
    morph(o, n);
  });
  x.slice(y.length).forEach(n => n.remove());
}
/* 받은 화면을 휴대폰에 그려요 */
function applySnap(s) {
  if (padState !== 'pad' || !s.html) return;
  if (cur_.id !== 'remote-pad') go('remote-pad');
  const fresh = !mirror || mirror.id !== s.id; mirror = s;
  for (const c of SHOWN) {
    const e = $(ROOTS[c]), t = document.createElement('template'); t.innerHTML = s.html[c];
    t.content.querySelectorAll('img[data-th]').forEach(i => i.classList.remove('ok'));
    if (fresh && c === 'view') e.replaceChildren(t.content); else morph(e, t.content);
    if (e.className !== s.cls[c]) e.className = s.cls[c];
    fillThumbs(e);
  }
  if (fresh) $('#view').scrollTop = 0;
  $('#tabbar').hidden = !!s.off;
  inAll(FIELDS).forEach((e, i) => {
    const v = s.vals[i]; if (!v || e.type === 'file' || (e === document.activeElement && !fieldReset)) return;
    if (e.value !== v[0]) e.value = v[0];
    if ('checked' in e) e.checked = v[1];
  });
  fieldReset = false;
}
function applyLive(m) {
  if (padState !== 'pad' || !mirror || !m) return;
  if (m.on !== sceneOn) { sceneOn = m.on; vidAt = vidAt && performance.now(); } /* 3D가 없는 화면에서는 영상이 멈춰 있는 게 정상이에요 */
  const v3 = $('#rp-video3d'); if (v3) v3.style.visibility = sceneOn ? '' : 'hidden';
  if (!sceneOn || vidOk) setFrame(''); else if (m.f) setFrame(m.f);
  if (m.cv) inAll('canvas').forEach((e, i) => { /* 동작 화면 같은 작은 그림판 */
    if (!m.cv[i]) return;
    const g = new Image(); g.onload = () => { if (e.width !== g.width) e.width = g.width; if (e.height !== g.height) e.height = g.height; const x = e.getContext('2d'); x.clearRect(0, 0, e.width, e.height); x.drawImage(g, 0, 0); }; g.src = m.cv[i];
  });
  /* 영상은 압축하고 푸느라 0.1초 가까이 늦게 보여요. 이름표도 그만큼 늦춰서 같이 움직이게 해요 */
  if (vidOk && sceneOn) setTimeout(applyStyles, pacer ? 90 : 60, m.st); else applyStyles(m.st);
}
function applyStyles(st) {
  if (padState !== 'pad' || !mirror) return;
  const l = inAll('[style]'); if (l.length !== st.length) return;
  l.forEach((e, i) => { if (e.style.cssText !== st[i]) e.style.cssText = st[i]; });
}
/* 리모컨 켜기·끄기: 휴대폰 자신의 3D는 멈추고, 왼쪽 '목업' 단추 자리에 '끊기'를 둬요 */
function padMode(v) {
  let b = $('#rp-cut');
  $('#mockbtn').style.display = v ? 'none' : '';
  if (v) {
    hideScene(); sceneOn = false; if (padStream) setVideo(padStream);
    if (!b) {
      b = document.createElement('button'); b.id = 'rp-cut'; b.dataset.a = 'pad-leave'; b.textContent = '연결 끊기';
      b.style.cssText = 'position:absolute;left:0;top:48%;z-index:60;writing-mode:vertical-rl;padding:12px 5px;font-size:12px;font-weight:800;color:#fff;background:rgba(168,66,15,.8);border-radius:0 10px 10px 0';
      $('#phone').append(b);
    }
    sendSize();
  } else {
    if (b) b.remove();
    setFrame(''); setVideo(null);
    if (mirror) for (const c of ['sheet', 'modal']) { const e = $(ROOTS[c]); e.className = ''; e.innerHTML = ''; }
    mirror = null;
  }
}
function sendSize() { if (padLink && padState === 'pad') { const p = $('#phone'); padLink.send('size', { w: p.clientWidth, h: p.clientHeight }); } }
addEventListener('resize', sendSize);
function closePad(say = false) {
  clearTimeout(padTimer); padTimer = 0;
  if (padLink) { if (say) { try { padLink.send('bye', {}); } catch (e) { /* 무시 */ } } const l = padLink; padLink = null; try { l.close(); } catch (e) { /* 무시 */ } }
  padState = 'join'; padMode(false); padStream = null;
}
let joinN = 0;
async function joinWith(c) {
  closePad(); padCode = c; padNote = '큰 화면을 찾는 중…'; draw();
  const n = ++joinN; await resolveQrBase(); if (n !== joinN) return; /* 그 사이 다시 눌렀으면 나중 것만 */
  if (!canLink()) { padNote = '이 주소에서는 연결할 수 없어요'; draw(); return; }
  padLink = createLink({
    role: 'phone', signal: pickSignal(c),
    cb: {
      onState: s => {
        if (s === 'ok') { clearTimeout(padTimer); padTimer = 0; padState = 'pad'; padNote = ''; if (cur_.id === 'remote-pad') draw(); padMode(true); toast('큰 화면과 연결됐어요'); return; }
        else if (s === 'lost' || s === 'closed') { padState = 'join'; padMode(false); padNote = '연결이 끊겼어요. 다시 연결해 주세요'; }
        if (cur_.id === 'remote-pad') draw();
      },
      onMsg: (kind, p) => {
        if (kind === 'snap') applySnap(p || {});
        else if (kind === 'toast') toast(String(p));
        else if (kind === 'bye') { closePad(); padNote = '큰 화면이 연결을 끊었어요'; if (cur_.id === 'remote-pad') draw(); }
      },
      onPose: applyLive,
      onStream: st => { padStream = st; if (padState === 'pad') setVideo(st); },
    },
  });
  padTimer = setTimeout(() => { if (padState !== 'pad' && padLink) { closePad(); padNote = '큰 화면을 찾지 못했어요. 휴대폰과 PC가 같은 와이파이인지, 코드가 맞는지 확인하세요'; if (cur_.id === 'remote-pad') draw(); toast('큰 화면을 찾지 못했어요'); } }, 20000);
  draw();
}

/* 휴대폰 카메라로 QR 찍기: getUserMedia(https 필요) → jsQR로 읽어서 주소가 맞으면 자동으로 이어요 */
function handleQr(text) {
  let u; try { u = new URL(text); } catch (e) { return false; }
  const c = u.searchParams.get('c');
  if (u.searchParams.get('remote') !== 'pad' || !isCode(c)) return false;
  stopCamera(); toast('QR을 읽었어요'); joinWith(c); return true;
}
function stopCamera() {
  cancelAnimationFrame(camRaf); camRaf = 0;
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
  scanning = false;
}
function scan() {
  if (scanning) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('카메라를 쓰려면 https 주소로 열어야 해요'); return; }
  if (typeof jsQR !== 'function') { toast('QR 읽기 파일을 불러오지 못했어요'); return; }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(stream => {
    camStream = stream; scanning = true; draw();
    const v = $('#rp-video'); if (!v) { stopCamera(); return; }
    v.srcObject = stream; v.play().catch(() => {});
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const tick = () => {
      if (!camStream) return;
      if (v.readyState >= 2 && v.videoWidth) {
        cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0);
        const img = cx.getImageData(0, 0, cv.width, cv.height);
        const r = jsQR(img.data, img.width, img.height);
        if (r && handleQr(r.data)) return;
      }
      camRaf = requestAnimationFrame(tick);
    };
    tick();
  }).catch(() => { toast('카메라를 켜지 못했어요. 권한을 허용해 주세요'); });
}

const joinHtml = () => `<header class="top"><div class="row"><button class="back" data-a="back" aria-label="뒤로">${ic('back')}</button><h2>원격 조작</h2></div></header>
  <section class="card"><p class="tiny" style="color:#A8420F"><b>임시 QR</b> · ${NOTE}</p>
    <div style="${TMP_BOX}"><b>카메라로 QR 찍기</b>${scanning ? '<video id="rp-video" playsinline muted style="width:100%;max-width:240px;border-radius:12px;margin-top:8px"></video><p class="tiny">큰 화면의 QR을 가운데에 맞춰 주세요</p><button class="btn sm white" data-a="pad-scan-stop">찍기 멈추기</button>' : '<p class="tiny">큰 화면의 QR을 찍으면 자동으로 이어져요.</p><button class="btn sm" data-a="pad-scan">카메라로 QR 찍기</button>'}</div>
    ${padNote ? `<p class="tiny" style="margin-top:8px">${esc(padNote)}</p>` : ''}
    <p class="sub" style="margin-top:12px">6자리 코드를 직접 입력할 수도 있어요.</p>
    <input class="inp" id="rp-code" inputmode="numeric" maxlength="6" value="${padCode}" placeholder="6자리 코드" aria-label="연결 코드" autocomplete="off">
    <button class="btn wide" style="margin-top:10px" data-a="pad-join">연결하기</button></section>`;

screen('remote-pad', {
  code: 'S-21', title: '원격 조작', noTab: true,
  html: () => padState === 'pad' ? '<p class="tiny">큰 화면을 불러오는 중…</p>' : joinHtml(),
  enter() { if (padState !== 'pad') { padState = 'join'; padNote = ''; } },
  leave() { stopCamera(); },
});

/* 연결된 뒤 휴대폰의 조작은 이 앱이 처리하지 않고 PC로 보내요. '연결 끊기'만 휴대폰에서 처리해요 */
const hit = e => { const t = e.target; return padState === 'pad' && padLink && mirror && cur_.id === 'remote-pad' && t && t.closest && t.closest(Object.values(ROOTS).join(',')) ? t : null; };
const eat = e => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
document.addEventListener('click', e => {
  const t = hit(e); if (!t) return;
  if (t.matches(FIELDS) && !/^(checkbox|radio)$/.test(t.type)) { e.stopImmediatePropagation(); return; } /* 글자 칸은 휴대폰 자판을 열어요 */
  const l = t.closest('label'); eat(e);
  if (l && !t.closest('button')) { const f = l.querySelector(FIELDS); if (f) { f.focus(); return; } }
  if (t.closest('[data-k]') || t.closest('#stage')) return; /* 게임 단추와 3D는 아래 손가락 신호로 보내요 */
  padLink.send('tap', { r: refOf(t) });
}, true);
let moveAt = 0, downRef = null;
for (const type of PTR) document.addEventListener(type, e => {
  const t = hit(e); if (!t || t.matches(FIELDS)) return;
  e.stopImmediatePropagation();
  if (type === 'pointerdown') downRef = refOf(t.closest('[data-k]') || t);
  if (!downRef) return;
  if (type === 'pointermove') { if (e.timeStamp - moveAt < 33) return; moveAt = e.timeStamp; }
  const b = $('#phone').getBoundingClientRect();
  padLink.send('ptr', { r: downRef, t: type, x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height });
  if (type === 'pointerup' || type === 'pointercancel') downRef = null;
}, true);
document.addEventListener('contextmenu', e => { if (hit(e)) eat(e); }, true);
for (const type of ['input', 'change']) document.addEventListener(type, e => {
  const t = hit(e); if (!t || !t.matches(FIELDS) || /^(file|checkbox|radio)$/.test(t.type)) return;
  e.stopImmediatePropagation(); padLink.send('field', { r: refOf(t), t: type, v: t.value });
}, true);
document.addEventListener('submit', e => { const t = hit(e); if (!t) return; eat(e); fieldReset = true; padLink.send('submit', { r: refOf(t) }); }, true);
const scrollT = new Map();
document.addEventListener('scroll', e => {
  const t = hit(e); if (!t || scrollT.has(t)) return;
  scrollT.set(t, setTimeout(() => { scrollT.delete(t); if (padLink && t.isConnected) padLink.send('scroll', { r: refOf(t), x: t.scrollLeft, y: t.scrollTop }); }, 60));
}, true);

/* ================= 바로가기 · 체험 버튼 ================= */
const settingsHtml = SC.settings && SC.settings.html;
const phoneCard = () => `<section class="card"><h3>원격 기능 (임시)</h3><p class="tiny">휴대폰으로 큰 화면의 QR을 찍으면 휴대폰이 리모컨이 돼요.</p><button class="btn sm white" data-a="remote-pad-go">카메라로 QR 찍기 (리모컨)</button></section>`;
if (SC.settings) SC.settings.html = p => settingsHtml(p) + phoneCard();

const titleHtml = SC.title && SC.title.html;
const DEMO_BTN = '<button class="btn white wide" data-a="demo">체험 데이터로 둘러보기</button>';
if (SC.title) SC.title.html = p => titleHtml(p).replace(DEMO_BTN, `${DEMO_BTN}<button class="btn white wide" data-a="demo-remote" style="margin-top:8px">원격 기능 계정으로 둘러보기 (임시)</button>`);

const sideCard = () => `<div class="remote-qr" style="margin-top:12px"><h2 class="side-t">원격 기능 (임시)</h2><button class="btn sm white" data-a="remote-qr">임시 QR 표시 (큰 화면)</button><p class="tiny">휴대폰으로 찍으면 휴대폰이 리모컨이 돼요.</p><p class="tiny num rq-fps" style="color:#A8420F"></p></div>`;
const sideEl = $('#side');
function addSideCard() {
  if (!sideEl || sideEl.querySelector('.remote-qr')) return;
  const d = document.createElement('div'); d.innerHTML = sideCard(); sideEl.append(d.firstElementChild);
}
if (sideEl) { addSideCard(); new MutationObserver(addSideCard).observe(sideEl, { childList: true }); }

on({
  'remote-qr': () => go('remote'),
  'remote-pad-go': () => go('remote-pad'),
  'remote-off': () => { closePc(); RS.code = makeCode(); openPc(); draw(); toast('연결을 끊었어요. 새 QR을 만들었어요'); },
  'demo-remote': () => { startDemo(); S.remote = true; save(); clearHist(); go('home'); toast('원격 기능이 붙은 체험 계정이에요'); },
  'pad-scan': () => scan(),
  'pad-scan-stop': () => { stopCamera(); draw(); },
  'pad-join': () => {
    const v = ($('#rp-code') || {}).value || '';
    if (!isCode(v)) { toast('6자리 숫자 코드를 입력해 주세요'); return; }
    joinWith(v.trim());
  },
  'pad-leave': () => { closePad(true); draw(); toast('리모컨을 끊었어요'); },
});

/* 주소에 ?remote=pad&c=코드 가 있으면(휴대폰 QR) 처음 화면이 끝난 뒤 리모컨으로 가서 자동으로 이어요 */
let deep = q.get('remote') === 'pad' && isCode(padCode);
onGo(() => { if (deep) { deep = false; setTimeout(() => { go('remote-pad'); joinWith(padCode); }, 0); } });
