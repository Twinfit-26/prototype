/* 원격 화면 (임시) · 순수 함수만 둬요. DOM·three를 부르지 않아서 node로도 시험할 수 있어요.
   같은 브라우저의 탭끼리 BroadcastChannel로 잇는 임시 연결이에요.
   실제 QR 인식·WebRTC 연결은 linktest 폴더에 따로 있고, 아직 이 목업에는 붙이지 않았어요. */

export const ACTS = ['left', 'right', 'jump', 'squat', 'punch', 'run'];
export const ACT_LABEL = { left: '왼쪽', right: '오른쪽', jump: '점프', squat: '스쿼트', punch: '펀치', run: '달리기' };
const CHANNEL = 'twinfit-mock-remote-';
/* 큰 화면이 대기 중 코드를 알리는 공용 채널 (임시 QR 찍기가 여기서 코드를 받아요) */
export const LOBBY = CHANNEL + 'lobby';
export const pairChannel = code => CHANNEL + code;

/* 6자리 코드. 예시용 임시 값이에요 (실제 키·주소 아님) */
export const makeCode = (rnd = Math.random) => String(Math.floor(rnd() * 1e6)).padStart(6, '0');
export const isCode = s => /^\d{6}$/.test(String(s ?? '').trim());

/* 조작판이 보낼 수 있는 동작만 통과시켜요 */
export const okAct = a => (ACTS.includes(a) ? a : null);

/* 세기 값 (0~100) */
export const clampPower = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

/* 채널 이름으로 메시지를 주고받아요. BroadcastChannel이 없으면 null */
export function openPipe(name, onMsg) {
  if (typeof BroadcastChannel === 'undefined') return null;
  const bc = new BroadcastChannel(name);
  bc.onmessage = e => onMsg(e.data || {});
  return { send: m => bc.postMessage(m), close: () => bc.close() };
}

/* 큰 화면과 휴대폰이 같이 쓰는 연결 코드와 QR 주소 (운동하기 준비 화면과 원격 화면이 같은 QR을 보여요) */
export const RS = { code: makeCode(), qrBase: null, server: true };
export const padUrlNow = () => `${RS.qrBase || location.origin}${location.pathname}?remote=pad&c=${RS.code}`;

/* 연결 서버(/api/info)가 있는지 보고, 지금 주소가 127.0.0.1·localhost면 서버가 알려 주는 와이파이 주소로 바꿔요.
   GitHub Pages처럼 파일만 올린 주소에는 연결 서버가 없어서 RS.server = false 가 돼요 */
export async function resolveQrBase() {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  try {
    const j = await (await fetch('/api/info', { cache: 'no-store' })).json();
    RS.server = true; RS.qrBase = local ? `${j.https ? 'https' : 'http'}://${j.lan}:${j.port}` : location.origin;
  } catch (e) { RS.server = false; RS.qrBase = null; }
}

/* 진짜 QR 그림: js/lib/qrcode.js(MIT, Kazuhiko Arase)의 전역 qrcode 사용 */
export function qrSvg(text) {
  try { const g = qrcode(0, 'M'); g.addData(text); g.make(); return g.createSvgTag(4, 2); }
  catch (e) { return '<p class="tiny">QR을 만들지 못했어요. 아래 주소를 직접 여세요.</p>'; }
}
