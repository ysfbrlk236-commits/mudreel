// MUDREEL - bölgeye özgü hareketli engellerin fiziği (three.js bağımsız)
// tip 1: sallanan asma köprü (Karadeniz), 2: çöken yeraltı şehri tavanı (Kapadokya), 3: çatlayan göl buzu (Erzurum), 4: kuru taş set duvarı (Ege)
const cl = (x, a, b) => x < a ? a : x > b ? b : x, hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
export const TABAN = 4; // rockTop eksi değer veremez: taban bu kadar aşağıda tutulur
export const golC = z => 2.5 * Math.sin(z * .118 + .5); // kalın buzun kıvrılan hattı
export const setL = (q, i) => (i & 1 ? -1 : 1) * 2.3 * (q.ters || 1); // setteki gediğin yolun hangi yanında olduğu

export function asmaKur(o) { return Object.assign(o, { deck: 1, tip: 1, y: o.y - TABAN, sag: .028 * o.rz * 2, d: [0, 0, 0, 0, 0, 0] }); } // yatma, hızı, dalga, hızı, yük yeri, yük
export function cokmeKur(o, sert) { // 3 sütun taş plaka; bir yanı yer yer baştan çökük. yük binen sıra çatlar, birlikte iner
  const nz = Math.round(o.rz * 2 / 2.4), nx = 3, k = [], life = [], hat = []; let c = hs(o.x) < .5 ? -1 : 1, kal = 0, once = 0;
  for (let j = 0; j < nz; j++) { const uc = j < 3 || j > nz - 4; if (!uc && kal-- <= 0) { c = -c; kal = 5; } const acik = uc || kal > 3; // iki sütun hep sağlam; yan değişirken üçü de
    for (let i = 0; i < nx; i++) k.push(acik || i - 1 !== -c ? 1 : 0); const hd = uc ? 0 : c * .85; once += (hd - once) * .5; hat.push(once); const L = 1.62 - sert * .3 + hs(j, 3) * .4; for (let i = 0; i < nx; i++) life.push(L); }
  return Object.assign(o, { deck: 1, tip: 2, y: o.y - TABAN, nx, nz, dz: o.rz * 2 / nz, dx: o.rx * 2 / nx, k0: k, k: k.slice(), hat, life, t: k.map(() => 0), h: k.map(() => 0), v: k.map(() => 0), kir: 0 });
}
export function golKur(o, sert) {
  const cs = 2.7, nx = Math.ceil(o.rx * 2 / cs), nz = Math.ceil(o.rz * 2 / cs), sx = [], sz = [], th = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = -o.rx + (i + .5 + (hs(i, j) - .5) * .62) * cs, z = -o.rz + (j + .5 + (hs(j + 50, i) - .5) * .62) * cs, e = Math.abs(x - golC(z)); sx.push(x); sz.push(z); th.push(e < 2.3 ? 2.3 - sert * .35 + hs(i, j + 9) * .4 : e < 3.6 && hs(i + 5, j) < .3 ? 1.5 : .32 + hs(i, j + 3) * .25); }
  return Object.assign(o, { deck: 1, tip: 3, y: o.y - TABAN, cs, nx, nz, sx, sz, th, g: th.map(() => 0), h: th.map(() => 0), k: th.map(() => 1), kir: 0 });
}
export function golHucre(r, x, z) { const i0 = (x + r.rx) / r.cs | 0, j0 = (z + r.rz) / r.cs | 0; let b = -1, bd = 1e9; for (let j = Math.max(0, j0 - 1); j <= Math.min(r.nz - 1, j0 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(r.nx - 1, i0 + 1); i++) { const q = j * r.nx + i, dx = r.sx[q] - x, dz = r.sz[q] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = q; } } return b; }
export const asmaH = (r, x, z) => { const u = z / r.rz, e = 1 - u * u, D = r.d; return -r.sag * e + e * (-D[0] * x + D[2] * Math.sin(z * .42)) - e * D[5] * Math.exp(-(((z - D[4]) / 5) ** 2)); };
// yerel konum -> tabandan yükseklik (yoksa -1)
export function ozTop(r, x, z) {
  if (Math.abs(x) > r.rx || Math.abs(z) > r.rz) return -1;
  if (r.tip === 1) return TABAN + asmaH(r, x, z);
  if (r.tip === 4) return r.h * (.95 + .05 * Math.sin(x * 4.3 + r.x));
  if (r.tip === 2) { const i = Math.min(r.nx - 1, (x + r.rx) / r.dx | 0), j = Math.min(r.nz - 1, (z + r.rz) / r.dz | 0), q = j * r.nx + i; return r.k[q] !== 1 ? -1 : TABAN + r.h[q] + .035 * Math.sin(q * 2.7); }
  const q = golHucre(r, x, z); return r.k[q] !== 1 ? -1 : TABAN + r.h[q];
}
export const ozZemin = r => r.tip === 1 ? 6 : r.tip === 3 ? 7 : 2;

function sifirla(r) { if (r.tip === 2) { r.k = r.k0.slice(); r.t.fill(0); r.h.fill(0); r.v.fill(0); } else if (r.tip === 3) { r.k.fill(1); r.g.fill(0); r.h.fill(0); } r.kir = 0; r.yeni = 1; }
// L: bölgenin özel engelleri. olay(ad, x, y, z, güç) ses ve toz için
export function ozTick(L, dt, car, zaman, olay = () => { }) {
  const p = car.p, sp = Math.hypot(car.v[0], car.v[2]);
  for (const r of L) {
    if (r.tip === 4) continue; const dx = p[0] - r.x, dz = p[2] - r.z, D = Math.hypot(dx, dz); r.uzak = D; if (D > r.rz + 95) { if (r.kir) sifirla(r); continue; }
    const x = dx * r.c + dz * r.s, z = -dx * r.s + dz * r.c, ust = r.y + TABAN, ic = Math.abs(z) < r.rz + 1.5 && Math.abs(x) < r.rx + 1; r.ic = ic;
    const dunya = (a, b) => [r.x + a * r.c - b * r.s, r.z + a * r.s + b * r.c];
    if (r.tip === 1) { const d = r.d, on = ic && p[1] > ust - r.sag - 1.2 && Math.abs(z) < r.rz, e = on ? 1 - (z / r.rz) ** 2 : 0, ru = .016 * Math.sin(zaman * .83 + r.x) * (1 + .6 * Math.sin(zaman * .21));
      d[1] += (-3.4 * (d[0] - (on ? cl(x, -1.4, 1.4) * .105 * e : 0) - ru) - .62 * d[1]) * dt; d[0] = cl(d[0] + d[1] * dt, -.19, .19);
      d[3] += (-11 * d[2] - (1.1) * d[3] + (on ? Math.max(0, sp - 3.2) * .95 * Math.sin(z * 1.1) : 0)) * dt; d[2] = cl(d[2] + d[3] * dt, -.17, .17);
      d[4] += ((on ? z : d[4]) - d[4]) * Math.min(1, dt * 9); d[5] += ((on ? .24 : 0) - d[5]) * Math.min(1, dt * 3.5); if (on && !r.on) olay('ip', p[0], p[1], p[2], 1); r.on = on; continue; }
    if (!ic) { if (r.kir && (z < -r.rz - 1.5 || Math.abs(z) > r.rz + 45) && (r.bek = (r.bek || 0) + dt) > .8) { sifirla(r); r.bek = 0; } } else r.bek = 0;
    const W = car.wh.map(w => { const a = (w.cx ?? p[0]) - r.x, b = (w.cz ?? p[2]) - r.z; return [a * r.c + b * r.s, -a * r.s + b * r.c, w.touch && !w.off && (w.cy ?? 0) > ust - .75]; });
    if (r.tip === 2) { const cuk = ic && p[1] < ust + .05;
      const S = new Set(); if (ic && !cuk) for (const [a, b, t] of W) if (t && Math.abs(a) <= r.rx && Math.abs(b) <= r.rz) { const j = Math.min(r.nz - 1, (b + r.rz) / r.dz | 0) * r.nx; S.add(j).add(j + 1).add(j + 2); }
      for (let q = 0; q < r.k.length; q++) { if (r.k[q] === 0) continue; const cz = -r.rz + (((q / r.nx) | 0) + .5) * r.dz, cx = -r.rx + ((q % r.nx) + .5) * r.dx, yuk = S.has(q);
        if (r.k[q] === 1) { if (cuk && r.h[q] === 0) { r.k[q] = 2; r.t[q] = -.05 * Math.max(0, Math.abs(cz - z)); r.kir = 1; continue; } // aşağı düşünce kalan tavan da iner, üstte takılacak bir şey kalmaz
          if (yuk || r.t[q] > .25) { const o = r.t[q]; r.t[q] += dt * (yuk ? 1 : .8); r.kir = 1; if (o < .02) { const [X, Z] = dunya(cx, cz); olay('catla', X, ust, Z, .5); } } if (r.t[q] > r.life[q]) { if (r.h[q] === 0) { const [X, Z] = dunya(cx, cz); olay('cok', X, ust - .3, Z, 1); } r.v[q] = Math.min(2.6, r.v[q] + 6 * dt); r.h[q] -= r.v[q] * dt; if (r.h[q] < -1.5) r.k[q] = 2; } }
        else if (r.k[q] === 2 && r.h[q] > -1.6) { if ((r.t[q] += dt) > 0) { if (r.h[q] === 0) { const [X, Z] = dunya(cx, cz); olay('cok', X, ust - .3, Z, .6); } r.v[q] += 9.8 * dt; r.h[q] = Math.max(-1.61, r.h[q] - r.v[q] * dt); } } }
      continue; }
    // buz: yavaş geçen ve duran araç daha çok zorlar; suya düşen araç önündeki buzu kırarak ilerler
    { const su = ic && W.some(w => w[2] === false) && p[1] < ust + .42, hz = 1 / (.55 + Math.min(sp, 9) * .26);
      const zor = (q, d) => { if (q < 0 || r.k[q] !== 1 || r.g[q] >= 1) return; const o = r.g[q]; r.g[q] = Math.min(1, o + d / r.th[q]); r.kir = 1; if (o < .35 && r.g[q] >= .35) olay('buz', ...yer(q), .5); if (r.g[q] >= 1) olay('kir', ...yer(q), 1); }, yer = q => { const [X, Z] = dunya(r.sx[q], r.sz[q]); return [X, ust, Z]; };
      if (ic) for (const [a, b, t] of W) if (t && Math.abs(a) < r.rx && Math.abs(b) < r.rz) zor(golHucre(r, a, b), dt * hz);
      if (su) for (let q = 0; q < r.k.length; q++) { const a = r.sx[q] - x, b = r.sz[q] - z; if (a * a + b * b < 26) zor(q, dt * 9 * r.th[q]); }
      for (let q = 0; q < r.k.length; q++) if (r.g[q] >= 1 && r.k[q] !== 0) { r.h[q] -= dt * (su ? 1.6 : .75); if (r.k[q] === 1 && r.h[q] < (su ? -.12 : -.34)) r.k[q] = 2; if (r.h[q] < -.62) r.k[q] = 0; } }
  }
}
