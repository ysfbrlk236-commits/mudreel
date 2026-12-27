// MUDREEL - ünlem: önemli yerin üstünde duran işaret (vincin bağlandığı yer, çekme bayrağı, odunlar). Uzaktan da aynı boyda, engellerin arkasından da görünür
import * as THREE from 'three';
export function unlemci(scene, coarse) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round'; const yol = () => { x.beginPath(); x.moveTo(50, 16); x.lineTo(78, 16); x.lineTo(71, 76); x.lineTo(57, 76); x.closePath(); x.moveTo(76, 101); x.arc(64, 101, 12, 0, 7); };
  yol(); x.strokeStyle = '#3a2416'; x.lineWidth = 22; x.stroke(); yol(); x.strokeStyle = '#fff6e0'; x.lineWidth = 11; x.stroke(); yol(); x.fillStyle = '#ff7a1c'; x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const P = new Map(); let z = 0;
  return { koy(id, X, Y, Z, s = 1) { let o = P.get(id); if (!o) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false, toneMapped: false })); m.renderOrder = 60; m.frustumCulled = false; scene.add(m); P.set(id, o = { m, a: 0 }); } if (!o.m.visible) o.a = 0; o.m.visible = true; o.t = .12; o.y = Y; o.s = s; o.m.position.set(X, Y, Z); },
    tick(dt, gizle) { z += dt; for (const o of P.values()) { if (!o.m.visible) continue; if ((o.t -= dt) < 0 || gizle) { o.m.visible = false; continue; } o.a = Math.min(1, o.a + dt * 5); const k = 1 + .5 * Math.sin(o.a * 3.14159) + .05 * Math.sin(z * 5); o.m.scale.setScalar((coarse ? .15 : .115) * o.s * o.a * k); o.m.position.y = o.y + .14 * Math.sin(z * 3.2); } }, get say() { return [...P.entries()].filter(e => e[1].m.visible).map(e => e[0]); } };
}
