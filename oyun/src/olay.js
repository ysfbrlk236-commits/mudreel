// COR - hareketli olaylar: yamaçtan inen kütükler, arkadan gelen kaya ya da çığ
import * as THREE from 'three';
import * as T from './terrain.js';
import { lambert, col } from './world.js';
import { ozelCiz } from './ozel_ciz.js';
const lerp = (a, b, t) => a + (b - a) * t;
export function events(scene, get) {
  const L = [], q = new THREE.Object3D(), A = new THREE.Vector3(), id = T.REG.id; q.rotation.order = 'YXZ'; get().movers = [];
  const bark = lambert({ color: '#7a5a42' }), logG = new THREE.CylinderGeometry(.62, .68, 4.6, 12).rotateX(Math.PI / 2);
  const lump = (r, d, k, sd) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); const n = 1 + k * T.noise(A.x * 1.1 / r + 9 + sd, A.y * 1.3 / r + A.z * 1.2 / r, 71); p.setXYZ(i, A.x * n, A.y * n, A.z * n); } g.computeVertexNormals(); return g; };
  for (const s of T.LV.secs) {
    if (s.t === 'roll') { const it = [.26, .5, .74].map((f, i) => { const p = T.pointAt(s.s0 + s.len * f), m = new THREE.Mesh(logG, bark); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return { p, m, l: 99, w: i * 1.9 + 1, v: 0, a: 0, k: 1, C: [-1.6, -.55, .55, 1.6].map(o => ({ o, r: .66, x: 0, z: 0, vx: 0, vz: 0 })) }; }); L.push({ s, it, roll: 1 }); }
    if (s.t === 'chase') { const o = { s, chase: 1, on: 0, x: 0, v: 0, end: 0 }; if (id === 3) { const N = 46, m = new THREE.InstancedMesh(lump(1.5, 1, .35, 3), lambert({ color: '#f4f8fd' }), N); m.frustumCulled = false; m.count = 0; m.castShadow = true; scene.add(m); o.m = m; o.N = N; } else { const m = new THREE.Mesh(lump(2.05, 3, .22, 5), lambert({ color: id === 2 ? '#c9a286' : '#8b8890' })); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); o.m = m; o.c = { r: 2.0, x: 0, z: 0, vx: 0, vz: 0, big: 1 }; } L.push(o); }
  }
  let shake = 0; const OZ = ozelCiz(scene);
  return { get shake() { return shake; }, clear() { for (const o of L) if (o.chase) { o.on = o.end = 0; if (id === 3) o.m.count = 0; else o.m.visible = false; } },
    // ps: aracın yol üstündeki yeri; api: { mist, crash, caught }
    update(dt, ps, playing, api) {
      const M = get().movers ||= []; M.length = 0; OZ.tick(dt, get(), api); shake = OZ.sars;
      for (const o of L) {
        const s = o.s, near = ps > s.s0 - 60 && ps < s.s0 + s.len + 40;
        if (o.roll) { for (const g of o.it) { if (!near) { g.m.visible = false; g.l = 99; continue; } const hi = 1; // yokuş +L tarafında
            if (g.l === 99 || g.l < -21 || g.k <= 0) { g.m.visible = false; if ((g.w -= dt) < 0) { g.w = 2.6 + Math.random() * 1.6; g.l = 20; g.v = 1.5; g.k = 1; g.hit = 0; } else { if (g.l < -21 || g.k <= 0) g.l = 99; continue; } }
            if (g.l === 99) continue; g.v = Math.min(g.v + dt * 2.4, 5.2) * (g.hit ? Math.exp(-dt * 3) : 1); g.l -= g.v * dt; g.a -= g.v * dt / .65; if (g.hit) g.k -= dt * .5;
            const p = g.p, x = p.x + p.tz * g.l, z = p.z - p.tx * g.l, y = T.gridH(x, z) + .62, h = T.gridH(x + p.tx, z + p.tz) - T.gridH(x - p.tx, z - p.tz); g.m.visible = true; q.position.set(x, y, z); q.rotation.set(-Math.atan2(h, 2), Math.atan2(p.tx, p.tz), g.a); q.scale.setScalar(Math.min(1, g.k * 3)); q.updateMatrix(); g.m.matrix.copy(q.matrix); g.m.matrixWorldNeedsUpdate = true;
            if (g.k > .4) for (const c of g.C) { c.x = x + p.tx * c.o; c.z = z + p.tz * c.o; c.vx = -p.tz * g.v; c.vz = p.tx * g.v; c.y = y; c.own = g; M.push(c); }
            for (const e of [-1.8, -.6, .6, 1.8]) api.press(x + p.tx * e, z + p.tz * e); if (Math.random() < dt * 7) api.mist(x, y, z, .9); } continue; }
        // kovalayan
        if (!playing) continue;
        if (!o.on && !o.end && ps > s.s0 + 14 && ps < s.s0 + 40) { o.on = 1; o.x = s.s0 - 16; o.v = 2.6; api.rumble(); }
        if (o.end && ps < s.s0 + 4) o.end = 0;
        if (!o.on) { if (o.fade > 0) { o.fade -= dt; if (id === 3) o.m.count = o.fade > 0 ? o.m.count : 0; else o.m.visible = o.fade > 0; } continue; }
        const last = s.s0 + s.len - 5; o.v = Math.min(o.v + dt * .34, id === 3 ? 5.3 : 5.0); o.x += o.v * dt; const d = ps - o.x; shake = Math.max(shake, .05 * Math.max(0, 1 - d / 30));
        const p = T.pointAt(o.x), y = T.gridH(p.x, p.z);
        if (id === 3) { o.m.count = o.N; for (let i = 0; i < o.N; i++) { const row = i % 3, u = (i / o.N * 2 - 1) * 10.5, b = Math.sin(o.x * 1.3 + i * 2.4), back = row * 2.1 + Math.abs(u) * .32, r = T.pointAt(Math.max(0, o.x - back)), x = r.x + r.tz * u, z = r.z - r.tx * u; q.position.set(x, T.gridH(x, z) + .7 + row * .9 + b * .5, z); q.rotation.set(o.x * .7 + i, i * 2, o.x * .5); q.scale.setScalar(.8 + .35 * Math.sin(i * 7.1) + .2 * b); q.updateMatrix(); o.m.setMatrixAt(i, q.matrix); } o.m.instanceMatrix.needsUpdate = true;
          if (Math.random() < dt * 40) { const u = (Math.random() - .5) * 18; api.mist(p.x + p.tz * u, y + 1 + Math.random() * 2.5, p.z - p.tx * u, 2.2); }
          if (d < 2.6) { o.on = 0; o.m.count = 0; api.caught(); continue; } }
        else { o.m.visible = true; q.position.set(p.x, y + 1.85, p.z); q.rotation.set(o.x / 1.95, Math.atan2(p.tx, p.tz), 0); q.scale.setScalar(1); q.updateMatrix(); o.m.matrix.copy(q.matrix); o.m.matrixWorldNeedsUpdate = true; o.c.x = p.x; o.c.z = p.z; o.c.y = y + 1.9; o.c.vx = p.tx * o.v; o.c.vz = p.tz * o.v; M.push(o.c); if (Math.random() < dt * 16) api.mist(p.x + (Math.random() - .5) * 3, y + .3, p.z + (Math.random() - .5) * 3, 1.3);
          if (o.c.touched) { o.c.touched = 0; o.v *= .25; if ((o.n = (o.n || 0) + 1) > 2) { o.on = 0; o.end = 1; o.n = 0; o.m.visible = false; for (let i = 0; i < 14; i++) api.mist(p.x + (Math.random() - .5) * 3, y + Math.random() * 3, p.z + (Math.random() - .5) * 3, 2); api.crash(); } } }
        if (o.x > last || d > 70) { o.on = 0; o.end = 1; o.fade = 0; if (id === 3) o.m.count = 0; else o.m.visible = false; for (let i = 0; i < 16; i++) api.mist(p.x + (Math.random() - .5) * 5, y + Math.random() * 3, p.z + (Math.random() - .5) * 5, 2.4); }
      }
      for (const c of M) if (c.touched && c.own) { c.own.hit = 1; c.touched = 0; }
    } };
}
