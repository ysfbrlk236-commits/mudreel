// MUDREEL - iz: görevin sıradaki yerine giden yol. Ezilmiş ot, teker izi ve kurdeleli çubuklar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from './terrain.js';
import { lambert } from './world.js';
import { tube, tint } from './camp.js';
export function izci(C) {
  const N = 260, K = 26, M = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), bir = new THREE.Vector3(1, 1, 1); let P = null, X = 1e9, Z = 1e9, rg = -1, bT = 0, sT = 0, top = null, hep = 0;
  const yer = new THREE.InstancedMesh(mergeGeometries([-.72, .72].map(x => new THREE.PlaneGeometry(.24, .78).rotateX(-Math.PI / 2).translate(x, 0, 0))), new THREE.MeshBasicMaterial({ color: '#3a2114', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), N);
  const kur = new THREE.PlaneGeometry(.74, .24, 5, 1).translate(.38, 1.44, 0), p = kur.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .22 * p.getX(i) ** 2);
  const cub = new THREE.InstancedMesh(mergeGeometries([tube([0, -.3, 0], [0, 1.60, 0], .032, .020, '#7a5640', 6), tint(kur, '#ffb52e'), tint(new THREE.CylinderGeometry(.034, .034, .16, 7).translate(0, 1.44, 0), '#ffb52e')].map(g => g.index ? g.toNonIndexed() : g)), lambert({ vertexColors: true, side: THREE.DoubleSide, emissive: '#6b4310', emissiveIntensity: .9 }), K);
  for (const o of [yer, cub]) { o.frustumCulled = false; o.count = 0; o.visible = false; C.scene.add(o); } yer.renderOrder = 1; cub.castShadow = true;
  const sil = () => { P = null; X = 1e9; yer.visible = cub.visible = false; };
  function ciz() { yer.material.color.set(['#3a2114', '#2a2418', '#9a6a40', '#6f8fb4'][C.RG]); let n = 0, k = 0, son = 5; for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / l, uz = (z1 - z0) / l; for (let u = 0; u < l && n < N; u += 1.35) { const x = x0 + ux * u, z = z0 + uz * u, g = T.ground(x, z); b.set(g.nx, g.ny, g.nz); a.set(ux, 0, uz); a.addScaledVector(b, -a.dot(b)).normalize(); c.crossVectors(b, a); M.makeBasis(c, b, a).setPosition(x, T.gridH(x, z) + .03, z); yer.setMatrixAt(n++, M); }
      son += l; if (son > 10 && k < K) { son = 0; const s = k & 1 ? 1 : -1, x = x0 + uz * 1.75 * s, z = z0 - ux * 1.75 * s; q.setFromAxisAngle(up, Math.atan2(-uz, ux)); M.compose(a.set(x, T.heightAt(x, z), z), q, bir); cub.setMatrixAt(k++, M); } }
    yer.count = n; cub.count = k; yer.instanceMatrix.needsUpdate = cub.instanceMatrix.needsUpdate = true; yer.visible = cub.visible = true; hep = 0; }
  return { sil, get P() { return P; }, get cubuk() { return cub.count; },
    // h: hedef [x, z] ya da null
    tick(dt, h) {
      if (rg !== C.RG) { rg = C.RG; sil(); } const p = C.car.p; if (!h) { if (P) sil(); return; }
      const d = Math.hypot(h[0] - p[0], h[1] - p[2]); if (d < 9) { if (P) { P = null; yer.visible = cub.visible = false; X = h[0]; Z = h[1]; } return; }
      if ((sT -= dt) < 0) { sT = .7; let uz = 1e9; if (P) for (const w of P) uz = Math.min(uz, Math.hypot(w[0] - p[0], w[1] - p[2])); if (Math.hypot(h[0] - X, h[1] - Z) > 12 || uz > 26 && uz < 1e8 || !P && X > 1e8) { X = h[0]; Z = h[1]; const c = d > 150 ? 4 : 3; top = T.yayil(X, Z, Math.min(300, d + 46), c); P = top.yol(p[0], p[2]); top = null; if (P && P.length > 2) ciz(); else { P = null; X = 1e9; sT = 5; } } }
      // yakındaki izde ot yatar
      if (P && (bT -= dt) < 0) { bT = .25; for (let i = 0; i < 14; i++) { hep = (hep + 1) % (P.length * 6); const k = hep / 6 | 0, w = P[k], v = P[Math.min(P.length - 1, k + 1)], f = hep % 6 / 6, x = w[0] + (v[0] - w[0]) * f, z = w[1] + (v[1] - w[1]) * f; if (Math.hypot(x - p[0], z - p[2]) > 58) continue; const l = Math.hypot(v[0] - w[0], v[1] - w[1]) || 1, nx = (v[1] - w[1]) / l * .72, nz = -(v[0] - w[0]) / l * .72; C.EV.press(x + nx, z + nz); C.EV.press(x - nx, z - nz); } }
    } };
}
