/* plates.js — 판의 모양, 고유 진동(모드), 소리에 대한 떨림 계산. 화면 없이도 돈다.
   모형: 판의 가장자리는 위아래로 움직이지만 기울지는 않는다고 본다(미끄럼 가장자리).
   이때 모드는 라플라스 방정식의 노이만 해와 같고, 진동수는 파수의 제곱에 비례한다.
   네모 = cos·cos, 원 = 베셀 함수, 세모·기타 = make-modes.mjs가 격자에서 미리 푼 값(modes.bin).
   손으로 잡지 않은 실제 금속판은 가장자리가 조금 휘므로 진동수의 비와 무늬가 이 계산과 다르다. */
export const N = 128, F0 = 40, FMIN = 120, FMAX = 1500, ZETA = 0.005, MG = 64;
const PI = Math.PI, TOP = FMAX * 2.1;
/* ── 베셀 함수: 적분을 고른 간격으로 더한다(주기 함수라 아주 정확하다) ── */
export const J = (n, x) => { let s = 0; const M = 96; for (let i = 0; i < M; i++) { const a = (2 * PI * i) / M; s += Math.cos(n * a - x * Math.sin(a)); } return s / M; };
export const dJ = (n, x) => (n ? (J(n - 1, x) - J(n + 1, x)) / 2 : -J(1, x));
/** J_n' = 0 인 값들(0은 뺀다). 첫 값은 늘 n보다 크다 */
export function zeros(n, max) { const o = []; let a = Math.max(0.5, n * 0.95), fa = dJ(n, a); for (let b = a + 0.05; b < max; b += 0.05) { const fb = dJ(n, b); if (fa * fb < 0) { let l = a, h = b; for (let i = 0; i < 50; i++) { const m = (l + h) / 2; dJ(n, m) * fa > 0 ? (l = m) : (h = m); } o.push((l + h) / 2); } a = b; fa = fb; } return o; }
/* ── 모양 ── */
export const LY = Math.sqrt(1 / 1.9), Y0 = (1 - LY) / 2, TH = Math.sqrt(3) / 2, TY = (1 - TH) / 2;
const TRI = [[0.5, TY], [1, TY + TH], [0, TY + TH]];
const guitar = () => { const h = [[0, 0.02], [0.13, 0.025], [0.235, 0.075], [0.275, 0.17], [0.262, 0.27], [0.212, 0.36], [0.196, 0.43], [0.222, 0.51], [0.3, 0.61], [0.352, 0.73], [0.33, 0.855], [0.235, 0.945], [0.11, 0.978], [0, 0.98]], P = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])], o = [], n = P.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => P[(i + k + n) % n]); for (let j = 0; j < 8; j++) { const t = j / 8, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); o.push([0.5 + f(0), f(1)]); } } return o; };
const inPoly = (P) => (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const circle = Array.from({ length: 180 }, (_, i) => [0.5 + 0.5 * Math.sin((i / 90) * PI), 0.5 - 0.5 * Math.cos((i / 90) * PI)]);
/** 다각형 안쪽을 512칸 그림으로 바꿔 두고 찾아본다(모래알마다 변을 다 재면 느리다) */
const bitmap = (f) => { let B = null; return (x, y) => { if (!B) { B = new Uint8Array(512 * 512); for (let i = 0; i < 512 * 512; i++) B[i] = f(((i % 512) + 0.5) / 512, ((i >> 9) + 0.5) / 512) ? 1 : 0; } return x >= 0 && y >= 0 && x < 1 && y < 1 && B[((y * 512) | 0) * 512 + ((x * 512) | 0)] === 1; }; };
export const SHAPES = {
  sq: { poly: [[0, 0], [1, 0], [1, 1], [0, 1]], area: 1 },
  re: { poly: [[0, Y0], [1, Y0], [1, 1 - Y0], [0, 1 - Y0]], area: LY },
  di: { poly: circle, area: PI / 4, inside: (x, y) => (x - 0.5) ** 2 + (y - 0.5) ** 2 < 0.25 },
  tr: { poly: TRI, area: TH / 2, grid: 0 },
  gu: { poly: guitar(), area: 0, grid: 1 },
};
for (const s of Object.values(SHAPES)) { s.exact = s.inside ?? inPoly(s.poly); s.inside ??= bitmap(s.exact); const P = s.poly; s.len = [0]; let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s.len.push(s.len[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); A += a[0] * b[1] - b[0] * a[1]; } s.area ||= Math.abs(A / 2); }
/** 가장자리를 따라 s(0~1)인 점. 활은 여기에만 댄다 */
export function rim(id, s) { const S = SHAPES[id], L = S.len, T = L[L.length - 1], d = (((s % 1) + 1) % 1) * T; let i = 0; while (L[i + 1] < d) i++; const a = S.poly[i], b = S.poly[(i + 1) % S.poly.length], u = (d - L[i]) / (L[i + 1] - L[i] || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
export function nearRim(id, x, y) { const S = SHAPES[id], P = S.poly, T = S.len[P.length]; let m = 9, o = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), q = Math.hypot(a[0] + dx * u - x, a[1] + dy * u - y); if (q < m) { m = q; o = (S.len[i] + u * (S.len[i + 1] - S.len[i])) / T; } } return [o, m]; }
/* ── 모드 표 ── 각 모드: f(진동수), at(x,y), name */
let BIN = null; export const setBin = (b, meta) => { BIN = { d: new Int16Array(b), meta }; };
const cr = (t) => [(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (t ** 3 - t * t) / 2];
function build(id) {
  const o = [{ f: 0, at: () => 1, name: "0" }];
  if (id === "sq" || id === "re") { const q = id === "sq" ? 1 : LY; for (let m = 0; m < 12; m++) for (let n = 0; n < 12; n++) { const f = F0 * (m * m + (n / q) ** 2); if (!(m || n) || f > TOP) continue; const c = (m ? Math.SQRT2 : 1) * (n ? Math.SQRT2 : 1); o.push({ f, m, n, name: `${m},${n}`, at: (x, y) => c * Math.cos(m * PI * x) * Math.cos((n * PI * (y - (id === "sq" ? 0 : Y0))) / q) }); } }
  else if (id === "di") { for (let n = 0; n < 20; n++) for (const [i, k] of zeros(n, (PI / 2) * Math.sqrt(TOP / F0)).entries()) { const T = Float64Array.from({ length: 259 }, (_, r) => J(n, (k * r) / 256)); let s = 0; for (let r = 0; r < 256; r++) s += 2 * T[r] * T[r] * ((r + 0.5) / 256) / 256; const c = Math.sqrt((n ? 2 : 1) / s), R = (r) => { const v = Math.min(1.004, r) * 256, j = v | 0; return T[j] + (T[j + 1] - T[j]) * (v - j); }, f = F0 * ((2 * k) / PI) ** 2; for (const g of n ? [0, 1] : [0]) o.push({ f, m: n, n: i + (n ? 1 : 1), k, name: `${n},${i + 1}${g ? "s" : ""}`, at: (x, y) => { const X = 2 * x - 1, Y = 2 * y - 1, a = Math.atan2(X, -Y); return c * R(Math.hypot(X, Y)) * (g ? Math.sin(n * a) : Math.cos(n * a)); } }); } }
  else { const M = BIN.meta[id]; M.f.forEach((f, i) => { const D = BIN.d.subarray(M.off + i * MG * MG, M.off + (i + 1) * MG * MG), z = M.z[i]; o.push({ f, name: String(i + 1), at: (x, y) => { const u = Math.max(0, Math.min(MG - 1.001, x * MG - 0.5)), v = Math.max(0, Math.min(MG - 1.001, y * MG - 0.5)), a = u | 0, b = v | 0, p = cr(u - a), q = cr(v - b); let s = 0; for (let j = 0; j < 4; j++) { const Y = Math.max(0, Math.min(MG - 1, b + j - 1)) * MG; for (let i = 0; i < 4; i++) s += q[j] * p[i] * D[Y + Math.max(0, Math.min(MG - 1, a + i - 1))]; } return (s * z) / 32767; } }); }); }
  o.sort((a, b) => a.f - b.f); const mask = new Uint8Array(N * N), S = SHAPES[id]; let cells = 0; for (let i = 0; i < N * N; i++) if (S.inside(((i % N) + 0.5) / N, (((i / N) | 0) + 0.5) / N)) { mask[i] = 1; cells++; }
  for (const q of o) { q.g = new Float32Array(N * N); for (let i = 0; i < N * N; i++) q.g[i] = q.at(((i % N) + 0.5) / N, (((i / N) | 0) + 0.5) / N); }
  return { id, modes: o, mask, cells, ...S };
}
const made = {}; export const plate = (id) => (made[id] ??= build(id));
/* ── 떨림 ── 활이 p에서 진동수 f로 떨 때 각 모드의 크기(복소수). 손가락 q에서는 떨림이 0이 되도록 되미는 힘을 푼다 */
export function coef(P, f, p, fing) {
  const M = P.modes, n = M.length, hr = new Float64Array(n), hi = new Float64Array(n), w2 = f * f;
  for (let i = 0; i < n; i++) { const a = (M[i].f * M[i].f - w2) / w2, b = (2 * ZETA * M[i].f) / f, d = a * a + b * b; hr[i] = a / d; hi[i] = -b / d; }
  const fp = M.map((m) => m.at(p[0], p[1])), K = fing.length, cr = new Float64Array(n), ci = new Float64Array(n);
  let Rr = [], Ri = []; if (K) { const fq = fing.map((q) => M.map((m) => m.at(q[0], q[1]))), A = [], G = (u, v) => { let r = 0, s = 0; for (let i = 0; i < n; i++) { const c = u[i] * v[i]; r += c * hr[i]; s += c * hi[i]; } return [r, s]; };
    for (let a = 0; a < K; a++) { A.push([...fq.map((q, b) => { const g = G(fq[a], q); if (a === b) g[0] += 0.02; return g; }), G(fq[a], fp).map((v) => -v)]); }
    for (let c = 0; c < K; c++) { let b = c; for (let r = c + 1; r < K; r++) if (Math.hypot(...A[r][c]) > Math.hypot(...A[b][c])) b = r; [A[c], A[b]] = [A[b], A[c]]; const [x, y] = A[c][c], d = x * x + y * y; for (let r = 0; r < K; r++) { if (r === c) continue; const [u, v] = A[r][c], tr = (u * x + v * y) / d, ti = (v * x - u * y) / d; for (let k = c; k <= K; k++) { const [g, h] = A[c][k]; A[r][k] = [A[r][k][0] - (tr * g - ti * h), A[r][k][1] - (tr * h + ti * g)]; } } }
    for (let c = 0; c < K; c++) { const [x, y] = A[c][c], [u, v] = A[c][K], d = x * x + y * y; Rr.push((u * x + v * y) / d); Ri.push((v * x - u * y) / d); }
    for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { cr[i] += Rr[k] * fq[k][i]; ci[i] += Ri[k] * fq[k][i]; } }
  for (let i = 0; i < n; i++) { const a = cr[i] + fp[i], b = ci[i]; cr[i] = a * hr[i] - b * hi[i]; ci[i] = a * hi[i] + b * hr[i]; } return [cr, ci];
}
/** out.swing을 주면 가장 크게 흔들리는 순간의 모양도 적는다(목표 줄을 그릴 때). 판 전체의 떨림 크기. 소리가 둘이면 제곱해서 더한다(높이가 다른 두 떨림의 평균 세기) */
export function field(P, tones, p, fing, out = new Float32Array(N * N)) {
  const re = new Float32Array(N * N), im = new Float32Array(N * N), sq = new Float32Array(N * N); let top = 0;
  for (const f of tones) { const [a, b] = coef(P, f, p, fing); let mx = 0; for (let i = 0; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i]), Math.abs(b[i])); re.fill(0); im.fill(0); for (let i = 0; i < a.length; i++) { const x = a[i], y = b[i], g = P.modes[i].g; if (Math.abs(x) + Math.abs(y) < mx * 0.003) continue; for (let j = 0; j < N * N; j++) { re[j] += x * g[j]; im[j] += y * g[j]; } } let u = 0, v = 0; for (let j = 0; j < N * N; j++) { sq[j] += re[j] * re[j] + im[j] * im[j]; u += re[j] * re[j] - im[j] * im[j]; v += 2 * re[j] * im[j]; } if (out.swing) { const h = Math.atan2(v, u) / 2, c = Math.cos(h), d = Math.sin(h); for (let j = 0; j < N * N; j++) out.swing[j] = re[j] * c + im[j] * d; } }
  let s = 0; for (let j = 0; j < N * N; j++) { out[j] = Math.sqrt(sq[j]); if (P.mask[j]) { s += sq[j]; if (out[j] > top) top = out[j]; } } out.top = top; out.rms = Math.sqrt(s / P.cells); return out;
}
/** 이 모양에서 크게 울리는 높이들 */
export const tones = (id) => { const o = []; for (const m of plate(id).modes) if (m.f >= FMIN && m.f <= FMAX && !(o.length && m.f - o.at(-1) < 0.5)) o.push(m.f); return o; };
