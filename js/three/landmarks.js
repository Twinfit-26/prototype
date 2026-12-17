/* 자세 랜드마크 33점 → 캐릭터 관절. MediaPipe Pose 와 ML Kit 이 같은 번호를 써요.
   나중에 카메라를 붙이면 매 프레임  actor.follow(worldLandmarks)  만 부르면 돼요.
   입력 좌표는 worldLandmarks(미터, 골반 가운데가 0): x 화면 오른쪽 · y 아래 · z 카메라 반대쪽. 모델 좌표(x 동물의 왼쪽 · y 위 · z 앞)로 바꿔 써요. */
import { T, clamp } from './core.js';

export const LM = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, ixL: 19, ixR: 20, hipL: 23, hipR: 24, knL: 25, knR: 26, anL: 27, anR: 28, toL: 31, toR: 32 };
/* 뼈 = [시작 관절, 끝 관절, 부모 뼈]. 모델 뼈의 머리도 같은 자리에 있어요 */
export const LIMBS = [
  ['upperarm', 'sh', 'el', 'chest'], ['forearm', 'el', 'wr', 'upperarm'], ['hand', 'wr', 'ix', 'forearm'],
  ['thigh', 'hip', 'kn', 'hips'], ['shin', 'kn', 'an', 'thigh'], ['foot', 'an', 'to', 'shin'],
];
const MIRROR = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 28, 27, 30, 29, 32, 31];
const SEE = .5;                                   // 이보다 흐릿하게 보이면 앞 자세를 유지해요
const UP = new T.Vector3(0, 1, 0);
const basis = (x, y, out) => { const a = x.clone().normalize(), z = a.clone().cross(y).normalize(), b = z.clone().cross(a); return out.setFromRotationMatrix(new T.Matrix4().makeBasis(a, b, z)); };

/* 33점 → { q: 뼈마다 모델 기준 회전(쉬는 자세에서 얼마나 돌았는지), ok } */
export function solve(lms, rest, { mirror = false } = {}) {
  if (!lms || lms.length < 33) return { ok: false, q: {} };
  const P = i => { const p = lms[mirror ? MIRROR[i] : i]; return new T.Vector3(mirror ? -p.x : p.x, -p.y, -p.z); }, see = i => (lms[mirror ? MIRROR[i] : i].visibility ?? 1) >= SEE;
  const p = {}, s = {}; for (const k in LM) { p[k] = P(LM[k]); s[k] = see(LM[k]); }
  const q = {}, mid = (a, b) => p[a].clone().add(p[b]).multiplyScalar(.5);
  if (!(s.shL && s.shR && s.hipL && s.hipR)) return { ok: false, q };                     // 몸통이 안 보이면 따라 하지 않아요
  const spine = mid('shL', 'shR').sub(mid('hipL', 'hipR'));
  q.hips = basis(p.hipL.clone().sub(p.hipR), spine, new T.Quaternion());
  q.chest = basis(p.shL.clone().sub(p.shR), spine, new T.Quaternion());
  if (s.earL && s.earR && s.nose) {                                                       // 얼굴: 두 귀와 코로 방향을 구해요. 코는 귀보다 조금 낮아요
    const x = p.earL.clone().sub(p.earR).normalize(), f = p.nose.clone().sub(mid('earL', 'earR')).normalize().addScaledVector(UP, .12), z = f.addScaledVector(x, -f.dot(x)).normalize();
    q.head = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, z.clone().cross(x), z));
  }
  for (const [bone, a, b, par] of LIMBS) for (const side of ['L', 'R']) {
    const A = a + side, C = b + side, n = bone + side, pq = q[par + side] || q[par]; if (!s[A] || !s[C] || !pq) continue;
    const d = p[C].clone().sub(p[A]).normalize();
    if (bone === 'upperarm' || bone === 'forearm') roomForBody(d, q.chest, side, bone);
    const r0 = rest[n].clone().applyQuaternion(pq);                                       // 부모를 따라간 쉬는 방향에서 가장 짧게 돌려요
    q[n] = new T.Quaternion().setFromUnitVectors(r0, d).multiply(pq);
  }
  return { ok: true, q };
}
/* 동물은 배가 볼록하고 머리가 커요. 팔이 몸이나 머리 속으로 들어가지 않게 바깥으로 벌려요 */
function roomForBody(d, chest, side, bone) {
  const s = side === 'L' ? 1 : -1, inv = chest.clone().invert(); d.applyQuaternion(inv);
  const down = clamp(-d.y, 0, 1), up = clamp(d.y, 0, 1), front = clamp(d.z, 0, 1), min = bone === 'upperarm' ? .40 * down * (1 - .6 * front) + .62 * up * (1 - .5 * front) : .06 * down + .34 * up;
  if (d.x * s < min) { d.x = min * s; d.normalize(); }
  d.applyQuaternion(chest);
}
