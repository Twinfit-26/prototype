/* 도전 · 협동의 놀잇거리 규칙 (계산만, 검사는 tests/rules.test.mjs) */
/* 레이싱 뒤따르기: 앞 친구 바로 뒤(.8~7m)에 붙으면 힘이 모이고, 다 차면 펀치로 1.6초 동안 치고 나가요 */
export class Draft {
  constructor() { this.g = 0; this.b = 0; this.n = 0; }
  tick(dt, behind) { this.b = Math.max(0, this.b - dt); this.on = behind > .8 && behind < 7; this.g = Math.min(1, Math.max(0, this.g + (this.on ? dt / 3.5 : this.g >= 1 ? 0 : -dt / 6))); }
  dash() { if (this.g < 1) return false; this.g = 0; this.b = 1.6; this.n++; return true; }
  get boost() { return this.b > 0 ? 2.2 : 0; }
}
/* 앞에서 끌어 주는 친구의 빠르기: 뒤처지면 기다려 주고, 앞지르면 다시 앞으로 나가요 (behind = 내가 몇 m 뒤에 있는지) */
export const pacer = (base, behind) => base * (behind > 14 ? .78 : behind > 8 ? .92 : behind < 1 ? 1.2 : 1);

/* 협동 보스: 친구(1번)와 박자를 네 번 맞추면 합체 공격. 9초마다 보스가 덤비고, 내가 버티면 4초 동안 친구들 공격이 2배예요 */
export class Coop {
  constructor(on = () => {}) { Object.assign(this, { on, clock: 0, lead: -9, mine: -9, sync: 0, at: 0, warn: 0, hold: 0, boost: 0, stun: 0, fired: false }); }
  beat(d) { if (d) { if (++this.sync >= 4) { this.sync = 0; this.on('union'); return; } } else this.sync = Math.max(0, this.sync - 1); this.on('sync', this.sync); }
  my() { this.mine = this.clock; this.beat(this.clock - this.lead < .3); }
  mate(i) { if (i === 1) { this.lead = this.clock; if (this.clock - this.mine < .15 && this.clock > .5) this.beat(true); } return this.boost > 0 ? 2 : 1; }
  tick(dt, held) {
    this.clock += dt; this.boost = Math.max(0, this.boost - dt); this.stun = Math.max(0, this.stun - dt);
    if (this.warn > 0) { this.hold = held ? this.hold + dt : 0; this.warn -= dt; if (!this.fired && this.warn <= .42) { this.fired = true; this.on('attack'); } if (this.warn <= 0) { const ok = this.hold >= .6; if (ok) this.boost = 4; else this.stun = 2.5; this.on('judge', ok); } return; }
    this.at += dt; if (this.at >= 9) { this.at = 0; this.warn = 2.2; this.hold = 0; this.fired = false; this.on('warn'); }
  }
}
/* 한계 돌파: 10회마다 동물 친구가 한 명씩 와서 같이 해요 (기록에는 영향이 없어요) */
export const friendAt = reps => reps > 0 && reps % 10 === 0 && reps <= 40 ? reps / 10 : 0;
