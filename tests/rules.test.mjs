/* 게임 규칙 검사: node tests/rules.test.mjs (브라우저 없이 돌아요) */
import { readFileSync } from 'node:fs';
const load = f => import('data:text/javascript;base64,' + readFileSync(new URL('../js/' + f, import.meta.url)).toString('base64'));
const L = await load('level.js'), B = await load('boss.js'), M = await load('gimmick.js');
let pass = 0; const fails = [], ok = (n, c, x = '') => { if (c) pass++; else fails.push(`${n} ${x}`); };
const seeded = a => () => (a = (a * 16807) % 2147483647) / 2147483647;

/* 10분 레벨 */
const lines = [];
ok('한 판 600초', L.TOTAL === 600, L.TOTAL);
for (let ch = 1; ch <= 2; ch++) for (let n = 1; n <= 9; n++) {
  const speed = 7 + (n - 1) * .16 + (ch - 1) * .6, v = L.buildLevel({ speed, n, ch, seed: ((ch - 1) * 10 + n - 1) * 7 + 3, monsters: ['a', 'b'] }), id = `${ch}-${n}`, obs = v.items.flatMap(o => o.fork ? o.a.filter(x => !x.orb) : o.orb ? [] : [o]);
  ok(id + ' z 순서', v.items.every((o, i) => !i || o.z >= v.items[i - 1].z)); ok(id + ' 길이 안', v.items.every(o => o.z > 0 && o.z < v.len));
  const t = z => { const p = L.phaseAt(v.phases, z); return p.t0 + (z - p.z0) / (speed * p.v); }; let min = 99; obs.forEach((o, i) => { if (i) min = Math.min(min, t(o.z) - t(obs[i - 1].z)); }); ok(id + ' 동작 사이 1.5초 이상', min >= 1.5, min);
  ok(id + ' 점프·스쿼트 연속 없음', obs.every((o, i) => !i || !(o.k === obs[i - 1].k && (o.k === 'jump' || o.k === 'squat')))); ok(id + ' 숨 고르기에 장애물 없음', v.phases.filter(p => p.rest).every(p => !obs.some(o => o.z > p.z0 && o.z < p.z1)));
  ok(id + ' 갈림길 1개', v.items.filter(o => o.fork).length === 1); const f = v.items.find(o => o.fork); ok(id + ' 갈림길 뒤 겹침 없음', !v.items.some(o => !o.fork && o.z > f.z - 6 && o.z < f.a.at(-1).z)); ok(id + ' 두 길의 동작 수 같음', f.a.filter(o => !o.orb).length === f.b.filter(o => !o.orb).length);
  ok(id + ' 남은 시간', Math.abs(L.timeLeft(v.phases, 0) - 600) < .01 && L.timeLeft(v.phases, v.len) < .01);
  const per = v.phases.map(p => obs.filter(o => o.z >= p.z0 && o.z < p.z1).length / p.s * 60); ok(id + ' 절정이 가장 촘촘', Math.max(...per) === per[7], per.map(Math.round)); if (n === 1 || n === 9) lines.push(`${id}: 동작 ${obs.length}번 · ${Math.round(v.len)}m · 분당 ${per.map(Math.round).join('/')}`);
}
const s = L.buildLevel({ speed: 7, scale: .1 }); ok('미리 보기 1분', Math.abs(s.phases.at(-1).t1 - 60) < .01 && s.items.filter(o => o.fork).length === 1);

{ const f = s.items.find(o => o.fork), e = f.a.at(-1).z; ok('미리 보기 겹침 없음', !s.items.some(o => !o.fork && !o.orb && o.z > f.z && o.z < e)); }

/* 보스: skill = 막기에 성공할 확률 */
function fight(kind, skill, seed, moves = ['squat', 'punch', 'jump'], pace = .7) {
  const r = seeded(seed), log = {}; let plan = true; const f = new B.BossFight({ kind, moves, random: r, on: (e, a, b) => { log[e] = (log[e] || 0) + 1; if (e === 'turn' || e === 'again') plan = r() < skill; if (e === 'turn') log[a] = (log[a] || 0) + 1; if (e === 'turn' && a === 'wave' || e === 'wave') plan = r() < skill; } }); f.start(); let t = 0, next = 0;
  while (!['win', 'lose'].includes(f.mode) && t < 900) { t += .05; f.tick(.05, plan && (f.mode === 'guard' || f.mode === 'stomp')); if (f.mode === 'pick') f.choose(moves.find(k => !f.cd[k])); if (f.mode === 'wave' && plan && !f.dodge) f.act(-f.side); const p = f.mode === 'lull' ? (plan ? .42 : 1.2) : pace; if (t >= next && ['atk', 'strip', 'lull'].includes(f.mode)) { f.rep(); next = t + p; } }
  return { f, t, log };
}
for (const kind of ['blanket', 'nap']) {
  const w = [1, 2, 3, 4, 5].map(q => fight(kind, 1, q * 77)), l = fight(kind, 0, 5); ok(kind + ' 잘하면 이김', w.every(x => x.f.mode === 'win' && x.f.hearts === 3)); ok(kind + ' 못 막으면 짐', l.f.mode === 'lose', l.f.mode); ok(kind + ' 첫 차례는 연습', l.log.judge >= 5, l.log.judge); ok(kind + ' 마지막 힘 한 번', w.every(x => x.log.rage === 1), w.map(x => x.log.rage));
  ok(kind + ' 천천히 해도 안 멈춤', fight(kind, 1, 9, undefined, 2.6).f.mode === 'win'); ok(kind + ' 무릎 보호', fight(kind, 1, 4, ['squat', 'punch', 'knee']).f.mode === 'win'); lines.push(`${kind}: ${w.map(x => Math.round(x.t)).join('/')}초 · ${JSON.stringify(w[0].log)}`);
  if (kind === 'blanket') ok('이불 세 겹 모두', w.every(x => x.log.bare === 3), w.map(x => x.log.bare)); else ok('자장가와 파도', w.every(x => x.log.lull > 0 && x.log.wave > 0)); if (kind === 'blanket') ok('덮치기 나옴', w.every(x => x.log.stomp > 0), w.map(x => x.log.stomp));
}

/* 레이싱 · 협동 · 한계 돌파 */
const d = new M.Draft(); for (let i = 0; i < 100; i++) d.tick(.05, 3); ok('뒤따르면 힘이 참', d.g === 1); ok('치고 나가기', d.dash() && d.boost > 2 && !d.dash()); for (let i = 0; i < 40; i++) d.tick(.05, 30); ok('1.6초 뒤 끝', d.boost === 0); ok('기다려 주기', M.pacer(6, 20) < 6 && M.pacer(6, -1) > 6);
const ev = {}, c = new M.Coop(e => { ev[e] = (ev[e] || 0) + 1; }); for (let i = 0; i < 900; i++) { c.tick(.05, c.warn > 0 && i < 450); if (i % 20 === 0) { c.mate(1); } if (i % 20 === 3) c.my(); } ok('박자 맞추면 합체', ev.union >= 5, ev.union); ok('보스 공격 예고', ev.warn >= 3 && ev.judge >= 3); ok('버티면 강해짐', (() => { const q = new M.Coop(); for (let i = 0; i < 230; i++) q.tick(.05, q.warn > 0); return q.boost > 0 && q.mate(2) === 2; })()); ok('못 버티면 멈칫', (() => { const q = new M.Coop(); for (let i = 0; i < 226; i++) q.tick(.05, false); return q.stun > 0; })());
ok('10회마다 친구', M.friendAt(10) === 1 && M.friendAt(40) === 4 && !M.friendAt(50) && !M.friendAt(11));
console.log(lines.join('\n')); if (fails.length) { console.log(`실패 ${fails.length}개 / 통과 ${pass}개\n` + fails.slice(0, 20).join('\n')); process.exit(1); } console.log(`모두 통과: ${pass}개`);
