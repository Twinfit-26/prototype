/* 보스전 규칙. 화면과 상관없는 계산만 있어요 (화면은 screens/play.js 의 보스전, 검사는 tests/rules.test.mjs)
   순서: 동작 고르기(pick) → 6번 공격(atk) → 보스 차례 → 고르기 …
   보스 차례: guard 버티기 · stomp 이불 덮치기(앉아서 피하기) · lull 자장가(제자리 달리기로 깨기) · wave 파도(반대쪽으로 피하기)
   strip 이불 벗기기: 이불이 덮이면 정해진 동작으로만 벗겨져요 (이불 대왕)
   rage 마지막 힘: 체력 30%부터. 예고가 짧아지고, 잘 막으면 다음 공격이 1.6배예요
   처음 나오는 보스 차례는 연습(easy): 조금 더 천천히 오고, 못 막아도 하트가 줄지 않아요 */
export const POWER = { squat: 34, punch: 28, jump: 30, knee: 26, lunge: 32, press: 27, jack: 29, twist: 25 };
export const BOSS = {
  blanket: { hp: 620, weak: 'squat', turns: ['guard', 'stomp'], strip: [[1, 'squat'], [.68, 'punch'], [.42, 'knee']] },
  nap: { hp: 620, weak: 'jump', turns: ['guard', 'lull', 'wave'], strip: [] },
};
const HIT = .42;   // 보스가 덤비기 시작해서 닿을 때까지 (arena.js 의 bossAttack 과 같은 값)
export class BossFight {
  constructor({ kind, moves, protect = false, random = Math.random, on = () => {} }) {
    const b = BOSS[kind]; Object.assign(this, { kind, b, moves, protect, rnd: random, on, hp: b.hp, max: b.hp, hearts: 3, turn: 0, cd: {}, mode: 'wait', w: 0, next: null, clock: 0, last: -9, layer: 0, bt: 0, rage: false, boost: false, seen: {}, easy: false, mv: null, left: 0, score: 0, reps: 0 });
    this.weak = moves.includes(b.weak) ? b.weak : 'squat';
  }
  start() { this.after(); }
  /* 고르기 전에: 이불이 덮일 차례면 먼저 벗겨요 */
  after() { const s = this.b.strip[this.layer]; if (s && this.hp / this.max <= s[0]) { this.mode = 'strip'; this.mv = s[1]; this.left = 6; this.last = this.clock - 1; this.on('strip', this.layer); return; } this.toPick(); }
  toPick() { this.turn++; for (const k in this.cd) if (--this.cd[k] <= 0) delete this.cd[k]; this.mode = 'pick'; this.on('pick'); }
  choose(k) { if (this.mode !== 'pick' || this.cd[k] || !this.moves.includes(k)) return false; this.mv = k; this.mode = 'atk'; this.left = 6; this.last = this.clock - 1; this.on('atk'); return true; }
  wait(sec, next) { this.mode = 'wait'; this.w = sec; this.next = next; }
  rep() {
    const gap = this.clock - this.last;
    if (this.mode === 'lull') { if (gap < .2) return false; this.last = this.clock; this.reps++; this.sleep = Math.max(0, this.sleep - .055); this.on('step'); if (this.sleep <= 0) this.judge(true); return true; }
    if ((this.mode !== 'atk' && this.mode !== 'strip') || gap < .36) return false; this.last = this.clock; this.reps++; this.left--; const good = gap > .42 && gap < .95;
    if (this.mode === 'strip') { this.score += 60; this.on('tug', this.left, good); if (this.left <= 0) { this.layer++; this.score += 300; this.on('bare', this.layer); this.wait(1, () => this.toPick()); } return true; }
    const d = POWER[this.mv] / 6 * 1.55 * (good ? 1.25 : 1) * (this.mv === this.weak ? 1.5 : 1) * (this.boost ? 1.6 : 1); this.hp -= d; this.score += Math.round(d * 12); this.on('hit', d, good, this.left);
    if (this.hp <= 0) { this.hp = 0; this.mode = 'win'; this.on('win'); return true; }
    if (this.left <= 0) { this.boost = false; this.cd[this.mv] = 2; if (!this.rage && this.hp / this.max <= .3) { this.rage = true; this.on('rage'); this.wait(1.8, () => this.bossTurn()); } else this.wait(.9, () => this.bossTurn()); }
    return true;
  }
  bossTurn() {
    const T = this.b.turns; let k = T[this.bt % T.length]; if (k === 'stomp' && this.mv === 'squat') k = 'guard'; else this.bt++;   // 방금 스쿼트로 공격했으면 앉아서 피하기는 다음으로 미뤄요
    const R = this.rage; this.easy = !this.seen[k]; this.seen[k] = 1; this.mode = k; this.t = 0; this.hold = 0; this.fired = false;
    if (k === 'guard') this.tw = (R ? [1.5, 1.8, 2.1] : [1.9, 2.3, 2.7])[Math.floor(this.rnd() * 3)];
    if (k === 'stomp') { this.tw = R ? 1.7 : 2.2; this.more = R ? 1 : 0; }
    if (k === 'lull') { this.sleep = .35; this.tw = 12; this.last = this.clock - 1; }
    if (k === 'wave') { this.tw = R ? 1.6 : 1.9; this.n = R ? 4 : 3; this.i = 0; this.missed = 0; this.newWave(); }
    if (this.easy && k !== 'lull') this.tw += .7;
    this.on('turn', k);
  }
  newWave() { this.side = this.rnd() < .5 ? -1 : 1; this.dodge = 0; this.t = 0; this.fired = false; }
  act(dir) { if (this.mode !== 'wave') return false; this.dodge = dir; this.on('dodge', dir); return true; }
  /* held = 버티기 버튼(또는 앉기)을 누르고 있는지 */
  tick(dt, held) {
    this.clock += dt; const m = this.mode;
    if (m === 'wait') { this.w -= dt; if (this.w <= 0 && this.next) { const f = this.next; this.next = null; f(); } return; }
    if (m === 'guard' || m === 'stomp') {
      this.t += dt; this.hold = held ? this.hold + dt : 0; if (!this.fired && this.t >= this.tw - HIT) { this.fired = true; this.on('attack', m); }
      if (this.t >= this.tw) { const ok = this.hold >= .5; if (ok && this.more > 0 && m === 'stomp') { this.more--; this.t = 0; this.hold = 0; this.fired = false; this.on('again'); return; } this.judge(ok); }
    } else if (m === 'lull') { this.t += dt; this.sleep += dt * (this.rage ? .09 : .08); if (this.sleep >= 1) { this.sleep = 1; this.judge(false); } else if (this.t >= this.tw) this.judge(this.sleep < .6); }
    else if (m === 'wave') {
      this.t += dt; if (!this.fired && this.t >= this.tw - .3) { this.fired = true; this.on('splash', this.side); }
      if (this.t >= this.tw) { const ok = this.dodge === -this.side; if (!ok) this.missed++; this.on('waved', ok); if (++this.i >= this.n) this.judge(this.missed < 2); else { this.newWave(); this.on('wave'); } }
    }
  }
  judge(ok) {
    const k = this.mode; if (ok) { this.score += 400; if (this.rage) this.boost = true; } else if (!this.easy) this.hearts--; this.on('judge', ok, k, this.easy);
    if (this.hearts <= 0) { this.mode = 'lose'; this.on('lose'); return; } this.wait(1, () => this.after());
  }
  /* 화면에 그릴 예고: 0(시작) ~ 1(닿는 순간) */
  get near() { return ['guard', 'stomp', 'wave'].includes(this.mode) ? Math.min(1, this.t / this.tw) : 0; }
}
