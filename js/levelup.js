/* 레벨업 연출: 결과 화면에서는 3D 캐릭터가 빛기둥 속에서 뛰고, 다른 화면에서는 그림으로 보여 줘요. 누르거나 3.6초 뒤 닫혀요 */
import { $, cur, fmt } from './ui.js';
import { S, curSkin } from './state.js';
import { eng } from './three/core.js';
import { fillThumbs, th } from './three/thumbs.js';
import { sfx, vibe } from './audio.js';
import { speak } from './voice.js';
export function levelUp(n = 1, done = null) {
  const real = !!(eng.cur && eng.cur.levelUp && $('#view').classList.contains('res')), el = document.createElement('div');
  el.className = 'lvup' + (real ? ' real' : ''); el.setAttribute('role', 'status');
  el.innerHTML = `${real ? '' : `<div class="lv-c"><i></i>${th('b', S.animal + ':' + curSkin())}</div>`}<div class="lv-t"><h3>레벨 업!</h3><p class="lv-n num"><span>Lv.${S.lv - n}</span><b>Lv.${S.lv}</b></p><p class="lv-g">${cur('coin')}축하 선물 코인 +${fmt(50 * n)}</p></div>`;
  let shut = false; const close = () => { if (shut) return; shut = true; el.classList.add('out'); setTimeout(() => { el.remove(); if (done) done(); }, 280); };
  el.onclick = close; $('#phone').append(el); fillThumbs(el); if (real) eng.cur.levelUp();
  sfx('lvup'); vibe([30, 60, 80]); speak(`레벨 업! 레벨 ${S.lv}!`); setTimeout(close, 3600);
}
