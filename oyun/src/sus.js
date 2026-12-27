// MUDREEL - kozmetik listesi, kilitler ve küçük resimler
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { animal } from './hayvan.js';
import { col } from './world.js';
import { CIK, atlas, kesit, dizi, coz } from './cikartma.js';
import { JANT, jantG } from './jant.js';
import { EK, ekGeo } from './ek.js';
// oynadıkça açılan stickerlar: [sayaç, hedef, metin, birim]
export const BAS = {
  iz: ['km', 3, '3 km yol yap', 'km'], pusula: ['km', 8, '8 km yol yap', 'km'], zikzak: ['km', 15, '15 km yol yap', 'km'], yavas: ['km', 25, '25 km yol yap', 'km'],
  yaprak: ['manz', 4, '4 manzara gör', ''], balon: ['manz', 15, '15 manzara gör', ''], cay: ['bolge', 1, "Karadeniz'e ulaş", ''], peri: ['bolge', 2, "Kapadokya'ya ulaş", ''], kar: ['bolge', 3, "Erzurum'a ulaş", ''], yazi: ['son', 1, "Erzurum'ı bitir", ''],
  dalga: ['su', 30, 'Suda 30 saniye geçir', 'sn'], camur: ['camur', 25, 'Çamurda 25 saniye sür', 'sn'], camurS: ['camur', 80, 'Çamurda 80 saniye sür', 'sn'], simsek: ['yagmur', 60, 'Yağmurda 1 dakika sür', 'sn'], yildiz: ['gece', 120, 'Gece 2 dakika sür', 'sn'],
  findik: ['kaza', 20, '20 kez sertçe çarp', ''], anahtar: ['parca', 6, 'Araçtan 6 parça kopar', ''], kedi: ['takla', 3, '3 kez takla at', ''], mantar: ['ucus', 15, 'Havada toplam 15 saniye kal', 'sn'], kaplum: ['yavas', 120, '2 dakika çok yavaş sür', 'sn'],
  olta: ['balik', 1, 'İlk balığını tut', ''], hamsi: ['balik', 6, '6 balık tut', ''], kovaS: ['baliktur', 6, '6 çeşit balık tut', ''], koca: ['dev', 1, 'Bir koca balık tut', ''], durbun: ['kare', 3, '3 hayvan fotoğrafı çek', ''], papatya: ['km', 40, '40 km yol yap', 'km'], ay: ['gece', 360, 'Gece 6 dakika sür', 'sn'], termos: ['kamp', 15, '15 kez kampta dur', ''], yaylaS: ['yayla', 1, 'Yaylaya erzak götür', ''], fenerS: ['fener', 1, 'Bütün fırtına fenerlerini yak', ''], klaket: ['sinema', 1, 'Zirvedeki sinemaya var', ''], misir: ['film', 600, 'Zirvede 10 dakika film izle', 'sn'], makara: ['sinema', 1, 'Zirvedeki sinemaya var', ''],
  kanca: ['vinc', 5, 'Vinci 5 kez kullan', ''], ates: ['kamp', 3, '3 kez kampta dur', ''], cadir: ['kamp', 8, '8 kez kampta dur', ''], dama: ['yaris', 2, 'Hayaleti 2 kez geç', ''], kalp: ['birlikte', 300, 'Arkadaşınla 5 dakika sür', 'sn'],
};
for (const q of CIK) { if (BAS[q.id]) q.ac = 'b:' + q.id; else if (q.ac && q.id === 'simsek') q.ac = null; }
export const SUS = {
  renk: [['#2f8f8a'], ['#e0922f'], ['#b8503c'], ['#4f7a4a'], ['#4a6a9c'], ['#ece0c6'], ['#3f3a44'], ['#e8642c', '0.yaris'], ['#8cab4e', '1.yaris'], ['#cf8a84', '2.yaris'], ['#a9cbe0', '3.yaris'], ['#f2cf4a', 'n:12'], ['#26364f', 'n:15']].map(([c, ac]) => ({ id: c, c, ac })),
  sticker: CIK, jant: JANT, ek: EK,
};
export const ODUL = {}; for (const k in SUS) for (const q of SUS[k]) if (q.ac && /^\d\./.test(q.ac)) ODUL[q.ac] = { k, q };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// hayvan silueti oyunun kendi modelinden çıkar
export function siluet(ren, k, px = 220) {
  const s = new THREE.Scene(), a = animal(k, false, 1); a.g.rotation.y = Math.PI / 2; for (let i = 0; i < 40; i++) a.pose(.05, { graz: 0, walk: 0, sp: [.0, 0, 0, 0][k] }); s.add(a.g); s.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#fff' }); s.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(a.g), c = b.getCenter(new THREE.Vector3()), r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 * 1.02, cam = new THREE.OrthographicCamera(-r, r, r, -r, 0, 50); cam.position.set(c.x, c.y, 20); cam.lookAt(c.x, c.y, 0); cam.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(px, px, { samples: 4 }), o = ren.getRenderTarget(), cc = new THREE.Color(), ca = ren.getClearAlpha(), d = new Uint8Array(px * px * 4), ns = ren.shadowMap.needsUpdate; ren.shadowMap.needsUpdate = false; ren.getClearColor(cc); ren.setClearColor('#000', 0); ren.setRenderTarget(rt); ren.clear(); ren.render(s, cam); ren.readRenderTargetPixels(rt, 0, 0, px, px, d); ren.setRenderTarget(o); ren.setClearColor(cc, ca); ren.shadowMap.needsUpdate = ns; rt.dispose(); a.g.traverse(q => q.geometry?.dispose());
  const [C, x] = cv(px, px), im = x.createImageData(px, px); for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { const A = d[((px - 1 - j) * px + i) * 4 + 3], q = (j * px + i) * 4; im.data[q] = 58; im.data[q + 1] = 38; im.data[q + 2] = 28; im.data[q + 3] = A; } x.putImageData(im, 0, 0); return C;
}
// modelin küçük resmi: gerçek parça, stüdyo ışığı
const TH = {}; let ST = null;
function resim3(ren, key, geo, dir, px = 144) {
  if (TH[key]) return TH[key]; if (!ST) { const s = new THREE.Scene(), d = new THREE.DirectionalLight('#fff2dc', 3.4), h = new THREE.HemisphereLight('#e6eefc', '#c9a878', 2.0); d.position.set(3, 6, 5); s.add(d, h); ST = { s, m: new THREE.Mesh(undefined, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 40), rt: new THREE.WebGLRenderTarget(px, px, { samples: 4 }), d: new Uint8Array(px * px * 4) }; s.add(ST.m); }
  const { s, m, cam, rt, d } = ST; m.geometry = geo; geo.computeBoundingSphere(); const c = geo.boundingSphere.center, r = geo.boundingSphere.radius * .92; Object.assign(cam, { left: -r, right: r, top: r, bottom: -r }); cam.position.copy(c).addScaledVector(new THREE.Vector3(...dir).normalize(), 12); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const o = ren.getRenderTarget(), cc = new THREE.Color(), ca = ren.getClearAlpha(), ns = ren.shadowMap.needsUpdate; ren.shadowMap.needsUpdate = false; ren.getClearColor(cc); ren.setClearColor('#000', 0); ren.setRenderTarget(rt); ren.clear(); ren.render(s, cam); ren.readRenderTargetPixels(rt, 0, 0, px, px, d); ren.setRenderTarget(o); ren.setClearColor(cc, ca); ren.shadowMap.needsUpdate = ns;
  const [C, x] = cv(px, px), im = x.createImageData(px, px), g = v => 255 * Math.min(1, v / 255) ** .4545; for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { const a = ((px - 1 - j) * px + i) * 4, b = (j * px + i) * 4, al = d[a + 3] / 255; for (let k = 0; k < 3; k++) im.data[b + k] = al > 0 ? g(d[a + k] / al) : 0; im.data[b + 3] = d[a + 3]; } x.putImageData(im, 0, 0); return TH[key] = C.toDataURL();
}
let STD = null; export const standart = g => { STD = g; };
export const resim = (ren, k, q, kind) => { if (k === 'sticker') return TH['c' + q.id] ||= kesit(ren, siluet, q.i, 128).toDataURL(); if (k === 'jant') { const g = q.f ? jantG(q.id, .135) : STD; return g ? resim3(ren, 'j' + q.id, g, [1, .10, .28]) : ''; } const key = 'e' + kind + q.id; if (TH[key]) return TH[key]; let g = ekGeo(kind, q.id), f = { sis: (x) => x > 0, paca: (x, y, z) => x > 0 && z > 0, basamak: (x) => x > 0, kirpik: (x) => x > 0 }[q.id]; if (g.lens) { const l = g.lens.toNonIndexed(), n = l.attributes.position.count, c = col(q.id === 'bar' ? '#ffe9a8' : '#ffc94a'); l.deleteAttribute('uv'); l.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); g = mergeGeometries([g.g, l]); } else g = g.g;
  if (q.id === 'bayrak') { g.computeBoundingBox(); const m = g.boundingBox.max.y - .75; f = (x, y) => y > m; } if (f) { const P = g.attributes, o = {}; for (const k of ['position', 'normal', 'color']) o[k] = []; const p = P.position; for (let i = 0; i < p.count; i += 3) { const m = a => (p['get' + a](i) + p['get' + a](i + 1) + p['get' + a](i + 2)) / 3; if (!f(m('X'), m('Y'), m('Z'))) continue; for (const k in o) for (let j = 0; j < 9; j++) o[k].push(P[k].array[i * 3 + j]); } g = new THREE.BufferGeometry(); for (const k in o) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k], 3)); }
  return resim3(ren, key, g, { merdiven: [-.5, .25, -1.1], paca: [.5, .3, -1.1], bar: [.45, .3, 1.1], sis: [.5, .25, 1.1], kirpik: [.35, .2, 1.1], bayrak: [1.1, .1, .3], basamak: [1.1, .6, .5], bisiklet: [1.1, .25, .35], ray: [1.1, .25, .5], koruma: [.5, .3, 1.1], kurek: [.4, 1.2, .2] }[q.id] || [.9, .65, 1.15]); };
// eski kayıtları yeni düzene taşı
export function tasi(H) { H.ek ||= {}; H.yap ||= {}; for (const k of ['cadir', 'bar', 'ray', 'sis']) if (k in H) { if (H[k]) H.ek[k] = 1; delete H[k]; } if (H.jant === 'komur') H.jant = 'cift'; if (H.sticker) { if (CIK.some(q => q.id === H.sticker)) [.826, .655, .862].forEach((x, k) => { H.yap[k] ||= [{ i: H.sticker, p: [x, [.865, .80, .92][k], [.08, -.04, .21][k]], n: [1, 0, 0], v: [0, 1, 0], s: [.27, .19, .28][k], m: 1 }]; }); delete H.sticker; } }
// seçimi araca uygula; L: yapıştırılanlar (verilmezse kayıttaki)
export function giydir(ren, truck, h, L) { const y = L || (typeof h.yap === 'string' ? coz(h.yap) : h.yap?.[truck.kind]) || []; truck.sus({ jant: h.jant || '', ek: h.ek || {}, D: dizi(y), st: y.length ? atlas(ren, siluet) : null }); }
export const cikart = (ren, truck, L) => truck.decals(dizi(L), atlas(ren, siluet));
