// the way on foot from anywhere to anywhere: over the pavement, round the tables, up the alley, down the streets, through the park. The map says where something stands
let W, n, X0, Z0, S; export function map(a, h) { W = a; [n, X0, Z0, S] = h; }
const ix = x => Math.floor((x - X0) / S), iz = z => Math.floor((z - Z0) / S), cost = (i, j) => i < 0 || j < 0 || i >= n || j >= n ? 0 : W[j * n + i], cx = i => X0 + (i + .5) * S, cz = j => Z0 + (j + .5) * S;
export const walkable = (x, z) => cost(ix(x), iz(z));                          // 0 = no, 10 = pavement, 60 = road
export function near_free(x, z, most = 3, road = false) {                      // the closest place to stand
  const a = ix(x), b = iz(z); if (cost(a, b) && (road || cost(a, b) < 50)) return [x, z]; let q = null, qs = 1e9; const R = Math.ceil(most / S); for (let r = 1; r <= R; r++) { if (q && r * S > qs + S) break; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : 2 * r) { const c = cost(a + i, b + j); if (!c || (!road && c > 50)) continue; const X = cx(a + i), Z = cz(b + j), d = Math.hypot(X - x, Z - z) + (c > 12 ? .08 : 0); if (d < qs) { qs = d; q = [X, Z]; } } } return q || (road ? null : near_free(x, z, most, true));
}
export function sight(a, b, most = 1e9, off = null) {                                      // straight there without touching anything; returns what it costs, or 0
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(d / .1)); let s = 0; for (let i = 0; i <= k; i++) { const t = i / k, X = a[0] + (b[0] - a[0]) * t, Z = a[1] + (b[1] - a[1]) * t, c = cost(ix(X), iz(Z)); if (!c || c > most) return 0; s += off ? c + off(X, Z) : c; } return s / (k + 1) * d + 1e-6;
}
let G, F, SEEN, DONE, OFF, HK = new Int32Array(1 << 15), HF = new Float32Array(1 << 15), tick = 0; const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
export function path(a, b, { off = null, road = 1 } = {}) {                     // off(x, z): dearer places, for example where somebody works
  if (!G) { G = new Float32Array(n * n); F = new Int32Array(n * n); OFF = new Float32Array(n * n); SEEN = new Uint16Array(n * n); DONE = new Uint16Array(n * n); } if (++tick > 60000) { SEEN.fill(0); DONE.fill(0); tick = 1; }
  const A = near_free(a[0], a[1], 4, true), B = near_free(b[0], b[1], 4, true); if (!A || !B) return [a, b]; const s = iz(A[1]) * n + ix(A[0]), e = iz(B[1]) * n + ix(B[0]), ei = e % n, ej = (e / n) | 0;
  let m = 0; const push = (k, f) => { if (m === HK.length) { const p = HK, q = HF; HK = new Int32Array(m * 2); HF = new Float32Array(m * 2); HK.set(p); HF.set(q); } let i = m++; while (i) { const p = (i - 1) >> 1; if (HF[p] <= f) break; HK[i] = HK[p]; HF[i] = HF[p]; i = p; } HK[i] = k; HF[i] = f; };
  const pop = () => { const r = HK[0], k = HK[--m], f = HF[m]; let i = 0; while (true) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && HF[c + 1] < HF[c]) c++; if (HF[c] >= f) break; HK[i] = HK[c]; HF[i] = HF[c]; i = c; } HK[i] = k; HF[i] = f; return r; };
  G[s] = 0; F[s] = -1; SEEN[s] = tick; push(s, 0); let ok = false, c = 0;
  while (m && c < 260000) { const q = pop(); if (DONE[q] === tick) continue; DONE[q] = tick; c++; if (q === e) { ok = true; break; } const i = q % n, j = (q / n) | 0, g = G[q]; if (!i || !j || i === n - 1 || j === n - 1) continue;
    for (let d = 0; d < 8; d++) { const u = DX[d], v = DZ[d], k = q + v * n + u; if (DONE[k] === tick) continue; const w = W[k]; if (!w || d > 3 && (!W[q + u] || !W[q + v * n])) continue; const seen = SEEN[k] === tick; if (off && !seen) OFF[k] = off(cx(i + u), cz(j + v)); const t = g + (d > 3 ? 1.4142 : 1) * ((w > 50 ? w * road : w) + (off ? OFF[k] : 0)); if (seen && G[k] <= t) continue; SEEN[k] = tick; G[k] = t; F[k] = q; const x = Math.abs(i + u - ei), y = Math.abs(j + v - ej); push(k, t + 10 * (x > y ? x + .4142 * y : y + .4142 * x)); } }
  if (!ok) return [a, A, B, b]; const P = []; for (let q = e; q >= 0; q = F[q]) P.push([cx(q % n), cz((q / n) | 0)]); P.reverse(); P[0] = A; P[P.length - 1] = B;
  const O = [P[0]], Q = P.map(p => (walkable(...p) || 10) + (off ? off(...p) : 0)); let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 90), m = 0; for (; j > i + 1; j -= j > i + 12 ? 4 : 1) { const w = sight(P[i], P[j], 1e9, off); if (!w) continue; if (!m) m = 1; let l = 0; for (let k = i + 1; k <= j; k++) l += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) * Q[k]; if (w <= l * 1.04 + .5) break; } O.push(P[j]); i = j; }
  if (Math.hypot(A[0] - a[0], A[1] - a[1]) > .05) O.unshift(a); if (Math.hypot(B[0] - b[0], B[1] - b[1]) > .05) O.push(b); if (O.length < 2) O.unshift(a); return O;
}
export function mend(P) {                                                      // a way somebody drew by hand: bend it round whatever stands on it
  const Q = P.map(p => walkable(p[0], p[1]) ? p : null), O = []; let l = null; for (let i = 0; i < P.length; i++) { let p = Q[i]; if (!p) { if (i && i < P.length - 1) continue; O.push(P[i]); l = P[i]; continue; } if (l && walkable(...l) && !sight(l, p)) { const W_ = path(l, p); O.push(...W_.slice(1)); } else O.push(p); l = p; } return O;
}
export const length = P => { let d = 0; for (let i = 1; i < P.length; i++) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return d; };
