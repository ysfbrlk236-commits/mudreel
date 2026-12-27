// MUDREEL - ekspertiz raporu: aracın röntgeni (O tuşu). Gövde saydam, içindeki aksam dolu çizilir; renk hasarı söyler.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const RK = ['#4e9a6b', '#e0b23a', '#dd7430', '#bf3324', '#3b2b24'], cl = x => Math.max(0, Math.min(1, x));
const sev = h => h > .92 ? 0 : h > .62 ? 1 : h > .3 ? 2 : 3; // kalan sağlık -> renk basamağı
const AD = { kaput: 'Kaput', kapiSol: 'Sol kapı', kapiSag: 'Sağ kapı', arkaKapiSol: 'Sol arka kapı', arkaKapiSag: 'Sağ arka kapı', 'ayna1': 'Sol ayna', 'ayna-1': 'Sağ ayna', onTampon: 'Ön tampon', arkaTampon: 'Arka tampon', snorkel: 'Şnorkel', portbagaj: 'Tavan bagajı', stepne: 'Stepne', burun: 'Burun', tavan: 'Tavan', kasaYanSol: 'Kasa sol yan', kasaYanSag: 'Kasa sağ yan', kasaKapak: 'Kasa kapağı', isikCubugu: 'Işık çubuğu', onCam: 'Ön cam', arkaCam: 'Arka cam', sandik: 'Sandık', hurc: 'Hurç', rulo: 'Rulo çadır', bidon: 'Bidon', fici: 'Varil', koruma: 'Ön koruma', basamak: 'Yan basamak', merdiven: 'Merdiven', paca: 'Paçalık', bayrak: 'Bayrak', kurek: 'Kürek', kirpik: 'Far kirpiği', tente: 'Tente', korna: 'Korna', bisiklet: 'Bisiklet', kano: 'Kano', cadir: 'Tavan çadırı', ray: 'Kum rayları', bar: 'Işık barı', sis: 'Sis farları' };
const pAd = n => AD[n] || (n.startsWith('dodik') ? 'Çamurluk' : n.startsWith('cam') ? 'Yan cam' : '');
const saglik = p => p.off ? -1 : p.glass ? p.cr ? .2 : 1 : Math.min(p.hp0 ? cl(p.hp / p.hp0) : 1, 1 - cl((p.yara || 0) / 1.1) * .85);
const TEK = ['Ön sol', 'Ön sağ', 'Arka sol', 'Arka sağ'];
export function rapor(truck, car) {
  const L = [], add = (ad, k, t) => L.push({ ad, k, t }), I = truck.isik, e = cl((car.eng - .5) / .5), W = car.wh, H = truck.parts.filter(p => !p.bare);
  add('Motor', sev(e), e > .92 ? 'Sağlam' : 'Güç %' + Math.round(car.eng * 100));
  W.forEach((w, i) => add(TEK[i] + ' teker', w.off ? 4 : w.dmg > .8 ? 3 : w.dmg > .45 ? 2 : w.dmg > .15 ? 1 : 0, w.off ? 'Koptu' : w.dmg > .8 ? 'Eğri, kopmak üzere' : w.dmg > .45 ? 'Eğri' : w.dmg > .15 ? 'Çizik' : 'Sağlam'));
  const lamp = (A, ad) => { const n = A[0] + A[1]; add(ad, n === 2 ? 0 : n ? 2 : 4, n === 2 ? 'Yanıyor' : n ? (A[0] ? 'Sol' : 'Sağ') + ' yanmıyor' : 'Yanmıyor'); }; lamp(I.on, 'Farlar'); lamp(I.arka, 'Stoplar');
  for (const [k, ad] of [['bar', 'Işık barı'], ['sis', 'Sis farları']]) if (I[k] >= 0) add(ad, I[k] ? 4 : 0, ['Yanıyor', 'Yanmıyor', 'Koptu'][I[k]]);
  for (const [ad, k] of [['Ön vinç', truck.vinc], ['Arka vinç', truck.vincA]]) add(ad, k <= 0 ? 4 : k < .5 ? 2 : 0, k <= 0 ? 'Kırıldı' : k < .5 ? 'Zorlanıyor' : 'Çalışıyor');
  { const K = truck.kab, s = (k, a, b) => [k <= 0 ? 4 : k < .4 ? 2 : k < .8 ? 1 : 0, k <= 0 ? a : k < .8 ? b : 'Sağlam']; add('Multimedya', ...s(K.m, 'Kırıldı', 'Çizik')); add('Direksiyon', ...s(K.d, 'Az dönüyor', 'Zorlanıyor')); add('Vites', ...s(K.v, '4. vitese kadar', 'Zorlanıyor')); }
  const G = H.filter(p => p.glass); if (G.length) { const b = G.filter(p => p.off).length, c = G.filter(p => p.cr && !p.off).length; add('Camlar', b ? 4 : c ? 2 : 0, b ? b + ' kırık' : c ? c + ' çatlak' : 'Sağlam'); }
  const K = H.filter(p => !p.glass && p.name !== 'detay' && !['sandik', 'hurc', 'rulo', 'bidon', 'fici'].includes(p.name)), ez = K.filter(p => !p.off).reduce((a, p) => Math.min(a, saglik(p)), 1); add('Kaporta', sev(ez), ['Orijinal', 'Çizik', 'Ezik', 'Ağır ezik'][sev(ez)]);
  const yok = H.filter(p => p.off && !p.glass).map(p => pAd(p.name)).filter(Boolean), N = {}; for (const y of yok) N[y] = (N[y] || 0) + 1;
  return { L, yok: Object.entries(N).map(([a, n]) => n > 1 ? n + ' ' + a.toLocaleLowerCase('tr') : a), top: Math.round(car.dmg * 100) };
}
export function ekspertiz(C) {
  const $ = C.$, el = $('eksp'), cv = $('ekspC'), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 60); let on = false, yaw = .75, pit = .34, tut = null, t = 0, X = null, hiz = .35;
  { const d = new THREE.DirectionalLight('#fff4de', 2.6), h = new THREE.HemisphereLight('#ffffff', '#b99a6c', 2.2); d.position.set(4, 8, 6); s.add(d, h); }
  const mat = (c, o) => new THREE.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, side: o < 1 ? THREE.DoubleSide : THREE.FrontSide }), GV = RK.map((c, i) => mat(c, i === 4 ? .10 : i ? .46 : .20)), IC = RK.map(c => mat(c, 1)), KN = new THREE.LineBasicMaterial({ color: '#46301f', transparent: true, opacity: .16 }); GV[4].wireframe = true;
  const g = (G, x, y, z) => { const q = G.index ? G.toNonIndexed() : G; q.deleteAttribute('uv'); return q.translate(x, y, z); }, B = (w, h, d, x, y, z) => g(new THREE.BoxGeometry(w, h, d), x, y, z), S = (r, l, x, y, z, ax = 'x') => { const c = new THREE.CylinderGeometry(r, r, l, 14); ax === 'x' ? c.rotateZ(Math.PI / 2) : ax === 'z' && c.rotateX(Math.PI / 2); return g(c, x, y, z); };
  function kur() { // seçili aracın röntgen modeli
    if (X) { s.remove(X.r); X.own.forEach(q => q.dispose()); } const tr = C.truck, P = C.car.P, k = tr.kind, r = new THREE.Group(), own = [], M = [], add = (geo, f, gv) => { const m = new THREE.Mesh(geo, gv ? GV[0] : IC[0]); if (!gv) { own.push(geo); m.renderOrder = -1; } r.add(m); M.push([m, f, gv]); return m; }; X = { r, own, M, tr, W: [] };
    for (const p of tr.parts) if (p.name !== 'detay') { const m = add(p.g, () => p.bare ? -1 : p.off ? 4 : sev(saglik(p)), 1); m.userData.p = p; }
    const F = P.half.f, R = P.half.r, y = P.R, ez = k === 1 ? R + .02 : F - .05, ey = [.92, .82, .98][k], c = C.car, eng = () => sev(cl((c.eng - .5) / .5));
    add(mergeGeometries([B(.46, .34, .62, 0, ey, ez), B(.30, .14, .56, 0, ey + .22, ez), S(.13, .08, 0, ey - .04, ez + (k === 1 ? -.36 : .36), 'z'), ...[-.2, 0, .2].map(z => S(.045, .50, 0, ey + .10, ez + z))]), eng); // motor
    if (k !== 1) add(B(.86, .36, .05, 0, ey - .02, P.half.f + .52), eng); // radyatör
    add(mergeGeometries([B(.26, .24, .52, 0, y + .20, k === 1 ? -.55 : F - .68), S(.032, Math.abs(k === 1 ? .9 : F - R - 1.0), 0, y + .10, k === 1 ? .25 : (R + F - 1.0) / 2, 'z')]), () => 0); // şanzıman, mil
    add(B(.62, .22, .46, -.05, y + .14, k === 1 ? .62 : R + .72), () => 0); // depo
    for (const z of [F, R]) { const i = z > 0 ? 0 : 2; add(mergeGeometries([S(.05, P.half.w * 1.8, 0, y, z), g(new THREE.SphereGeometry(.13, 12, 8), .1, y, z)]), () => sev(1 - Math.max(c.wh[i].dmg, c.wh[i + 1].dmg) / 1.6)); }
    add(mergeGeometries([S(.022, P.half.w * 1.7, 0, y + .10, F + .16), S(.02, .7, .36, y + .52, F - .62, 'z')]), () => sev(1 - Math.max(c.wh[0].dmg, c.wh[1].dmg) / 1.6)); // direksiyon
    c.wh.forEach((w, i) => { const m = new THREE.Mesh(tr.wg, IC[0]); r.add(m); m.position.set(w.x, y, w.z); X.W.push(m); M.push([m, () => w.off ? 4 : w.dmg > .8 ? 3 : w.dmg > .45 ? 2 : w.dmg > .15 ? 1 : 0, 0]); add(S(.055, .42, w.x - Math.sign(w.x) * .24, y + .30, w.z, 'y'), () => w.off ? 4 : sev(w.weak * 2 - 1)); });
    const I = tr.isik; [[I.LP, I.on, .11, .05], [I.SP, I.arka, .085, -.03]].forEach(([Q, A, rr, dz]) => [-1, 1].forEach((q, i) => add(S(rr, .07, q * Q[0], Q[1], Q[2] + dz, 'z'), () => A[i] ? 0 : 3)));
    add(mergeGeometries([S(.075, .34, 0, P.nose[1], P.nose[2] - .02), B(.10, .14, .12, .22, P.nose[1], P.nose[2] - .02), B(.10, .14, .12, -.22, P.nose[1], P.nose[2] - .02)]), () => tr.vinc <= 0 ? 4 : tr.vinc < .5 ? 2 : 0); add(mergeGeometries([S(.075, .34, 0, P.nose[1], -P.nose[2] + .02), B(.10, .14, .12, .22, P.nose[1], -P.nose[2] + .02), B(.10, .14, .12, -.22, P.nose[1], -P.nose[2] + .02)]), () => tr.vincA <= 0 ? 4 : tr.vincA < .5 ? 2 : 0);
    s.add(r); r.traverse(o => { o.layers.enable(0); o.frustumCulled = false; });
  }
  function yaz() { const q = rapor(C.truck, C.car), D = q.L.map(o => { const d = document.createElement('div'), i = document.createElement('i'), a = document.createElement('span'), b = document.createElement('b'); d.className = 'er'; i.style.background = RK[o.k]; a.textContent = o.ad; b.textContent = o.t; d.append(i, a, b); return d; }); $('ekspL').replaceChildren(...D); $('ekspY').textContent = q.yok.length ? 'Kopan: ' + q.yok.join(', ') : ''; $('ekspD').textContent = q.top > 70 ? 'PERT' : q.top > 40 ? 'AĞIR HASARLI' : q.top > 12 || q.yok.length || q.L.some(o => o.k > 1) ? 'HASARLI' : q.L.some(o => o.k) ? 'ÇİZİK VAR' : 'KAZASIZ'; $('ekspD').className = q.top > 40 ? 'kotu' : q.top > 12 || q.yok.length ? 'orta' : ''; }
  cv.onpointerdown = e => { tut = C.PXY(e); cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (!tut) return; const w = C.PXY(e); yaw -= (w[0] - tut[0]) * .01; pit = Math.max(-.1, Math.min(1.35, pit + (w[1] - tut[1]) * .008)); tut = w; hiz = 0; }; cv.onpointerup = cv.onpointercancel = () => tut = null;
  let ty = 0; const api = {
    get on() { return on; }, ac(v = !on) { on = v; el.hidden = !on; document.body.classList.toggle('ekspertiz', on); if (on) { kur(); yaz(); ty = t = 0; hiz = .35; } else if (X) { s.remove(X.r); X.own.forEach(q => q.dispose()); X = null; } },
    // ana kareden hemen önce küçük bir köşeye çizilip karta kopyalanır
    ciz(ren, dt) {
      if (!on) return; if (X.tr !== C.truck) kur(); if ((ty += dt) > .4) { ty = 0; yaz(); } yaw += dt * hiz; if ((t += dt) < .03 && !window.__test) return; t = 0;
      const w = cv.offsetWidth, h = cv.offsetHeight, d = Math.min(2, devicePixelRatio * (C.hi ? 1.5 : 1)), pr = ren.getPixelRatio(), W = Math.min(ren.domElement.width, w * d | 0), H = Math.min(ren.domElement.height, h * d | 0, W * h / w | 0); if (!w || W < 8) return; const I = C.truck.isik;
      for (const [m, f, gv] of X.M) { const k = f(); m.visible = k >= 0 && !(k === 4 && !gv && !X.W.includes(m)); if (k >= 0) m.material = (gv || k === 4 ? GV : IC)[k]; const p = m.userData.p; if (p && m.geometry !== p.g) m.geometry = p.g; } void I; C.car.wh.forEach((q, i) => X.W[i].rotation.set(0, q.bend * 2.2, q.bend * 2));
      const L = C.car.P.box, r = (C.truck.kind === 1 ? 8 : C.truck.kind ? 10.2 : 9.4) * Math.max(1, 1.45 / (w / h)); cam.aspect = w / h; cam.position.set(Math.sin(yaw) * Math.cos(pit) * r, 1.0 + Math.sin(pit) * r, Math.cos(yaw) * Math.cos(pit) * r); cam.lookAt(0, .98, (L[1] + L[2]) / 2); cam.updateProjectionMatrix();
      const cc = new THREE.Color(), ca = ren.getClearAlpha(), ns = ren.shadowMap.needsUpdate; ren.getClearColor(cc); ren.shadowMap.needsUpdate = false; ren.setRenderTarget(null); ren.setViewport(0, 0, W / pr, H / pr); ren.setScissor(0, 0, W / pr, H / pr); ren.setScissorTest(true); ren.setClearColor('#fbf3de', 1); ren.clear(); ren.render(s, cam);
      ren.setScissorTest(false); ren.setViewport(0, 0, ren.domElement.width / pr, ren.domElement.height / pr); ren.setClearColor(cc, ca); ren.shadowMap.needsUpdate = ns; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } cv.getContext('2d').drawImage(ren.domElement, 0, ren.domElement.height - H, W, H, 0, 0, W, H);
    },
  }; void KN; return api;
}
