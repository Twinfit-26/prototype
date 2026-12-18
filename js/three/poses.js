/* 운동 자세. p = 0~1 한 번의 진행도. 값 이름:
   y 높이 · sq 눌림 · lean 앞으로 숙임 · tilt 옆으로 · twist 비틀기 · x 옆 이동 · pitch 몸 전체 눕힘 · aL/aR [앞, 옆] · lL/lR [앞, 옆] · hx 고개
   eL/eR 팔꿈치 · kL/kR 무릎 굽힘 · pl 1이면 발을 바닥에 붙여요 (뼈대가 있는 캐릭터만 써요) */
const S = Math.sin, PI = Math.PI, up = p => S(Math.min(1, Math.max(0, p)) * PI), side = p => (p % 1) < .5 ? 1 : -1, half = p => S(((p * 2) % 1) * PI);
export const POSES = {
  idle: p => ({ sq: 1 + .012 * S(p * 2 * PI), aL: [.05, .16 + .03 * S(p * 2 * PI)], aR: [.05, .16 + .03 * S(p * 2 * PI)] }),
  walk: p => { const s = S(p * 2 * PI); return { y: .02 * Math.abs(s), aL: [s * .5, .15], aR: [-s * .5, .15], lL: [-s * .6, 0], lR: [s * .6, 0], tilt: s * .05 }; },
  run: p => { const s = S(p * 2 * PI); return { y: .07 * Math.abs(S(p * 2 * PI + .6)), lean: .24, aL: [s * 1.25, .2], aR: [-s * 1.25, .2], lL: [-s * 1.1, 0], lR: [s * 1.1, 0], twist: s * .14, hx: -.14 }; },
  squat: p => { const k = up(p); return { sq: 1 - .26 * k, lean: .16 * k, aL: [1.5 * k, .12], aR: [1.5 * k, .12], lL: [.35 * k, .5 * k], lR: [.35 * k, .5 * k], hx: -.1 * k }; },
  duck: () => ({ sq: .66, lean: .34, aL: [1.3, .3], aR: [1.3, .3], lL: [.4, .5], lR: [.4, .5], hx: -.2 }),
  jump: p => { const k = up(p); return { y: .62 * k, sq: 1 + .08 * k - (p < .12 || p > .9 ? .14 : 0), aL: [.5, 2.5 * k], aR: [.5, 2.5 * k], lL: [.7 * k, .12], lR: [.35 * k, .12] }; },
  jumpPose: () => ({ aL: [.6, 2.2], aR: [.6, 2.2], lL: [.9, .15], lR: [.25, .15], hx: -.1 }),
  tuck: p => { const k = up(p); return { y: .6 * k, aL: [1.6 * k, .2], aR: [1.6 * k, .2], lL: [1.4 * k, .1], lR: [1.4 * k, .1] }; },
  jack: p => { const k = up(p); return { y: .16 * Math.abs(S(p * 2 * PI)), aL: [0, .2 + 2.6 * k], aR: [0, .2 + 2.6 * k], lL: [0, .55 * k], lR: [0, .55 * k] }; },
  punch: p => { const k = half(p), l = side(p) > 0; return { lean: .1 + .08 * k, twist: (l ? -.45 : .45) * k, aL: l ? [1.0 + .6 * k, .05] : [1.5, .5], aR: l ? [1.5, .5] : [1.0 + .6 * k, .05], lL: [.25, .1], lR: [-.25, .1] }; },
  hook: p => { const k = half(p), l = side(p) > 0; return { twist: (l ? -.9 : .9) * k, aL: l ? [1.4, 1.1 * k] : [1.5, .5], aR: l ? [1.5, .5] : [1.4, 1.1 * k], lL: [.2, .15], lR: [-.2, .15] }; },
  upper: p => { const k = half(p), l = side(p) > 0; return { y: .05 * k, sq: 1 - .12 * (1 - k), twist: (l ? -.4 : .4) * k, aL: l ? [.6 + 2 * k, .1] : [1.5, .5], aR: l ? [1.5, .5] : [.6 + 2 * k, .1] }; },
  lunge: p => { const k = half(p), l = side(p) > 0; return { sq: 1 - .16 * k, lean: .06, aL: [.2, .5 * k], aR: [.2, .5 * k], lL: [l ? 1.0 * k : -.9 * k, .05], lR: [l ? -.9 * k : 1.0 * k, .05] }; },
  sideLunge: p => { const k = half(p), l = side(p); return { x: .16 * k * l, sq: 1 - .18 * k, tilt: -.16 * k * l, aL: [1.2 * k, .1], aR: [1.2 * k, .1], lL: [0, l > 0 ? .15 : .8 * k], lR: [0, l > 0 ? .8 * k : .15] }; },
  knee: p => { const k = half(p), l = side(p) > 0; return { y: .05 * k, aL: [l ? -.5 * k : 1.2 * k, .15], aR: [l ? 1.2 * k : -.5 * k, .15], lL: [l ? 1.5 * k : 0, 0], lR: [l ? 0 : 1.5 * k, 0] }; },
  butt: p => { const k = half(p), l = side(p) > 0; return { y: .04 * k, lean: .12, aL: [.9, .2], aR: [.9, .2], lL: [l ? -1.3 * k : 0, 0], lR: [l ? 0 : -1.3 * k, 0] }; },
  kick: p => { const k = half(p), l = side(p) > 0; return { lean: -.2 * k, aL: [.9, .4], aR: [.9, .4], lL: [l ? 1.7 * k : 0, 0], lR: [l ? 0 : 1.7 * k, 0] }; },
  sideKick: p => { const k = half(p), l = side(p); return { tilt: .32 * k * l, aL: [.6, .4 + .5 * k], aR: [.6, .4 + .5 * k], lL: [0, l > 0 ? 1.4 * k : 0], lR: [0, l > 0 ? 0 : 1.4 * k] }; },
  press: p => { const k = up(p); return { aL: [.1, 2.0 + .85 * k], aR: [.1, 2.0 + .85 * k], sq: 1 + .03 * k, hx: -.12 * k }; },
  raise: p => { const k = up(p); return { aL: [0, .15 + 1.45 * k], aR: [0, .15 + 1.45 * k] }; },
  front: p => { const k = up(p); return { aL: [1.6 * k, .1], aR: [1.6 * k, .1] }; },
  twist: p => { const s = S(p * 2 * PI); return { twist: .8 * s, aL: [1.3, .4], aR: [1.3, .4], lL: [.1, .2], lR: [-.1, .2] }; },
  bend: p => { const s = S(p * 2 * PI); return { tilt: .42 * s, aL: [0, s > 0 ? .2 : 2.6], aR: [0, s > 0 ? 2.6 : .2], lL: [0, .25], lR: [0, .25] }; },
  hinge: p => { const k = up(p); return { lean: 1.05 * k, aL: [.2, .2 + .3 * k], aR: [.2, .2 + .3 * k], hx: -.4 * k }; },
  balance: p => { const k = .8 + .2 * S(p * 2 * PI); return { lean: .95 * k, aL: [0, 1.5], aR: [0, 1.5], lL: [0, 0], lR: [-1.5 * k, 0], hx: -.5 }; },
  circle: p => ({ aL: [p * 2 * PI, .25], aR: [p * 2 * PI, .25] }),
  plank: p => ({ pitch: 1.36, y: .2 + .012 * S(p * 2 * PI), aL: [1.5, .1], aR: [1.5, .1], lL: [-.1, .05], lR: [-.1, .05], hx: -.55 }),
  pushup: p => { const k = up(p); return { pitch: 1.36 + .1 * k, y: .24 - .12 * k, aL: [1.5, .15 + .6 * k], aR: [1.5, .15 + .6 * k], hx: -.55 }; },
  climber: p => { const k = half(p), l = side(p) > 0; return { pitch: 1.3, y: .22, aL: [1.5, .1], aR: [1.5, .1], lL: [l ? 1.4 * k : 0, 0], lR: [l ? 0 : 1.4 * k, 0], hx: -.5 }; },
  burpee: p => p < .3 ? POSES.squat(p / .6) : p < .62 ? POSES.pushup((p - .3) / .32) : POSES.jump((p - .62) / .38),
  bridge: p => { const k = up(p); return { pitch: -1.36, y: .12 + .12 * k, aL: [0, .5], aR: [0, .5], lL: [.9, .12], lR: [.9, .12] }; },
  situp: p => { const k = up(p); return { pitch: -1.36 + .95 * k, y: .1, aL: [1.2, .2], aR: [1.2, .2], lL: [.5 + .6 * k, .1], lR: [.5 + .6 * k, .1], hx: .2 }; },
  superman: p => { const k = up(p); return { pitch: 1.45 - .12 * k, y: .12, aL: [3, .2], aR: [3, .2], lL: [-.35 * k, .1], lR: [-.35 * k, .1], hx: -.7 }; },
  crawl: p => { const s = S(p * 2 * PI); return { pitch: 1.1, y: .16, aL: [1.5 + s * .4, .1], aR: [1.5 - s * .4, .1], lL: [.6 - s * .4, .1], lR: [.6 + s * .4, .1], hx: -.6, x: s * .04 }; },
  row: p => { const k = up(p); return { lean: .65, aL: [1.3 - 2 * k, .2], aR: [1.3 - 2 * k, .2], hx: -.3 }; },
  swim: p => ({ lean: .5, aL: [p * 2 * PI, .2], aR: [p * 2 * PI + PI, .2], hx: -.2, lL: [.1, .1], lR: [-.1, .1] }),
  skate: p => { const s = S(p * 2 * PI); return { x: .2 * s, lean: .4, tilt: -.2 * s, aL: [s * 1.1, .2], aR: [-s * 1.1, .2], lL: [0, s < 0 ? .8 * -s : 0], lR: [0, s > 0 ? .8 * s : 0] }; },
  clap: p => { const k = up(p); return { aL: [1.5, 1.2 * (1 - k)], aR: [1.5, 1.2 * (1 - k)], y: .04 * k }; },
  calf: p => { const k = up(p); return { y: .09 * k, sq: 1 + .05 * k, aL: [.1, .5], aR: [.1, .5] }; },
  stretch: p => { const s = S(p * 2 * PI); return { tilt: .2 * s, aL: [.1, 2.9], aR: [.1, 2.9], sq: 1.04 }; },
  happy: p => { const k = Math.abs(S(p * 2 * PI)); return { y: .2 * k, aL: [.2, 2.2 + .4 * k], aR: [.2, 2.2 + .4 * k], tilt: .08 * S(p * 2 * PI), lL: [0, .15], lR: [0, .15] }; },
  wave: p => ({ aL: [.1, .15], aR: [.3, 2.4 + .35 * S(p * 6 * PI)], tilt: .06, hx: -.05 }),
  sad: p => ({ lean: .2, hx: .4, aL: [.25, .02], aR: [.25, .02], sq: .95 + .01 * S(p * 2 * PI) }),
  sit: p => ({ sq: .86 + .01 * S(p * 2 * PI), lL: [1.4, .3], lR: [1.4, .3], aL: [.7, .1], aR: [.7, .1], y: -.04 }),
  sleep: p => ({ sq: .72 + .025 * S(p * 2 * PI), lL: [1.4, .3], lR: [1.4, .3], aL: [1, .05], aR: [1, .05], hx: .5, y: -.04, tilt: .06 }),
  eat: p => ({ lean: .25 + .12 * S(p * 4 * PI), aL: [1.5, -.1], aR: [1.5, -.1], hx: .15 }),
  hit: p => { const k = up(p); return { lean: -.6 * k, y: .12 * k, aL: [1.2 * k, 1.4 * k], aR: [1.2 * k, 1.4 * k], lL: [.7 * k, .2], lR: [.5 * k, .2], twist: .5 * k }; },
  guard: p => ({ sq: .84 + .01 * S(p * 4 * PI), lean: .1, aL: [1.9, -.15], aR: [1.9, -.15], lL: [.2, .3], lR: [-.2, .3] }),
  chair: p => ({ lL: [1.5, .14], lR: [1.5, .14], aL: [.45, .1], aR: [.45, .1], hx: .03 * S(p * 2 * PI), sq: 1 + .008 * S(p * 2 * PI) }),
  type: p => { const s = S(p * 4 * PI); return { lL: [1.5, .12], lR: [1.5, .12], lean: .14, aL: [1.05 + .12 * s, .02], aR: [1.05 - .12 * s, .02], hx: .16 }; },
  lie: p => ({ pitch: -1.5, y: .2, sq: 1 + .02 * S(p * 2 * PI), aL: [.1, .2], aR: [.1, .2], lL: [0, .08], lR: [0, .08], hx: -.1 }),
  flop: p => ({ lL: [1.45, .28], lR: [1.45, .28], aL: [.5, .2], aR: [.5, .2], sq: 1 + .01 * S(p * 2 * PI), tilt: .03 * S(p * 2 * PI) }),
  cheer: p => { const k = Math.abs(S(p * 2 * PI)); return { y: .1 * k, aL: [.2, 2.8], aR: [.2, .3], twist: .15 * S(p * 2 * PI) }; },
};
/* 관절 굽힘은 여기서 한꺼번에 정해요 */
const PLANT = new Set(['idle', 'squat', 'duck', 'lunge', 'sideLunge', 'punch', 'hook', 'upper', 'twist', 'guard', 'press', 'raise', 'front', 'bend', 'hinge', 'row', 'clap', 'stretch', 'wave', 'sad', 'circle', 'swim']);
const ARM = { punch: a => a[1] > .3 ? 1.7 : Math.max(0, 1.5 - (a[0] - 1) * 2.5), hook: a => a[1] === .5 ? 1.7 : 1.1, upper: a => a[1] > .3 ? 1.7 : 1.5, guard: () => 1.6, run: () => 1.3, knee: a => a[0] > 0 ? 1.2 * a[0] : .5, butt: () => 1.3, kick: () => 1.4, sideKick: () => 1.1, row: a => Math.max(0, 1.3 - a[0]) * .8, pushup: a => Math.max(0, a[1] - .15) * 1.6, twist: () => 1, sit: () => .6, chair: () => .5, type: () => 1.05, flop: () => .4, lie: () => .2, sleep: () => .9, eat: () => .7, skate: () => .8 };
const KNEE = { chair: () => 1.5, type: () => 1.5, run: l => .35 + Math.max(0, l) * .9 + Math.max(0, -l) * .8, walk: l => Math.max(0, l) * .9, knee: l => l * 1.1, climber: l => l * 1.2, tuck: l => l * 1.3, jump: l => l * 1.2, jumpPose: l => l * 1.3, situp: l => l * 1.4, bridge: l => l * 1.5, crawl: l => l * 1.6, balance: l => Math.max(0, -l) * .3, hit: l => l * .8 };
export const pose = (name, p) => {
  const q = (POSES[name] || POSES.idle)(p), z = [0, 0], A = ARM[name], K = KNEE[name]; if (name === 'burpee') return p < .3 ? pose('squat', p / .6) : p < .62 ? pose('pushup', (p - .3) / .32) : pose('jump', (p - .62) / .38);
  const o = { ...q, eL: A ? A(q.aL || z) : .12, eR: A ? A(q.aR || z) : .12, kL: K ? K((q.lL || z)[0]) : 0, kR: K ? K((q.lR || z)[0]) : 0, pl: PLANT.has(name) ? 1 : 0 };
  if (name === 'butt') for (const s of 'LR') { o['k' + s] = -q['l' + s][0] * 1.5; o['l' + s] = [q['l' + s][0] * .15, 0]; }                    // 뒤꿈치를 엉덩이로
  return o;
};
/* 좌우를 번갈아 하는 동작: 한 번 누를 때 절반만 진행해요 */
export const HALF = new Set(['punch', 'hook', 'upper', 'lunge', 'sideLunge', 'knee', 'butt', 'kick', 'sideKick', 'climber']);
