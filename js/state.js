/* 상태 저장과 규칙(보상·입장·뽑기·퀘스트). 실제 앱에서는 서버 함수가 할 계산을 목업에서는 여기서 흉내 내요 */
import { ANIMAL, BANNERS, BASE_ANIMALS, DAILY, GUIDE, ATTEND, FRIENDS, REQUESTS, MOVES, MOVE, RARITY, SKINS, SKIN, STAGES, STAGE, STAR_REWARD, STORY_FREE, TICKET_PRICE, AD_STORY_MAX, AD_CLOUD_MAX, CHALLENGES, PLANS, LEVELS, FOOD, TITLES, CAL_COLORS, TONE_LINES } from './data.js';
import { ON } from './features.js';

const KEY = 'twinfit.proto.v1' + ((location.pathname.match(/^\/prototype\/([\w-]+)\//) || [])[1] || '').replace(/^(.)/, '.$1');   // …/dev/ · …/dev2/ 같은 미리보기 주소는 저장값을 따로 써요(공개 주소의 저장값과 섞이지 않게)
export const pad = n => String(n).padStart(2, '0');
export const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d, n) => { const q = new Date(d); q.setDate(q.getDate() + n); return q; };
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const dayLabel = k => { const d = fromKey(k); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
export const weekRange = () => { const t = new Date(), m = addDays(t, -((t.getDay() + 6) % 7)), s = addDays(m, 6); return `${m.getMonth() + 1}/${m.getDate()} ~ ${s.getMonth() + 1}/${s.getDate()}`; };

const daily0 = () => ({ date: dkey(), story: 0, tickets: 0, adStory: 0, adCloud: 0, done: {}, got: {} });
/* 기본 소품: 달력(기록) · 협탁 전화기(친구). 처음부터 정해진 자리에 놓여 있고, 꾸미기에서 옮기거나 보관할 수 있어요 */
const BASIC = () => [{ id: 'phone', x: .12, z: -2.98, r: 0 }, { id: 'calendar', x: 1.5, z: -3.4, r: 0 }];
const base = () => ({
  v: 1, account: true, name: '냥냥러너', age: 27, height: 170, level: 'mid', protect: false, code: 'TF-7K2Q',
  lv: 1, exp: 0, weekExp: 0, coin: 100, cloud: 0, saver: 1,
  animal: 'cat', skin: { cat: 'basic' }, animals: ['cat'], skins: [], bond: 50, full: 60,
  stars: {}, best: {}, moves: [], boxes: {},
  challenge: { race: null, limit: null, raceStep: 0, limitStep: 0 },
  weights: [], goal: null, startW: null, journals: {}, logs: [], share: { weight: false, workout: true, journal: false },
  plan: 3, planNext: null, streak: 0,
  room: { v: 2, theme: 'wood', items: BASIC() }, owned: { phone: 1, calendar: 1 }, themes: ['wood'], foods: { kibble: 2 },
  dex: {}, guest: null, friends: [], requests: [], sent: [], blocked: [], invites: [],
  miles: {}, pulls: [], closed: {}, title: 'seed', titles: ['seed'],
  guideDone: {}, guideGot: {}, attend: { n: 0, last: null }, attendDays: [], calColor: {}, voice: {}, daily: daily0(), pending: [], tutorial: false, ghost: null, warmed: false,
  set: { bgm: 60, sfx: 70, amb: 50, voice: true, warm: true, ghost: true, alarm: true, time: '19:00', comeback: true }, inquiries: [],
});

/* 체험 계정: 명세 화면 틀에 적힌 값(Lv.7 · 코인 640 · 구름 30 · 별 5개 · 동작 18개 …)에 맞춘 상태 */
/* 인바디 결과지의 나머지 항목을 체중 · 체지방률 · 골격근량에서 어림해요 (체험 계정 · 결과지 사진 예시용). seg = [왼팔, 오른팔, 몸통, 왼다리, 오른다리] 0 표준이하 · 1 표준 · 2 표준이상 */
export function inbodyFill(kg, fat, mus, h = 170) {
  const fk = +(kg * fat / 100).toFixed(1), lean = kg - fk, std = 22 * (h / 100) ** 2, m = mus / (std * .445), ev = v => v < .9 ? 0 : v > 1.1 ? 2 : 1;
  return { fatKg: fk, water: +(lean * .732).toFixed(1), protein: +(lean * .197).toFixed(1), mineral: +(lean * .069).toFixed(2), bmi: +(kg / (h / 100) ** 2).toFixed(1), score: Math.round(Math.max(40, Math.min(99, 80 - Math.abs(fat - 15) * 1.1 + (m - 1) * 40))), bmr: Math.round(370 + 21.6 * lean), visc: Math.max(1, Math.round((fat - 8) / 2.2)), whr: +(.78 + Math.max(0, fat - 10) * .005).toFixed(2), seg: [ev(m * .93), ev(m * .95), ev(m), ev(m * 1.06), ev(m * 1.05)] };
}
const DEMO_OWNED = { phone: 1, calendar: 1, rug: 1, sofa: 1, bed: 1, desk: 1, treadmill: 1, plant: 2, lamp: 1, kettle: 1, cushion: 1, gymball: 1 };
const demoRoom = () => [{ id: 'rug', x: .1, z: .9, r: 0 }, { id: 'sofa', x: -1.4, z: -2.78, r: 0 }, ...BASIC(), { id: 'plant', x: .95, z: -2.98, r: 0 }, { id: 'lamp', x: -2.5, z: -2.95, r: 0 },
  { id: 'bed', x: -4.4, z: -2.3, r: 0 }, { id: 'desk', x: -4.5, z: .7, r: Math.PI / 2 }, { id: 'treadmill', x: 4.2, z: -2.2, r: -Math.PI / 2 }, { id: 'kettle', x: 3.7, z: -.3, r: .4 }];
/* 방이 넓어지기 전에 저장한 방을 새 방에 맞춰요 */
/* 예전 저장값(체험 계정)에는 인바디 항목이 없어서, 한 번만 예시 값을 채워 넣어요 */
function fixBody() { if (S.ibv) return; S.ibv = 1; if (S.weights.length >= 10 && !S.weights.some(w => w.ib)) for (const i of [-1, -11, -21]) { const w = S.weights.at(i); if (w && w.fat != null && w.mus != null) w.ib = inbodyFill(w.kg, w.fat, w.mus, S.height); } }
/* 출석한 날 목록(달력 테두리용). 예전 저장값에는 없어서 한 번만 채워요 */
const demoAttend = t => { const a = []; for (let i = 24; i >= 1; i--) if (i <= 4 || i % 3 === 0 || i % 7 === 1) a.push(dkey(addDays(t, -i))); return a; };
/* 뼈대 모델로 바꾼 동물(늑대 · 강아지 · 거북이)은 체험 계정에서 바로 고를 수 있게 해요. 예전 저장값(체험 계정)에는 한 번만 넣어요 */
function fixToys() { if (S.tyv) return; S.tyv = 1; if (S.logs.length > 20) for (const id of ['wolf', 'dog', 'turtle']) if (!S.animals.includes(id)) S.animals.push(id); }
function fixAttend() { if (S.atv) return; S.atv = 1; if (!S.attendDays.length && S.attend.n > 0 && S.attend.last) S.attendDays = S.logs.length > 20 ? demoAttend(new Date()).filter(d => d <= S.attend.last) : Array.from({ length: Math.min(S.attend.n, 30) }, (_, i) => dkey(addDays(fromKey(S.attend.last), -i))).reverse(); }
/* 캐릭터 말투: 말투에 맞는 대사로 바꾸고 말끝을 붙여요. 문장 끝의 느낌표·물음표 앞에 말끝이 들어가요 */
export const voiceOf = id => ({ tone: 'basic', tail: '', ...(S.voice[id] || {}) });
export const withTail = (t, tail) => tail ? t.replace(/[!?~…\.\s]*$/, m => tail + m) : t;   // 말끝은 문장 맨 끝(느낌표·물음표 앞)에만 붙여요
export function sayAs(text, id = S.animal, v = voiceOf(id)) { const i = { polite: 0, brave: 1, cute: 2 }[v.tone]; return withTail(i == null ? text : (TONE_LINES[text] || [])[i] || text, v.tail); }
/* 친구 방: 친구마다 정해진 테마와 물건 (친구 방 구경 · 친구가 만든 대기방에서 써요) */
export function friendRoom(f) {
  const n = f.id.charCodeAt(1) + f.lv, all = ['sofa', 'desk', 'cattower', 'bed', 'shelf', 'rack', 'bag', 'treadmill'], pr = ['plant', 'gymball', 'cactus', 'campfire', 'lamp', 'flower', 'trophy'];
  return { theme: f.theme, items: [{ id: 'rug', x: 0, z: 1, r: 0 }, { id: all[n % 8], x: -1.5, z: -2.3, r: 0 }, { id: all[(n + 3) % 8], x: 1.2, z: -2.3, r: 0 }, { id: all[(n + 5) % 8], x: -4.1, z: -2.1, r: 0 }, { id: all[(n + 6) % 8], x: 4.3, z: -1.4, r: -.5 }, { id: pr[n % 7], x: -2.9, z: -.6, r: 0 }, { id: pr[(n + 2) % 7], x: 2.6, z: .6, r: 0 }, { id: pr[(n + 4) % 7], x: -.3, z: -2.9, r: 0 }] };
}
export const calColor = k => (ON.calColor && S.calColor[k]) || CAL_COLORS[k];
export const ghostOn = () => ON.ghost && S.set.ghost;
function fixRoom() {
  const r = S.room; if (r.v === 2) return; const old = r.items.length === 6 && r.items[1] && r.items[1].id === 'sofa' && r.items[1].x === -1.05;
  if (old) { r.items = demoRoom(); for (const k in DEMO_OWNED) S.owned[k] = Math.max(S.owned[k] || 0, DEMO_OWNED[k]); }
  else { for (const d of r.items) { d.x = +(d.x * 1.9).toFixed(2); d.z = +(d.z * 1.15 - .5).toFixed(2); } for (const d of BASIC()) if (!S.owned[d.id]) { S.owned[d.id] = 1; r.items.push(d); } }
  r.v = 2;
}
export function demoState() {
  const s = base(), t = new Date();
  Object.assign(s, { lv: 7, exp: 420, weekExp: 2130, coin: 640, cloud: 30, saver: 2, bond: 72, full: 40, streak: 6, tutorial: true, title: 'nyang', titles: ['seed', 'runner', 'nyang'] });
  s.animals = ['cat', 'wolf', 'rabbit', 'lion', 'fox', 'bear', 'dog', 'turtle', 'hamster', 'pig', 'frog', 'duck', 'penguin']; s.tyv = 1; s.skins = ['cat:mint', 'wolf:silver'];
  s.stars = { '1-1': 3, '1-2': 2 }; s.best = { '1-1': 9600, '1-2': 7200 };
  s.moves = MOVES.slice(0, 18).map(m => m.id);
  s.challenge = { race: 58.4, limit: 61, raceStep: 3, limitStep: 4 };
  for (let i = 84; i >= 0; i -= 3) { const w = 73.6 - (84 - i) * .0625 + Math.sin(i * 1.3) * .35; s.weights.push({ d: dkey(addDays(t, -i)), kg: +w.toFixed(1), fat: +(27.6 - (84 - i) * .042 + Math.sin(i) * .2).toFixed(1), mus: +(27.0 + (84 - i) * .012).toFixed(1) }); }
  s.weights.at(-1).d = dkey(addDays(t, -1)); s.weights.at(-1).kg = 68.4; s.weights.at(-1).fat = 24.1; s.weights.at(-1).mus = 28.0; s.startW = 73.6; s.goal = 62; for (const i of [-1, -11, -21]) { const w = s.weights.at(i); w.ib = inbodyFill(w.kg, w.fat, w.mus, s.height); }
  const kinds = [['story', '스토리 1-1'], ['mini', '미니게임 스쿼트'], ['limit', '한계 돌파 스쿼트'], ['race', '레이싱 숲길'], ['story', '스토리 1-2'], ['duel', '대결 (승)']];
  for (let i = 45; i >= 1; i--) { const d = addDays(t, -i), w = d.getDay(); if (i > 6 && (w === 0 || w === 4 || i % 11 === 0)) continue; const k = kinds[i % 6]; s.logs.push({ d: dkey(d), kind: k[0], name: k[1], min: 12 + (i * 7) % 27, reps: 24 + (i * 13) % 40, star: k[0] === 'story' ? 1 + i % 3 : 0 }); }
  s.logs.push({ d: dkey(t), kind: 'mini', name: '미니게임 스쿼트', min: 5, reps: 42, star: 0 });
  s.journals = { [dkey(addDays(t, -1))]: '니업을 처음 해 봤다. 생각보다 숨이 찼지만 끝나고 나니 개운했다.', [dkey(addDays(t, -2))]: '비가 와서 집에서 미니게임만 했다. 그래도 연속 기록은 지켰다!', [dkey(addDays(t, -3))]: '1-2에서 별 2개. 펀치 타이밍이 어렵다.' };
  s.room.items = demoRoom();
  s.owned = { ...DEMO_OWNED }; s.foods = { kibble: 3, snack: 2 };
  s.dex = { fox: 2, penguin: 1, duck: 1 }; s.friends = FRIENDS.map(f => ({ ...f })); s.requests = REQUESTS.map(f => ({ ...f }));
  s.invites = [{ id: 'i1', kind: 'duel', from: 'f1' }, { id: 'i2', kind: 'coop', from: 'f3' }];
  s.miles = { 'lim-char': 940, 'lim-skin': 120, 'nor-char': 260, 'nor-skin': 40 };
  s.pulls = [{ d: dkey(addDays(t, -1)), b: 'lim-char', name: '늑대', rarity: 'epic', dup: true }, { d: dkey(addDays(t, -2)), b: 'nor-char', name: '펭귄', rarity: 'rare', dup: false }, { d: dkey(addDays(t, -4)), b: 'nor-skin', name: '헬냥이 민트 젤리', rarity: 'rare', dup: false }];
  s.guideDone = { 'g-story': 1, 'g-feed': 1, 'g-deco': 1, 'g-mini': 1, 'g-goal': 1 }; s.guideGot = { 'g-story': 1, 'g-feed': 1, 'g-deco': 1 };
  s.attend = { n: 4, last: dkey(addDays(t, -1)) }; s.attendDays = demoAttend(t); s.atv = 1; s.daily.story = 1; s.daily.done = { 'd-ex': 1 };
  return s;
}

export let S = null;
/* 준비 운동은 앱을 끈 뒤 4시간이 지나야 다시 나와요 (날짜가 바뀌는 것과는 상관없어요).
   켜져 있는 동안 시각을 계속 남겨 두고, 다시 왔을 때 비어 있던 시간을 재요. 저장값과 따로 둬서 다른 탭의 기록을 덮지 않아요 */
const SEEN = KEY + '.seen'; export const REST_MS = 4 * 3600e3;
export function touch(now = Date.now()) {
  if (!S) return; let t = 0; try { t = +localStorage.getItem(SEEN) || 0; } catch (e) { /* 무시 */ }
  if (S.warmed && t && now - t >= REST_MS) { S.warmed = false; save(); }
  try { localStorage.setItem(SEEN, String(now)); } catch (e) { /* 무시 */ }
}
/* 목업 확인용: 앱을 끈 지 4시간이 지난 것처럼 */
export function skipRest() { if (!S) return; S.warmed = false; save(); }
/* 목업 전용 스위치 (저장하지 않아요): 오프라인 · 카메라 인식 실패 · 날씨 · 심박수(null = 끔) */
export const MOCK = { offline: false, camFail: false, weather: 'clear', night: null, quick: false, hr: null };
const subs = new Set();
export const onState = f => { subs.add(f); return () => subs.delete(f); };
export function save() { try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간이 없으면 이번 방문 동안만 유지해요 */ } subs.forEach(f => f()); }
export function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1) { S = { ...base(), ...j }; S.set = { ...base().set, ...j.set }; fixRoom(); fixBody(); fixAttend(); fixToys(); roll(); return true; } } catch (e) { /* 깨진 저장값은 버려요 */ } return false; }
export function startDemo() { S = demoState(); save(); }
export function startNew(info) { S = { ...base(), ...info }; S.set = { ...base().set, ...info.set }; S.startW = info.weights[0].kg; save(); }
export function wipe() { S = null; try { localStorage.removeItem(KEY); localStorage.removeItem(SEEN); } catch (e) { /* 무시 */ } }
/* 날짜가 바뀌면 하루 값(입장 횟수 · 일일 퀘스트 · 광고)을 새로 시작해요 */
export function roll() { if (S && S.daily.date !== dkey()) { S.daily = daily0(); S.full = Math.max(5, S.full - 12); } }

/* ---------- 경험치 · 재화 ---------- */
export const needExp = lv => 250 + lv * 50;
export function addExp(n) { S.exp += n; S.weekExp += n; let up = 0; while (S.exp >= needExp(S.lv)) { S.exp -= needExp(S.lv); S.lv++; up++; S.coin += 50; } return up; }
export function pay(kind, n) { if (S[kind] < n) return false; S[kind] -= n; return true; }
export const curAnimal = () => ANIMAL[S.animal];
export const curSkin = () => S.skin[S.animal] || 'basic';
/* 희귀도 보너스: 동물과 스킨 중 높은 쪽 하나만 (명세 미결 4의 가정) */
export function bonusPct() { const sk = SKIN[`${S.animal}:${curSkin()}`]; return Math.max(RARITY[curAnimal().rarity].bonus, sk ? RARITY[sk.rarity].bonus : 0); }
/* 체형: 감량 목표면 목표에 가까워질수록 날씬 (RC-06 · HM-08) */
export function bodyShape() { if (!S.goal || !S.weights.length) return 0; const w = S.weights.at(-1).kg, st = S.startW || w; if (S.goal >= st) return -.35; const p = Math.max(0, Math.min(1, (st - w) / (st - S.goal))); return .75 - p * 1.25; }
export const bodyName = () => { const b = bodyShape(); return b > .45 ? '말랑' : b > .05 ? '든든' : b > -.3 ? '탄탄' : '날렵'; };
export const friendOf = id => S.friends.find(f => f.id === id);
export const totalStars = ch => STAGES.filter(s => !ch || s.ch === ch).reduce((a, s) => a + (S.stars[s.id] || 0), 0);

/* ---------- 스토리 ---------- */
export const stageOpen = id => { const k = STAGE[id].k; return k === 0 || (S.stars[STAGES[k - 1].id] || 0) > 0; };
export const nowStage = () => STAGES.find(s => !S.stars[s.id]) || STAGES.at(-1);
export const entriesLeft = () => STORY_FREE + S.daily.tickets + S.daily.adStory - S.daily.story;
export function useEntry() { if (entriesLeft() <= 0) return false; S.daily.story++; save(); return true; }
export function buyTicket() { if (!pay('coin', TICKET_PRICE)) return false; S.daily.tickets++; save(); return true; }
export function adTicket() { if (S.daily.adStory >= AD_STORY_MAX) return false; S.daily.adStory++; save(); return true; }
export function adCloud() { if (S.daily.adCloud >= AD_CLOUD_MAX) return false; S.daily.adCloud++; S.cloud += 2; save(); return true; }

export function markDaily(id) { if (!S.daily.done[id]) S.daily.done[id] = 1; }
export function markGuide(id) { if (!S.guideDone[id]) S.guideDone[id] = 1; }
export function log(kind, name, sec, reps, star = 0, extra = {}) { S.logs.push({ d: dkey(), kind, name, min: Math.max(1, Math.round(sec / 60)), reps, star, ...extra }); }
function streakUp() { if (S.daily.streaked) return 0; S.daily.streaked = 1; S.streak++; return 1; }
function settle(r) { // 보상 지급 (연결돼 있을 때)
  if (r.coin) S.coin += r.coin; r.lvUp = r.exp ? addExp(r.exp) : 0; if (r.bond) S.bond = Math.min(100, S.bond + r.bond);
}
/* 운동 결과 저장 · 보상 (UC-EX-06). 인터넷이 끊겼으면 보관했다가 연결되면 정산해요 */
export function finish(res) {
  const b = bonusPct(), r = { coin: 0, exp: 0, bond: 0, streak: 0, opened: [], steps: 0, bonus: b, best: false, offline: MOCK.offline, ...res };
  const up = n => Math.round(n * (1 + b / 100));
  if (res.mode === 'story') {
    const st = STAGE[res.stage], prev = S.stars[st.id] || 0;
    if (res.star > 0) {
      r.coin = up(Math.max(0, STAR_REWARD[res.star] - STAR_REWARD[prev])); r.first = prev === 0;
      r.best = res.score > (S.best[st.id] || 0); if (r.best) S.best[st.id] = res.score;
      if (res.star > prev) S.stars[st.id] = res.star;
      if (r.first) { r.opened = st.open.filter(m => !S.moves.includes(m)); S.moves.push(...r.opened); }
      r.exp = up(60 + res.reps * (st.boss ? 3 : 1) + res.star * 10); r.bond = 3; markGuide('g-story');   // 달리기는 한 판이 10분이라 동작 하나에 1씩만 줘요 (한 판에 레벨이 여러 번 오르지 않게)
      if (st.id === '1-10' && r.first) r.title = giveTitle('boss'); else if (totalStars() >= 5) r.title = giveTitle('nyang');
    }
    else if (res.early && res.reps > 0) { r.exp = up(res.reps * (st.boss ? 2 : 1)); r.bond = 1; }   // 도중에 끝내면 별·코인은 없고, 한 만큼 경험치만
    log('story', `스토리 ${st.id}`, res.sec, res.reps, res.star);
  } else if (res.mode === 'race' || res.mode === 'limit') {
    const C = CHALLENGES[res.mode], race = res.mode === 'race', prev = S.challenge[res.mode], v = res.value;
    if (!res.fail) {
      r.best = prev == null || (race ? v < prev : v > prev); if (r.best) S.challenge[res.mode] = v;
      const step = C.steps.filter(x => race ? v <= x : v >= x).length, k = res.mode + 'Step';
      r.step = step; if (step > S.challenge[k]) { for (let i = S.challenge[k]; i < step; i++) r.coin += C.reward[i]; r.coin = up(r.coin); r.steps = step - S.challenge[k]; S.challenge[k] = step; }
      r.exp = up(40 + res.reps * 3); r.bond = 2;
      if (!race && v >= 60) r.title = giveTitle('sixty');
    }
    else if (res.early && res.reps > 0) { r.exp = up(res.reps * 2); r.bond = 1; }
    log(res.mode, race ? '레이싱 숲길' : `한계 돌파 ${MOVE[C.move].name}`, res.sec, res.reps);
  } else if (res.mode === 'mini') { r.exp = up(20 + res.reps * 3); r.bond = 1; markGuide('g-mini'); log('mini', `미니게임 ${MOVE[res.move].name}`, res.sec, res.reps); }
  else if (res.mode === 'duel') { r.exp = res.win ? up(120) : 0; r.bond = 2; log('duel', `대결 (${res.win ? '승' : res.draw ? '무' : '패'})`, res.sec, res.reps); }
  else if (res.mode === 'coop') { r.exp = res.win ? up(150) : 0; r.bond = 2; log('coop', `협동 보스 (${res.win ? '클리어' : '실패'})`, res.sec, res.reps); }
  if (res.mode !== 'story' || res.star > 0) { r.streak = streakUp(); if (S.streak >= 5) giveTitle('runner'); }
  markDaily('d-ex');
  if (MOCK.offline) { S.pending.push({ coin: r.coin, exp: r.exp, bond: r.bond }); r.lvUp = 0; } else settle(r);
  save(); return r;
}
export function settlePending() { const n = S.pending.length; if (!n) return null; const sum = { coin: 0, exp: 0, bond: 0 }; S.pending.forEach(p => { sum.coin += p.coin; sum.exp += p.exp; sum.bond += p.bond; }); S.pending = []; settle(sum); save(); return { n, lv: sum.lvUp, ...sum }; }
export function giveTitle(id) { if (S.titles.includes(id)) return null; S.titles.push(id); return TITLES.find(t => t.id === id).name; }

/* ---------- 퀘스트 · 출석 ---------- */
export const questState = (q, guide) => { const done = guide ? S.guideDone[q.id] : S.daily.done[q.id], got = guide ? S.guideGot[q.id] : S.daily.got[q.id]; return got ? 'got' : done ? 'ready' : 'todo'; };
export function claimQuest(q, guide) { if (questState(q, guide) !== 'ready') return null; (guide ? S.guideGot : S.daily.got)[q.id] = 1; S.coin += q.coin; const lv = addExp(q.exp); save(); return { coin: q.coin, exp: q.exp, lv }; }
export const attendedToday = () => S.attend.last === dkey();
export function attend() { if (attendedToday()) return null; const i = S.attend.n % 7, r = ATTEND[i]; S.attend.n++; S.attend.last = dkey(); if (!S.attendDays.includes(dkey())) S.attendDays.push(dkey()); if (r.coin) S.coin += r.coin; if (r.cloud) S.cloud += r.cloud; if (r.saver) S.saver = Math.min(3, S.saver + r.saver); if (r.food) S.foods[r.food] = (S.foods[r.food] || 0) + 1; save(); return r; }
export const rewardText = r => [r.coin && `코인 ${r.coin}`, r.cloud && `구름담요 ${r.cloud}`, r.food && `${FOOD[r.food].name} 1개`, r.saver && '보호권 1개', r.exp && `경험치 ${r.exp}`].filter(Boolean).join(' · ');
export function readyRewards() { const a = []; if (!attendedToday()) a.push({ t: 'attend', name: '출석 도장' }); DAILY.forEach(q => questState(q) === 'ready' && a.push({ t: 'daily', q, name: q.name })); GUIDE.forEach(q => questState(q, true) === 'ready' && a.push({ t: 'guide', q, name: q.name })); return a; }
export function claimAll() { const sum = { coin: 0, cloud: 0, exp: 0, lv: 0, n: 0 }; readyRewards().forEach(r => { const g = r.t === 'attend' ? attend() : claimQuest(r.q, r.t === 'guide'); if (g) { sum.n++; sum.coin += g.coin || 0; sum.cloud += g.cloud || 0; sum.exp += g.exp || 0; sum.lv += g.lv || 0; } }); return sum; }

/* ---------- 뽑기 · 마일리지 (한 번에 처리) ---------- */
function roll100(list) { const ks = Object.keys(RARITY).filter(k => list.some(x => x.rarity === k)), tot = ks.reduce((a, k) => a + RARITY[k].rate, 0); let r = Math.random() * tot; for (const k of ks) { r -= RARITY[k].rate; if (r <= 0) return list.filter(x => x.rarity === k); } return list; }
const has = (kind, id) => kind === 'char' ? S.animals.includes(id) : S.skins.includes(id);
const give = (kind, id) => { (kind === 'char' ? S.animals : S.skins).push(id); if (S.animals.length >= 20) giveTitle('collector'); };
export const pullName = (kind, id) => kind === 'char' ? ANIMAL[id].name : SKIN[id].full;
export function gachaPool(b) { const l = b.kind === 'char' ? BASE_ANIMALS.filter(a => !a.first).map(a => ({ id: a.id, rarity: a.rarity })) : SKINS.map(s => ({ id: s.key, rarity: s.rarity })); return b.limited ? l.filter(x => x.id !== b.target) : l.filter(x => !BANNERS.some(q => q.limited && q.target === x.id)); }
export const LIMIT_RATE = 1.5;
function pullOne(b, bid, safe) { // safe = 레어 이상에서만 뽑아요 (10회 보장)
  let id, hit = false;
  if (b.limited && !S.closed[bid] && Math.random() * 100 < LIMIT_RATE) { id = b.target; hit = true; } else { let pool = gachaPool(b); if (safe) pool = pool.filter(x => x.rarity !== 'normal'); const g = roll100(pool); id = g[Math.floor(Math.random() * g.length)].id; }
  const rarity = b.kind === 'char' ? ANIMAL[id].rarity : SKIN[id].rarity, dup = has(b.kind, id), out = { id, kind: b.kind, rarity, dup, mile: 0, ceiling: null, target: hit };
  if (dup) { out.mile = RARITY[rarity].mile; if (!S.closed[bid]) S.miles[bid] = Math.min(1000, (S.miles[bid] || 0) + out.mile); } else give(b.kind, id);
  S.pulls.unshift({ d: dkey(), b: bid, name: pullName(b.kind, id), rarity, dup }); if (S.pulls.length > 60) S.pulls.pop();
  if (hit) { S.closed[bid] = 1; S.miles[bid] = 0; }
  else if (b.limited && !S.closed[bid] && S.miles[bid] >= 1000) { if (!has(b.kind, b.target)) give(b.kind, b.target); out.ceiling = b.target; S.closed[bid] = 1; S.miles[bid] = 0; S.pulls.unshift({ d: dkey(), b: bid, name: pullName(b.kind, b.target) + ' (천장)', rarity: 'legend', dup: false }); }
  return out;
}
/* n = 1 또는 10. 한정 뽑기는 구름담요, 일반 뽑기는 코인만 써요. 10회는 값이 10배이고 레어 이상이 적어도 1개 나와요 */
export function pull(bid, n = 1) {
  const b = BANNERS.find(x => x.id === bid); if (S.closed[bid]) return { err: 'closed' };
  if (!pay(b.cur, b.price * n)) return { err: 'money' };
  const list = []; for (let i = 0; i < n; i++) list.push(pullOne(b, bid, n >= 10 && i === n - 1 && list.every(r => r.rarity === 'normal')));
  markGuide('g-gacha'); save(); return { list };
}

/* ---------- 돌봄 · 방 ---------- */
export function feed(id) { if (!S.foods[id]) return false; S.foods[id]--; S.full = Math.min(100, S.full + FOOD[id].fill); markGuide('g-feed'); save(); return true; }
export const placedCount = id => S.room.items.filter(i => i.id === id).length;
export const spare = id => (S.owned[id] || 0) - placedCount(id);

/* ---------- 기록 ---------- */
export function addWeight(d, kg, fat, mus, ib) { const i = S.weights.findIndex(w => w.d === d), e = { d, kg, fat: fat ?? null, mus: mus ?? null }; if (ib) e.ib = ib; if (i >= 0) S.weights[i] = { ...S.weights[i], ...e, fat: fat ?? S.weights[i].fat, mus: mus ?? S.weights[i].mus }; else S.weights.push(e); S.weights.sort((a, b) => a.d < b.d ? -1 : 1); if (S.startW == null) S.startW = kg; markDaily('d-body'); save(); }
export const okWeight = v => Number.isFinite(v) && v >= 20 && v <= 300;
export const planDays = () => PLANS.find(p => p.n === S.plan).days;
export const diffK = () => (LEVELS.find(l => l.id === S.level) || LEVELS[1]).k * (S.age >= 60 ? .85 : 1);
export const maxMiles = 1000;
