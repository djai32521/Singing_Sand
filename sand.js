/* sand.js — 모래알. 크게 떠는 곳에서 튀어 다니다 떨림이 없는 줄에 모인다. 알의 수는 늘지도 줄지도 않는다(판 + 병 = 늘 같음) */
import { N, field } from "./plates.js";
export const TH = 5, STEP = 1 / 60, PILE = 200;
const U = 1 / 4294967296, DIR = new Float32Array(2048); for (let i = 0; i < 1024; i++) { DIR[i * 2] = Math.cos((i / 512) * Math.PI); DIR[i * 2 + 1] = Math.sin((i / 512) * Math.PI); }
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export class Sand {
  constructor(P, n = 6000, seed = 1) { this.n = n; this.on = 0; this.x = new Float32Array(n); this.y = new Float32Array(n); this.k = new Float32Array(n); this.r = rng(seed); this.P = P; this.F = new Float32Array(N * N); this.busy = 0; this.z = (seed * 7919) | 0; this.c = new Uint8Array(PILE * PILE); for (let i = 0; i < n; i++) this.k[i] = this.r(); this.spread(); }
  /** 병에 남은 모래를 판 전체에 고르게 뿌린다 */
  spread() { for (; this.on < this.n; this.on++) this.drop(this.on); }
  drop(i) { let x, y; do { x = this.r(); y = this.r(); } while (!this.P.inside(x, y)); this.x[i] = x; this.y[i] = y; }
  /** 한 곳에 k알을 붓는다. 병이 비면 멈춘다 */
  pour(x, y, k, w = 0.035) { let c = 0; for (let q = 0; q < k * 6 && c < k && this.on < this.n; q++) { const a = this.r() * 6.2832, r = w * Math.sqrt(-Math.log(1 - this.r() * 0.98)) * 0.7, X = x + r * Math.cos(a), Y = y + r * Math.sin(a); if (!this.P.inside(X, Y)) continue; this.x[this.on] = X; this.y[this.on++] = Y; c++; } return c; }
  clear() { this.on = 0; }
  scatter() { for (let i = 0; i < this.on; i++) this.drop(i); }
  /** 판이 바뀌면 밖에 남은 알만 안쪽 아무 곳으로 */
  move(P) { this.P = P; for (let i = 0; i < this.on; i++) if (!P.inside(this.x[i], this.y[i])) this.drop(i); }
  /** F: 떨림 크기 격자. 튀는 폭은 떨림이 클수록 크고, 더 조용한 쪽으로 조금씩 미끄러진다 */
  step(F, gain = 1) {
    const { x, y, P, c, on } = this, ins = P.inside; let act = 0, z = this.z; if (F.top < TH * 2) { this.busy = 0; return; }
    c.fill(0); for (let i = 0; i < on; i++) { const j = ((y[i] * PILE) | 0) * PILE + ((x[i] * PILE) | 0); if (c[j] < 250) c[j]++; } // 높이 쌓인 자리는 옆으로 흘러내린다
    for (let i = 0; i < on; i++) { let px = x[i], py = y[i]; const u = Math.max(0, Math.min(N - 1.001, px * N - 0.5)), v = Math.max(0, Math.min(N - 1.001, py * N - 0.5)), a = u | 0, b = v | 0, s = u - a, t = v - b, j = b * N + a, A = F[j], B = F[j + 1], C = F[j + N], D = F[j + N + 1], m = (A + (B - A) * s) * (1 - t) + (C + (D - C) * s) * t, e = (m - TH) * gain, h = c[((py * PILE) | 0) * PILE + ((px * PILE) | 0)];
      z = (Math.imul(z, 1664525) + 1013904223) | 0;
      if (h > 2 && (z >>> 0) * U * h > 2) { z = (Math.imul(z, 1664525) + 1013904223) | 0; const X = px + ((z >>> 0) * U - 0.5) * 0.012; z = (Math.imul(z, 1664525) + 1013904223) | 0; const Y = py + ((z >>> 0) * U - 0.5) * 0.012; if (X > 0 && Y > 0 && X < 1 && Y < 1 && ins(X, Y)) { x[i] = px = X; y[i] = py = Y; } }
      if (e <= 0) continue;
      const k = e / (e + 45), gx = (B - A) * (1 - t) + (D - C) * t, gy = (C - A) * (1 - s) + (D - B) * s, g = Math.sqrt(gx * gx + gy * gy) + 4, d = Math.min(0.0065 * k, (m / g) * (0.5 / N)) / g; act += k;
      z = (Math.imul(z, 1664525) + 1013904223) | 0; const q = 0.021 * k * (0.3 + (z >>> 0) * U); z = (Math.imul(z, 1664525) + 1013904223) | 0; const n = (z >>> 22) * 2, X = px + DIR[n] * q - gx * d, Y = py + DIR[n + 1] * q - gy * d; if (X > 0 && Y > 0 && X < 1 && Y < 1 && ins(X, Y)) { x[i] = X; y[i] = Y; } }
    this.z = z; this.busy = on ? act / on : 0;
  }
}
/* ── 판정 ── 그림이 아니라 모래알의 자리와 목표 마디선 사이의 거리로 */
/** 격자에서 켜진 칸까지의 거리(칸) */
export function dist(on) { const d = new Float32Array(N * N).fill(999), S = Math.SQRT2; for (let i = 0; i < N * N; i++) if (on[i]) d[i] = 0; const f = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x) f(i, i - 1, 1); if (y) { f(i, i - N, 1); if (x) f(i, i - N - 1, S); if (x < N - 1) f(i, i - N + 1, S); } } for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (x < N - 1) f(i, i + 1, 1); if (y < N - 1) { f(i, i + N, 1); if (x < N - 1) f(i, i + N + 1, S); if (x) f(i, i + N - 1, S); } } return d; }
/** 떨림 격자에서 마디선: 둘레보다 뚜렷하게 조용한 골짜기 칸 */
export function nodes(P, F, lim = 0.09) { const o = new Uint8Array(N * N), T = F.rms * lim * 1.6; for (let i = 0; i < N * N; i++) if (P.mask[i] && F[i] < T) o[i] = 1; return o; }
const NEAR = 2.6; // 칸 = 판 너비의 약 2%
export function target(P, set) { const o = new Float32Array(N * N); o.swing = new Float32Array(N * N); const F = field(P, set.f, set.p, set.q, o), on = nodes(P, F), d = dist(on); let near = 0, line = 0; for (let i = 0; i < N * N; i++) if (P.mask[i]) { if (d[i] < NEAR) near++; if (on[i]) line++; } return { F, on, d, base: near / P.cells, line }; }
/** 0~1. fit: 목표 줄 곁에 모인 몫(고르게 뿌려진 상태를 0으로), cover: 목표 줄 가운데 모래가 덮은 몫 */
export function judge(S, T) { if (S.on < S.n * 0.5) return { fit: 0, cover: 0, ok: false }; const c = new Uint8Array(N * N); let h = 0; for (let i = 0; i < S.on; i++) { const j = Math.min(N - 1, (S.y[i] * N) | 0) * N + Math.min(N - 1, (S.x[i] * N) | 0); c[j] = 1; if (T.d[j] < NEAR) h++; } const fit = Math.max(0, (h / S.on - T.base) / (1 - T.base)), D = dist(c); let v = 0; for (let i = 0; i < N * N; i++) if (T.on[i] && D[i] < 2.3) v++; const cover = v / T.line; return { fit, cover, ok: fit > 0.72 && cover > 0.86 }; }
/** 동그라미 안에 든 모래의 몫 */
export function inside(S, Z) { let c = 0; const e = Z.map(() => 0); for (let i = 0; i < S.on; i++) Z.forEach(([x, y, r], k) => { if ((S.x[i] - x) ** 2 + (S.y[i] - y) ** 2 < r * r) { e[k]++; c++; } }); return { all: S.on ? c / S.on : 0, each: e.map((v) => v / Math.max(1, S.on)) }; }
