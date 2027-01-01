/* tasks.js — 실험 노트의 목표 열네 가지. 정답 자리 하나를 맞히는 것이 아니라 모래가 어떻게 놓였는지로 판정한다.
   kind: shape 무늬 만들기 · zone 칸에 모으기 · hear 무늬만 보고 음 맞히기 · still 소리는 나는데 판이 조용한 자리 찾기
   lock: 못 바꾸는 것(f 높이, s 활, q 손가락). st: 처음 상태. goal/ref: 목표 무늬(풀이의 한 예) */
import { plate, field, rim, tones } from "./plates.js"; import { target, judge, inside, TH } from "./sand.js";
export const TASKS = [
  { id: "x", at: "sq", kind: "shape", lock: "sq", st: { f: [232], s: 0.125, q: [] }, goal: { f: [160], s: 0.125, q: [] } },
  { id: "dia", at: "sq", kind: "shape", lock: "fq", st: { f: [160], s: 0.125, q: [] }, goal: { f: [160], s: 0, q: [] } },
  { id: "finger", at: "sq", kind: "shape", lock: "fs", fing: 1, cov: 0.66, st: { f: [400], s: 0.048, q: [] }, goal: { f: [400], s: 0.048, q: [[0.36, 0.36]] } },
  { id: "four", at: "sq", kind: "zone", lock: "q", two: 1, st: { f: [200, 520], s: 0.08, q: [] }, zone: [[0.25, 0.25, 0.1], [0.75, 0.25, 0.1], [0.75, 0.75, 0.1], [0.25, 0.75, 0.1]], need: 0.7, goal: { f: [160, 320], s: 0, q: [] } },
  { id: "v3", at: "re", kind: "shape", lock: "q", st: { f: [250], s: 0.0488, q: [] }, goal: { f: [360], s: 0, q: [] } },
  { id: "h2", at: "re", kind: "shape", lock: "q", st: { f: [420], s: 0.3553, q: [] }, goal: { f: [304], s: 0, q: [] } },
  { id: "hear", at: "re", kind: "hear", lock: "sq", st: { f: [500], s: 0, q: [] }, pool: [[3, 2], [2, 2], [4, 2]] },
  { id: "star", at: "di", kind: "shape", lock: "q", st: { f: [400], s: 0, q: [] }, goal: { f: [286], s: 0.055, q: [] } },
  { id: "still", at: "di", kind: "still", lock: "fq", st: { f: [667], s: 0.03, q: [[0.5 + 0.38 * Math.sin(0.5), 0.5 - 0.38 * Math.cos(0.5)]] }, goal: { f: [667], s: 0.08, q: [] } },
  { id: "heart", at: "di", kind: "zone", lock: "q", two: 1, st: { f: [238, 729], s: 0, q: [] }, zone: [[0.5, 0.5, 0.14]], need: 0.48, goal: { f: [151, 286], s: 0, q: [] } },
  { id: "tri", at: "tr", kind: "shape", lock: "q", st: { f: [600], s: 0.1, q: [] }, goal: { f: [1137], s: 0, q: [] } },
  { id: "side", at: "tr", kind: "zone", lock: "q", st: { f: [420], s: 0.1667, q: [] }, zone: [[0.25, 0.5, 0.1], [0.75, 0.5, 0.1], [0.5, 0.933, 0.1]], need: 0.15, goal: { f: [640], s: 0.103, q: [] } },
  { id: "face", at: "gu", kind: "shape", lock: "q", st: { f: [700], s: 0.2, q: [] }, goal: { f: [1281], s: 0, q: [] } },
  { id: "belly", at: "gu", kind: "zone", lock: "q", two: 1, st: { f: [448, 900], s: 0.3, q: [] }, zone: [[0.5, 0.75, 0.16]], need: 0.48, goal: { f: [199, 353], s: 0.98, q: [] } },
];
export const byId = Object.fromEntries(TASKS.map((t) => [t.id, t]));
export const poolF = ([m, n]) => 40 * m * m + 76 * n * n;
const C = new Map(); export function goalOf(t, i = 0) { const k = t.id + i; if (!C.has(k)) { const g = t.kind === "hear" ? { f: [poolF(t.pool[i])], s: 0, q: [] } : t.goal, P = plate(t.at); C.set(k, { ...target(P, { f: g.f, p: rim(t.at, g.s), q: g.q }), g }); } return C.get(k); }
/** 조용한 자리의 기준: 가장 크게 울릴 때의 떨림에 견준 크기 */
let loud = 0; const loudest = (t) => { if (!loud) for (let i = 0; i < 60; i++) loud = Math.max(loud, field(plate(t.at), t.st.f, rim(t.at, i / 60), t.st.q).rms); return loud; };
/** 지금 상태가 목표에 얼마나 가까운가(0~1)와 통과 여부 */
export function check(t, S, F, i = 0) {
  if (t.kind === "still") { const r = F.rms / loudest(t); return { v: Math.max(0, Math.min(1, 1 - (r - 0.15) / 0.85)), ok: r < 0.15, still: r }; }
  if (S.on < S.n * 0.5) return { v: 0, ok: false, few: true };
  if (t.kind === "zone") { const q = inside(S, t.zone), low = Math.min(...q.each) * t.zone.length; return { v: Math.min(1, q.all / t.need), ok: q.all >= t.need && low >= t.need * 0.45, all: q.all, each: q.each }; }
  const j = judge(S, goalOf(t, i)), cv = t.cov ?? 0.8; return { v: Math.max(0, Math.min(1, j.fit / 0.66)) * Math.min(1, 0.4 + 0.6 * (j.cover / cv)), ok: j.fit > 0.66 && j.cover > cv, ...{ fit: j.fit, cover: j.cover } };
}
