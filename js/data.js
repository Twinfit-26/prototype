/* 콘텐츠 데이터. 값은 요구사항 명세서(2026-12-18) 기준이고, 명세에 없는 이름·가격·수치는 목업용 예시예요 */

/* ---------- 희귀도 ---------- */
export const RARITY = {
  normal: { name: '노멀', color: '#7F9A8C', hex: 0x9fc6b0, mile: 10, bonus: 0, rate: 60 },
  rare: { name: '레어', color: '#3F86D8', hex: 0x78b7ff, mile: 20, bonus: 0, rate: 28 },
  epic: { name: '에픽', color: '#8B5AD6', hex: 0xb58bff, mile: 50, bonus: 5, rate: 10 },
  legend: { name: '전설', color: '#E08A00', hex: 0xffc64d, mile: 100, bonus: 10, rate: 2 },
};

/* ---------- 동물 (기본 40종 + 한정 3종). c 몸 · b 배 · d 무늬 · ear/snout/tail/horn/mane 모양 ---------- */
const A = (id, name, rarity, o) => ({ id, name, rarity, ...o });
export const ANIMALS = [
  A('cat', '헬냥이', 'normal', { c: 0xe8833a, b: 0xfff1de, first: true, line: '오늘도 달려 볼까?', skins: [{ id: 'silver', name: '은빛 털', rarity: 'epic' }, { id: 'mint', name: '민트 젤리', rarity: 'rare' }, { id: 'sakura', name: '벚꽃 털', rarity: 'rare' }, { id: 'night', name: '별밤 털', rarity: 'legend' }] }),
  A('fox', '여우', 'normal', { c: 0xee7b30, b: 0xfff3e2, d: 0xe0681f, face: 0xfff3e2, ear: 'fox', earTip: 0x5a3325, limb: 0x5f3a2a, paw: 0x4a2c20, tail: 'bushy', skins: [{ id: 'snow', name: '눈여우', tint: 0xcfdcff, rarity: 'rare' }] }),
  A('rabbit', '토끼', 'rare', { c: 0xf6eee6, b: 0xffffff, ear: 'long', tail: 'puff', band: 0x35b58a, teeth: true, skins: [{ id: 'choco', name: '초코 털', tint: 0xc69b78, rarity: 'rare' }] }),
  A('wolf', '늑대', 'epic', { c: 0x6f7f96, b: 0xf0f3f8, d: 0x5b6a80, face: 0xf0f3f8, ear: 'fox', snout: 'long', tail: 'bushy', band: 0x2c4a8a, skins: [{ id: 'silver', name: '은빛 털', tint: 0xdfe8ff, rarity: 'epic' }] }),
  A('lion', '사자', 'legend', { c: 0xf0b04a, b: 0xfff0d0, d: 0xa9561f, ear: 'round', mane: 'lion', tail: 'thin', tailTip: 0xa9561f, tuftTail: true, band: 0x8a2f2f }),
  A('panda', '판다', 'epic', { c: 0xf7f5f2, b: 0xffffff, ear: 'round', earC: 0x35333a, earIn: 0x4a4750, mask: 0x35333a, limb: 0x35333a, paw: 0x35333a, tail: 'puff', fat: 1.12, buy: 120, band: 0x2f9b62 }),
  A('bear', '곰', 'normal', { c: 0x9a6a43, b: 0xe9cda6, ear: 'round', tail: 'puff', fat: 1.12, muz: 0xe9cda6 }),
  A('dog', '강아지', 'normal', { c: 0xd9924a, b: 0xfff4e4, d: 0xb5713a, face: 0xfff4e4, blaze: 0xfff4e4, ear: 'fox', earTip: 0xb5713a, snout: 'long', tail: 'puff', band: 0x2f78c4 }),
  A('hamster', '햄스터', 'normal', { c: 0xf2c078, b: 0xfff8ec, ear: 'round', tail: 'puff', fat: 1.2, size: .88, teeth: true }),
  A('tiger', '호랑이', 'epic', { c: 0xf39a36, b: 0xfff4e0, d: 0x3b2a26, ear: 'round', stripe: true, whisker: 0xffffff, tail: 'ring', band: 0x2a2a2a }),
  A('koala', '코알라', 'rare', { c: 0x9da9b6, b: 0xf0f3f6, ear: 'big', snout: 'koala', tail: 'puff' }),
  A('penguin', '펭귄', 'rare', { c: 0x33455f, b: 0xffffff, face: 0xffffff, snout: 'beak', paw: 0x33455f, foot: 0xffa63d, fat: 1.08, size: .92 }),
  A('pig', '돼지', 'normal', { c: 0xffb3bf, b: 0xffd9df, ear: 'cat', snout: 'pig', tail: 'curl', fat: 1.16 }),
  A('frog', '개구리', 'normal', { c: 0x68b956, b: 0xf2f7cf, ear: 'frog', snout: 'none', paw: 0x9bd87e }),
  A('mouse', '생쥐', 'normal', { c: 0xb0adb8, b: 0xf2eff5, ear: 'big', tail: 'thin', size: .86, teeth: true, whisker: 0xffffff }),
  A('squirrel', '다람쥐', 'normal', { c: 0xb96f3c, b: 0xfff0dc, d: 0xa35e30, ear: 'cat', tail: 'bushy', size: .9, teeth: true, stripe: false }),
  A('duck', '오리', 'normal', { c: 0xffe26b, b: 0xfff5c4, snout: 'bill', tail: 'feather', mane: 'tuft', foot: 0xffa63d, paw: 0xffe26b, size: .9 }),
  A('cow', '젖소', 'normal', { c: 0xfaf7f2, b: 0xffffff, d: 0x3a3438, spots: true, ear: 'side', horn: 'bull', snout: 'wide', muz: 0xffc9c4, tail: 'thin', tailTip: 0x3a3438 }),
  A('sheep', '양', 'normal', { c: 0xfbf6ee, b: 0xfbf6ee, face: 0xe8cdb4, wool: true, ear: 'side', horn: null, tail: 'puff', limb: 0xe8cdb4, paw: 0x7a6152, band: 0 }),
  A('raccoon', '너구리', 'rare', { c: 0x8f8d92, b: 0xeeeae6, d: 0x4c484f, mask: 0x4c484f, ear: 'cat', tail: 'ring' }),
  A('redpanda', '레서판다', 'epic', { c: 0xc9572b, b: 0x4a2a24, d: 0xeeb07a, face: 0xfff0e0, muz: 0xffffff, ear: 'round', earC: 0xfff0e0, limb: 0x4a2a24, paw: 0x4a2a24, tail: 'ring' }),
  A('elephant', '코끼리', 'rare', { c: 0x8fb0cc, b: 0xd7e6f2, ear: 'elephant', snout: 'trunk', tail: 'thin', fat: 1.12 }),
  A('monkey', '원숭이', 'normal', { c: 0x8a5a3c, b: 0xf3cfa8, face: 0xf3cfa8, ear: 'big', tail: 'thin' }),
  A('deer', '사슴', 'rare', { c: 0xc88952, b: 0xfff0dc, d: 0xfff0dc, spots: true, ear: 'side', horn: 'antler', snout: 'long', tail: 'puff' }),
  A('hedgehog', '고슴도치', 'normal', { c: 0xe9cfae, b: 0xfff3e2, d: 0x7a5b48, spikes: true, ear: 'round', tail: 'none', size: .88 }),
  A('turtle', '거북이', 'normal', { c: 0x7cc08a, b: 0xfff0c8, shell: 0x3f8f68, snout: 'none', tail: 'fat', band: 0x2f78c4 }),
  A('crocodile', '악어', 'rare', { c: 0x4ea562, b: 0xeaf2bd, d: 0x2f7d49, snout: 'wide', muz: 0x5cb670, mane: 'crest', tail: 'fat', teeth: true }),
  A('hippo', '하마', 'normal', { c: 0x9a8fb5, b: 0xddd3ea, ear: 'round', snout: 'wide', muz: 0xb0a5ca, fat: 1.2, tail: 'curl' }),
  A('giraffe', '기린', 'rare', { c: 0xf6cb64, b: 0xfff2cf, d: 0xb9763a, spots: true, ear: 'side', horn: 'giraffe', snout: 'long', tail: 'thin', tailTip: 0xb9763a, size: 1.1 }),
  A('zebra', '얼룩말', 'rare', { c: 0xf6f5f7, b: 0xffffff, d: 0x2f2d35, stripe: true, mane: 'crest', ear: 'cat', snout: 'long', muz: 0x5b5761, tail: 'thin', tailTip: 0x2f2d35 }),
  A('capybara', '카피바라', 'epic', { c: 0xa9794d, b: 0xd9b184, ear: 'round', snout: 'wide', muz: 0x8a5f3b, fat: 1.16, tail: 'none' }),
  A('otter', '수달', 'rare', { c: 0x80583f, b: 0xf0dcc2, face: 0xf0dcc2, ear: 'round', tail: 'fat', whisker: 0xffffff }),
  A('chick', '병아리', 'normal', { c: 0xffdb57, b: 0xfff3b8, snout: 'beak', mane: 'tuft', foot: 0xffa63d, size: .8, fat: 1.12 }),
  A('owl', '부엉이', 'rare', { c: 0x8c6a50, b: 0xf1dfc6, d: 0x6b4e3a, mask: 0xfff3dc, ear: 'cat', snout: 'beak', wings: 0x6b4e3a, tail: 'feather', foot: 0xffa63d }),
  A('seal', '물범', 'rare', { c: 0xdfe6ee, b: 0xffffff, d: 0x98a5b5, spots: true, whisker: 0x98a5b5, tail: 'fat', fat: 1.16, size: .92 }),
  A('polar', '북극곰', 'epic', { c: 0xf3f6fa, b: 0xffffff, ear: 'round', earIn: 0xc7d3e2, fat: 1.14, tail: 'puff', band: 0x3f86d8 }),
  A('goat', '산양', 'normal', { c: 0xe9e1d4, b: 0xffffff, ear: 'side', horn: 'ram', snout: 'long', tail: 'puff' }),
  A('cheetah', '치타', 'legend', { c: 0xf4bd5e, b: 0xfff5e0, d: 0x4a2f22, spots: true, ear: 'round', tail: 'ring', band: 0x22a39a }),
  A('peacock', '공작', 'legend', { c: 0x2a7fb8, b: 0x43c0a6, d: 0x2bb58a, snout: 'beak', mane: 'crest', wings: 0x46d1a5, tail: 'feather', foot: 0xd79a4a }),
  A('dino', '아기 공룡', 'legend', { c: 0x57b7a6, b: 0xfdf0c2, d: 0xff9d5c, mane: 'crest', snout: 'wide', muz: 0x6cc8b7, tail: 'fat', teeth: true }),
  A('unicorn', '유니콘', 'legend', { c: 0xfdf8ff, b: 0xffffff, horn: 'uni', mane: 'uni', ear: 'cat', snout: 'long', muz: 0xffe3ef, nose: 0xe58fb0, tail: 'uni', limited: true, band: 0, line: '무지개 길로 달려요!' }),
  A('griffin', '그리핀', 'legend', { c: 0xd9a64b, b: 0xfff3d6, d: 0xffffff, face: 0xffffff, ear: 'cat', snout: 'hookbeak', wings: 0xf0c980, tail: 'thin', tailTip: 0x8a5a2b, tuftTail: true, limited: true, band: 0 }),
  A('dragon', '꼬마 용', 'legend', { c: 0xa58be0, b: 0xfff3c9, d: 0x7e63c2, horn: 'dragon', mane: 'crest', snout: 'wide', muz: 0xb9a2ea, wings: 0x8d72d1, tail: 'fat', limited: true, band: 0 }),
];
export const ANIMAL = Object.fromEntries(ANIMALS.map(a => [a.id, a]));
export const BASE_ANIMALS = ANIMALS.filter(a => !a.limited);

/* ---------- 동작 50개. arch = 자세(poses.js), s = 센서(cam 카메라 · gyro 자이로) ---------- */
const M = (id, name, arch, s = 'cam', part = '전신') => ({ id, name, arch, s, part });
export const MOVES = [
  M('squat', '스쿼트', 'squat', 'cam', '하체'), M('punch', '펀치', 'punch', 'cam', '상체'), M('jump', '점프', 'jump', 'gyro'), M('lunge', '런지', 'lunge', 'cam', '하체'),
  M('jack', '팔벌려뛰기', 'jack'), M('knee', '니업', 'knee', 'gyro', '하체'), M('jab', '잽', 'punch', 'cam', '상체'), M('hook', '훅', 'hook', 'cam', '상체'),
  M('press', '만세 푸시', 'press', 'cam', '상체'), M('sidestep', '옆으로 걷기', 'sideLunge', 'gyro', '하체'), M('run', '제자리 달리기', 'run', 'gyro'), M('twist', '몸통 비틀기', 'twist', 'cam', '코어'),
  M('raise', '옆으로 팔 들기', 'raise', 'cam', '상체'), M('calf', '까치발 들기', 'calf', 'gyro', '하체'), M('clap', '앞으로 손뼉', 'clap', 'cam', '상체'), M('bend', '옆구리 늘리기', 'bend', 'cam', '코어'),
  M('butt', '뒤꿈치 차기', 'butt', 'gyro', '하체'), M('circle', '팔 돌리기', 'circle', 'cam', '상체'),
  M('burpee', '버피', 'burpee'), M('plank', '플랭크', 'plank', 'cam', '코어'), M('upper', '어퍼컷', 'upper', 'cam', '상체'), M('kick', '앞차기', 'kick', 'cam', '하체'),
  M('sidelunge', '사이드 런지', 'sideLunge', 'cam', '하체'), M('pushup', '푸시업', 'pushup', 'cam', '상체'), M('tuck', '무릎 당겨 점프', 'tuck', 'gyro'), M('climber', '마운틴 클라이머', 'climber', 'cam', '코어'),
  M('hinge', '굿모닝', 'hinge', 'cam', '코어'), M('balance', '비행기 균형', 'balance', 'cam', '코어'), M('sidekick', '옆차기', 'sideKick', 'cam', '하체'), M('skate', '스케이터 점프', 'skate', 'gyro'),
  M('front', '앞으로 팔 들기', 'front', 'cam', '상체'), M('row', '노 젓기', 'row', 'cam', '상체'), M('swim', '자유형 팔', 'swim', 'cam', '상체'), M('situp', '윗몸 일으키기', 'situp', 'cam', '코어'),
  M('bridge', '힙 브리지', 'bridge', 'cam', '코어'), M('superman', '슈퍼맨', 'superman', 'cam', '코어'), M('crawl', '곰 걸음', 'crawl'), M('squathold', '스쿼트 버티기', 'guard', 'cam', '하체'),
  M('jumpsquat', '점프 스쿼트', 'jump', 'gyro', '하체'), M('crossknee', '팔꿈치 무릎 닿기', 'knee', 'cam', '코어'), M('onetwo', '원투 펀치', 'punch', 'cam', '상체'), M('widesquat', '와이드 스쿼트', 'squat', 'cam', '하체'),
  M('backlunge', '뒤로 런지', 'lunge', 'cam', '하체'), M('star', '별 모양 점프', 'jack', 'gyro'), M('windmill', '풍차 돌리기', 'bend', 'cam', '코어'), M('shadow', '섀도 복싱', 'hook', 'cam', '상체'),
  M('march', '제자리 걷기', 'walk', 'gyro', '하체'), M('reach', '하늘 찌르기', 'cheer', 'cam', '상체'), M('stretch', '기지개 켜기', 'stretch'), M('warrior', '전사 자세', 'sideLunge', 'cam', '하체'),
];
export const MOVE = Object.fromEntries(MOVES.map(m => [m.id, m]));
export const MOVE_PRICE = 300;

/* ---------- 스토리 ---------- */
export const CHAPTERS = [
  { n: 1, name: '시작의 숲', theme: 'forest', boss: 'blanketKing', bossName: '이불 대왕', monster: ['slime', 'pillow'] },
  { n: 2, name: '파도 해변', theme: 'beach', boss: 'blanketKing', bossName: '낮잠 대왕', monster: ['frog', 'snack'] },
];
const OPEN = [['squat', 'punch', 'jump'], ['knee', 'jab'], ['lunge', 'hook'], ['jack', 'clap'], ['press', 'raise'], ['twist', 'bend'], ['calf', 'butt'], ['sidestep', 'circle', 'run'], ['upper', 'front', 'march'], ['plank', 'squathold', 'reach'],
  ['kick', 'stretch'], ['sidelunge', 'row'], ['pushup', 'swim'], ['burpee', 'hinge'], ['climber', 'balance'], ['sidekick', 'widesquat'], ['skate', 'onetwo'], ['situp', 'bridge', 'backlunge'], ['superman', 'crossknee', 'windmill'], ['tuck', 'crawl', 'jumpsquat', 'star', 'shadow', 'warrior']];
export const STAGES = CHAPTERS.flatMap(c => Array.from({ length: 10 }, (_, i) => {
  const k = (c.n - 1) * 10 + i, boss = i === 9;
  return { id: `${c.n}-${i + 1}`, k, ch: c.n, n: i + 1, boss, theme: c.theme, len: boss ? 0 : 150 + Math.min(i, 8) * 14 + (c.n - 1) * 30, speed: 7 + i * .16 + (c.n - 1) * .6, open: OPEN[k] };
}));
export const STAGE = Object.fromEntries(STAGES.map(s => [s.id, s]));
export const STAR_REWARD = [0, 10, 50, 100];
export const STORY_FREE = 3, TICKET_PRICE = 100, AD_STORY_MAX = 2, AD_CLOUD_MAX = 5;

/* ---------- 도전 모드 (이번 주 종목 2개) ---------- */
export const CHALLENGES = {
  race: { id: 'race', name: '이번 주의 레이싱', sub: '숲길 400m', steps: [75, 68, 61, 55, 50], unit: '초', reward: [10, 20, 30, 50, 80] },
  limit: { id: 'limit', name: '이번 주의 한계 돌파', sub: '스쿼트', move: 'squat', steps: [15, 30, 45, 60, 80], unit: '회', reward: [10, 20, 30, 50, 80] },
};
export const GLOBAL_RANK = {
  limit: [['달리는곰', 'bear', 98], ['토끼발', 'rabbit', 92], ['스쿼트왕', 'lion', 88], ['무쇠다리', 'elephant', 84], ['새벽여우', 'fox', 81]],
  race: [['치타의꿈', 'cheetah', 44.2], ['바람돌이', 'deer', 45.8], ['달리는곰', 'bear', 47.1], ['번개다람쥐', 'squirrel', 48.6], ['토끼발', 'rabbit', 49.0]],
};

/* ---------- 방: 가구 · 소품 · 테마 · 먹이 ---------- */
const I = (id, name, cat, price, size) => ({ id, name, cat, price, size });
export const ITEMS = [
  I('sofa', '폭신 소파', 'furniture', 300, [1.5, .8]), I('desk', '원목 책상과 의자', 'furniture', 450, [1.3, 1.3]), I('treadmill', '러닝머신', 'furniture', 800, [.8, 1.5]), I('cattower', '캣타워', 'furniture', 600, [.9, .9]),
  I('bed', '구름 침대', 'furniture', 520, [1.3, 1.8]), I('shelf', '책장', 'furniture', 380, [1.1, .45]), I('rack', '덤벨 거치대', 'furniture', 420, [1.2, .5]), I('bag', '샌드백', 'furniture', 560, [.7, .7]), I('fridge', '미니 냉장고', 'furniture', 480, [.7, .65]), I('mirror', '전신 거울', 'furniture', 260, [.7, .4]),
  { ...I('calendar', '벽걸이 달력', 'prop', 80, [.7, .12]), basic: 1 }, { ...I('phone', '협탁 전화기', 'prop', 150, [.62, .5]), basic: 1 },
  I('cushion', '쿠션', 'prop', 120, [.7, .7]), I('plant', '화분', 'prop', 90, [.5, .5]), I('lamp', '스탠드 조명', 'prop', 180, [.45, .45]), I('gymball', '짐볼', 'prop', 150, [.75, .75]), I('mat', '요가 매트', 'prop', 140, [.8, 1.7]), I('kettle', '케틀벨', 'prop', 110, [.4, .4]), I('cactus', '선인장', 'prop', 100, [.4, .4]), I('aquarium', '어항', 'prop', 320, [.7, .45]), I('campfire', '모닥불 무드등', 'prop', 350, [.7, .7]), I('trophy', '트로피', 'prop', 500, [.4, .4]), I('rug', '둥근 러그', 'prop', 200, [1.9, 1.9]), I('flower', '장미 꽃병', 'prop', 130, [.35, .35]),
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const THEMES = [
  { id: 'wood', name: '포근한 원목방', price: 0, wall: 0xe9d3b4, wall2: 0x9b6138, floor: 0xb06a3b, floor2: 0xc98450, trim: 0x7a4526, out: 'forest', door: 0x3f9f8a },
  { id: 'mint', name: '민트 헬스장', price: 700, wall: 0xd9f1e4, wall2: 0x4fae8a, floor: 0x8fa3a0, floor2: 0xa5b8b4, trim: 0x2f7d61, out: 'city', door: 0xe2714a },
  { id: 'sea', name: '바다 별장', price: 900, wall: 0xf3fbff, wall2: 0x69b7de, floor: 0xd9b98a, floor2: 0xe8cca2, trim: 0xffffff, out: 'beach', door: 0xf3b23c },
  { id: 'night', name: '별밤 다락방', price: 1200, wall: 0x56508f, wall2: 0x3b3670, floor: 0x5a4668, floor2: 0x6d567c, trim: 0xffd27a, out: 'night', door: 0xff8fa8 },
];
export const THEME = Object.fromEntries(THEMES.map(t => [t.id, t]));
export const FOODS = [
  { id: 'kibble', name: '든든 사료', price: 30, fill: 15, color: 0xb9793f }, { id: 'snack', name: '츄르 간식', price: 50, fill: 22, color: 0xff9aa8 }, { id: 'salmon', name: '연어 한 접시', price: 90, fill: 40, color: 0xff8d5c }, { id: 'protein', name: '단백질 쿠키', price: 70, fill: 30, color: 0xd9a05b },
];
export const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));

/* ---------- 뽑기 ---------- */
export const BANNERS = [
  { id: 'lim-char', tab: '한정 캐릭터', kind: 'char', limited: true, name: '유니콘', target: 'unicorn', until: '12/31', cur: 'cloud', price: 15 },
  { id: 'lim-skin', tab: '한정 스킨', kind: 'skin', limited: true, name: '헬냥이 별밤 털', target: 'cat:night', until: '12/31', cur: 'cloud', price: 15 },
  { id: 'nor-char', tab: '일반 캐릭터', kind: 'char', name: '동물 친구들', show: 'wolf', cur: 'coin', price: 200 },
  { id: 'nor-skin', tab: '일반 스킨', kind: 'skin', name: '털색 모음', show: 'cat:mint', cur: 'coin', price: 200 },
];
export const SKINS = ANIMALS.flatMap(a => (a.skins || []).map(s => ({ ...s, key: `${a.id}:${s.id}`, animal: a.id, full: `${a.name} ${s.name}` })));
export const SKIN = Object.fromEntries(SKINS.map(s => [s.key, s]));

/* ---------- 충전 상품 (목업: 실제 결제 없음, 가격은 예시) ---------- */
/* 달력 표시 색: 기본값과 사용자가 고를 수 있는 색 (운동 · 몸 기록 · 회고록 · 출석 테두리) */
export const CAL_COLORS = { ex: '#F28540', bd: '#3A7FD9', jr: '#1E9C78', at: '#8A4418' };
export const CAL_PALETTE = ['#F28540', '#E5484D', '#E0568F', '#9B5DE5', '#3A7FD9', '#1FA2B8', '#1E9C78', '#D9A404', '#8A4418', '#3A2A22'];
export const CLOUD_COIN = 20;        // 구름담요 1개 → 코인 20 (재화 충전의 교환)
export const PRODUCTS = [
  { id: 'c1', name: '구름담요 30', cloud: 30, won: '1,500원' }, { id: 'c2', name: '구름담요 110', cloud: 110, won: '5,500원', tag: '+10%' }, { id: 'c3', name: '구름담요 360', cloud: 360, won: '15,000원', tag: '+20%' },
  { id: 'k1', name: '코인 500', coin: 500, won: '1,500원' }, { id: 'k2', name: '코인 2,000', coin: 2000, won: '5,000원', tag: '+33%' },
];

/* ---------- 퀘스트 · 출석 · 칭호 ---------- */
export const DAILY = [
  { id: 'd-ex', name: '운동 1판 하기', go: 'story', coin: 20, exp: 40 }, { id: 'd-body', name: '몸 기록 남기기', go: 'day', coin: 10, exp: 20 },
  { id: 'd-journal', name: '회고록 쓰기', go: 'day', coin: 10, exp: 20 }, { id: 'd-visit', name: '친구 방 구경하기', go: 'friends', coin: 10, exp: 20 },
];
export const GUIDE = [
  { id: 'g-story', name: '스토리 1-1 깨기', go: 'story', coin: 50, exp: 50 }, { id: 'g-feed', name: '대표 동물에게 먹이 주기', go: 'home', coin: 30, exp: 20 }, { id: 'g-deco', name: '방에 가구 놓기', go: 'home', coin: 30, exp: 20 },
  { id: 'g-mini', name: '미니게임 1판 하기', go: 'mini', coin: 30, exp: 30 }, { id: 'g-gacha', name: '뽑기 1번 하기', go: 'gacha', coin: 50, exp: 30 }, { id: 'g-goal', name: '목표 체중 정하기', go: 'body', coin: 30, exp: 20 }, { id: 'g-friend', name: '친구 요청 보내기', go: 'friends', coin: 30, exp: 20 },
];
export const ATTEND = [{ coin: 20 }, { coin: 30 }, { food: 'snack' }, { coin: 40 }, { cloud: 3 }, { coin: 60 }, { cloud: 5, saver: 1 }];
export const TITLES = [
  { id: 'seed', name: '새싹', how: '가입하면 받아요' }, { id: 'runner', name: '꾸준한 러너', how: '연속 5일 운동' }, { id: 'nyang', name: '냥냥러너', how: '스토리 별 5개' },
  { id: 'boss', name: '이불 밖은 안전해', how: '1-10 이불 대왕 물리치기' }, { id: 'social', name: '다정한 이웃', how: '친구 10명' }, { id: 'sixty', name: '강철 허벅지', how: '스쿼트 60회 돌파' }, { id: 'collector', name: '동물원장', how: '동물 20종' },
];

/* ---------- 친구 (체험 데이터) ---------- */
export const FRIENDS = [
  { id: 'f1', name: '달리는곰', animal: 'bear', skin: 'basic', lv: 12, on: 0, exp: 2480, theme: 'mint', skill: 1.05 }, { id: 'f2', name: '냥냥이', animal: 'cat', skin: 'sakura', lv: 5, on: 3, exp: 1200, theme: 'wood', skill: .8 },
  { id: 'f3', name: '토끼발', animal: 'rabbit', skin: 'basic', lv: 9, on: 48, exp: 1960, theme: 'sea', skill: .95 }, { id: 'f4', name: '새벽여우', animal: 'fox', skin: 'basic', lv: 14, on: 0, exp: 1740, theme: 'night', skill: 1.1 },
  { id: 'f5', name: '펭펭', animal: 'penguin', skin: 'basic', lv: 4, on: 7, exp: 860, theme: 'sea', skill: .75 }, { id: 'f6', name: '도토리', animal: 'squirrel', skin: 'basic', lv: 6, on: 1, exp: 980, theme: 'wood', skill: .85 },
  { id: 'f7', name: '느긋한하마', animal: 'hippo', skin: 'basic', lv: 3, on: 120, exp: 310, theme: 'wood', skill: .6 }, { id: 'f8', name: '판다마루', animal: 'panda', skin: 'basic', lv: 10, on: 12, exp: 1420, theme: 'mint', skill: .95 },
  { id: 'f9', name: '수달수달', animal: 'otter', skin: 'basic', lv: 7, on: 26, exp: 760, theme: 'sea', skill: .85 }, { id: 'f10', name: '꼬꼬', animal: 'chick', skin: 'basic', lv: 2, on: 72, exp: 220, theme: 'wood', skill: .6 },
  { id: 'f11', name: '밤톨이', animal: 'hedgehog', skin: 'basic', lv: 8, on: 5, exp: 1080, theme: 'night', skill: .85 }, { id: 'f12', name: '기린이', animal: 'giraffe', skin: 'basic', lv: 5, on: 9, exp: 540, theme: 'mint', skill: .7 },
];
export const REQUESTS = [{ id: 'r1', name: '사자왕', animal: 'lion', skin: 'basic', lv: 11, on: 0, exp: 640, theme: 'wood', skill: 1 }];
export const STRANGERS = [{ id: 's1', name: '구름양', animal: 'sheep', code: 'TF-3MQ8', lv: 4 }, { id: 's2', name: '호랑이기운', animal: 'tiger', code: 'TF-9XK1', lv: 16 }, { id: 's3', name: '코알라낮잠', animal: 'koala', code: 'TF-5HJ2', lv: 6 }];
export const BANNED = ['바보', '멍청', '꺼져', '죽어'];

/* ---------- 홈 말풍선 ---------- */
export const SAY = {
  idle: ['오늘도 달려 볼까?', '창밖 날씨 좋다!', '기지개부터 쭉쭉~', '같이 스쿼트 열 개만!', '어제보다 몸이 가벼운걸?'],
  hungry: ['배에서 꼬르륵 소리가 나…', '밥 먹고 운동할래!'], happy: ['오늘 최고였어!', '우리 좀 멋진데?'], fed: ['냠냠, 힘이 솟아!'], pet: ['헤헤, 간지러워~'], ball: ['잡았다! 한 번 더!'], sleep: ['쿨쿨… 이불 대왕은 싫어…'], rest: ['오늘은 쉬는 날! 푹 쉬자'],
};
/* ---------- 캐릭터 말투: 캐릭터마다 말투(기본 · 존댓말 · 씩씩 · 애교)와 말끝을 사용자가 정해요 ---------- */
export const TONES = [{ id: 'basic', name: '기본', sub: '친구처럼 편하게 말해요' }, { id: 'polite', name: '존댓말', sub: '공손하게 말해요' }, { id: 'brave', name: '씩씩', sub: '힘차고 짧게 말해요' }, { id: 'cute', name: '애교', sub: '말끝을 늘이며 귀엽게 말해요' }];
export const TAILS = ['냥', '멍', '용', '삐'];
/* 기본 대사 → [존댓말, 씩씩, 애교] */
export const TONE_LINES = {
  '거의 다 왔어!': ['거의 다 왔어요!', '거의 다 왔다, 끝까지 간다!', '거의 다 왔엉~!'], '10초 남았어!': ['10초 남았어요!', '10초 남았다, 힘내라!', '10초 남았엉~!'], '숨을 고르자!': ['숨을 골라요!', '숨을 고른다, 후우!', '숨 고르자아~!'],
  '오늘도 달려 볼까?': ['오늘도 달려 볼까요?', '오늘도 힘차게 달린다!', '오늘도 같이 달려 볼까아~?'], '창밖 날씨 좋다!': ['창밖 날씨가 좋아요!', '날씨 좋다, 운동하기 딱이다!', '창밖 날씨 너무 좋당~!'], '기지개부터 쭉쭉~': ['기지개부터 쭉쭉 펴요~', '기지개 한 번 크게, 으랏차!', '기지개 쭈욱쭈욱~ 히힛'],
  '같이 스쿼트 열 개만!': ['같이 스쿼트 열 개만 해요!', '스쿼트 열 개, 바로 간다!', '스쿼트 열 개만 같이 해 주라~'], '어제보다 몸이 가벼운걸?': ['어제보다 몸이 가벼운걸요?', '어제보다 몸이 가볍다, 좋았어!', '어제보다 몸이 가벼운 것 같앙~'],
  '배에서 꼬르륵 소리가 나…': ['배에서 꼬르륵 소리가 나요…', '배가 고프다… 밥이 필요하다!', '배에서 꼬르륵 소리 나… 힝'], '밥 먹고 운동할래!': ['밥 먹고 운동할래요!', '밥 먹고 바로 운동이다!', '밥 먹구 운동할래~!'],
  '오늘 최고였어!': ['오늘 최고였어요!', '오늘 최고였다, 해냈다!', '오늘 진짜 최고였엉~!'], '우리 좀 멋진데?': ['우리 좀 멋진데요?', '우리 정말 멋지다!', '우리 좀 멋진 것 같앙~ 헤헤'], '냠냠, 힘이 솟아!': ['냠냠, 힘이 솟아요!', '냠냠, 힘이 넘친다!', '냠냠~ 힘이 솟아용!'],
  '헤헤, 간지러워~': ['헤헤, 간지러워요~', '하하, 간지럽다!', '헤헤헤~ 간지러웡~'], '잡았다! 한 번 더!': ['잡았어요! 한 번 더요!', '잡았다! 한 번 더 간다!', '잡았당~! 한 번만 더어~'], '쿨쿨… 이불 대왕은 싫어…': ['쿨쿨… 이불 대왕은 싫어요…', '쿨쿨… 내일도 달린다…', '쿨쿨… 이불 대왕 시러어…'],
  '오늘은 쉬는 날! 푹 쉬자': ['오늘은 쉬는 날이에요! 푹 쉬어요', '오늘은 쉬는 날! 쉬는 것도 훈련이다', '오늘은 쉬는 날~ 같이 뒹굴자아'],
  '쿨쿨… 5분만 더…': ['쿨쿨… 5분만 더요…', '쿨쿨… 5분 뒤 출동…', '쿨쿨… 5분만 더어…'], '역시 소파가 최고야~': ['역시 소파가 최고예요~', '소파에서 잠깐 충전이다!', '역시 소파가 최고양~'], '운동 계획 짜는 중!': ['운동 계획 짜는 중이에요!', '운동 계획 짜는 중이다!', '운동 계획 짜는 중이양~'],
  '헛둘, 헛둘!': ['헛둘, 헛둘이에요!', '헛둘, 헛둘! 더 빠르게!', '헛둘~ 헛둘~!'], '여기가 제일 높아!': ['여기가 제일 높아요!', '정상 정복이다!', '여기가 제일 높당~!'], '통통, 균형 잡기!': ['통통, 균형 잡는 중이에요!', '통통, 균형 훈련이다!', '통통통~ 균형 잡기이~'], '폭신폭신~': ['폭신폭신해요~', '폭신하다, 잠깐 휴식!', '폭신폭신~ 조아아~'],
  '하나, 둘, 셋…!': ['하나, 둘, 셋…이에요!', '하나, 둘, 셋! 계속 간다!', '하나아, 두울, 세엣…!'], '원투, 원투!': ['원투, 원투예요!', '원투, 원투! 받아라!', '원투~ 원투~ 얍!'], '오늘도 멋진걸?': ['오늘도 멋진걸요?', '오늘도 근육 좋다!', '오늘도 귀엽구 멋진걸~?'], '으쌰, 번쩍!': ['으쌰, 번쩍 들었어요!', '으쌰, 번쩍! 가볍다!', '으쌰아~ 번쩍!'],
  '으쌰!': ['으쌰, 들었어요!', '으쌰! 하나 더!', '으쌰아~!'], '뭐 먹을 거 없나…': ['뭐 먹을 거 없을까요…', '단백질은 어디 있나!', '뭐 먹을 거 없낭…'], '따뜻하다~': ['따뜻해요~', '몸이 풀린다, 좋다!', '따뜻하당~'], '안녕, 물고기야!': ['안녕하세요, 물고기님!', '물고기야, 같이 헤엄치자!', '안녕~ 물고기양~!'],
  '내가 1등!': ['제가 1등이에요!', '내가 1등이다!', '내가 1등이지롱~!'], '무슨 책 읽을까?': ['무슨 책을 읽을까요?', '운동 책을 읽어 볼까!', '무슨 책 읽을까아~?'],
  '운동하러 가자!': ['운동하러 가요!', '운동하러 출발이다!', '운동하러 가쟈~!'], '기록 보러 갈까?': ['기록 보러 갈까요?', '기록을 확인한다!', '기록 보러 갈까아~?'], '친구한테 전화해 볼까?': ['친구에게 전화해 볼까요?', '친구를 부르자!', '친구한테 전화해 볼까아~?'],
  '배불러서 더는 못 먹어!': ['배불러서 더는 못 먹어요!', '배부르다, 이제 운동이다!', '배불러서 더는 못 먹겠엉~'], '냠냠…': ['냠냠…', '냠냠!', '냠냠냠~'], '와, 방이 멋져졌어!': ['와, 방이 멋져졌어요!', '와, 방이 멋지다!', '와아~ 방이 멋져졌엉!'],
  '다리가 튼튼해졌어!': ['다리가 튼튼해졌어요!', '다리가 강해졌다!', '다리가 튼튼해졌엉~!'], '괜찮아, 한 번 더 하자!': ['괜찮아요, 한 번 더 해요!', '괜찮다, 한 번 더 간다!', '괜찮아아~ 한 번 더 하쟈!'], '오늘은 여기까지! 수고했어': ['오늘은 여기까지예요! 수고했어요', '오늘은 여기까지! 잘 싸웠다', '오늘은 여기까지~ 수고했엉!'],
};
export const LEVELS = [{ id: 'low', name: '처음이에요', sub: '천천히, 쉬운 동작부터', k: .85 }, { id: 'mid', name: '가끔 해요', sub: '일주일에 한두 번 움직여요', k: 1 }, { id: 'high', name: '자주 해요', sub: '일주일에 세 번 넘게 운동해요', k: 1.15 }];
export const PLANS = [{ n: 3, name: '주 3일', days: [1, 3, 5] }, { n: 5, name: '주 5일', days: [1, 2, 3, 4, 5] }, { n: 7, name: '매일', days: [0, 1, 2, 3, 4, 5, 6] }];
