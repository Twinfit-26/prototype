/* 소리: 파일 없이 그때그때 만들어요. 음량은 설정(S-15)의 배경음·효과음 값을 따라요 */
import { S } from './state.js';
let ac = null, bgmG = null, timer = 0, step = 0, mood = 'home', next = 0;
const vol = k => S ? S.set[k] / 100 : .6;
export function unlock() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); bgmG = ac.createGain(); bgmG.connect(ac.destination); next = ac.currentTime + .1; timer = setInterval(tick, 90); ambInit(); }
let pit = 1;   // 효과음 음높이 배수 (연속 성공이 쌓일수록 올라가요)
function tone(f, t, d, { type = 'sine', g = .2, to = null, out = null, a = .005 } = {}) { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * pit, t); if (to) o.frequency.exponentialRampToValueAtTime(to * pit, t + d); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + a); q.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(q).connect(out || ac.destination); o.start(t); o.stop(t + d + .03); }
function noise(t, d, g, f = 1200, out = null) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), q = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; s.buffer = b; q.gain.value = g; s.connect(l).connect(q).connect(out || ac.destination); s.start(t); }
const FX = {
  combo: (t, v) => [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * .045, .26, { type: 'triangle', g: .15 * v })), lvup: (t, v) => { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, t + i * .085, .5, { type: 'triangle', g: .16 * v })); noise(t + .6, .5, .12 * v, 5000); },
  tap: (t, v) => tone(620, t, .07, { type: 'triangle', g: .13 * v, to: 760 }), jump: (t, v) => tone(320, t, .22, { type: 'triangle', g: .2 * v, to: 760 }), squat: (t, v) => tone(420, t, .2, { type: 'triangle', g: .2 * v, to: 190 }), step: (t, v) => tone(500, t, .09, { type: 'sine', g: .16 * v, to: 660 }),
  punch: (t, v) => { noise(t, .14, .34 * v, 1500); tone(180, t, .14, { type: 'square', g: .1 * v, to: 70 }); }, good: (t, v) => { tone(784, t, .12, { g: .16 * v }); tone(988, t + .06, .14, { g: .14 * v }); }, perfect: (t, v) => [880, 1109, 1319].forEach((f, i) => tone(f, t + i * .05, .2, { g: .15 * v })), miss: (t, v) => { tone(240, t, .3, { type: 'sawtooth', g: .1 * v, to: 90 }); noise(t, .16, .16 * v, 600); },
  orb: (t, v) => tone(1320, t, .09, { g: .08 * v, to: 1760 }), count: (t, v) => tone(523, t, .16, { type: 'triangle', g: .22 * v }), go: (t, v) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .04, .4, { type: 'triangle', g: .15 * v })), coin: (t, v) => { tone(988, t, .08, { type: 'square', g: .06 * v }); tone(1319, t + .07, .22, { type: 'square', g: .06 * v }); },
  win: (t, v) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .11, .42, { type: 'triangle', g: .18 * v })), fail: (t, v) => [392, 349, 294].forEach((f, i) => tone(f, t + i * .18, .36, { type: 'triangle', g: .16 * v })), star: (t, v) => [1047, 1568].forEach((f, i) => tone(f, t + i * .06, .3, { g: .18 * v })), roll: (t, v) => { for (let i = 0; i < 9; i++) tone(300 + i * 45, t + i * .18, .08, { type: 'triangle', g: .12 * v }); }, pop: (t, v) => { noise(t, .2, .2 * v, 3000); [659, 880, 1175, 1568].forEach((f, i) => tone(f, t + i * .07, .5, { g: .16 * v })); }, rep: (t, v) => tone(660, t, .1, { type: 'triangle', g: .18 * v, to: 880 }), meow: (t, v) => tone(620, t, .32, { type: 'triangle', g: .16 * v, to: 430, a: .06 }),
};
/* up = 반음 몇 개만큼 높일지 */
export function sfx(n, up = 0) { if (!ac || ac.state !== 'running') return; const v = vol('sfx'); if (v > 0 && FX[n]) { pit = 2 ** (up / 12); FX[n](ac.currentTime + .001, v); pit = 1; } }
export function vibe(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 진동이 없는 기기 */ } }
/* 배경음: 짧은 마림바 루프. 화면 분위기에 따라 빠르기와 음이 달라요 */
export const setMood = m => { mood = m; };
const SCORE = { home: { bpm: 92, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], g: .05 }, run: { bpm: 152, ch: [[60, 64, 67, 72], [65, 69, 72, 77], [57, 60, 64, 69], [67, 71, 74, 79]], g: .06 }, boss: { bpm: 138, ch: [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]], g: .06 } };
const hz = n => 440 * 2 ** ((n - 69) / 12), PAT = [0, 2, 1, 3, 2, 1, 3, 2];
function tick() { ambTick(); if (!ac || ac.state !== 'running' || document.hidden) { if (ac) next = ac.currentTime + .1; return; } const m = SCORE[mood]; if (!m) { next = ac.currentTime + .1; return; } bgmG.gain.value = vol('bgm'); const e = 30 / m.bpm; while (next < ac.currentTime + .25) { const c = m.ch[(step >> 3) % 4], b = step % 8; tone(hz(c[PAT[b]] + (mood === 'run' ? 12 : 12)), next, .34, { type: 'sine', g: m.g, out: bgmG }); if (b % 4 === 0) tone(hz(c[0] - 12), next, .5, { type: 'triangle', g: m.g * 1.3, out: bgmG }); if (mood !== 'home' && b % 2 === 1) tone(hz(c[3] + 12), next, .05, { type: 'square', g: m.g * .16, out: bgmG }); step++; next += e; } }

/* ---------- 환경 소리: 창밖 풍경 · 날씨 · 낮밤에 맞춰 비 · 바람 · 파도 · 도시 · 새 · 풀벌레가 섞여요. 음량은 설정의 환경음 값 ---------- */
let ambG = null, layers = null, ambKey = '', amb = null, ambV = -1;
const MIX = a => {
  const wet = a.weather === 'rain', snow = a.weather === 'snow', calm = a.weather === 'clear';
  return { rain: wet ? .16 : 0, wind: snow ? .22 : a.out === 'city' ? .03 : .07, sea: a.out === 'beach' ? .42 : 0, city: a.out === 'city' ? .34 : 0,
    bird: calm && !a.night && (a.out === 'forest' || a.out === 'city') ? (a.out === 'city' ? .18 : .5) : 0, bug: calm && a.out !== 'city' && a.out !== 'beach' && (a.night || a.out === 'dusk') ? .3 : 0 };
};
function ambInit() {
  ambG = ac.createGain(); ambG.gain.value = 0; ambG.connect(ac.destination); ambV = 0;
  const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
  const layer = (type, f, hz = 0, deep = 0) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), m = ac.createGain(), g = ac.createGain(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; m.gain.value = 1 - deep; g.gain.value = 0; s.connect(l).connect(m).connect(g).connect(ambG); s.start(0, Math.random() * 2);
    if (deep) { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = hz; q.gain.value = deep; o.connect(q).connect(m.gain); o.start(); } return g; };
  layers = { rain: layer('highpass', 1800), wind: layer('lowpass', 420, .11, .45), sea: layer('lowpass', 620, .12, .48), city: layer('lowpass', 170, .05, .2) };
  ambSet();
}
function ambSet() { if (!layers) return; const m = amb ? MIX(amb) : {}; for (const k in layers) layers[k].gain.setTargetAtTime(m[k] || 0, ac.currentTime, .6); }
/* a: {out 풍경(forest · city · beach · night · dusk), weather, night, lv 크기} 또는 null(조용히) */
export function setAmb(a) { const k = a ? [a.out, a.weather, a.night, a.lv].join() : ''; if (k === ambKey) return; ambKey = k; amb = a; ambSet(); }
function ambTick() {
  if (!ac || !ambG || ac.state !== 'running') return; const v = document.hidden || !amb ? 0 : vol('amb') * (amb.lv || 1); if (v !== ambV) { ambV = v; ambG.gain.setTargetAtTime(v, ac.currentTime, .25); }
  if (v <= 0) return; const m = MIX(amb), t = ac.currentTime + .02, hit = r => Math.random() < r * .09;
  if (hit(m.bird)) { const f = 2300 + Math.random() * 1500, n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) tone(f * (1 + Math.random() * .12), t + i * .13, .1, { g: .045, to: f * (i % 2 ? .82 : 1.25), out: ambG, a: .02 }); }
  if (hit(m.bug)) { const f = 4100 + Math.random() * 500; for (let i = 0; i < 3; i++) tone(f, t + i * .1, .09, { g: .006, out: ambG, a: .03 }); }
}
document.addEventListener('visibilitychange', ambTick);
