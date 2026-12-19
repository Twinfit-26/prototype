/* 심박수 흉내(목업): 안내판 막대의 값으로 달리는 속도가 달라져요. 실제 앱에서는 워치 값이 들어올 자리예요.
   최대 심박 = 220 - 나이. 심박이 높을수록 빨라져요(0.8~1.2배) */
import { S } from './state.js';
export const hrMax = () => 220 - ((S && S.age) || 27);
export function hrInfo(bpm) {
  const p = bpm / hrMax(), k = p >= .7 ? 2 : p >= .5 ? 1 : 0;
  return { k, name: ['몸 푸는 중', '적당해요', '힘차게'][k], mul: Math.max(.8, Math.min(1.2, .3 + p)) };
}
