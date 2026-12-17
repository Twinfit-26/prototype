/* 전체 화면 (목업용 임시). 폰 크롬의 주소창을 숨겨요. 기능이 없는 폰(아이폰 등)에서는 홈 화면에 추가하는 방법을 알려 줘요 */
import { $$, ic, modal, on, sw, toast } from './ui.js';
const d = document, el = d.documentElement, isFull = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
/* 홈 화면 아이콘으로 열었으면 이미 전체 화면이라 버튼을 안 보여 줘요 */
const app = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const name = () => isFull() ? '전체 화면 끝내기' : '전체 화면으로 보기';
export const fullBtn = () => app ? '' : `<button class="btn sm white fs-item" data-a="full">${ic('full')}<span>${name()}</span></button>`;
export const fullCard = () => app ? '' : `<section class="card fs-item"><h3>화면</h3><div class="list"><div class="li"><span class="q-i">${ic('full')}</span><div class="grow"><b>전체 화면</b><span class="tiny">주소창을 숨기고 크게 봐요</span></div>${sw(isFull(), 'full', '전체 화면')}</div></div></section>`;
const guide = () => modal({ title: '홈 화면에 추가해 주세요', body: '<p>이 브라우저는 전체 화면 버튼을 막아 두었어요. 대신 이렇게 하면 주소창 없이 열려요.</p><p><b>1.</b> 브라우저의 공유 버튼이나 메뉴를 눌러요<br><b>2.</b> "홈 화면에 추가"를 골라요<br><b>3.</b> 홈 화면에 생긴 트윈핏 아이콘으로 열어요</p>' });
on({ full: () => {
  const open = el.requestFullscreen || el.webkitRequestFullscreen, close = d.exitFullscreen || d.webkitExitFullscreen;
  if (!open || !(d.fullscreenEnabled ?? d.webkitFullscreenEnabled)) { guide(); return; }
  const was = isFull(), p = was ? close.call(d) : open.call(el, { navigationUI: 'hide' });
  if (p && p.catch) p.catch(() => was ? toast('전체 화면을 끝내지 못했어요') : guide());
} });
const sync = () => $$('[data-a="full"]').forEach(b => { if (b.getAttribute('role') === 'switch') b.setAttribute('aria-checked', isFull()); else b.lastElementChild.textContent = name(); });
d.addEventListener('fullscreenchange', sync); d.addEventListener('webkitfullscreenchange', sync);
