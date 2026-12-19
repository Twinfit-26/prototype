/* 스토리 달리기 한 판의 짜임(10분). 화면과 상관없는 계산만 있어서 혼자 검사할 수 있어요 (tests/rules.test.mjs)
   구간: s 길이(초) · v 빠르기 배수 · beat 동작 사이(초) · k 나오는 동작 · e 음악의 힘(0~1) · rest 숨 고르기(장애물 없음, 하트 +1)
   세기: 몸풀기 → 시동 → 오르막 → 숨 고르기 → 박자 타기(갈림길) → 큰 오르막 → 숨 고르기 → 절정 → 마무리 */
const ALL = ['jump', 'squat', 'punch', 'side'], SOFT = ['side', 'punch'];
export const PHASES = [
  { id: 'warm', n: '몸풀기', s: 60, v: .82, beat: 4, k: SOFT, e: .45 },
  { id: 'start', n: '시동 걸기', s: 90, v: .95, beat: 3, k: ALL, e: .65 },
  { id: 'up1', n: '오르막', s: 75, v: 1.08, beat: 2.3, k: ALL, e: .85 },
  { id: 'rest1', n: '숨 고르기', s: 35, v: .76, rest: true, k: [], e: .1 },
  { id: 'fork', n: '박자 타기', s: 90, v: 1, beat: 2.7, k: ALL, e: .7, fork: true },
  { id: 'up2', n: '큰 오르막', s: 75, v: 1.12, beat: 2.15, k: ALL, e: .9 },
  { id: 'rest2', n: '숨 고르기', s: 35, v: .76, rest: true, k: [], e: .1 },
  { id: 'peak', n: '절정', s: 80, v: 1.2, beat: 1.95, k: ALL, e: 1 },
  { id: 'cool', n: '마무리', s: 60, v: .85, beat: 3.7, k: SOFT, e: .4 },
];
export const TOTAL = PHASES.reduce((a, p) => a + p.s, 0);
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* 별 세 개: 동작마다 지나가는 높이가 달라요 */
export const orbsAt = (k, z, lane, n = 3) => Array.from({ length: n }, (_, q) => { const u = n > 1 ? q / (n - 1) * 2 - 1 : 0; return { orb: 1, z: z + u * 3.2 + (k === 'side' ? 3.4 : 0), lane, y: k === 'jump' ? 2.1 - Math.abs(u) * 1.1 : k === 'squat' ? .55 + Math.abs(u) * .35 : .9 }; });

/* o: {speed 기본 빠르기(m/초), n 스테이지 번호 1~9, ch 장, seed, monsters, scale 1 = 10분 (미리 보기는 .1)}
   결과: {items 장애물과 별(z 순서), phases 구간(z0~z1 · t0~t1), len, max 만점(별 많은 길 기준)} · 장애물 하나 = {k, z, free, lane, mon} · 갈림길 = {fork, z, a, b} */
export function buildLevel({ speed, n = 1, ch = 1, seed = 1, monsters = ['slime'], scale = 1 }) {
  const r = rng(seed * 7919 + 13), tight = 1.08 - (n - 1) * .018 - (ch - 1) * .04, star = ALL[(n + ch) % 4];   // 뒤 스테이지일수록 동작 사이가 조금씩 좁아지고, 스테이지마다 자주 나오는 동작이 달라요
  const items = [], phases = []; let z = 0, t = 0, busy = 0, lane = 0, h1 = '', h2 = '';
  const pickKind = ks => { const pool = ks.includes(star) && ks.length > 2 ? [...ks, star] : ks; let k, q = 0; do k = pool[Math.floor(r() * pool.length)]; while (q++ < 12 && (k === h1 && (k === h2 || k === 'jump' || k === 'squat'))); h2 = h1; h1 = k; return k; };   // 다리를 많이 쓰는 점프 · 스쿼트는 연달아 나오지 않아요
  const make = (k, at) => { const o = { k, z: at, free: 0, mon: monsters[Math.floor(r() * monsters.length)] }; if (k === 'side') { o.free = [-1, 0, 1].filter(q => q !== lane)[Math.floor(r() * 2)]; lane = o.free; } o.lane = lane; return o; };
  PHASES.forEach((p, i) => {
    const s = p.s * scale, v = speed * p.v, z0 = z, z1 = z + s * v; phases.push({ ...p, i, s, z0, z1, t0: t, t1: t + s });
    if (p.rest) { for (let q = z0 + v * 3, j = 0; q < z1 - v * 2; q += 2.4, j++) { const l = Math.round(Math.sin(j * .22)); items.push({ orb: 1, z: q, lane: l, y: .9 }); lane = l; } }
    else {
      const gap = p.beat * tight * v, end = z1 - v * (i === PHASES.length - 1 ? 3 : 1.2); let at = Math.max(busy, z0 + (i ? Math.max(gap * .8, v * 2) : v * 4));   // busy = 짧은 판에서 갈림길이 다음 구간까지 이어질 때
      let fz = p.fork ? z0 + (z1 - z0) * .3 : Infinity;
      while (at < end) {
        if (at >= fz) {   // 갈림길: 왼쪽은 점프 길(별 보통), 오른쪽은 스쿼트 길(별 두 배). 고른 뒤 7개를 지나요(펀치로 시작하고 끝나서 다리 동작이 겹치지 않아요)
          const f = { fork: 1, z: at, a: [], b: [] }, cnt = scale < .5 ? 3 : 7; let q = at + v * 3.4;
          for (let j = 0; j < cnt; j++) { for (const [arr, main, m] of [[f.a, 'jump', 3], [f.b, 'squat', 6]]) { const o = { k: j % 2 ? main : 'punch', z: q, free: 0, lane: 0, mon: monsters[j % monsters.length] }; arr.push(o, ...orbsAt(o.k, q, 0, m)); } q += gap * 1.08; }
          items.push(f); lane = 0; h1 = 'punch'; h2 = ''; at = busy = q + v; fz = Infinity; continue;
        }
        const o = make(pickKind(p.k), at); items.push(o, ...orbsAt(o.k, at, o.lane)); at += gap * (.92 + r() * .16);
      }
    }
    z = z1; t += s;
  });
  let c = 0; const val = o => o.orb ? 20 : 300 * (1 + Math.min(c++, 10) * .1);
  items.sort((a, b) => a.z - b.z); const max = items.reduce((a, o) => a + (o.fork ? o.b.reduce((x, y) => x + val(y), 0) : val(o)), 0);
  return { items, phases, len: z, max };
}
export const phaseAt = (phases, z) => phases.find(p => z < p.z1) || phases[phases.length - 1];
/* 계획대로 달릴 때 남은 시간(초) */
export const timeLeft = (phases, z) => { const p = phaseAt(phases, z), u = Math.min(1, Math.max(0, (z - p.z0) / (p.z1 - p.z0))); return Math.max(0, phases[phases.length - 1].t1 - p.t0 - u * p.s); };
