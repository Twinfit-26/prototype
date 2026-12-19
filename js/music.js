/* 어느 화면에서 무슨 곡이 나오는지 정해요. 화면 파일마다 적지 않고 여기 한 곳에서만 골라요 (곡 이름은 sounds.js › BGM)
   홈 방의 순서: 꾸미기 중 → 밤 → 비 · 눈 → 바다 별장 · 민트 헬스장 → 기본 홈 */
import { S, MOCK } from './state.js';
import { cur_ } from './ui.js';
import { eng } from './three/core.js';
import { isNight } from './scenes.js';
import { setSong, setEnergy } from './audio.js';

const SCREEN = {
  title: 'title', signup: 'title', tutorial: 'tutorial', hub: 'plaza', story: 'map', challenge: 'challenge', mini: 'mini', multi: 'lobby', lobby: 'lobby', rank: 'ranking', result: 'result',
  body: 'record', workout: 'record', day: 'record', journal: 'record', gacha: 'shop', interior: 'shop', chars: 'shop',
};
const room = theme => isNight() ? 'home_night' : MOCK.weather === 'rain' ? 'home_rain' : MOCK.weather === 'snow' ? 'home_snow' : theme === 'sea' ? 'home_sea' : theme === 'mint' ? 'home_gym' : 'home';
/* 운동 중: 지금 보이는 3D 장면을 보고 골라요 */
function play() {
  const c = eng.cur; if (!c) return null; if (document.querySelector('#ov .warm')) return 'warmup';
  if (c.st) return { tutorial: 'tutorial', race: 'challenge', duel: 'duel' }[c.st.mode] || (c.themeId === 'beach' ? 'beach' : 'forest');
  const L = c.o && c.o.layout; return L === 'boss' ? (c.o.theme === 'beach' ? 'boss_beach' : 'boss') : L === 'coop' ? 'boss_beach' : L === 'duel' ? 'duel' : c.o && c.o.theme === 'dusk' ? 'challenge' : 'mini';
}
export function pickSong() {
  const id = cur_.id; if (!id) return null; if (id === 'play') return play(); if (id === 'challenge' && document.querySelector('#sheet.on .rk-h')) return 'ranking'; if (SCREEN[id]) return SCREEN[id];
  const R = eng.cur; if (id === 'home' && R && R.edit) return 'decorate'; return room((id === 'home' || id === 'visit') && R && R.o ? R.o.theme : S && S.room.theme);
}
setInterval(() => { const n = pickSong(); if (n) setSong(n); if (cur_.id !== 'play') setEnergy(1); }, 300);
