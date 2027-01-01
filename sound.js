/* sound.js — 판의 소리, 모래 구르는 소리, 도장. 모두 WebAudio 합성. 음량은 늘 천천히 바뀌고 마지막에 한 번 더 눌러 준다 */
let ctx = null, out, lim, tone = [], hiss, vol = 0.35, on = true; export const LIMIT = 0.5;
export function build(c, dest) { const g = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 12; k.attack.value = 0.004; k.release.value = 0.2; g.connect(k); k.connect(dest); const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let s = 7, y = 0; for (let i = 0; i < d.length; i++) { s = (s * 48271) % 2147483647; const w = s / 1073741823 - 1; y = y * 0.5 + w * 0.5; d[i] = w - y; } return { c, g, n }; }
const env = (B, t, a, dur, atk = 0.006) => { const g = B.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, a), t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(B.g); return g; };
const osc = (B, t, f, a, dur, type = "sine", atk) => { const o = B.c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(env(B, t, a, dur, atk)); o.start(t); o.stop(t + dur + 0.05); };
const air = (B, t, a, dur, f, q = 0.8, atk = 0.01) => { const b = B.c.createBufferSource(), l = B.c.createBiquadFilter(); b.buffer = B.n; b.loop = true; l.type = "bandpass"; l.frequency.value = f; l.Q.value = q; b.connect(l); l.connect(env(B, t, a, dur, atk)); b.start(t, (t * 0.37) % 1.5); b.stop(t + dur + 0.05); };
/** 높은 소리일수록 작게 */
export const ease = (f) => Math.min(1, Math.sqrt(420 / f));
export const FX = {
  /** 판을 한 번 튕긴 소리. 울림은 그 판의 이웃 모드 높이를 쓴다 */
  bell: (B, t, a) => { const [f, side = []] = a, e = ease(f); osc(B, t, f, 0.3 * e, 1.5, "sine", 0.008); osc(B, t, f * 2, 0.05 * e, 0.7); side.forEach((g, i) => osc(B, t, g, (0.07 / (i + 1)) * ease(g), 0.5)); air(B, t, 0.03, 0.06, 2400); },
  stamp: (B, t) => { osc(B, t, 118, 0.3, 0.16); air(B, t, 0.2, 0.07, 900); air(B, t + 0.05, 0.06, 0.2, 3000); },
  pour: (B, t) => air(B, t, 0.05, 0.16, 5200, 0.6, 0.03), shake: (B, t) => { for (let i = 0; i < 4; i++) air(B, t + i * 0.09, 0.12, 0.12, 3600, 0.5, 0.02); },
  tap: (B, t) => { osc(B, t, 210, 0.09, 0.07); air(B, t, 0.03, 0.04, 1800); }, page: (B, t) => air(B, t, 0.09, 0.28, 1700, 0.5, 0.09),
  done: (B, t, f = 400) => [1, 1.25, 1.5, 2].forEach((r, i) => osc(B, t + i * 0.11, Math.min(f, 700) * r, 0.11, 1.1)),
};
/** 이어지는 소리 하나: 고른 음에 아주 옅은 두 배음 */
export function voice(B) { const a = B.c.createOscillator(), b = B.c.createOscillator(), h = B.c.createGain(), g = B.c.createGain(); a.frequency.value = 300; b.frequency.value = 600; h.gain.value = 0.12; g.gain.value = 0; a.connect(g); b.connect(h); h.connect(g); g.connect(B.g); a.start(); b.start(); return { set(f, v, t, k = 0.05) { a.frequency.setTargetAtTime(f, t, 0.02); b.frequency.setTargetAtTime(f * 2, t, 0.02); g.gain.setTargetAtTime(v * ease(f), t, k); } }; }
export function rustle(B) { const s = B.c.createBufferSource(), l = B.c.createBiquadFilter(), g = B.c.createGain(); s.buffer = B.n; s.loop = true; l.type = "bandpass"; l.frequency.value = 4200; l.Q.value = 0.5; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(B.g); s.start(); return { set: (v, t) => g.gain.setTargetAtTime(v, t, 0.08) }; }
/** 판이 크게 떨수록 조금 크게. 듣기 편한 한도를 넘지 않는다 */
export const loud = (rms) => 0.05 + 0.17 * Math.min(1, rms / 180);
let B = null;
export function wake() { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); lim = ctx.createGain(); lim.gain.value = lv(); lim.connect(ctx.destination); B = build(ctx, lim); tone = [voice(B), voice(B)]; hiss = rustle(B); } if (ctx.state === "suspended") ctx.resume().catch(() => 0); }
const lv = () => (on ? Math.min(1, vol) * LIMIT * 2 : 0); export const volume = (v, m) => { vol = v; on = !m; lim?.gain.setTargetAtTime(lv(), ctx.currentTime, 0.06); };
export function drive(fs, rms, busy, run) { window.__dlog?.push([performance.now() / 1000, run ? fs.map((f) => +f.toFixed(1)) : 0, +rms.toFixed(0), +busy.toFixed(3)]); if (!ctx) return; const t = ctx.currentTime; tone.forEach((v, i) => { const f = fs[i]; v.set(f ?? 300, run && f ? loud(rms) / Math.sqrt(fs.length) : 0, t, run ? 0.05 : 0.12); }); hiss.set(run ? Math.min(0.035, busy * 0.09) : 0, t); }
export function play(fx, a) { window.__alog?.push({ t: performance.now() / 1000, fx, a }); if (ctx && ctx.state === "running") FX[fx](B, ctx.currentTime + 0.01, a); }
/* ── 마이크(원할 때만) ── 소리의 높이만 읽고 버린다. 녹음하거나 보내지 않는다 */
let mic = null; export const micOn = () => !!mic;
export async function listen(cb) { wake(); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }), n = ctx.createMediaStreamSource(s), a = ctx.createAnalyser(); a.fftSize = 2048; n.connect(a); const d = new Float32Array(2048); mic = { s, n, id: setInterval(() => { a.getFloatTimeDomainData(d); const f = pitch(d, ctx.sampleRate); if (f) cb(f); }, 60) }; }
export function deaf() { if (!mic) return; clearInterval(mic.id); mic.n.disconnect(); mic.s.getTracks().forEach((x) => x.stop()); mic = null; }
export function pitch(d, sr) { const n = d.length, W = n >> 1; let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; if (Math.sqrt(e / n) < 0.012) return 0; const lo = Math.floor(sr / 1500), hi = Math.min(W - 2, Math.ceil(sr / 118)), D = new Float32Array(hi + 2); let run = 0; for (let k = 1; k <= hi + 1; k++) { let s = 0; for (let i = 0; i < W; i++) { const v = d[i] - d[i + k]; s += v * v; } run += s; D[k] = (s * k) / (run || 1); } for (let k = lo; k <= hi; k++) if (D[k] < 0.12) { while (k < hi && D[k + 1] < D[k]) k++; const a = D[k - 1], b = D[k], c = D[k + 1], q = a + c - 2 * b; return sr / (k + (q ? (a - c) / (2 * q) : 0)); } return 0; }
