import { REGIONS } from './regions.js';
import BAR from './bariyer.js';
import { ozTop, ozZemin, asmaKur, cokmeKur, golKur, golC, golHucre, setL } from './ozel.js';
export { REGIONS };
// COR - arazi: yükseklik, zemin türleri, kayalar, parkur istasyonları (three.js bağımsız)
export const SIZE = 1024, N = 1024, HALF = SIZE / 2, CELL = SIZE / N, V = N + 1;
export let WL = new Float32Array(V * V);           // köşe başına su seviyesi (-999: yok)
export let LV = { bodies: [], secs: [], total: 0 };

// ---- gürültü ----
function hash(ix, iz, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, z, s = 1) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = hash(ix, iz, s), b = hash(ix + 1, iz, s), c = hash(ix, iz + 1, s), d = hash(ix + 1, iz + 1, s);
  return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1;
}
export function fbm(x, z, o = 4, s = 1) {
  let v = 0, a = 1, f = 1;
  for (let i = 0; i < o; i++) { v += a * noise(x * f, z * f, s + i * 17); a *= .5; f *= 2.03; }
  return v;
}
export function rng(seed) { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- zemin türleri ---- mu: tutunma, muk: kayarken, rr: yuvarlanma direnci, sink: batma (m), dig: patinajda kazma
export const SURF = [
  { ad: 'Çayır', mu: .78, muk: .58, rr: .035, sink: .012, dig: .02, dust: 0 },
  { ad: 'Toprak yol', mu: .86, muk: .68, rr: .022, sink: .006, dig: .02, dust: 1 },
  { ad: 'Kaya', mu: 1.02, muk: .82, rr: .015, sink: 0, dig: 0, dust: .15 },
  { ad: 'Çamur', mu: .50, muk: .36, rr: .085, sink: .11, dig: .20, dust: 2 },
  { ad: 'Çakıl', mu: .74, muk: .60, rr: .035, sink: .02, dig: .05, dust: .4 },
  { ad: 'Moloz', mu: .66, muk: .50, rr: .045, sink: .035, dig: .10, dust: .8 },
  { ad: 'Kütük', mu: .70, muk: .52, rr: .015, sink: 0, dig: 0, dust: 0 },
  { ad: 'Buz', mu: .2, muk: .12, rr: .01, sink: 0, dig: 0, dust: 0 },
];
const SURF0 = SURF.map(q => ({ ...q })); export let REG = REGIONS[0];
export const S_GRASS = 0, S_DIRT = 1, S_ROCK = 2, S_MUD = 3, S_GRAVEL = 4, S_SCREE = 5, S_LOG = 6, S_ICE = 7;

// ---- yol ----
export let PATH = [], STATIONS = [];
const spline = (C, closed, k) => { const out = [], n = C.length, m = closed ? n : n - 1, g = i => closed ? C[(i + n) % n] : C[clamp(i, 0, n - 1)];
  for (let i = 0; i < m; i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); for (let j = 0; j < k; j++) { const t = j / k, f = q => .5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t * t * t); out.push({ x: f(0), z: f(1), u: i + t }); } } if (!closed) out.push({ x: C[n - 1][0], z: C[n - 1][1], u: m }); return out; };
function finish(L, closed) { PATH.length = 0; let s = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[i + 1] || (closed ? L[0] : null); a.s = s; if (b) { const d = Math.hypot(b.x - a.x, b.z - a.z); s += d; a.tx = (b.x - a.x) / d; a.tz = (b.z - a.z) / d; } else { a.tx = L[i - 1].tx; a.tz = L[i - 1].tz; } PATH.push(a); } PATH.len = s; }
let CD = null; const CN = 129, CS = SIZE / (CN - 1);
let NI = null; // ızgara köşesi -> en yakın yol noktası
function nearIndex() { NI = new Int32Array(CN * CN); for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = i * CS - HALF, z = j * CS - HALF; let d = 1e18, b = 0; for (let k = 0; k < PATH.length; k += 2) { const p = PATH[k], q = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (q < d) { d = q; b = k; } } NI[j * CN + i] = b; }
  for (const p of PATH) { let d = 1e9; for (let k = 0; k < PATH.length; k += 3) { const q = PATH[k]; if (Math.abs(q.s - p.s) < 95) continue; const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) d = e; } p.clr = d / 2; }           // komşu yol koluna uzaklığın yarısı
  const c = PATH.map(p => p.clr); PATH.forEach((p, i) => { let m = 1e9; for (let o = -20; o <= 20; o++) m = Math.min(m, c[clamp(i + o, 0, c.length - 1)]); p.clr = m; }); }
export function pathNear(x, z) {
  const nP = PATH.length, gi = clamp((x + HALF) / CS | 0, 0, CN - 2), gj = clamp((z + HALF) / CS | 0, 0, CN - 2); let d = 1e18, bi = 0, pr = -99;
  for (let c = 0; c < 4; c++) { const k = NI[(gj + (c >> 1)) * CN + gi + (c & 1)]; if (Math.abs(k - pr) < 3) continue; pr = k; for (let i = Math.max(0, k - 14), e = Math.min(nP - 1, k + 14); i <= e; i++) { const p = PATH[i], q = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (q < d) { d = q; bi = i; } } }
  let bd = 1e9, r = null; // iki komşu parçaya kesintisiz izdüşüm
  for (let j = -1; j <= 0; j++) { let i = bi + j; if (i < 0 || i >= nP - 1) continue; const a = PATH[i], b = PATH[(i + 1) % nP], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), ex = x - a.x - dx * t, ez = z - a.z - dz * t, q = ex * ex + ez * ez; if (q < bd) { bd = q; const l = Math.sqrt(l2); r = { a, t, l, la: Math.sign(ex * dz - ez * dx) * Math.sqrt(q) }; } }
  return { d: Math.sqrt(bd), u: r.a.u + r.t / 24, s: r.a.s + r.t * r.l, lat: r.la, p: PATH[bi] };
}

// doğal (yolsuz) yükseklik - dış dağlar da bunu kullanır
export function baseHeight(x, z) {
  const r = Math.hypot(x, z); let e, nd;
  if (CD && Math.abs(x) <= HALF && Math.abs(z) <= HALF) { const gx = clamp((x + HALF) / CS, 0, CN - 1.001), gz = clamp((z + HALF) / CS, 0, CN - 1.001), i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = (j * CN + i) * 2, f = q => (CD[k + q] * (1 - fx) + CD[k + 2 + q] * fx) * (1 - fz) + (CD[k + CN * 2 + q] * (1 - fx) + CD[k + CN * 2 + 2 + q] * fx) * fz; e = f(0); nd = f(1); }
  else { e = E(x, z); nd = near(x, z); }
  return e + (REG.amp || 8) * fbm(x * .012 + 9 + REG.id * 17, z * .012, 4, 4) * smooth(10, 60, nd) + 1.0 * fbm(x * .05, z * .05, 3, 9) + (REG.mount || 1) * smooth(470, 1300, r) * (70 + 380 * (1.06 - Math.sqrt(noise(x * .0021 + 3, z * .0021, 41) ** 2 + .012)) ** 2 * .9 + 26 * fbm(x * .012, z * .012, 3, 47));
}
// ================= UZUN PARKURLAR (Ege) =================
const E = (x, z) => { let a = 0, b = 0; for (const p of LV.es) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) + 260, w = 1 / (d * d); a += w * p.y; b += w; } return a / b; };
const near = (x, z) => { let d = 1e9; for (const p of LV.es) { const q = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (q < d) d = q; } return Math.sqrt(d); };
const rows = (zs, x0, x1, sd, flip) => { const o = []; zs.forEach((z, r) => { const n = 6; for (let i = 0; i <= n; i++) { const t = r % 2 ? 1 - i / n : i / n, x = mix(x0, x1, t) + (i && i < n ? 9 * noise(i * 1.7, r * 2.3, sd) : 0), zz = z + (i && i < n ? 25 * noise(i * 1.3 + 5, r * 3.1, sd + 1) : 0); o.push(flip ? [zz, x] : [x, zz]); } }); return o; };
const spiral = (r0, r1, turns, a0) => { const o = [], n = Math.round(turns * 11); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * turns * 6.283, r = mix(r0, r1, Math.pow(t, .82)) + (i && i < n ? 6 * noise(i * 1.9, 3, 71) : 0); o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };
const D = (n = 16) => ({ t: 'rest', len: n });
const shift = (L, x, z) => L.map(p => [p[0] + x, p[1] + z]);
// t: tür, len: metre, deg: eğim, diğerleri türe özel. ad: kontrol noktası adı, not: ipucu
const PARTS = [
  { ad: 'Kamp Yolu', k: 1, secs: [D(16), { t: 'moguls', len: 44, a: .26, ad: 'Küçük Tümsekler', not: '2. vites, yavaş geç' }, D(), { t: 'side', len: 40, deg: 15, ad: 'Hafif Eğim', not: 'Direksiyonu yumuşak kullan' }, D(), { t: 'rocks', len: 46, n: 46, smin: .3, smax: .7, h: .26, ad: 'İlk Kayalar', not: '1. vitese düş (G)' }, D(), { t: 'climb', len: 40, deg: 20, surf: 1, ad: 'İlk Yokuş', not: '2. vites, sabit gaz' }] },
  { k: 1.18, ad: 'Dere Boyu' , secs: [
    D(14), { t: 'ruts', len: 74, a: .34, ad: 'Derin İzler', not: 'Tekeri izin üstünde tut' }, D(), { t: 'ford', len: 46, dep: .62, ad: 'İlk Geçit', not: 'Yavaş gir, dalga aracın önünde kalsın' }, D(), { t: 'climb', len: 46, deg: 24, surf: 0, ad: 'Çayır Yokuşu', not: 'Çim kaygan, gazı yumuşak ver' }, D(), { t: 'logs', len: 58, n: 7, r: .19, ad: 'Kütük Yolu', not: 'Tek tek, dik açıyla geç' }, D(), { t: 'mud', len: 66, dep: .3, ad: 'Bataklık', not: 'Kilitle, havayı indir, durma' }, D(), { t: 'twist', len: 66, deg: 17, ad: 'Burgu', not: 'Araç bir sağa bir sola yatacak' }, D(18), { t: 'camp', len: 22, ad: 'Söğüt Kampı', not: 'Durursan araç tamir edilir' },
    { t: 'climb', len: 42, deg: -26, surf: 1, ad: 'Çamurlu İniş', not: 'L vites ve motor freni' }, D(), { t: 'ford', len: 52, dep: .82, rocks: 26, ad: 'Taşlı Geçit', not: 'Suyun altında kaya var' }, D(), { t: 'rocks', len: 72, n: 95, smin: .4, smax: .95, h: .30, ad: 'Dere Yatağı', not: 'Tekeri kayanın üstüne çıkar, araya sokma' }, D(), { t: 'mud', len: 60, dep: .4, up: 9, ad: 'Çamur Rampa', not: 'Takılırsan vinç kullan (E)' }, D(), { t: 'side', len: 62, deg: 25, ad: 'Kıyı Eğimi', not: 'Yavaş ve düz' }, D(), { t: 'logs', len: 56, n: 8, r: .26, skew: .5, ad: 'Çapraz Kütükler', not: 'Karın altını kolla' }, D(), { t: 'ford', len: 58, dep: .95, ad: 'Derin Geçit', not: 'Durursan su motoru boğar' }, D(), { t: 'rocks', len: 64, n: 85, smin: .4, smax: .9, h: .30, deg: 11, ad: 'Taşlı Çıkış', not: 'Bir teker boşa düşerse kilitle' }, D(), { t: 'ruts', len: 70, a: .46, ad: 'Traktör İzleri', not: 'İzden çıkmak zor, erken karar ver' }, D(), { t: 'climb', len: 52, deg: 31, surf: 1, ad: 'Son Rampa', not: 'L vites, kilit, 14 psi' }, D(10), { t: 'view', len: 26, ad: 'Söğüt Tepesi', not: 'Başardın, şimdi bak' }] },
  { k: 1.27, ad: 'Kırık Sırt' , secs: [
    D(14), { t: 'moguls', len: 62, a: .34, ad: 'Çapraz Tümsek', not: 'Tekerler havada kalacak' }, D(), { t: 'climb', len: 50, deg: 25, surf: 5, ad: 'Moloz Yokuş', not: 'Zemin kayıyor, patinaj kazar' }, D(), { t: 'ledge', len: 92, side: 1, w: 2.5, ad: 'Uçurum Yolu', not: 'Sola yakın kal' }, D(), { t: 'twist', len: 78, deg: 21, ad: 'Sert Burgu', not: 'Çok yavaş' }, D(), { t: 'trench', len: 60, n: 5, dep: .5, ad: 'Hendekler', not: 'Çapraz gir, teker teker geç' }, D(), { t: 'ridge', len: 84, w: 2.3, ad: 'Bıçak Sırtı', not: 'İki yan da boşluk' }, D(18), { t: 'camp', len: 22, ad: 'Kartal Kampı', not: 'Durursan araç tamir edilir' },
    { t: 'side', len: 66, deg: 28, ad: 'Büyük Yan Eğim', not: 'Aşağı kayarsan direksiyonu aşağı kır' }, D(), { t: 'climb', len: 48, deg: -31, surf: 5, ad: 'Moloz İniş', not: 'Frene basma, vites tutsun' }, D(), { t: 'ledge', len: 88, side: -1, w: 2.3, n: 26, smin: .35, smax: .65, h: .20, ad: 'Taşlı Uçurum', not: 'Sağa yakın kal' }, D(), { t: 'steps', len: 46, n: 7, h: .42, ad: 'Kırık Basamak', not: 'Ön tekerleri birlikte çıkar' }, D(), { t: 'ridge', len: 80, w: 2.1, tw: 8, ad: 'Eğri Sırt', not: 'Sırt sağa sola yatıyor' }, D(), { t: 'logs', len: 56, n: 7, r: .24, skew: .6, ad: 'Rüzgâr Devriği', not: 'Çapraz kütük aracı kaydırır' }, D(), { t: 'twist', len: 70, deg: 20, n: 16, smin: .35, smax: .6, h: .2, ad: 'Taşlı Yalpa', not: 'Yatarken kayaya çıkma' }, D(), { t: 'climb', len: 50, deg: 33, surf: 1, ad: 'Sırt Çıkışı', not: 'Ön hafifler, gazı kesme' }, D(10), { t: 'view', len: 26, ad: 'Kırık Zirve', not: 'Nefesini tut' }] },
  { k: 1.34, ad: 'Taş Ocağı' , secs: [
    D(14), { t: 'rocks', len: 78, n: 110, smin: .45, smax: 1.05, h: .34, ad: 'Döküntü', not: 'Çizgini önceden seç' }, D(), { t: 'steps', len: 52, n: 8, h: .46, ad: 'Ocak Merdiveni', not: 'L, kilit, düşük hava' }, D(), { t: 'trench', len: 66, n: 6, dep: .6, ad: 'Derin Hendek', not: 'Tamponu vurma' }, D(), { t: 'rocks', len: 66, n: 74, smin: .45, smax: .95, h: .28, deg: 11, ad: 'Kaya Rampası', not: 'Takılırsan geri al, yeni çizgi dene' }, D(), { t: 'ledge', len: 80, side: 1, w: 2.4, n: 24, smin: .4, smax: .7, h: .22, ad: 'Ocak Kenarı', not: 'Kayaya vurunca uçuruma itilirsin' }, D(18), { t: 'camp', len: 22, ad: 'Ustabaşı Kampı', not: 'Durursan araç tamir edilir' },
    { t: 'climb', len: 46, deg: -30, surf: 2, ad: 'Taş İniş', not: 'Burnunu düz tut' }, D(), { t: 'ford', len: 54, dep: .8, rocks: 44, ad: 'Ocak Gölü', not: 'Kayalar suyun altında' }, D(), { t: 'rocks', len: 88, n: 130, smin: .5, smax: 1.25, h: .37, ad: 'Dev Bahçe', not: 'Vinç yanında' }, D(), { t: 'twist', len: 64, deg: 16, n: 20, smin: .35, smax: .6, h: .18, ad: 'Taşlı Burgu', not: 'Yatarken kayaya çıkma' }, D(), { t: 'steps', len: 54, n: 8, h: .56, ad: 'Büyük Merdiven', not: 'Hız değil, tutuş' }, D(), { t: 'mud', len: 60, dep: .38, up: 6, ad: 'Ocak Balçığı', not: 'İvmeni koru' }, D(), { t: 'ridge', len: 74, w: 2.3, tw: 6, ad: 'Hafriyat Sırtı', not: 'İki yan boş' }, D(), { t: 'climb', len: 50, deg: 34, surf: 2, ad: 'Kaya Duvarı', not: 'Kaya iyi tutar, güven' }, D(10), { t: 'view', len: 26, ad: 'Ocak Başı', not: 'Aşağıya bak' }] },
  { k: 1.4, ad: 'Kor Zirvesi' , secs: [
    D(14), { t: 'mud', len: 64, dep: .36, ad: 'Etek Çamuru', not: 'Hız kesmeden, patinajsız' }, D(), { t: 'climb', len: 48, deg: 27, surf: 0, ad: 'İlk Sırt', not: 'Çim ve eğim' }, D(), { t: 'logs', len: 60, n: 8, r: .26, skew: .4, ad: 'Devrik Orman', not: 'Tek tek' }, D(), { t: 'ledge', len: 96, side: 1, w: 2.3, ad: 'Dağ Yolu', not: 'Dağa yakın kal' }, D(), { t: 'rocks', len: 76, n: 105, smin: .5, smax: 1.1, h: .34, deg: 8, ad: 'Çığ Yatağı', not: 'Sabır' }, D(), { t: 'climb', len: 50, deg: 26, surf: 5, ad: 'Moloz Kulvar', not: 'Kazma, yumuşak gaz' }, D(18), { t: 'camp', len: 22, ad: 'Bulut Kampı', not: 'Durursan araç tamir edilir' },
    { t: 'twist', len: 78, deg: 22, ad: 'Zirve Burgusu', not: 'Bir teker hep havada' }, D(), { t: 'trench', len: 62, n: 5, dep: .6, up: 5, ad: 'Buz Çatlakları', not: 'Çapraz gir' }, D(), { t: 'ledge', len: 92, side: 1, w: 2.1, n: 26, smin: .35, smax: .65, h: .2, up: 9, ad: 'Rüzgâr Yolu', not: 'En dar yol burası' }, D(), { t: 'steps', len: 56, n: 9, h: .52, ad: 'Dev Basamak', not: 'L, kilit, 14 psi' }, D(), { t: 'ridge', len: 86, w: 2.1, tw: 9, up: 6, ad: 'Zirve Sırtı', not: 'Aşağı bakma' }, D(), { t: 'rocks', len: 70, n: 95, smin: .5, smax: 1.1, h: .33, deg: 9, ad: 'Zirve Altı', not: 'Vinci hazır tut' }, D(), { t: 'side', len: 60, deg: 27, ad: 'Karlık Eğimi', not: 'Devrilme sınırındasın' }, D(), { t: 'climb', len: 54, deg: 34, surf: 2, ad: 'Kor Duvarı', not: 'Son duvar' }, D(8), { t: 'view', len: 24, ad: 'Kor Zirvesi', not: 'Dünya senin' }] },
];
const ramp = (t, r = .22) => t <= 0 ? 0 : t >= 1 ? 1 : t < r ? t * t / (2 * r * (1 - r)) : t > 1 - r ? 1 - (1 - t) * (1 - t) / (2 * r * (1 - r)) : (t - r / 2) / (1 - r);
function secH(q, s) {
  const t = clamp((s - q.s0) / q.len, 0, 1);
  if (q.t === 'river') return q.y0 - (.95 + q.dep) * smooth(.02, .2, t) * (1 - smooth(.8, .98, t));
  if (q.t === 'set') return q.y0 + (q.y1 - q.y0) * t;
  if (q.t === 'chase') return q.y0 + (q.y1 - q.y0) * ramp(t, .1);
  if (q.t === 'ford') { const e = smooth(0, .32, t) * (1 - smooth(.68, 1, t)); return q.y0 - (1.5 + q.dep) * e; }
  return q.y0 + (q.y1 - q.y0) * ramp(t);
}
const secAt = s => { const L = LV.secs; let a = 0, b = L.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (L[m].s0 <= s) a = m; else b = m - 1; } return L[a]; };
export let PARTN = []; // bölge adları (yol boyunca)
// yeni bölgeler: şablonları yolun sonuna kadar diz
function compose() {
  const Q = [{ t: 'rest', len: 22 }], T = PATH.len - 40, r = rng(REG.seed), L = REG.seq.split(/\s+/).filter(Boolean); let y = REG.y0, s = 22, since = 0;
  const est = L.reduce((a, k) => a + (REG.kit[k]?.len || 0), 0), nr = L.length + 2, gap = Math.max(16, (T - 60 - est) / nr);
  L.forEach((name, i) => { if (name === '|') { Q.push({ t: 'camp', len: 24, ad: '.' }, { t: 'rest', len: gap * .6 }); s += 24 + gap * .6; since = 0; return; }
    const q = { ...REG.kit[name] }, f = i / L.length, K = .88 + .46 * f; q.len *= .94 + r() * .14;
    if (q.smin) { q.h *= K; q.smax *= .5 + K * .5; } if (q.t === 'steps' || q.t === 'slabs') q.h *= .5 + K * .5; if (q.dep) q.dep *= .6 + K * .4; if (q.t === 'logs') q.r *= K; if (q.a && q.t !== 'flow') q.a *= .72 + K * .28; if (q.w) q.w *= 1.08 - K * .1; if (['twist', 'side', 'slide', 'ice'].includes(q.t)) q.deg *= .8 + K * .2; if (q.side && r() < .5) q.side *= -1;
    if (q.t === 'climb') { q.deg += (K - 1) * 4; const dh = Math.tan(q.deg * .01745) * q.len * .78, w = REG.want((s + q.len) / T); if (Math.abs(y - dh - w) < Math.abs(y + dh - w)) q.deg *= -1; }
    q.ad = '.'; Q.push(q); y += q.t === 'climb' ? Math.tan(q.deg * .01745) * q.len * .78 : q.t === 'steps' || q.t === 'terrace' ? q.n * q.h : q.up || 0; s += q.len; if (q.t === 'cokme' || q.t === 'gol') q.zor = f;
    const d = gap * (.7 + r() * .6); y += clamp(REG.want((s + d) / T) - y, -.2 * d, .2 * d); Q.push({ t: 'rest', len: d }); s += d; });
  Q.push({ t: 'view', len: REG.id < 3 ? 70 : 30, ad: '.' }); Q.forEach(q => q.part = 0); return Q;
}
// Ege'de tekrar eden engellerin yerine geçenler
const SWAP = { 'Taşlı Çıkış': { t: 'slabs', len: 58, n: 15, h: .34 }, 'Traktör İzleri': { t: 'flow', len: 110, a: .5 }, 'Derin Geçit': { t: 'river', len: 84, dep: .42, n: 34, smin: .35, smax: .75, h: .24 }, 'Rüzgâr Devriği': { t: 'gap', len: 100, g: 3.2 }, 'Taşlı Yalpa': { t: 'pipe', len: 100, n: 3 }, 'Taşlı Burgu': { t: 'slalom', len: 104, n: 4 }, 'Ocak Balçığı': { t: 'beams', len: 40 }, 'Çığ Yatağı': { t: 'roll', len: 74, deg: 9 }, 'Derin Hendek': { t: 'tunnel', len: 74 }, 'Etek Çamuru': { t: 'flow', len: 110, a: .5 }, 'Zirve Altı': { t: 'slabs', len: 60, n: 16, h: .36 },
  'Son Rampa': { t: 'climb', len: 60, deg: 26, surf: 1, gy: .5 }, 'Sert Burgu': { t: 'vee', len: 74, a: .40 }, 'Büyük Yan Eğim': { t: 'fork', len: 78 }, 'Eğri Sırt': { t: 'crest', len: 76, n: 4, h: 2.0 }, 'Sırt Çıkışı': { t: 'climb', len: 58, deg: 27, surf: 1, oc: 11 },
  'Kaya Rampası': { t: 'climb', len: 66, deg: 20, surf: 2, kd: .62, kn: 10 }, 'Dev Bahçe': { t: 'pits', len: 66, dep: .62 }, 'Hafriyat Sırtı': { t: 'crest', len: 72, n: 4, h: 2.2 }, 'Kaya Duvarı': { t: 'climb', len: 60, deg: 26, surf: 2, kd: .74, kn: 9 },
  'İlk Sırt': { t: 'set', len: 98, n: 5, h: 1.05, ters: -1 }, 'Çayır Yokuşu': { t: 'set', len: 74, n: 4, h: .8 }, 'Moloz Yokuş': { t: 'set', len: 92, n: 5, h: .92, ters: -1 }, 'Devrik Orman': { t: 'fork', len: 82 }, 'Zirve Burgusu': { t: 'vee', len: 84, a: .46 }, 'Dev Basamak': { t: 'climb', len: 64, deg: 22, surf: 2, kd: .8, kn: 9 }, 'Karlık Eğimi': { t: 'pits', len: 62, dep: .7 }, 'Moloz Kulvar': { t: 'climb', len: 56, deg: 24, surf: 5, oc: 10 } };
function setup() {
  Object.assign(LV, { bodies: [], secs: [], oz: [] }); PARTN.length = 0;
  const C = REG.id ? REG.ctrl() : [...shift(rows([110, 0, -110], -195, 195, 11), -255, -320), [28, -468], ...shift(rows([-150, -15, 120], -175, 170, 23, true), 260, -260), [455, -60], ...shift(rows([-190, -80, 35], 195, -180, 37), 255, 235), [30, 262], ...shift(spiral(196, 10, 2.05, .05), -245, 245)];
  finish(spline(C, false, 40), false); PATH.forEach((p, i) => p.i = i); nearIndex(); STATIONS.length = 0;
  // bölümleri uç uca diz, artan yolu dinlenme sürüşlerine dağıt
  const Q = REG.id ? compose() : []; if (!REG.id) PARTS.forEach((L, pi) => { L.secs.forEach((q0, j) => { const q = { ...(SWAP[q0.ad] ? { ...SWAP[q0.ad], ad: q0.ad } : q0), part: pi }, K = SWAP[q0.ad] ? 1 : L.k; if (q.t === 'view') { if (pi < PARTS.length - 1) q.mid = 1; else q.len = 70; } if (q.smin) { q.h *= K; q.smax *= .5 + K * .5; } if (q.t === 'steps') q.h *= K; if (q.t === 'trench' || q.t === 'mud') q.dep *= K; if (q.t === 'logs') q.r *= K; if (q.a) q.a *= K; if (q.w) q.w *= .88; if (q.t === 'twist' || q.t === 'side') q.deg += (K - 1) * 11; if (q.t === 'climb') q.deg += Math.sign(q.deg) * (K - 1) * 5; Q.push(q); }); });
  const sum = Q.reduce((a, q) => a + q.len, 0), R = Q.filter(q => q.t === 'rest'), ex = (PATH.len - 4 - sum) / R.length; if (ex < 0) console.warn('yol kısa', ex); R.forEach(q => q.len += Math.max(0, ex)); LV.extra = ex;
  let s = 0, y = REG.y0 ?? 8; const T = PATH.len, want = REG.id ? s => REG.want(s / T) : s => { const t = s / T; return t < .3 ? 8 + t / .3 * 30 : t < .55 ? 38 + (t - .3) / .25 * 26 : t < .78 ? 64 - (t - .55) / .23 * 16 : 48 + (t - .78) / .22 * 92; };
  for (const q of Q) { q.s0 = s; q.y0 = y; if (s === 0 && REG.id) y += 0; else if (q.t === 'rest') y += clamp(want(s) - y, -(REG.id ? .2 : .15) * q.len, (REG.id ? .2 : .15) * q.len); else y += q.t === 'climb' || q.t === 'rocks' && q.deg ? Math.tan(q.deg * Math.PI / 180) * q.len * .78 : q.t === 'steps' || q.t === 'terrace' || q.t === 'set' ? q.n * q.h : q.t === 'chase' ? -q.len * .085 : q.up || 0; q.y1 = y; s += q.len; LV.secs.push(q); }
  LV.total = s;
  // ara yollar: her biri başka türlü bozuk; sınıra yakınlar ve hız isteyen geçişlerin önü sakin kalır
  { const r = rng(4400 + REG.id); let last = -1; LV.secs.forEach((q, i) => { if (q.t !== 'rest') return; q.ch = -1; const nx = LV.secs[i + 1], pv = LV.secs[i - 1]; q.ph = r() * 6.283; q.sd = r() < .5 ? -1 : 1; q.k = Math.min(1, .55 + .75 * q.s0 / LV.total) * (REG.snow ? .8 : 1); let c = r() * 7 | 0; if (c === last) c = (c + 1 + (r() * 5 | 0)) % 7; if (q.len < 13 || q.s0 < 90 || q.s0 + q.len > LV.total - 130 || nx && ['gap', 'beams', 'bridge', 'asma', 'cokme', 'gol'].includes(nx.t) || pv && pv.t === 'gap') return; q.ch = last = c; }); }
  // köprülerde yol düz gider
  for (const q of LV.secs) if (['bridge', 'beams', 'river', 'gap', 'asma', 'cokme', 'gol', 'set'].includes(q.t)) { const lo = q.s0 - 9, hi = q.s0 + q.len + 9, I = PATH.filter(p => p.s >= lo && p.s <= hi), a = { ...I[0] }, b = { ...I[I.length - 1] }; for (const p of I) { const t = (p.s - a.s) / (b.s - a.s); p.x = mix(a.x, b.x, t); p.z = mix(a.z, b.z, t); }
    // dar geçişlerin önü ve arkası aynı doğruda uzasın, araç rahat hizalansın
    if (q.t !== 'river') { const L = b.s - a.s, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; for (const p of PATH) { const k = p.s < lo ? smooth(lo - 38, lo - 13, p.s) : p.s > hi ? 1 - smooth(hi + 4, hi + 22, p.s) : 0; if (k > 0) { p.x = mix(p.x, a.x + ux * (p.s - a.s), k); p.z = mix(p.z, a.z + uz * (p.s - a.s), k); } } } }
  { for (let i = 0; i < PATH.length - 1; i++) { const a = PATH[i], b = PATH[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; a.tx = (b.x - a.x) / d; a.tz = (b.z - a.z) / d; } nearIndex(); }
  for (const p of PATH) p.y = secH(secAt(p.s), p.s); LV.es = PATH.filter((_, i) => i % 7 === 0);
  const at = s => { let a = 0, b = PATH.length - 1; while (a < b) { const m = (a + b) >> 1; if (PATH[m].s < s) a = m + 1; else b = m; } return PATH[a]; };
  const put = (q, s) => { const p = at(s); STATIONS.push({ x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz), s, ad: q.ad, not: q.not, id: q.t, part: q.part, end: q.end, big: q.t === 'start' || q.t === 'camp' || q.t === 'view' }); };
  put({ ad: 'Kamp', not: '', t: 'start', part: 0 }, 7);
  for (const q of LV.secs) if (q.ad) { q.end = q.t === 'view' && !q.mid; put(q, q.t === 'view' || q.t === 'camp' ? q.s0 + q.len * .5 : q.s0 - 5); }
  
  // kaba alan: taban yükseklik ve yola uzaklık
  CD = null; const cd = new Float32Array(CN * CN * 2); for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = i * CS - HALF, z = j * CS - HALF, k = (j * CN + i) * 2; cd[k] = E(x, z); cd[k + 1] = near(x, z); } CD = cd; sideSpots(at); sides(); LV.sin = REG.id === 3 ? sineYer() : null;
  // su
  for (const q of LV.secs) if (q.t === 'river') { const a = at(q.s0 + q.len * .17), b = at(q.s0 + q.len * .83); LV.bodies.push({ level: q.y0 - .95, seg: [a.x, a.z, b.x, b.z], r: 4.6, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, w: q.len * 1.7 + 40, h: q.len * 1.7 + 40, dep: q.dep, riv: 1 }); }
  for (const q of LV.secs) if ((q.t === 'bridge' || q.t === 'beams' || q.t === 'asma') && !REG.snow && REG.id !== 2) { const p = at(q.s0 + q.len / 2), nx = p.tz, nz = -p.tx; LV.bodies.push({ level: q.y0 - 12.2, seg: [p.x - nx * 34, p.z - nz * 34, p.x + nx * 34, p.z + nz * 34], r: 4, x: p.x, z: p.z, w: 100, h: 100, dep: 1.4, br: 1 }); }
  for (const q of LV.secs) if (q.t === 'gol') { const a = at(q.s0 + q.len * .27), b = at(q.s0 + q.len * .73); LV.bodies.push({ level: q.y0 - .10, seg: [a.x, a.z, b.x, b.z], r: 6.5, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, w: q.len * 1.7 + 40, h: q.len * 1.7 + 40, dep: .62, riv: 1, gol: 1 }); }
  for (const q of LV.secs) if (q.t === 'ford') { const p = at(q.s0 + q.len / 2), nx = p.tz, nz = -p.tx, l = 25; LV.bodies.push({ level: q.y0 - 1.5, seg: [p.x - nx * l, p.z - nz * l, p.x + nx * l, p.z + nz * l], r: q.len * .17, x: p.x, z: p.z, w: 90, h: 90, dep: q.dep }); }
  for (const [x, z, r] of REG.id ? REG.lakes : [[-255, -264, 21], [-330, -376, 20], [178, -250, 22], [312, -205, 22], [250, 100, 23], [330, 212, 21], [0, -20, 46], [-150, 40, 17]]) { let nd = near(x, z); if (nd < r * .9 + 12) continue; LV.bodies.push({ level: E(x, z) - 4, seg: [x - r * .6, z - 3, x + r * .6, z + 4], r: r * .75, x, z, w: r * 5, h: r * 5, dep: 2.6, lake: 1 }); }
  ponds(at);
}
// ---- görev yerleri: ana yoldan ayrılan kısa izler ve sonundaki düzlükler ----
export const JOBS = [[['hayvan', .13], ['gomulu', .32], ['balik', .48], ['kamp', .66], ['yaris', .86]], [['yaris', .12], ['balik', .30], ['hayvan', .52], ['yayla', .76]], [['hayvan', .18], ['yaris', .46], ['balon', .72]], [['gomulu', .14], ['balik', .32], ['hayvan', .50], ['yaris', .68], ['fener', .84]]];
function sideSpots(at) {
  const S = LV.side = [], rest = LV.secs.filter((q, i) => q.t === 'rest' && q.len > 13 && q.s0 > 150 && q.s0 + q.len < LV.total - 200 && !(LV.secs[i + 1] && ['gap', 'beams', 'bridge', 'chase', 'river', 'asma', 'cokme', 'gol', 'set'].includes(LV.secs[i + 1].t)));
  const ZOR = []; for (let s = 0; s < LV.total; s += 4) { const k = LV.secs.find(k => s >= k.s0 && s < k.s0 + k.len); if (k && !['rest', 'camp', 'view', 'start'].includes(k.t)) { const p = at(s); ZOR.push([p.x, p.z]); } } // hayvanın duyacağı yerde zor bölüm olmasın
  for (const [t, f] of [...JOBS[REG.id]].sort((a, b) => (a[0] === 'hayvan') - (b[0] === 'hayvan'))) {
    if (t === 'yaris') { let b = null, bs = 1e9; for (const q of rest) { const d = Math.abs(q.s0 / LV.total - f), i = LV.secs.indexOf(q), L = LV.secs.slice(i + 1, i + 5); if (L.some(k => k.t === 'chase' || k.t === 'camp' || k.t === 'view' || k.t === 'tunnel')) continue; if (S.some(k => Math.abs(k.s - q.s0) < 330)) continue; if (d < bs) { bs = d; b = [q, L]; } } if (!b) continue; const [q, L] = b, s = q.s0 + 4, p = at(s), e = LV.secs.find(k => k.t === 'rest' && k.s0 > s + 118), s1 = e.s0 + e.len * .5; S.push({ t, s, s1, x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz), y: p.y }); continue; }
    let b = null, bs = 1e9; const R0 = t === 'hayvan' ? 13 : 10, D = t === 'hayvan' ? 52 : 36;
    for (const q of rest) for (const sd of [-1, 1]) for (const dd of [0, 5, -6]) { const s = q.s0 + q.len * .5, p = at(s), d = D + dd, sk = 9, x = p.x + p.tz * sd * d + p.tx * sk, z = p.z - p.tx * sd * d + p.tz * sk; if (Math.max(Math.abs(x), Math.abs(z)) > 470) continue; const n = near(x, z); if (n < d - 7) continue; if (LV.bodies.some(w => Math.hypot(w.x - x, w.z - z) < w.w * .35 + 14)) continue; if (S.some(k => Math.abs(k.s - s) < 330)) continue;
      const y = clamp(baseHeight(x, z), p.y - 5, p.y + 4.5), rough = [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, k) => a + Math.abs(baseHeight(x + Math.cos(k * .785) * R0, z + Math.sin(k * .785) * R0) - y), 0) / 8, cv = t === 'balik' ? 0 : [20, 32].reduce((a, r) => a + [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, k) => a + Math.max(0, Math.abs(baseHeight(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r) - y) - r * .16), 0) / 8, 0), sc = cv * (t === 'hayvan' ? 4 : 2) + Math.abs(s / LV.total - f) * 60 + rough * .8 + Math.abs(baseHeight(x, z) - y) * .7 + Math.max(0, d + 7 - n) * .4; const zor = t === 'hayvan' ? ZOR.reduce((a, q) => Math.min(a, Math.hypot(q[0] - x, q[1] - z)), 80) : 80; if (sc + (80 - zor) * 1.6 < bs) { bs = sc + (80 - zor) * 1.6; b = { t, s, x, z, y, r: R0, sd, px: p.x, pz: p.z, py: p.y, cx: p.x + p.tz * sd * d * .45 - p.tx * 4, cz: p.z - p.tx * sd * d * .45 - p.tz * 4 }; } }
    if (b) { b.P = []; for (let i = 0; i <= 18; i++) { const u = i / 18, v = 1 - u; b.P.push([v * v * b.px + 2 * v * u * b.cx + u * u * b.x, v * v * b.pz + 2 * v * u * b.cz + u * u * b.z, mix(b.py, b.y, smooth(.08, .92, u))]); } const A = b.P[15], B = b.P[18]; b.yaw = Math.atan2(A[0] - B[0], A[1] - B[1]); S.push(b); }
  }
  S.sort((a, b) => a.s - b.s);
}
const sOut = { e: 99, y: 0, d: 99, q: null };
// gömülü aracın önünde yelpaze gibi duran üç ağaç: makara bunlardan birine takılır. [x, z, açı]
export function makara(q) { return [.62, -.56, 1.28].map((a, i) => { const s = Math.sin(q.yaw + a), c = Math.cos(q.yaw + a); let b = null, bs = -1e9; for (const d of [10.5, 11.5, 12.5, 9.5, 13.5]) { const x = q.x + s * d, z = q.z + c * d, e = Math.min(3.2, sideAt(x, z).e) - Math.abs(d - 10.5) * .15 + Math.min(2, pathNear(x, z).d - 6); if (e > bs) { bs = e; b = [x, z, a]; } } return b; }); }
export function sideAt(x, z) { // izin ortasına uzaklık (e), düzlük merkezine uzaklık (d)
  sOut.e = sOut.d = 99; sOut.q = null; const L = LV.side; if (L) for (const q of L) { if (!q.P || Math.abs(x - q.x) > 66 || Math.abs(z - q.z) > 66) continue; const d = Math.hypot(x - q.x, z - q.z); if (d < sOut.d) { sOut.d = d; sOut.q = q; }
    for (let i = 0; i < 18; i++) { const a = q.P[i], b = q.P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (e < sOut.e) { sOut.e = e; sOut.y = mix(a[2], b[2], t); } } }
  return sOut;
}
// göletler: her kampın karşısında ve balık görevinin sonunda. k: kıyıda durulan yer
function ponds(at) {
  LV.pond = []; const ok = (x, z, r, me) => { if (Math.max(Math.abs(x), Math.abs(z)) > 478 || near(x, z) < r + 7) return false; if (LV.bodies.some(b => Math.hypot(b.x - x, b.z - z) < b.w * .3 + r + 12)) return false; return !LV.side.some(q => q !== me && q.P && (Math.hypot(q.x - x, q.z - z) < q.r + r + 10 || q.P.some(p => Math.hypot(p[0] - x, p[1] - z) < r + 8))); };
  const put = (x, z, r, lv, kx, kz, o) => { const l = Math.hypot(kx - x, kz - z) || 1; LV.bodies.push({ level: lv, seg: [x - 1.5, z - .6, x + 1.5, z + .6], r, x, z, w: r * 6, h: r * 6, dep: 1.9, lake: 1, pond: 1 }); LV.pond.push({ x, z, r, level: lv, ux: (kx - x) / l, uz: (kz - z) / l, ...o }); };
  for (const q of LV.side) if (q.t === 'balik') { const A = q.P[14], B = q.P[18], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let b = null, bs = 1e9; for (const a of [0, .5, -.5, 1, -1, 1.5, -1.5]) for (const D of [24, 28]) { const c = Math.cos(a), s = Math.sin(a), dx = (B[0] - A[0]) / l, dz = (B[1] - A[1]) / l, x = q.x + (dx * c - dz * s) * D, z = q.z + (dz * c + dx * s) * D; if (!ok(x, z, 12, q)) continue; const e = Math.abs(baseHeight(x, z) - q.y) + Math.abs(a) * 1.5; if (e < bs) { bs = e; b = [x, z]; } } if (b) put(b[0], b[1], 12, q.y - 1.35, q.x, q.z, { q }); else q.kuru = 1; }
  STATIONS.forEach((c, i) => { if (c.id !== 'camp' && !(c.id === 'start' && !REG.id)) return; let b = null, bs = 1e9; for (const sd of [-1, 1]) for (const L of [19, 23, 28, 34]) for (const u of [2, 12, -8, 20]) { const p = at(clamp(c.s + u, 2, LV.total - 2)), x = p.x + p.tz * sd * L, z = p.z - p.tx * sd * L; if (!ok(x, z, 7.5)) continue; const e = Math.abs(baseHeight(x, z) - p.y) * 1.4 + L * .25 + (sd > 0 ? 5 : 0) + Math.abs(u) * .1; if (e < bs) { bs = e; b = [x, z, p.y, p.x, p.z]; } } if (b) put(b[0], b[1], 7.5, b[2] - 1.5, b[3], b[4], { st: i }); });
}
// ulaşım haritası: bir noktadan araçla gidilebilen yerler (dik yamaç, su, kaya ve ağaç kapalı)
const DO = 1 / Math.SQRT2;
const kos = g => { let r; do r = g.next(); while (!r.done); return r.value; }; // parça parça çalışan işi tek seferde bitirir
export const yayil = (...a) => kos(yayilG(...a));
export function* yayilG(x0, z0, R, c = 3, mx = .52) {
  const n = Math.ceil(R / c), w = 2 * n + 1, N2 = w * w, H1 = new Float32Array(N2), D = new Float64Array(N2).fill(1e9), P = new Int32Array(N2).fill(-1), Z = new Uint8Array(N2), T1 = []; const X = i => x0 + (i % w - n) * c, Y = i => z0 + ((i / w | 0) - n) * c;
  for (let i = 0; i < N2; i++) { if (i % 300 === 299) yield; const x = X(i), z = Y(i); if (Math.max(Math.abs(x), Math.abs(z)) > 490) { Z[i] = 1; continue; } const h = H1[i] = gridH(x, z); if (WL[vi(x, z)] > h + .3 || heightAt(x, z) > h + .5) { Z[i] = 1; continue; } { const gx = (gridH(x + 1.2, z) - gridH(x - 1.2, z)) / 2.4, gz = (gridH(x, z + 1.2) - gridH(x, z - 1.2)) / 2.4; if (gx * gx + gz * gz > (mx * (mx < .4 ? 1.15 : 1.45)) ** 2) { Z[i] = 1; continue; } } const ac = mx < .4 ? 1.9 : 1.25; if ([[1, 0], [-1, 0], [0, 1], [0, -1], [.71, .71], [-.71, .71], [.71, -.71], [-.71, -.71]].some(([a, b]) => heightAt(x + a * ac, z + b * ac) > gridH(x + a * ac, z + b * ac) + (mx < .4 ? .3 : .55))) { Z[i] = 1; continue; } for (const t of treesNear(x, z, T1)) if ((t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + 1.35) ** 2) { Z[i] = 1; break; } }
  const s0 = n * w + n, Q = [[0, s0]]; Z[s0] = 0; D[s0] = 0; H1[s0] = gridH(x0, z0);
  const it = (a, b) => { Q.push([a, b]); let i = Q.length - 1; while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, al = () => { const o = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= Q.length) break; if (k + 1 < Q.length && Q[k + 1][0] < Q[k][0]) k++; if (Q[i][0] <= Q[k][0]) break; [Q[k], Q[i]] = [Q[i], Q[k]]; i = k; } } return o; };
  let say = 0; while (Q.length) { if (++say % 400 === 0) yield; const [d, i] = al(); if (d > D[i]) continue; const a = i % w, b = i / w | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz || a + dx < 0 || b + dz < 0 || a + dx >= w || b + dz >= w) continue; const j = i + dx + dz * w; if (Z[j]) continue; const l = c * (dx && dz ? 1.4142 : 1), m = gridH((X(i) + X(j)) / 2, (Y(i) + Y(j)) / 2), g = Math.max(Math.abs(m - H1[i]), Math.abs(H1[j] - m)) * 2 / l; if (g > mx || heightAt((X(i) + X(j)) / 2, (Y(i) + Y(j)) / 2) > m + (mx < .4 ? .25 : .45)) continue; const q = d + l * (1 + g * g * 9); if (q < D[j]) { D[j] = q; P[j] = i; it(q, j); } } }
  const hucre = (x, z) => { const a = Math.round((x - x0) / c) + n, b = Math.round((z - z0) / c) + n; return a < 0 || b < 0 || a >= w || b >= w ? -1 : b * w + a; }, yakin = (x, z) => { let k = hucre(x, z); if (k < 0) return -1; if (D[k] < 1e8) return k; let b = -1, bd = 1e9; const a0 = k % w, b0 = k / w | 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const A = a0 + i, B = b0 + j; if (A < 0 || B < 0 || A >= w || B >= w) continue; const q = B * w + A; if (D[q] < 1e8 && i * i + j * j < bd) { bd = i * i + j * j; b = q; } } return b; };
  return { git(x, z) { const k = hucre(x, z); return k < 0 ? 1e9 : D[k]; }, // (x,z)'den başlangıca giden yol, 4 m aralıklı
    yol(x, z) { let k = yakin(x, z); if (k < 0) return null; const L = []; while (k >= 0) { L.push([X(k), Y(k)]); k = P[k]; } for (let q = 0; q < 2; q++) for (let i = 1; i < L.length - 1; i++) L[i] = [(L[i - 1][0] + 2 * L[i][0] + L[i + 1][0]) / 4, (L[i - 1][1] + 2 * L[i][1] + L[i + 1][1]) / 4]; return L; } };
}
// a'dan bakınca b'deki 3 metrelik direk ne kadar açık (0 kapalı, 1 açık)
export function gorunur(ax, az, bx, bz, hb = 3) { const y0 = gridH(ax, az) + 2, y1 = gridH(bx, bz) + hb, d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 3); let v = 1; for (let i = 1; i < n; i++) { const t = i / n, x = mix(ax, bx, t), z = mix(az, bz, t), y = mix(y0, y1, t); if (gridH(x, z) > y - .1) return 0; for (const q of treesNear(x, z, AY)) if ((q.x - x) ** 2 + (q.z - z) ** 2 < (1.2 + q.r) ** 2) { v -= .3; break; } } return Math.max(0, v); }
// keşif noktası: çevrede düz, sudan ve yoldan uzak, tercihen yüksekte bir yer (arazi bitince kullanılır)
export const acikYer = (...a) => kos(acikYerG(...a));
export function* acikYerG(x0, z0, a, b, R, o = {}) { let B = null, bs = -1e9; const UL = o.serbest ? null : yield* yayilG(x0, z0, b + 14, 3, o.mx ?? .52), s0 = o.s ?? pathNear(x0, z0).s; for (let i = 0; i < 260; i++) { if (i % 24 === 23) yield; const w = R() * 6.283, d = a + (b - a) * R(), x = x0 + Math.sin(w) * d, z = z0 + Math.cos(w) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 462) continue; const uy = UL ? UL.git(x, z) : d; if (uy > 1e8) continue; const P = pathNear(x, z), y = gridH(x, z); if (P.d < (o.yol ?? 11) || WL[vi(x, z)] > -900) continue; if (o.kal && Math.hypot(x - o.kal[0], z - o.kal[1]) > o.kal[2]) continue; if (Math.abs(P.s - s0) > 330 && (o.s !== undefined || P.d < 27)) continue; /* başka kolun dibine görev koyma */ if (HOUSES.some(h => Math.hypot(h.x - x, h.z - z) < 10) || CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 16) || OBST.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 5) || (o.uzak || []).some(q => Math.hypot(q[0] - x, q[1] - z) < q[2])) continue;
    let rg = 0; for (let k = 0; k < 8; k++) rg = Math.max(rg, Math.abs(gridH(x + Math.cos(k * .785) * 4, z + Math.sin(k * .785) * 4) - y)); if (rg > 2.1) continue; let st = 0, py = gridH(x0, z0), su = 0; const n = Math.ceil(d / 4); for (let k = 1; k <= n; k++) { const X = x0 + (x - x0) * k / n, Z = z0 + (z - z0) * k / n, Y = gridH(X, Z), g = Math.abs(Y - py) / 4; if (g > .5) st += (g - .5) * 5; if (WL[vi(X, Z)] > -900) su++; py = Y; } let ag = 0; for (const t of treesNear(x, z, AY)) { const q = Math.hypot(t.x - x, t.z - z); if (q < 4) ag += 2; else if (q < 9) ag += .5; } if (o.ferah) { const f = o.ferah; for (const t of TREES) if (Math.abs(t.x - x) < f && Math.abs(t.z - z) < f) ag += 1.2; for (let k = 0; k < 8; k++) rg += Math.abs(gridH(x + Math.cos(k * .785) * f * .8, z + Math.sin(k * .785) * f * .8) - y) * .12; }
    const e = (y - gridH(x0, z0)) * (o.yuk ?? .22) - rg * 2.4 - st * 1.1 - su * .8 - ag * 1.6 - Math.max(0, uy / d - 1.25) * 7 + (o.gor ? gorunur(o.gor[0], o.gor[1], x, z, 4.5) * o.gor[2] : 0) + R() * 2.5; if (e > bs) { bs = e; B = [x, z, y]; } } return B || (o.son ? null : yield* acikYerG(x0, z0, a * .5, b * 1.35, R, { ...o, yol: 8, son: 1, mx: .52, serbest: b > 60 && o.son0 ? 1 : 0 })); }
const AY = [];
// zirvedeki sinema düzlüğü
export const sineYer = () => { const e = PATH[idxOf(LV.total - 1)], p = PATH[idxOf(LV.total - 15)], l = Math.hypot(e.x - p.x, e.z - p.z) || 1, tx = (e.x - p.x) / l, tz = (e.z - p.z) / l; return { px: p.x, pz: p.z, y: p.y, tx, tz, x: p.x + tx * 21, z: p.z + tz * 21, yaw: Math.atan2(tx, tz) }; };
export const sideD = (x, z) => { const o = sideAt(x, z); return Math.min(o.e, o.q ? o.d - o.q.r * .8 : 99); };
function segD(b, x, z) { const [ax, az, bx, bz] = b.seg, dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.max(0, Math.hypot(x - ax - dx * t, z - az - dz * t) - b.r - 1.6 * noise(x * .09, z * .09, 91) - .6 * noise(x * .3, z * .3, 92)); }
const OPEN = { rest: 1, camp: 1, view: 1, dune: 1, flow: 1, terrace: 1, roll: 1, pipe: 1 }, WB = { ford: 6.5, climb: 4.2, side: 4.6, slot: 2.7, ice: 5, slide: 4.6, bridge: 5, beams: 5, river: 7, gap: 3.6, tunnel: 2.9, chase: 3.7, slalom: 5.6, slabs: 3.4, fork: 6.6, crest: 4.4, vee: 3.9, pits: 4.2, asma: 5, cokme: 4.6, gol: 10.5, set: 6.4 }; // yol koridorunun yarı genişliği
const wOf = q => WB[q.t] || 3.9;
// yol boyunca yumuşatılmış diziler (basamaksız)
let COR = null, AMP = null; const idxOf = s => { let a = 0, b = PATH.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (PATH[m].s <= s) a = m; else b = m - 1; } return a; };
const along = (A, s, i) => { if (PATH[i].s > s && i > 0) i--; const a = PATH[i], b = PATH[Math.min(i + 1, PATH.length - 1)], t = b.s > a.s ? clamp((s - a.s) / (b.s - a.s), 0, 1) : 0; return A[i] + (A[Math.min(i + 1, A.length - 1)] - A[i]) * t; };
const blur = (A, w) => { for (let k = 0; k < 3; k++) { const n = A.length, P = new Float64Array(n + 1); for (let i = 0; i < n; i++) P[i + 1] = P[i] + A[i]; for (let i = 0; i < n; i++) { const l = Math.max(0, i - w), r = Math.min(n, i + w + 1); A[i] = (P[r] - P[l]) / (r - l); } } return A; };
export const corridor = s => along(COR, s, idxOf(s));
export const isOpen = s => !!OPEN[secAt(clamp(s, 0, LV.total - .01)).t];
// Yamaç mı vadi mi: yolun o yanındaki gerçek araziye bakılır (1 yamaç, 0 vadi)
let UP = null;
function sides() { COR = blur(Float32Array.from(PATH, p => { const q = secAt(p.s); return OPEN[q.t] ? 9 : wOf(q); }), 3); AMP = blur(Float32Array.from(PATH, p => { const q = secAt(p.s); return OPEN[q.t] || q.t === 'ledge' || q.t === 'ridge' || q.t === 'bridge' || q.t === 'beams' || q.t === 'asma' ? 0 : 1; }), 6); const SL = blur(Float32Array.from(PATH, p => ['slot', 'tunnel', 'chase', 'gap', 'slalom', 'cokme'].includes(secAt(p.s).t) ? 1 : secAt(p.s).t === 'ice' ? -1 : 0), 4); LV.sl = SL; const n = PATH.length, raw = [new Float32Array(n), new Float32Array(n)]; UP = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) { const p = PATH[i]; for (const k of [0, 1]) { const sd = k ? 1 : -1; let h = 0; for (const o of [18, 27, 36]) h += baseHeight(clamp(p.x + p.tz * sd * o, -505, 505), clamp(p.z - p.tx * sd * o, -505, 505)) - p.y; raw[k][i] = h / 3 + 3.5 * noise(p.s * .016 + k * 31, k * 7.3, 611); } }
  for (const k of [0, 1]) { let a = 0; const W = 14, P = new Float64Array(n + 1); for (let i = 0; i < n; i++) P[i + 1] = P[i] + raw[k][i]; for (let i = 0; i < n; i++) { const l = Math.max(0, i - W), r = Math.min(n, i + W + 1); UP[k][i] = smooth(-1.6, 1.6, (P[r] - P[l]) / (r - l)); } } }
function slope(q, s, L, d, env, x, z, pi) {
  const cl = PATH[pi].clr - 2, f0 = 1 - smooth(cl * .55, cl, d); if (f0 <= 0) return 0;
  const amp = along(AMP, s, pi); if (amp < .01) return 0;
  // kıyı çizgisi iki ölçekte kıvrılır, düz duvar gibi durmaz
  const w = along(COR, s, pi) + .4, e = d - (.9 + 1.5 * (noise(x * .075, z * .075, 612) + .3)) * smooth(w - .8, w + 2, d) - .55 * noise(x * .31, z * .31, 614) * smooth(w, w + 2, d); if (e < w) return 0;
  const sl = along(LV.sl, s, pi), u = clamp(along(UP[L > 0 ? 1 : 0], s, pi) + sl * 1.5, 0, 1), big = .5 + .5 * noise(x * .021, z * .021, 613), h = (6.2 + 7 * big) * (1 + Math.max(0, sl) * .8), step = .9 * noise(x * .11, z * .11, 615);
  const up = (smooth(w, w + 4.2, e) * h * .72 + smooth(w + 4 + step, w + 15, e) * h * .42) * (1 - smooth(w + 18, w + 46, e));   // önce kayalık, sonra çayıra dönen tepe
  const dn = -(smooth(w, w + 4.6, e) * 6.4 + smooth(w + 4, w + 16, e) * 3.2 * big) * (1 - smooth(w + 13, w + 42, e));             // geniş, yumuşak çıkışlı vadi
  return f0 * amp * (up * u + dn * (1 - u));
}
// çapraz çukurlar: bir sağda bir solda
const pit = (u, L, sp, off, r) => { const i = Math.round(u / sp); let m = 0; for (const j of [i - 1, i, i + 1]) { const sg = j & 1 ? 1 : -1, a = (u - j * sp) / r, b = (L - sg * off) / r; m = Math.max(m, Math.exp(-(a * a + b * b) * 1.3)); } return m; };
const gyC = (q, u) => 1.35 * Math.sin(u * 6.283 / 36 + q.len);  // yarığın yol içindeki kıvrımı
const FAR = { t: 'rest', s0: 0, len: 1, y0: 0, y1: 0 };
function fullHeight(x, z, out) {
  const gi = clamp(Math.round((z + HALF) / CS), 0, CN - 1) * CN + clamp(Math.round((x + HALF) / CS), 0, CN - 1), fr0 = CD[gi * 2 + 1] > 70;
  const P = fr0 ? null : pathNear(x, z), q = P ? secAt(P.s) : FAR, s = P ? P.s : 0, L = P ? P.lat : 99, d = P ? P.d : 99, t = clamp((s - q.s0) / q.len, 0, 1), env = smooth(0, .12, t) * (1 - smooth(.88, 1, t));
  let y = baseHeight(x, z), surf = S_GRASS, w = -999;
  let B = null, rd = 1e9; for (const b of LV.bodies) { if (Math.abs(x - b.x) > b.w * .6 || Math.abs(z - b.z) > b.h * .6) continue; const e = segD(b, x, z); if (e < rd) { rd = e; B = b; } }
  if (B && !B.br) y = mix(B.level + 1.3, y, smooth(5, 26, rd));
  const cliff = q.t === 'ledge' || q.t === 'ridge', w0 = cliff ? q.w : 3.3, yp = secH(q, s);
  y = mix(y, yp, 1 - smooth(w0 + (cliff ? 7 : 0), w0 + (cliff ? 22 : 14), d));
  if (P && !(B && rd < .5)) y += slope(q, s, L, d, env, x, z, P.p.i) * (B ? smooth(.5, 9, rd) : 1);
  if (q.t === 'bridge' || q.t === 'beams' || q.t === 'asma') { const cl = P.p.clr - 2; y -= 12.8 * smooth(.11, .33, t) * (1 - smooth(.67, .89, t)) * (1 - smooth(Math.min(26, cl * .5), Math.min(58, cl), d)) * (1 + .12 * noise(x * .09, z * .09, 641)); }
  if (B) { const bed = B.level - B.dep + .1 * noise(x * .8, z * .8, 31), on = 1 - smooth(4, 9, d); y = mix(Math.min(bed, B.lake ? bed : B.riv ? bed - .12 * noise(x * .5, z * .5, 32) : B.level - mix(1.5, B.dep, on)), y, smooth(0, 4.5, rd)); if (rd < (B.br ? 6 : 9)) w = B.level; if (rd < 5) surf = S_GRAVEL; }
  const near1 = 1 - smooth(4.6, 7.5, d), side = Math.sign(L);
  if (d < 2.5 + .7 * noise(x * .25, z * .25, 77) && surf === S_GRASS) surf = q.surf ?? S_DIRT;
  y += near1 * (.05 * noise(x * .7, z * .7, 51) - .05 * Math.exp(-(((Math.abs(L) - .8) / .3) ** 2)));
  switch (q.t) {
    case 'rest': { const u = s - q.s0, k = near1 * env * (q.k || 0); if (q.ch >= 0) y += k * .10 * noise(x * .34, z * .34, 671);
      if (q.ch === 0) y += k * .30 * Math.sin(u * 6.283 / 7.6 + L * .4 * q.sd);
      else if (q.ch === 1) { const f = (u + L * .9 * q.sd) / 8.5, e = (f - Math.floor(f) - .5) * 8.5; y -= k * .42 * Math.exp(-((e / .95) ** 2)); if (Math.abs(e) < 1 && d < 3.4) surf = S_GRAVEL; }
      else if (q.ch === 2) { if (d < 3.2) surf = S_GRAVEL; }
      else if (q.ch === 3) y += (1 - smooth(5, 11, d)) * env * q.k * Math.tan(.20) * Math.sin(u * 6.283 / 34 + q.ph) * clamp(L, -5, 5);
      else if (q.ch === 4) y -= k * .40 * pit(u, L, 5.2, .95, 1.1);
      else if (q.ch === 5) y += k * (.07 - .24 * (Math.exp(-(((L - .8 - .6 * Math.sin(s * .17)) / .42) ** 2)) + Math.exp(-(((L + .8 - .6 * Math.sin(s * .17)) / .42) ** 2)))); else if (q.ch === 6) y += k * .14 * noise(x * .5, z * .5, 672);
      if ((q.ch === 4 || q.ch === 5) && Math.abs(q.y1 - q.y0) < q.len * .07 && d < 3 && noise(s * .11, 2, 673) > .15) surf = S_MUD; break; }
    case 'climb': { const u = s - q.s0; y += (1 - smooth(5, 12, d)) * env * (REG.snow ? .12 : .24) * Math.sin(u * 6.283 / 13.5 + q.len);
      if (q.gy) y -= near1 * env * q.gy * Math.exp(-(((L - gyC(q, u)) / .60) ** 2));
      if (q.kd) { const f = t * q.kn, i = Math.floor(f), fr = f - i, sg = i % 2 ? 1 : -1; y += near1 * env * q.kd * (.30 + .85 * smooth(-1.4, 1.4, sg * L)) * (smooth(.44, .60, fr) - fr) * Math.sign(q.deg); if (d < 4.4 && noise(x * .2, z * .2, 674) > -.35) surf = S_ROCK; }
      if (q.oc) y += (1 - smooth(6, 14, d)) * env * Math.tan(q.oc * .01745) * clamp(L, -6, 6) * (q.len % 2 > 1 ? 1 : -1); break; }
    case 'crest': { const f = t * q.n; y += (1 - smooth(6, 15, d)) * smooth(0, .06, t) * (1 - smooth(.94, 1, t)) * q.h * (.82 + .18 * Math.sin(Math.floor(f) * 2.4 + q.len)) * Math.pow(.5 - .5 * Math.cos(f * 6.283), 1.35) + near1 * env * .08 * noise(x * .5, z * .5, 675); break; }
    case 'vee': { const m = 1.1 * Math.sin((s - q.s0) * 6.283 / 31); y += (1 - smooth(4.4, 8, d)) * env * q.a * (Math.min(3.4, Math.sqrt((L - m) * (L - m) + .10)) - .7) + near1 * env * .10 * noise(x * .6, z * .6, 676); if (Math.abs(L - m) < .8) surf = noise(s * .08, 5, 677) > .25 ? S_MUD : S_GRAVEL; break; }
    case 'pits': y -= near1 * env * q.dep * pit(s - q.s0, L, 5.8, 1.15, 1.35); if (d < 3.4 && pit(s - q.s0, L, 5.8, 1.15, 1.35) > .55) surf = S_MUD; break;
    case 'fork': { const e2 = smooth(.08, .24, t) * (1 - smooth(.76, .92, t)), k = (1 - smooth(6.6, 9, d)) * e2, f = t * 11, fr = f - Math.floor(f);
      y += k * (.55 * Math.exp(-((L / 1.1) ** 2)) + (L < 0 ? .46 * (smooth(.40, .60, fr) - fr) * smooth(.8, 1.8, -L) : -(.5 + .16 * noise(x * .4, z * .4, 678)) * smooth(.8, 2, L) + Math.tan(.19) * clamp(L - 3.2, -2.5, 3) * smooth(.8, 2, L)));
      if (d < 5.6 && e2 > .3) surf = L < -.6 ? S_ROCK : L > .8 ? S_MUD : S_GRAVEL; break; }
    case 'ruts': y += near1 * env * (q.a * .3 - q.a * (Math.exp(-(((L - .8 - .7 * Math.sin(s * .13)) / .42) ** 2)) + Math.exp(-(((L + .8 - .7 * Math.sin(s * .13)) / .42) ** 2))) * (.75 + .35 * noise(s * .3, 4, 5)) + .1 * noise(x * .6, z * .6, 6)); if (d < 3.6) surf = noise(s * .06, 1, 8) > .1 ? S_MUD : S_DIRT; break;
    case 'moguls': y += near1 * env * q.a * Math.sin(s * 6.283 / 5.0 + side * 1.5708 * smooth(.1, .5, Math.abs(L))); break;
    case 'side': y += (1 - smooth(6, 14, d)) * env * Math.tan(q.deg * .01745) * clamp(L, -6, 6); break;
    case 'twist': y += (1 - smooth(5.5, 11, d)) * env * Math.tan(q.deg * .01745) * Math.sin((s - q.s0) * 6.283 / 25) * clamp(L, -4.5, 4.5); break;
    case 'mud': y += near1 * env * (-.2 - q.dep * .5 + .2 * noise(x * .4, z * .4, 61) - .12 * Math.exp(-(((Math.abs(L) - .8) / .35) ** 2))); if (d < 5.6 + noise(x * .3, z * .3, 63) && env > .3) surf = S_MUD; break;
    case 'steps': { const n = q.n, f = clamp(t, 0, 1) * n, i = Math.floor(f), fr = f - i; y += (1 - smooth(5.2, 8, d)) * ((q.y0 + (i + smooth(.36, .56, fr) - (t >= 1 ? 1 : 0) * 0) * q.h) - yp) * (t >= 1 || t <= 0 ? 0 : 1); if (d < 5.4) surf = S_ROCK; break; }
    case 'trench': { const f = (s - q.s0 + L * .55) / (q.len / q.n), fr = f - Math.floor(f) - .5; y -= (1 - smooth(5.5, 8, d)) * env * q.dep * Math.exp(-((fr * q.len / q.n / 1.0) ** 2)); break; }
    case 'ledge': { const cl = P.p.clr - 2, k = 1 - smooth(Math.min(20, cl * .5), Math.min(56, cl), d), jt = (2.4 * noise(x * .08, z * .08, 621) + .7 * noise(x * .3, z * .3, 622)) * smooth(q.w + .6, q.w + 4, d), a = L * q.side + (d > q.w ? jt : 0), env = smooth(0, .17, t) * (1 - smooth(.83, 1, t)); y += env * k * (-15 * smooth(q.w - .4, q.w + 11, a) + 9 * smooth(q.w - .1, q.w + 9, -a)); if (d < 3) surf = S_DIRT; break; }
    case 'ridge': { const cl = P.p.clr - 2, k = 1 - smooth(Math.min(20, cl * .5), Math.min(56, cl), d), jt = (2.4 * noise(x * .08, z * .08, 621) + .7 * noise(x * .3, z * .3, 622)) * smooth(q.w + .6, q.w + 4, d), env = smooth(0, .17, t) * (1 - smooth(.83, 1, t)); y += env * k * -14 * smooth(q.w - .5, q.w + 11, d + jt); if (q.tw) y += near1 * env * Math.tan(q.tw * .01745) * Math.sin((s - q.s0) * .22) * clamp(L, -4, 4); break; }
    case 'cokme': y -= 1.75 * smooth(.162, .186, t) * (1 - clamp((t - .62) / .22, 0, 1)) * (1 - smooth(3.2, 4.4, d)); if (d < 5.4 && t > .06 && t < .94) surf = S_ROCK; break;
    case 'gol': if (d < 13 && B && rd < 5) surf = S_GRAVEL; break;
    case 'set': { const f = t * q.n, i = Math.min(q.n - 1, Math.floor(f)), v = (f - i - .5) * q.len / q.n, g = 1 - smooth(1.75, 2.35, Math.abs(L - setL(q, i))); y += (1 - smooth(9, 17, d)) * (t > 0 && t < 1 ? 1 : 0) * (q.y0 + (i + mix(smooth(-.55, .45, v), smooth(-4.4, 1.0, v), g)) * q.h - yp) + near1 * g * .07 * noise(x * .9, z * .9, 690); if (d < 7 && g > .4 && Math.abs(v + 1.7) < 2.9) surf = S_GRAVEL; else if (d < 6) surf = d < 2.6 && noise(x * .2, z * .2, 691) > -.1 ? S_DIRT : S_GRASS; break; }
    case 'asma': if (d < 2.6 && (t < .1 || t > .9)) surf = S_ROCK; break;
    case 'beams': case 'bridge': if (d < 2.6 && t > .12 && t < .88) surf = S_ROCK; break;
    case 'slide': y += (1 - smooth(6, 14, d)) * env * (Math.tan(q.deg * .01745) * clamp(L, -6, 6) + .22 * noise(x * .5, z * .5, 642) + .4 * noise(x * .17, z * .17, 643)); if (d < 6.5 + 1.5 * noise(x * .2, z * .2, 644) && env > .25) surf = S_MUD; break;
    case 'dune': { const ph = (s - q.s0 + L * .32 + 2.2 * noise(x * .03, z * .03, 645)) * 6.283 / 23, e2 = smooth(0, .13, t) * (1 - smooth(.87, 1, t)); y += (1 - smooth(Math.min(24, P.p.clr * .5), Math.min(50, P.p.clr - 2), d)) * e2 * q.a * (1.15 * Math.sin(ph) + .28 * Math.sin(ph * 2 + .9)) * (.85 + .3 * noise(x * .025, z * .025, 646)); if (d < 7) surf = env > .2 ? S_GRASS : surf; break; }
    case 'sand': y += near1 * env * .16 * noise(x * .35, z * .35, 647); if (d < 6 + noise(x * .3, z * .3, 63) && env > .3) surf = S_MUD; break;
    case 'flow': y += (1 - smooth(7, 16, d)) * env * (q.a * Math.sin((s - q.s0) * 6.283 / 21) + Math.tan(.13) * Math.sin((s - q.s0) * 6.283 / 63) * clamp(L, -6, 6)); break;
    case 'terrace': { const n = q.n, f = clamp((s - q.s0) / q.len, 0, 1) * n, i = Math.floor(f), fr = f - i; if (t > 0 && t < 1) y += (1 - smooth(17, 27, d)) * ((q.y0 + (i + smooth(.34, .62, fr)) * q.h) - yp); if (d < 2.2) surf = S_DIRT; break; }
    case 'roll': y += (1 - smooth(21, 32, d)) * env * Math.tan(q.deg * .01745) * clamp(L, -21, 21); break;
    case 'pipe': y += env * .062 * Math.min(d, 8.5) ** 2 * (1 - smooth(9, 24, d)); break;
    case 'gap': { const c = q.len * .64, u = s - q.s0 - c, g = q.g / 2, k = 1 - smooth(4.4, 7, d); y += k * (1.15 * clamp((u + g + 11) / 10.4, 0, 1) ** 2 * (1 - smooth(-g - .6, -g + .5, u)) - .7 * smooth(-g - .6, -g + .5, u) * (1 - smooth(g - .9, g + 1.4, u)) + .25 * smooth(g - .9, g + 1.4, u) * (1 - smooth(g + 2, g + 15, u))); if (d < 3) surf = S_DIRT; break; }
    case 'chase': y += near1 * env * .16 * Math.sin(s * 6.283 / 7.3); if (d < 3.4) surf = REG.snow ? S_MUD * 0 + S_DIRT : S_DIRT; break;
    case 'slalom': if (d < 5.5) surf = noise(x * .15, z * .15, 661) > .1 ? S_GRAVEL : S_DIRT; break;
    case 'tunnel': y += near1 * env * .12 * noise(x * .5, z * .5, 662); if (d < 3) surf = REG.snow && noise(s * .09, 3, 663) > .05 ? S_ICE : S_GRAVEL; break;
    case 'slot': if (d < 3) surf = S_DIRT; break;
    case 'ice': y += (1 - smooth(6, 12, d)) * env * Math.tan(q.deg * .01745) * Math.sin((s - q.s0) * 6.283 / 46) * clamp(L, -5, 5); if (d < 6 + 1.2 * noise(x * .15, z * .15, 648) && env > .2) surf = S_ICE; break;
    case 'drift': y += near1 * env * q.a * (Math.sin(s * 6.283 / 6.2 + .5 * noise(x * .1, z * .1, 649) * 6) + .6 * noise(x * .4, z * .4, 650)); if (d < 6 && env > .25) surf = S_MUD; break;
    case 'rocks': if (d < 5 + noise(x * .3, z * .3, 71)) surf = S_GRAVEL; break;
    case 'view': case 'camp': if (d < 8) surf = q.t === 'view' && !(REG.id < 3 && q.s0 + q.len > LV.total - 9) ? S_ROCK : S_DIRT; break; // geçiş sisin içinde olur: iki ucun zemini aynı
  }
  if (surf === S_GRASS && q.surf === 0 && d < 3) surf = S_GRASS;
  { const o = sideAt(x, z); if (o.q && d > 1.5) { const r = o.q.r, ex = smooth(1.8, 6, d) * (B && B.pond ? smooth(0, 7, rd) : 1), w = (1 - smooth(1.9, 9, o.e)) * ex, u = 1 - smooth(r * .75, r * (o.q.t === 'balik' ? 1.9 : 2.7), o.d), n = .10 * noise(x * .33, z * .33, 681); if (w > 0) y = mix(y, o.y + n, w); if (u > 0) y = mix(y, o.q.y + n * 1.5, u); if (d > 2.6 && o.e < .95 + .35 * noise(x * .4, z * .4, 682) && o.d > r * .55) surf = S_DIRT; if (o.q.t === 'gomulu' && o.d < 4.6 + noise(x * .5, z * .5, 683)) surf = S_MUD; out.pd2 = o.q.t === 'hayvan' ? o.d < r * .9 ? 4.6 : o.e + 1.2 : Math.min(o.e + 1.2, Math.max(1, o.d - r * .6)); } else out.pd2 = 99; }
  if (B && B.pond && rd > 3 && rd < 22) y = Math.max(y, B.level + .42 * smooth(3.4, 6.2, rd) - 9 * smooth(11, 22, rd) - 9 * (1 - smooth(1.5, 5, d)));
  if (LV.sin) { const c = LV.sin, e = Math.hypot(x - c.x, z - c.z), u = 1 - smooth(23, 44, e); if (u > 0) { y = mix(y, c.y + .06 * noise(x * .5, z * .5, 91), u); if (e < 21 + 2 * noise(x * .2, z * .2, 92)) surf = S_DIRT; } }
  out.y = y; out.s = surf; out.pd = Math.min(d, out.pd2); out.w = w;
}
function placeN(R) {
  const at = s => { let a = 0, b = PATH.length - 1; while (a < b) { const m = (a + b) >> 1; if (PATH[m].s < s) a = m + 1; else b = m; } return PATH[a]; };
  for (const q of LV.secs) {
    const n = q.t === 'slabs' || q.t === 'pipe' || q.t === 'slalom' ? 0 : q.t === 'ford' ? q.rocks || 0 : q.t === 'logs' ? 0 : q.t === 'steps' || q.t === 'trench' ? 0 : q.t === 'mud' ? 0 : q.t === 'moguls' ? 0 : (q.smin && q.n) ? q.n : 0, a0 = q.t === 'ford' ? .4 : q.r0 ?? .4;
    const lo = q.t === 'ford' ? .4 : q.smin, hiS = q.t === 'ford' ? .85 : q.smax, hh = q.t === 'ford' ? .24 : q.h;
    for (let i = 0; i < n; i++) { const p = at(q.s0 + q.len * (.1 + .8 * R())), w = q.t === 'ledge' ? 1.7 : q.t === 'slot' ? 2.3 : q.t === 'rocks' ? 5.4 : 3, l = (R() * 2 - 1) * w, on = Math.abs(l) < 3, s = on ? lo + R() * (hiS - lo) : hiS * (.8 + R() * .9); addRock(p.x + p.tz * l, p.z - p.tx * l, s, s * (.65 + R() * .5), on ? s * hh * (.75 + R() * .7) + .06 : s * (.45 + R() * .45), R); }
    if (q.t === 'slabs') for (let i = 0; i < q.n; i++) { const p = at(q.s0 + q.len * (.1 + .8 * (i + .5) / q.n)), l = (i % 2 ? .55 : -.55) + (R() - .5) * .7, z = 1.5 + R() * .8; addRock(p.x + p.tz * l, p.z - p.tx * l, z * 1.25, z, q.h * (.75 + R() * .5), R); const l2 = (R() < .5 ? -1 : 1) * (3.0 + R()); addRock(p.x + p.tz * l2, p.z - p.tx * l2, 1.3 + R() * .8, 1.3, .7 + R() * .5, R); }
    if (q.t === 'rest' && q.ch === 2) for (let i = 0, m = q.len * .7 | 0; i < m; i++) { const p = at(q.s0 + q.len * (.12 + .76 * R())), l = (R() * 2 - 1) * 2.7, z = .3 + R() * .45; addRock(p.x + p.tz * l, p.z - p.tx * l, z, z * (.7 + R() * .5), z * (.26 + R() * .2) * (.7 + .4 * q.k), R); }
    if (q.t === 'rest' && q.ch === 6) for (let u = 4; u < q.len - 4; u += 2.6 + R() * 2.4) { const p = at(q.s0 + u); addLog(p.x, p.z, Math.atan2(-p.tx, p.tz) + (R() - .5) * 1.1, 2.6 + R() * 1.6, .08 + R() * .05); }
    if (q.t === 'vee') for (let i = 0; i < 16; i++) { const u = q.len * (.12 + .76 * R()), p = at(q.s0 + u), l = 1.1 * Math.sin(u * 6.283 / 31) + (R() - .5) * .9, z = .3 + R() * .35; addRock(p.x + p.tz * l, p.z - p.tx * l, z, z * .8, z * .34, R); }
    if (q.t === 'fork') for (let u = q.len * .2; u < q.len * .70; u += 2.3) { const p = at(q.s0 + u), l = (R() - .5) * .5, z = .8 + R() * .4; addRock(p.x + p.tz * l, p.z - p.tx * l, z, z * (.8 + R() * .4), .75 + R() * .6, R); }
    if (q.t === 'pipe' || q.t === 'slalom') for (let i = 0; i < q.n; i++) { const s = q.s0 + q.len * (.12 + .76 * (i + .5) / q.n), p = at(s), sd = i % 2 ? 1 : -1, w = q.t === 'pipe' ? 1.7 : 2.7, big = q.t === 'pipe' ? 1.5 : 1.9; for (let j = 0; j < (q.t === 'pipe' ? 1 : 2); j++) { const l = -sd * (w + j * 2.6); addRock(p.x + p.tz * l, p.z - p.tx * l, big * (.9 + R() * .25), big * (.9 + R() * .2), q.t === 'pipe' ? .8 + R() * .4 : 1.7 + R() * 1.1, R); } }
    if (q.t === 'bridge' || q.t === 'beams') { const p = at(q.s0 + q.len / 2), a = at(q.s0 + q.len * .07), b = at(q.s0 + q.len * .93), hl = Math.hypot(b.x - a.x, b.z - a.z) / 2, tx = (b.x - a.x) / hl / 2, tz = (b.z - a.z) / hl / 2, o = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, rx: q.t === 'beams' ? 1.52 : 1.75, rz: hl, h: 0, deck: 1, gap: q.gap, rail: q.t === 'beams' ? 1 : 0, rot: Math.atan2(tx, tz), c: tz, s: -tx, y: q.y0 + .12, tx, tz }; ROCKS.push(o); const m = hl + 3; for (let i = Math.floor((o.x - m) / RC); i <= Math.floor((o.x + m) / RC); i++) for (let j = Math.floor((o.z - m) / RC); j <= Math.floor((o.z + m) / RC); j++) { const k = i * 4096 + j; if (!RG.has(k)) RG.set(k, []); RG.get(k).push(o); } }
    if (q.t === 'asma' || q.t === 'cokme' || q.t === 'gol') { const e = q.t === 'asma' ? .07 : q.t === 'cokme' ? .14 : .10, a = at(q.s0 + q.len * e), b = at(q.s0 + q.len * (1 - e)), hl = Math.hypot(b.x - a.x, b.z - a.z) / 2, tx = (b.x - a.x) / hl / 2, tz = (b.z - a.z) / hl / 2, o = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, rx: q.t === 'asma' ? 1.75 : q.t === 'cokme' ? 3.15 : 12.5, rz: hl, h: 0, rot: Math.atan2(tx, tz), c: tz, s: -tx, y: q.y0 + (q.t === 'gol' ? -.02 : q.t === 'cokme' ? .02 : .06), tx, tz }; addOz(q.t === 'asma' ? asmaKur(o) : q.t === 'cokme' ? cokmeKur(o, q.zor || 0) : golKur(o, q.zor || 0)); }
    if (q.t === 'set') for (let i = 0; i < q.n; i++) { const p = at(q.s0 + q.len * (i + .5) / q.n), g = setL(q, i), y = q.y0 + i * q.h; for (const [a, b] of [[-7.6, g - 2.05], [g + 2.05, 7.6]]) { const m = (a + b) / 2, o = { deck: 1, tip: 4, x: p.x + p.tz * m, z: p.z - p.tx * m, rx: (b - a) / 2, rz: .30, h: q.h + .52, y: y - .05, rot: Math.atan2(p.tx, p.tz), c: p.tz, s: -p.tx, tx: p.tx, tz: p.tz }; addOz(o); } for (let j = 0; j < 7; j++) { const v = -3.8 + R() * 4.2, l = g + (R() - .5) * 2.6, z = .22 + R() * .28; addRock(p.x + p.tz * l + p.tx * v, p.z - p.tx * l + p.tz * v, z, z * (.7 + R() * .4), z * .42, R); } }
    if (q.t === 'logs') for (let i = 0; i < q.n; i++) { const p = at(q.s0 + q.len * (.1 + .8 * i / (q.n - 1))), a = Math.atan2(-p.tx, p.tz) + (R() - .5) * (q.skew || .16) * 1.6, r = q.r * (.85 + R() * .3); addLog(p.x, p.z, a, 4.5 + R() * .6, r); }
    if (q.t === 'view' && q.s0 + q.len < LV.total - 20) { const p = at(q.s0 + q.len / 2); for (let i = 0; i < 8; i++) { const a = R() * 6.28, d = 8 + R() * 5, X = p.x + Math.cos(a) * d, Z = p.z + Math.sin(a) * d; if (pathNear(X, Z).d > 6) addRock(X, Z, 1 + R() * 1.8, 1 + R() * 1.8, .7 + R() * 1.2, R); } }
  }
  // yamaç eteğine dökülmüş taşlar
  for (let s = 20; s < LV.total; s += 3.2) { const q = secAt(s); if (OPEN[q.t] || q.t === 'ledge' || q.t === 'ridge' || ['ford', 'river', 'bridge', 'beams', 'slot', 'tunnel', 'chase', 'gap', 'slalom', 'asma', 'gol', 'cokme', 'set'].includes(q.t)) continue; if (R() < .45) continue; const p = at(s), sd = R() < .5 ? -1 : 1, z = .3 + R() * R() * 1.5, l = sd * (corridor(s) + .9 + z * .4 + R() * 3), X = p.x + p.tz * l, Z = p.z - p.tx * l; if (pathNear(X, Z).d < corridor(s) + .3) continue; addRock(X, Z, z, z * (.6 + R() * .5), z * (.5 + R() * .4), R); }
  // vinç için yol kenarı kayaları
  for (let s = 20; s < LV.total; s += 13) { const p = at(s), l = (R() < .5 ? -1 : 1) * (corridor(s) + .4 + R() * 1.2), X = p.x + p.tz * l, Z = p.z - p.tx * l, z = 1 + R() * .9; const q = secAt(s); if (q.t === 'ledge' || q.t === 'ridge' || ['bridge', 'beams', 'asma', 'dune', 'river', 'tunnel', 'chase', 'gap', 'flow', 'roll', 'terrace', 'pipe'].includes(q.t) || pathNear(X, Z).d < (q.t === 'slot' ? 3.4 : q.t === 'slalom' ? 7 : 4.8) || CAMPS.some(c => Math.hypot(c.x - X, c.z - Z) < 8)) continue; addRock(X, Z, z, z * .8, z * .8, R); }
}
function addOz(o) { ROCKS.push(o); LV.oz.push(o); const m = Math.hypot(o.rx, o.rz) + 1; for (let i = Math.floor((o.x - m) / RC); i <= Math.floor((o.x + m) / RC); i++) for (let j = Math.floor((o.z - m) / RC); j <= Math.floor((o.z + m) / RC); j++) { const k = i * 4096 + j; if (!RG.has(k)) RG.set(k, []); RG.get(k).push(o); } }
function addLog(x, z, rot, hl, r) {
  const o = { x, z, rx: hl, rz: r, h: r, rot, log: 1, c: Math.cos(rot), s: Math.sin(rot), y: gridH(x, z) + r * .30 }; ROCKS.push(o);
  for (let i = Math.floor((x - hl - 1) / RC); i <= Math.floor((x + hl + 1) / RC); i++) for (let j = Math.floor((z - hl - 1) / RC); j <= Math.floor((z + hl + 1) / RC); j++) { const k = i * 4096 + j; if (!RG.has(k)) RG.set(k, []); RG.get(k).push(o); }
}


export let H = new Float32Array(V * V), SF = new Uint8Array(V * V), PD = new Float32Array(V * V);
export let NX = new Float32Array(V * V), NZ = new Float32Array(V * V);
export function build(id = 0) {
  REG = REGIONS[id]; SURF.forEach((q, i) => Object.assign(q, SURF0[i], REG.surf?.[i])); OBST.length = HOUSES.length = 0;
  const o = {}; ROCKS.length = 0; TREES.length = 0; RG.clear(); TG.clear(); setup();
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, k = j * V + i;
    fullHeight(x, z, o);
    H[k] = o.y; SF[k] = o.s; PD[k] = o.pd; WL[k] = o.w;
  }
  // aşınma: yol dışındaki dikiş ve keskin kırıkları doğal yamaca çevir
  { const tmp = new Float32Array(V * V), wt = new Float32Array(V * V); for (let k = 0; k < V * V; k++) wt[k] = WL[k] > -900 ? 0 : smooth(9.5, 17, PD[k]);
    for (let q = 0; q < 14; q++) { const st = q < 6 ? 3 : q < 10 ? 2 : 1; tmp.set(H); for (let j = st; j < V - st; j++) for (let i = st, k = j * V + st; i < V - st; i++, k++) { const w = wt[k]; if (w > 0) H[k] = tmp[k] + ((tmp[k - st] + tmp[k + st] + tmp[k - st * V] + tmp[k + st * V]) * .25 - tmp[k]) * w * .72; } } }
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const a = H[j * V + Math.max(i - 1, 0)], b = H[j * V + Math.min(i + 1, N)], c = H[Math.max(j - 1, 0) * V + i], d = H[Math.min(j + 1, N) * V + i];
    const k = j * V + i; NX[k] = (a - b) / (2 * CELL); NZ[k] = (c - d) / (2 * CELL);
    const sl = Math.hypot(NX[k], NZ[k]);
    if (SF[k] === S_GRASS && sl > .92 + .28 * noise((i - N / 2) * .13, (j - N / 2) * .13, 616)) SF[k] = S_ROCK;
  }
  findVistas(); placeRocks();
}
// manzara noktaları: dinlenme yerlerinde görüşü en açık yön
export let VISTAS = [], CAMPS = [];
function findVistas() {
  CAMPS.length = 0; for (const p of STATIONS) if (p.id === 'start' && !REG.id || p.id === 'camp') CAMPS.push({ x: p.x + Math.cos(p.yaw) * 8.5 + Math.sin(p.yaw) * 4, z: p.z - Math.sin(p.yaw) * 8.5 + Math.cos(p.yaw) * 4, yaw: p.yaw });
  VISTAS.length = 0; const C = [];
  const spots = LV.secs.filter(q => q.t === 'rest' && q.s0 > 60).map(q => q.s0 + q.len * .35);
  const E = v => clamp(v, -HALF + 2, HALF - 2);
  for (const s of spots) { const p = pointAt(s), y = gridH(p.x, p.z) + 4; let best = -1e9, by = 0;
    for (let k = 0; k < 32; k++) { const a = k / 32 * 6.2832; let sc = 0, bad = 0;
      for (const o of [-.38, -.19, 0, .19, .38]) { const dx = Math.sin(a + o), dz = Math.cos(a + o); let mx = -9; for (let r = 10; r < 260; r += 8) { const x = p.x + dx * r, z = p.z + dz * r; if (Math.abs(x) > HALF - 2 || Math.abs(z) > HALF - 2) { sc += .7; continue; } const h = gridH(x, z), e = (h - y) / r; if (e > mx) { mx = e; if (e < .06) sc += .5 + Math.min(1.2, Math.max(0, (y - h) / 22)); if (waterAt(x, z) > h) sc += 1.6; } } bad += Math.max(0, mx - .04) * 260; }
      // kameranın duracağı arka taraf da açık olmalı
      const cx = p.x - Math.sin(a) * 15, cz = p.z - Math.cos(a) * 15; bad += Math.max(0, gridH(E(cx), E(cz)) - y - 1) * 5; sc -= bad; if (sc > best) { best = sc; by = a; } }
    C.push({ x: p.x, z: p.z, s: p.s, yaw: by, sc: best }); }
  LV.vs = C.map(c => c.sc | 0);
  C.sort((a, b) => b.sc - a.sc); for (const c of C) { if (VISTAS.length >= 11) break; if (c.sc < 40 && VISTAS.length > 7) break; if (VISTAS.every(v => Math.abs(v.s - c.s) > 330) && c.s < LV.total - 200) VISTAS.push(c); }
  VISTAS.sort((a, b) => a.s - b.s).forEach((v, i) => v.k = i % 4);
}
export const inView = (x, z) => VISTAS.some(v => { const dx = x - v.x, dz = z - v.z, f = dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw), l = Math.abs(dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw)); return f > -26 && f < 48 && l < 5 + Math.abs(f) * .42; });
// bölgeler arası sisli yol: haritanın dışında, düz ve 32 metrede bir tekrarlayan zemin
export const SISX = 3000; export let SIS = null; export const sisKur = v => { SIS = v; };
const sisH = (x, z) => { const l = x - SISX, a = z * Math.PI / 16, d = Math.abs(l); return SIS.y + .07 * Math.sin(a * 2) + .05 * Math.sin(a * 3 + l * .5) + .035 * Math.sin(a * 7) * (d < 3 ? 1 : .4) - .05 * Math.exp(-(((d - .8) / .35) ** 2)) + .10 * smooth(2.4, 4.5, d); };
export function gridH(x, z) { if (SIS) return sisH(x, z); // çizilen üçgenlerle birebir aynı
  let gx = clamp((x + HALF) / CELL, 0, N - 1e-4), gz = clamp((z + HALF) / CELL, 0, N - 1e-4);
  const i = gx | 0, j = gz | 0; gx -= i; gz -= j;
  const k = j * V + i, a = H[k], b = H[k + 1], c = H[k + V], d = H[k + V + 1];
  return gx + gz < 1 ? a + (b - a) * gx + (c - a) * gz : d + (c - d) * (1 - gx) + (b - d) * (1 - gz);
}

// ---- kayalar: kubbe fonksiyonu hem çizimde hem fizikte aynı ----
export let ROCKS = [];
const RC = 8; let RG = new Map(), TG = new Map();
export function rockTop(r, lx, lz) { // yerel -> yükseklik (yoksa -1)
  if (r.tip) return ozTop(r, lx, lz);
  if (r.deck) { if (Math.abs(lx) > r.rx || Math.abs(lz) > r.rz) return -1; if (r.rail) return Math.abs(lx) < .20 ? -1 : .10; const f = (lz + r.rz) / .62, i = Math.floor(f), g = r.gap && i % 5 === 3 ? .55 : .10; return f - i > 1 - g ? -1 : .03 + .02 * Math.sin(i * 7.3); }
  if (r.log) return Math.abs(lx) < r.rx && Math.abs(lz) < r.rz ? Math.sqrt(r.rz * r.rz - lz * lz) : -1;
  const a = lx / r.rx, b = lz / r.rz, q = Math.sqrt(a * a + b * b);
  if (q > 1.35) return -1;
  const th = Math.atan2(b, a), rim = 1 + .13 * Math.sin(th * 2 + r.p1) + .09 * Math.sin(th * 3 + r.p2) + .05 * Math.sin(th * 5 + r.p3);
  const t = q / rim; if (t >= 1) return -1;
  const top = Math.pow(1 - Math.pow(t, r.sh), .62);
  return r.h * top * (1 + r.tilt * a * .55 + .06 * Math.sin(a * 4 + r.p1) * Math.sin(b * 4 + r.p2));
}
function addRock(x, z, rx, rz, h, R, base) {
  if (LV.side?.length && sideD(x, z) < rx + 1.6 && pathNear(x, z).d > 3.4) return;
  const r = { x, z, rx, rz, h, rot: R() * 6.283, p1: R() * 6.283, p2: R() * 6.283, p3: R() * 6.283, sh: 2.3 + R() * 1.3, tilt: (R() - .5) * .8 };
  r.c = Math.cos(r.rot); r.s = Math.sin(r.rot);
  let lo = gridH(x, z); const c0 = lo; for (let k = 0; k < 8; k++) lo = Math.min(lo, gridH(x + Math.cos(k * .785) * rx * .85, z + Math.sin(k * .785) * rx * .85)); r.y = mix(lo, c0, h > .7 ? 0 : .6) - .1 * h;
  r.id = ROCKS.length; ROCKS.push(r);
  const m = Math.max(rx, rz) * 1.3;
  for (let i = Math.floor((x - m) / RC); i <= Math.floor((x + m) / RC); i++) for (let j = Math.floor((z - m) / RC); j <= Math.floor((z + m) / RC); j++) {
    const k = i * 4096 + j; if (!RG.has(k)) RG.set(k, []); RG.get(k).push(r);
  }
}
function placeRocks() {
  const R = rng(77);
  placeN(R);
  bariyer(1); yuva(1);
  // serpme
  for (let i = 0; i < 1300; i++) {
    const x = (R() - .5) * (SIZE - 30), z = (R() - .5) * (SIZE - 30), P = pathNear(x, z), big = R() < .16;
    const s = big ? 2.2 + R() * 4.2 : .4 + R() * 1.2;
    if (CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 7 + s)) continue; if (s > 1.4 && inView(x, z)) continue; if (P.d < 5.5 + s * 1.3 || WL[vi(x, z)] > -900) continue;
    if (R() > .35 + .65 * smooth(-.1, .5, noise(x * .02, z * .02, 88))) continue;
    addRock(x, z, s, s * (.6 + R() * .6), s * (.4 + R() * .55), R);
  }
}

// hayvanların yuvası: girişin karşısında kayalık, çevresinde koruluk (Kapadokya'da peri bacaları); giriş yanı açık
function yuva(k) { const q = LV.side?.find(q => q.t === 'hayvan'); if (!q) return; const R = rng(940 + REG.id + k), P1 = (a, d) => [q.x + Math.sin(q.yaw + Math.PI + a) * d, q.z + Math.cos(q.yaw + Math.PI + a) * d], uy = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 495 && WL[vi(x, z)] < -900 && pathNear(x, z).d > corridor(pathNear(x, z).s) + 3 && sideAt(x, z).e > 4;
  if (k === 1) { for (const [a, d, s, h] of [[.12, 18.5, 3.3, 1.05], [-.10, 16.8, 2.1, .9], [.34, 17.2, 1.9, .8], [-.33, 19, 2.6, 1.0], [.02, 21.5, 3.6, 1.35], [.62, 18.4, 1.3, .7], [-.6, 17.6, 1.1, .7], [.2, 15.7, .8, .7]]) { const [x, z] = P1(a, d); if (uy(x, z)) addRock(x, z, s, s * (.75 + R() * .3), s * h, R); } return; }
  if (REG.id === 2) { for (let i = 0; i < 40; i++) { const a = (R() - .5) * 4.2, d = 22 + R() * 22, [x, z] = P1(a, d), s = 1.1 + R() * R() * 1.9, r = 1.55 * s; if (!uy(x, z) || OBST.some(o => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 1.25)) continue; OBST.push({ x, z, y: gridH(x, z), s, r, rot: R() * 6.28, c: R() }); } }
  for (let i = 0, n = 0; i < 160 && n < (REG.id === 2 ? 5 : 34); i++) { const a = (R() - .5) * 4.4, d = 18.5 + R() * 20, [x, z] = P1(a, d); if (!uy(x, z) || heightAt(x, z) > gridH(x, z) + .05 || TREES.some(t => Math.abs(t.x - x) < 2.4 && Math.abs(t.z - z) < 2.4)) continue; const leaf = REG.id === 3 ? false : R() < .62, b = 1.0 + R() * .75; TREES.push({ x, z, y: gridH(x, z), s: b, leaf, rot: R() * 6.28, r: leaf ? .17 * b : .24 * b, c: R() }); n++; } }
// engellerin yanını kapatan kuşaklar (bariyer.mjs)
function bariyer(k) { const L = BAR[REG.id] || [], R = rng(k + 520); for (let i = 0; i < L.length; i += 4) { const [x, z, b, t] = [L[i], L[i + 1], L[i + 2], L[i + 3]]; { const P = pathNear(x, z); if (['asma', 'cokme', 'gol', 'set'].includes(secAt(P.s).t) && P.d < corridor(P.s) + b + .4) continue; } if (k === 1) { if (t === 1) addRock(x, z, b, b * (.82 + R() * .25), b * (1.05 + R() * .35), R); } else if (t === 0) { const leaf = noise(x * .02, z * .02, 111) + (R() - .5) * .7 > (REG.leafCut ?? .28); TREES.push({ x, z, y: gridH(x, z), s: b, leaf, rot: R() * 6.28, r: .3, c: R() }); } else if (t === 2) OBST.push({ x, z, y: gridH(x, z), s: b / 1.55, r: b, rot: R() * 6.28, c: R() }); } }
// ---- fiziğin sorduğu tek fonksiyon ----
const G = { y: 0, nx: 0, ny: 1, nz: 0, s: 0 };
export function heightAt(x, z) { if (SIS) { G.rock = null; return sisH(x, z); }
  let y = gridH(x, z), rock = null;
  const L = RG.get(Math.floor(x / RC) * 4096 + Math.floor(z / RC));
  if (L) for (let i = 0; i < L.length; i++) {
    const r = L[i], dx = x - r.x, dz = z - r.z, t = rockTop(r, dx * r.c + dz * r.s, -dx * r.s + dz * r.c);
    if (t >= 0 && r.y + t > y) { y = r.y + t; rock = r; }
  }
  G.rock = rock;
  return y;
}
export function ground(x, z) {
  const e = .07, y = heightAt(x, z), rock = G.rock; if (rock && rock.deck && !rock.tip) { G.y = y; G.nx = G.nz = 0; G.ny = 1; G.s = S_LOG; return G; }
  const dx = (heightAt(x - e, z) - heightAt(x + e, z)) / (2 * e), dz = (heightAt(x, z - e) - heightAt(x, z + e)) / (2 * e);
  const l = 1 / Math.sqrt(dx * dx + dz * dz + 1);
  G.y = y; G.nx = dx * l; G.ny = l; G.nz = dz * l; if (SIS) { G.s = Math.abs(x - SISX) < 2.6 ? S_DIRT : S_GRASS; return G; }
  if (rock && rock.tip) { G.s = ozZemin(rock); if (rock.tip === 3) { const a = x - rock.x, b = z - rock.z, q = golHucre(rock, a * rock.c + b * rock.s, -a * rock.s + b * rock.c); if (rock.th[q] > 1.2) G.s = S_DIRT; } } else if (rock) G.s = rock.log || rock.deck ? S_LOG : S_ROCK; else {
    const i = clamp(Math.round((x + HALF) / CELL), 0, N), j = clamp(Math.round((z + HALF) / CELL), 0, N); G.s = SF[j * V + i];
  }
  return G;
}
const vi = (x, z) => clamp(Math.round((z + HALF) / CELL), 0, N) * V + clamp(Math.round((x + HALF) / CELL), 0, N);
export const waterAt = (x, z) => SIS ? -999 : WL[vi(x, z)];

// ağaç gövdeleri (fizik için daire)
export let TREES = [], OBST = [], HOUSES = []; // OBST: peri bacası gibi büyük engeller
export function plantTrees() {
  const R = rng(5);
  if (REG.id === 1) for (let i = 0; i < 6000 && HOUSES.length < 34; i++) { const x = (R() - .5) * (SIZE - 90), z = (R() - .5) * (SIZE - 90), P = pathNear(x, z); if (inView(x, z) || sideD(x, z) < 8) continue; if (P.d < 15 || P.d > 52 || !isOpen(P.s) && P.d < 24) continue; const k = vi(x, z); if (Math.hypot(NX[k], NZ[k]) > .42 || WL[k] > -900 || CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 14) || HOUSES.some(h => Math.hypot(h.x - x, h.z - z) < 11)) continue; let hi = -1e9; for (const [a, b] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) hi = Math.max(hi, gridH(x + a, z + b)); HOUSES.push({ x, z, y: hi - .2, v: HOUSES.length % 3, rot: Math.atan2(NX[k], NZ[k]) + (R() - .5) * .5 }); OBST.push({ x, z, y: hi, r: 3.2 }); }
  for (let i = 0; i < 26000 && TREES.length < (REG.treeMax || 4600); i++) {
    const x = (R() - .5) * (SIZE - 12), z = (R() - .5) * (SIZE - 12);
    const nd = CD[(clamp(Math.round((z + HALF) / CS), 0, CN - 1) * CN + clamp(Math.round((x + HALF) / CS), 0, CN - 1)) * 2 + 1], dens = fbm(x * .014 + 40, z * .014, 3, 101) + .42 * smooth(8, 16, nd) * (1 - smooth(26, 44, nd));
    if (R() > smooth(-.25, .55, dens) * .95 * (REG.treeK || 1) + .03 * (REG.treeK || 1)) continue;
    const P = pathNear(x, z); if (P.d < (isOpen(P.s) ? 6.2 + R() * 4 : corridor(P.s) + 1.5)) continue;
    if (P.s > PATH.len - (REG.id < 3 ? 80 : 40) && P.d < (REG.id < 3 ? 24 : 40) || REG.id && P.s < 55 && P.d < 24) continue;           // manzarayı kapatma
    if (inView(x, z) || CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 8) || LV.pond.some(q => { const u = (x - q.x) * q.ux + (z - q.z) * q.uz, v = (x - q.x) * q.uz - (z - q.z) * q.ux; return u > 0 && u < q.r + 20 && Math.abs(v) < 5; }) || LV.sin && Math.hypot(x - LV.sin.x, z - LV.sin.z) < 34) continue;
    if (HOUSES.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < 56)) continue;
    if (sideD(x, z) < 3.4) continue; const y = gridH(x, z); if (WL[vi(x, z)] > -900 && y < WL[vi(x, z)] + 1) continue;
    const i0 = Math.round((x + HALF) / CELL), j0 = Math.round((z + HALF) / CELL); if (SF[j0 * V + i0] !== S_GRASS) continue;
    if (heightAt(x, z) > y + .05) continue;
    const leaf = noise(x * .02, z * .02, 111) + (R() - .5) * .7 > (REG.leafCut ?? .28);
    const s = leaf ? .8 + R() * .55 : .65 + R() * R() * 1.1;
    TREES.push({ x, z, y, s, leaf, rot: R() * 6.28, r: leaf ? .17 * s : .24 * s, c: R() });
  }
  for (const q of LV.side || []) if (q.t === 'gomulu') { const K = makara(q); for (let i = TREES.length - 1; i >= 0; i--) if (K.some(k => Math.hypot(k[0] - TREES[i].x, k[1] - TREES[i].z) < 4.2)) TREES.splice(i, 1); for (const k of K) TREES.push({ x: k[0], z: k[1], y: gridH(k[0], k[1]), s: 1.05, leaf: false, rot: k[2] * 3, r: .26, c: .4, mk: 1 }); }
  // peri bacaları: küme küme
  if (REG.id === 2) for (let i = 0; i < 9000 && OBST.length < 330; i++) { const x = (R() - .5) * (SIZE - 40), z = (R() - .5) * (SIZE - 40); if (fbm(x * .016 + 7, z * .016, 2, 701) < .10) continue; const P = pathNear(x, z), s = .8 + R() * R() * 2.2, r = 1.55 * s; if (P.d < (isOpen(P.s) ? 7 : corridor(P.s) + 2.5) + r) continue; if (inView(x, z) && P.d < 40 || CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 9 + r)) continue; if (sideD(x, z) < r + 2.5) continue; if (OBST.some(o => Math.hypot(o.x - x, o.z - z) < (o.r + r) * .8)) continue; const i0 = Math.round((x + HALF) / CELL), j0 = Math.round((z + HALF) / CELL), k = j0 * V + i0; if (Math.hypot(NX[k], NZ[k]) > .7) continue; OBST.push({ x, z, y: gridH(x, z), s, r, rot: R() * 6.28, c: R() }); }
  bariyer(0); yuva(0);
  for (const t of OBST) { const k = Math.floor(t.x / 8) * 4096 + Math.floor(t.z / 8); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(t); }
  for (const t of TREES) { const k = Math.floor(t.x / 8) * 4096 + Math.floor(t.z / 8); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(t); }
}
export function treesNear(x, z, out) { if (SIS) { out.length = 0; return out; }
  out.length = 0; const a = Math.floor(x / 8), b = Math.floor(z / 8);
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const L = TG.get(i * 4096 + j); if (L) for (const t of L) if ((t.x - x) ** 2 + (t.z - z) ** 2 < (5 + t.r) ** 2) out.push(t); }
  return out;
}

export function lane(s) { const q = secAt(clamp(s, 0, LV.total - .01)), u = s - q.s0, e = smooth(0, .14, u / q.len) * (1 - smooth(.86, 1, u / q.len));
  if (q.gy) return gyC(q, u) * e; if (q.t === 'fork') return -3.5 * smooth(0, .2, u / q.len) * (1 - smooth(.8, 1, u / q.len)); if (q.t === 'vee') return 1.1 * Math.sin(u * 6.283 / 31) * e;
  if (q.t === 'set') { const f = clamp(u / q.len * q.n - .5, -1, q.n), i = Math.floor(f), w = smooth(.24, .72, f - i), at = i => i < 0 || i >= q.n ? 0 : setL(q, i); return mix(at(i), at(i + 1), w); }
  if (q.t === 'gol') { const o = LV.oz.find(o => o.tip === 3 && Math.abs(q.s0 + q.len / 2 - pathNear(o.x, o.z).s) < 12); return golC(u - q.len / 2) * smooth(.06, .26, u / q.len) * (1 - smooth(.76, .94, u / q.len)) * (o ? 1 : 0); }
  if (q.t === 'cokme') { const o = q.oz ||= LV.oz.find(o => o.tip === 2 && Math.abs(q.s0 + q.len / 2 - pathNear(o.x, o.z).s) < 12), z = u - q.len / 2; if (!o || Math.abs(z) > o.rz + 6) return 0; const j = clamp((z + o.rz) / o.dz, 0, o.nz - .01) | 0; return o.hat[j]; }
  if (q.kd) { const f = u / q.len * q.kn - .5; return -Math.cos(f * Math.PI) * -1.2 * e; }
 if (q.t !== 'pipe' && q.t !== 'slalom') return 0; const f = ((s - q.s0) / q.len - .12) / .76 * q.n; return (q.t === 'pipe' ? 2.4 : 2.1) * Math.sin(f * Math.PI + Math.PI) * smooth(-.6, .3, f) * (1 - smooth(q.n - .3, q.n + .6, f)); }
export const pointAt = s => { const i = idxOf(clamp(s, 0, LV.total)); return PATH[i]; };
export const secOf = s => secAt(clamp(s, 0, LV.total - .01));

// ---- bölge durumu paketi: sonraki bölge arka planda hazırlanır, geçişte paket değiştirilir ----
export const save = () => ({ id: REG.id, WL, LV, PATH, plen: PATH.len, STATIONS, PARTN, CD, NI, COR, AMP, UP, H, SF, PD, NX, NZ, VISTAS, CAMPS, ROCKS, RG, TG, TREES, OBST, HOUSES });
export function use(c) { REG = REGIONS[c.id]; ({ WL, LV, PATH, STATIONS, PARTN, CD, NI, COR, AMP, UP, H, SF, PD, NX, NZ, VISTAS, CAMPS, ROCKS, RG, TG, TREES, OBST, HOUSES } = c); PATH.len = c.plen; SURF.forEach((q, i) => Object.assign(q, SURF0[i], REG.surf?.[i])); }
export function fresh(id) { const n = V * V, f = () => new Float32Array(n); use({ id, WL: f(), LV: { bodies: [], secs: [], total: 0 }, PATH: [], plen: 0, STATIONS: [], PARTN: [], CD: null, NI: null, COR: null, AMP: null, UP: null, H: f(), SF: new Uint8Array(n), PD: f(), NX: f(), NZ: f(), VISTAS: [], CAMPS: [], ROCKS: [], RG: new Map(), TG: new Map(), TREES: [], OBST: [], HOUSES: [] }); }
