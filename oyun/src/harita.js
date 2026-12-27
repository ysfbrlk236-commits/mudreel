// MUDREEL - elle çizilmiş harita: kampın çevresi ve çarpılar. Oyuncunun yeri yazmaz, araziye bakıp bulunur
import * as T from './terrain.js';
export function haritaci($, snd) {
  const HR = { on: 0 }, N = 420, M = 92, cl = T.clamp;
  function zemin(x, q, P) {
    x.fillStyle = '#ecdcb4'; x.fillRect(0, 0, N, N); const w0 = 3, n = N / w0; let up = [];
    for (let j = 0; j < n; j++) { let sol = 0; const sat = []; for (let i = 0; i < n; i++) { const X = cl(q.x - M + i * w0 * 2 * M / N, -511, 511), Z = cl(q.z - M + j * w0 * 2 * M / N, -511, 511), h = T.gridH(X, Z); sat.push(h); if (T.waterAt(X, Z) > h) { x.fillStyle = '#9fc4c8'; x.fillRect(i * w0, j * w0, w0, w0); } else { const a = Math.floor(h / 3); if (i && a !== Math.floor(sol / 3) || j && a !== Math.floor(up[i] / 3)) { x.fillStyle = a % 3 ? '#cbb07a' : '#a9874f'; x.fillRect(i * w0, j * w0, 2, 2); } } sol = h; } up = sat; }
    x.lineCap = x.lineJoin = 'round'; const cz = (L, r, k, d = []) => { x.strokeStyle = r; x.lineWidth = k; x.setLineDash(d); x.beginPath(); let on = 0; for (const [X, Z] of L) { if (Math.abs(X - q.x) > M || Math.abs(Z - q.z) > M) { on = 0; continue; } const p = P(X, Z); on ? x.lineTo(...p) : x.moveTo(...p); on = 1; } x.stroke(); x.setLineDash([]); }, yol = T.PATH.map(p => [p.x, p.z]); cz(yol, '#8a5f3a', 7); cz(yol, '#ecdcb4', 2.5); if (q.P) cz(q.P, '#8a5f3a', 3, [7, 7]);
    x.strokeStyle = '#6f7f4a'; x.lineWidth = 1.7; const ic = (o, k) => Math.abs(o.x - q.x) < M - k && Math.abs(o.z - q.z) < M - k; for (const t of T.TREES) if (ic(t, 3)) { const [a, b] = P(t.x, t.z); x.beginPath(); if (t.leaf) x.arc(a, b - 3, 4.2, 0, 7); else { x.moveTo(a - 4, b + 3); x.lineTo(a, b - 7); x.lineTo(a + 4, b + 3); } x.stroke(); }
    x.fillStyle = '#8f8478'; for (const r of T.ROCKS) if (!r.log && !r.deck && r.rx > 1.5 && ic(r, 3)) { const [a, b] = P(r.x, r.z); x.beginPath(); x.ellipse(a, b, r.rx * 2.4, r.rx * 1.7, .3, 0, 7); x.fill(); }
    { const [a, b] = P(q.x, q.z); x.strokeStyle = '#46301f'; x.lineWidth = 4; x.beginPath(); x.moveTo(a - 13, b + 9); x.lineTo(a, b - 13); x.lineTo(a + 13, b + 9); x.closePath(); x.fillStyle = '#e0922f'; x.fill(); x.stroke(); } // çadır
    x.strokeStyle = x.fillStyle = '#46301f'; x.lineWidth = 3; x.beginPath(); x.moveTo(N - 34, 62); x.lineTo(N - 34, 30); x.stroke(); x.beginPath(); x.moveTo(N - 42, 36); x.lineTo(N - 34, 20); x.lineTo(N - 26, 36); x.fill(); x.font = '900 20px Karton,sans-serif'; x.textAlign = 'center'; x.fillText('K', N - 34, 82);
  }
  HR.ac = (o, v = !HR.on) => { HR.on = v ? 1 : 0; $('harita').hidden = !v; if (!v) return; snd.tik(.2, 1.5); const x = $('haritaC').getContext('2d'), q = o.q, P = (X, Z) => [N / 2 + (X - q.x) / M * N / 2, N / 2 + (Z - q.z) / M * N / 2]; if (HR.o !== o) { HR.o = o; zemin(x, q, P); HR.k = x.getImageData(0, 0, N, N); } x.putImageData(HR.k, 0, 0); x.lineCap = 'round';
    for (const w of o.W) { const [a, b] = P(w.x, w.z); x.strokeStyle = w.on ? '#c4432e' : '#8a7558'; x.lineWidth = w.on ? 7 : 4; x.beginPath(); x.moveTo(a - 9, b - 9); x.lineTo(a + 9, b + 8); x.moveTo(a + 9, b - 9); x.lineTo(a - 8, b + 9); x.stroke(); } };
  return HR;
}
