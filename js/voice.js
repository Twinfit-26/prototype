/* 음성 구령: 기기에 들어 있는 한국어 목소리로 읽어요. 설정(S-15)에서 끌 수 있고, 크기는 효과음 값을 따라요 */
import { S } from './state.js';
const sy = window.speechSynthesis; let ko = null;
const find = () => { ko = sy.getVoices().find(v => /^ko/i.test(v.lang)) || null; };
if (sy) { find(); if (sy.addEventListener) sy.addEventListener('voiceschanged', find); }
/* low = 다른 말을 하는 중이면 하지 않아요. 말했으면 true */
export function speak(text, { low = false, rate = 1.15 } = {}) {
  if (!sy || !S || !S.set.voice || !S.set.sfx || document.hidden) return false;
  if (low && (sy.speaking || sy.pending)) return false;
  try { sy.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; if (ko) u.voice = ko; u.rate = rate; u.pitch = 1.15; u.volume = Math.min(1, S.set.sfx / 100 + .2); sy.speak(u); } catch (e) { return false; }
  return true;
}
export function hush() { if (sy) try { sy.cancel(); } catch (e) { /* 무시 */ } }
const ONE = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'], TEN = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
export const numKo = n => n > 0 && n < 100 ? TEN[n / 10 | 0] + ONE[n % 10] : String(n);
/* 횟수 세기: 앞 숫자를 아직 읽는 중이면 건너뛰고, 5의 배수는 꼭 읽어요 */
export const countVoice = n => speak(numKo(n), { low: n % 5 !== 0, rate: 1.4 });
