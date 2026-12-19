/* 광장의 땅 높이와 길찾기. 화면 없이도 시험할 수 있게 그림(hub.js)과 나눠 뒀어요 */
import { HUB } from './hubmap.js';

const { bridge: B, stair: R, deck: D, cam: C } = HUB, abs = Math.abs;
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const edge = (p, x, z) => { let m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0], az = p[j][1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
const onBridge = (x, z, m = 0) => abs(x - B.x) <= B.w + m && abs(z - B.z) <= B.L, onStair = (x, z, m = 0) => abs(x - R.x) <= R.w + m && z <= R.z0 && z >= R.z0 - R.d, onDeck = (x, z) => x >= D.x0 && x <= D.x1 && z >= D.z0 && z <= D.z1;

/* 땅 높이: 다리는 둥글게, 계단은 디딤판 높이에 맞춰 올라가요 */
export function height(x, z) {
  if (onBridge(x, z, .35)) return B.h / 2 * (1 + Math.cos(Math.PI * (z - B.z) / B.L)) + .04;
  if (onStair(x, z, .2)) { const k = (R.z0 - z) / R.d; return Math.min(R.h, R.h * k + Math.min(.13, k * 3)) + .04; }
  if (onDeck(x, z) || HUB.terr.some(p => inside(p, x, z))) return D.y + .05;
  return HUB.holes.some(p => inside(p, x, z)) ? HUB.water : .05;
}
/* 건물 안인지 (건물마다 돌려 놓은 각도가 있어요). m = 여유. 건물 가운데에서 옆으로 떨어진 거리를, 밖이면 -1을 돌려줘요 */
const within = ([a, b, w, d, , r = 0], x, z, m) => { const c = Math.cos(r), s = Math.sin(r), u = abs((x - a) * c - (z - b) * s), v = abs((x - a) * s + (z - b) * c); return u < w + m && v < d + m ? u : -1; };
/* 나무나 지붕에 가려 카메라에서 동물이 안 보이는 자리인지 */
function hidden(x, z) {
  const y0 = height(x, z) + .75, k = (C.off[1] - .75) / C.off[2], y = d => y0 + k * d;
  for (const [a, b, r, top, bot] of HUB.tall) { const d = b - z; if (d > 0 && d < C.off[2] && abs(a - x) < r * .8 && y(d) > bot && y(d) < top) return true; }
  for (const b of HUB.box) if (b[4] && abs(b[0] - x) < 4 && b[1] + 4 > z) for (let d = .4; d < C.off[2]; d += .3) { const q = within(b, x, z + d, .1); if (q >= 0 && y(d) < b[4] - q * .8) return true; }
  return HUB.disc.some(([a, b, rx], i) => { const d = b - z; return d > 0 && abs(a - x) < rx && y(d) < (i ? 3.4 : 2.8); });
}
/* 서 있을 수 있는 자리인지 (물 · 절벽 · 건물 · 소품에서 조금 떨어져요) */
export function open(x, z) {
  const solid = m => HUB.solid.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + m);
  if (onBridge(x, z) || onStair(x, z)) return true;
  if (onDeck(x, z)) return !solid(.2);
  if (!inside(HUB.walk, x, z) || HUB.holes.some(p => inside(p, x, z) || edge(p, x, z) < .34) || HUB.terr.some(p => inside(p, x, z) || edge(p, x, z) < .36)) return false;
  if (HUB.box.some(b => within(b, x, z, .24) >= 0) || HUB.disc.some(([a, b, rx, rz]) => Math.hypot((a - x) / (rx + .24), (b - z) / (rz + .24)) < 1)) return false;
  return !solid(.24) && !hidden(x, z);
}

/* ---------- 길찾기: .4m 칸으로 나눠 가장 짧은 길을 찾고, 곧장 갈 수 있는 곳은 곧게 펴요 ---------- */
const S = .4, X0 = -17, Z0 = -14, NX = 86, NZ = 71, N = NX * NZ, X = i => X0 + i % NX * S, Z = i => Z0 + Math.floor(i / NX) * S;
let cell = null, hgt = null;
const at = (x, z) => { const a = Math.round((x - X0) / S), b = Math.round((z - Z0) / S); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : b * NX + a; };
const pass = (i, j) => cell[j] && abs(hgt[i] - hgt[j]) < .5;                                              // 높이가 많이 다르면 못 건너가요
function around(c, f) { const cx = c % NX, cz = Math.floor(c / NX); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = cx + a, z = cz + b, i = z * NX + x; if ((!a && !b) || x < 0 || z < 0 || x >= NX || z >= NZ || !pass(c, i) || (a && b && (!pass(c, cz * NX + x) || !pass(c, z * NX + cx)))) continue; f(i, a && b ? 1.4142 : 1); } }
function grid() {
  if (cell) return; cell = new Uint8Array(N); hgt = new Float32Array(N); for (let i = 0; i < N; i++) { cell[i] = open(X(i), Z(i)) ? 1 : 0; hgt[i] = height(X(i), Z(i)); }
  /* 첫 자리에서 걸어서 닿는 칸만 남겨요 */
  const ok = new Uint8Array(N), q = [near(...HUB.start)]; ok[q[0]] = 1; while (q.length) around(q.pop(), i => { if (!ok[i]) { ok[i] = 1; q.push(i); } }); cell = ok;
}
function near(x, z) { let b = -1, e = 1e9; for (let i = 0; i < N; i++) if (cell[i]) { const q = (X(i) - x) ** 2 + (Z(i) - z) ** 2; if (q < e) { e = q; b = i; } } return b; }
/* 이 자리에서 가장 가까운, 걸어갈 수 있는 자리 */
export function snap(x, z) { grid(); const i = at(x, z); if (i >= 0 && cell[i] && open(x, z)) return [x, z]; const j = near(x, z); return [X(j), Z(j)]; }
function clear(a, b) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12); let h = height(...a);
  for (let i = 1; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, c = at(x, z), y = height(x, z); if (c < 0 || !cell[c] || abs(y - h) > .3) return false; h = y; } return true;
}
/* 걸어갈 꺾임점 목록 (첫 자리는 빼고 마지막이 도착 자리) */
export function route(x0, z0, x1, z1) {
  grid(); const A = [x0, z0], E = snap(x1, z1); if (clear(A, E)) return [E];
  const s = near(x0, z0), g = near(...E), dist = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), heap = [[0, s]]; dist[s] = 0;
  const push = v => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; heap[i] = heap[p]; heap[p] = v; i = p; } };
  const pop = () => { const top = heap[0], v = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= v[0]) break; heap[i] = heap[c]; i = c; } heap[i] = v; } return top; };
  while (heap.length) { const [d, c] = pop(); if (c === g) break; if (d > dist[c]) continue; around(c, (i, w) => { const q = dist[c] + w; if (q < dist[i] - 1e-6) { dist[i] = q; from[i] = c; push([q, i]); } }); }
  const pts = [E]; for (let i = g; i >= 0; i = from[i]) pts.unshift([X(i), Z(i)]);
  const out = []; let p = A, i = -1; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(p, pts[j])) j--; i = j; p = pts[i]; out.push(p); }
  return out;
}
export const stats = () => { grid(); return { cells: cell.reduce((a, b) => a + b, 0), list: Array.from(cell, (v, i) => v ? [X(i), Z(i)] : null).filter(Boolean) }; };
