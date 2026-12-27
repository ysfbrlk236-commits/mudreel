// MUDREEL - iki bölge arası sisli düz yol: sonraki bölge hazırlanırken sürüş hiç durmaz. 32 metrede bir kendini tekrarlar
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from './terrain.js';
import { lambert, col, sonRenk } from './world.js';
const PER = 32, X0 = T.SISX;
export function sisYolu(scene) {
  const g = new THREE.Group(), R = T.rng(4242), xs = [0, .8, 1.5, 2.1, 2.6, 3.1, 3.8, 5, 7, 10, 14, 20, 28, 40], X = [...xs.slice(1).reverse().map(v => -v), ...xs], NZ = PER * 4, V = [], I = [], W = []; g.visible = false; T.sisKur({ y: 0 });
  for (let j = 0; j <= NZ; j++) for (const x of X) { const z = j - PER * 2; V.push(x, T.gridH(X0 + x, z), z); W.push(T.clamp(1 - T.smooth(1.9, 3.0, Math.abs(x) + .45 * Math.sin(z * Math.PI / 8 + x) + .3 * Math.sin(z * Math.PI / 4 * 3)), 0, 1), .92 + .16 * R()); }
  T.sisKur(null); for (let j = 0; j < NZ; j++) for (let i = 0; i < X.length - 1; i++) { const a = j * X.length + i, b = a + 1, c = a + X.length, d = c + 1; I.push(a, c, b, b, c, d); }
  const G = new THREE.BufferGeometry(), C = new THREE.BufferAttribute(new Float32Array(V.length), 3); G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); G.setAttribute('color', C); G.setIndex(I); G.computeVertexNormals(); const yer = new THREE.Mesh(G, lambert({ vertexColors: true })); yer.receiveShadow = true; g.add(yer);
  // ot öbekleri
  const P = [], K = []; for (let i = 0; i < 9; i++) { const a = i * .7 + R(), r = .05 + R() * .16, x = Math.cos(a * 2.3) * r, z = Math.sin(a * 2.3) * r, h = .42 + R() * .34, w = .035, dx = Math.cos(a) * w, dz = Math.sin(a) * w, e = .10 + R() * .16; P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(a * 3) * e, h, z + Math.sin(a * 3) * e); K.push(.62, .62, .62, .62, .62, .62, 1.12, 1.12, 1.12); }
  const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); og.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); og.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const n = 2800, ot = new THREE.InstancedMesh(og, lambert({ vertexColors: true, side: THREE.DoubleSide }), n * 4), O = new THREE.Object3D(); T.sisKur({ y: 0 }); for (let i = 0; i < n; i++) { const s = R() < .5 ? -1 : 1, x = s * (2.7 + R() ** 1.4 * 17), z = R() * PER, y = T.gridH(X0 + x, z), a = R() * 6.28, k = .8 + R() * .75; for (let j = 0; j < 4; j++) { O.position.set(x, y - .02, z + (j - 2) * PER); O.rotation.y = a; O.scale.set(k, k * (.8 + .4 * T.smooth(2.7, 5, Math.abs(x))), k); O.updateMatrix(); ot.setMatrixAt(i * 4 + j, O.matrix); } } g.add(ot);
  // yolu gösteren fenerli kazıklar ve kenar taşları
  const bo = (gm, c) => { gm = gm.index ? gm.toNonIndexed() : gm; const k = col(c), m = gm.attributes.position.count, a = new Float32Array(m * 3); for (let i = 0; i < m; i++) a.set([k.r, k.g, k.b], i * 3); gm.deleteAttribute('uv'); gm.setAttribute('color', new THREE.BufferAttribute(a, 3)); return gm; }, L = [], F = [];
  for (let q = -2; q < 2; q++) for (const [z, s] of [[5, 1], [21, -1]]) { const x = s * 3.7, y = T.gridH(X0 + x, z); L.push(bo(new THREE.CylinderGeometry(.05, .07, 1.7, 7).translate(x, y + .7, z + q * PER), '#6b4a36'), bo(new THREE.BoxGeometry(.24, .05, .24).translate(x, y + 1.86, z + q * PER), '#3b3641')); F.push(new THREE.BoxGeometry(.15, .22, .15).translate(x, y + 1.70, z + q * PER)); }
  for (let i = 0; i < 9; i++) { const s = i & 1 ? 1 : -1, x = s * (4.2 + R() * 6), z = R() * PER, y = T.gridH(X0 + x, z), r = .3 + R() * .8, b = new THREE.IcosahedronGeometry(r, 1).scale(1.2, .7, 1).rotateY(R() * 6); for (let q = -2; q < 2; q++) L.push(bo(b.clone().translate(x, y + r * .12, z + q * PER), '#8f8f92')); }
  T.sisKur(null); const di = new THREE.Mesh(mergeGeometries(L), lambert({ vertexColors: true })), fe = new THREE.Mesh(mergeGeometries(F), new THREE.MeshBasicMaterial({ color: '#ffd89a' })); di.castShadow = true; g.add(di, fe); for (const o of g.children) { o.frustumCulled = false; o.layers.enable(1); } scene.add(g);
  const a = col('#fff'), b = col('#fff'), c = col('#fff'); let son = -1;
  return { g, ac(y) { g.visible = true; g.position.set(X0, y, 0); son = -1; }, kapa() { g.visible = false; },
    // k: 0 eski bölgenin rengi, 1 yeninin
    tick(z, id, k) { g.position.z = Math.floor(z / PER) * PER; if (Math.abs(k - son) < .02) return; son = k; const E = sonRenk(id, true), Y = sonRenk(id + 1, false); a.copy(E.g).lerp(Y.g, k); b.copy(E.d).lerp(Y.d, k); ot.material.color.copy(a); for (let i = 0, m = 0; i < C.count; i++, m += 2) { c.copy(a).lerp(b, W[m]).multiplyScalar(W[m + 1]); C.setXYZ(i, c.r, c.g, c.b); } C.needsUpdate = true; } };
}
