// COR - görünüm: ışık, gökyüzü, sis, arazi, ot, ağaç, kaya, su
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import * as T from './terrain.js';

export const col = h => new THREE.Color(h);
export const LITE = { on: false }; // telefon: hafif dünya
const lerp = (a, b, t) => a + (b - a) * t;
const LOOK = [ // bölge paletleri
  { C: { g1: '#ccb984', g2: '#b7a2c6', g3: '#9276cc', g4: '#d6c594', dirt: '#d67f50', dirt2: '#bb5c34', rock: '#e2d3b8', rock2: '#c8b393', mud: '#7c3520', grav: '#dcc8a6', wet: '#9c5c42', snow: '#f6f0e6', c1: '#dcc7a2', c2: '#c89668', c3: '#ecdcba', rk: '#dccdb0', pine: '#8a4a72' },
    PC: ['#dc6aa2', '#cb5590', '#e78db8', '#f3d3e0', '#f1e4ea'], LC: ['#aab38f', '#99a57f', '#bac09f', '#a2ad86', '#c6c8a6'], BC: ['#a9ab84', '#c9b684', '#8f74cc', '#b9bb94', '#9aa57c'], FC: ['#c2bc98', '#b3b492', '#d0c4a0'], gr: '#c9b4e6',
    SKY: { gunduz: { sun: '#ffeec8', si: 4.9, hs: '#b8ccff', hg: '#cdb49c', hi: 2.1, cool: '#a9bff4', warm: '#ffe2e6', top: '#2a78e4', hor: '#d6ecff', fog: .0015 }, gunbatimi: { sun: '#ffab84', si: 6.2, hs: '#aea2f4', hg: '#cc9c8c', hi: 2.2, cool: '#b09ae6', warm: '#ffbcae', top: '#5a72e0', hor: '#ffd6c8', fog: .0020 }, safak: { sun: '#ffb6b4', hs: '#b4b6f8', hg: '#c98cb4', warm: '#ffc4d0', hor: '#ffdce0', fog: .0024 } } },
  { C: { g1: '#568b3f', g2: '#749e48', g3: '#3e6f3a', g4: '#8ba653', dirt: '#8f6e54', dirt2: '#6f5442', rock: '#8f9691', rock2: '#717c76', mud: '#43302a', grav: '#8a8983', wet: '#514c47', snow: '#e8f0e8', pine: '#3b6b48', c1: '#838b80', c2: '#626d61', c3: '#a0a998', rk: '#9aa39c' },
    PC: ['#33704c', '#3e7c54', '#2b5e43', '#4c8d53', '#397550'], LC: ['#6fa840', '#8aba4d', '#5f9a43', '#a2c252', '#79ad49'], BC: ['#5f9440', '#7aa648', '#4c8040', '#8fb050', '#6b9a5a'], FC: ['#79a64a', '#86ab4c', '#2f5f45'], gr: '#9db8ca',
    SKY: { gunduz: { sun: '#fff0d2', si: 4.1, hs: '#b9d3ee', hg: '#7d9a62', cool: '#98c2e8', warm: '#dfead6', top: '#5c97d4', hor: '#dcecf6', fog: .0027 }, gunbatimi: { sun: '#ffbf86', si: 6.0, hs: '#a9b9e6', hg: '#7a8a58', cool: '#a0b2cc', warm: '#f6c79c', top: '#6c92d0', hor: '#ffe0b8', fog: .0032 }, safak: { sun: '#ffd0b8', si: 4.8, hs: '#b2c6ee', hg: '#7f9a74', cool: '#b0c4d8', warm: '#f4d4c4', fog: .0042 }, gece: { sun: '#8fb8e8', si: 1.4, hs: '#3a6c94', hg: '#16332f', cool: '#1c4a5e', warm: '#2c6a7a', hor: '#2c6a80', fog: .0048 } } },
  { C: { g1: '#ecc583', g2: '#e0b06c', g3: '#d29f62', g4: '#f5d899', dirt: '#d6ac7d', dirt2: '#bd916a', rock: '#e4cfbb', rock2: '#cfb5a2', mud: '#e2be8a', grav: '#cfb59d', wet: '#a98763', snow: '#f8ead6', pine: '#cba97c', c1: '#efcdae', c2: '#dba48c', c3: '#f9ebd8', rk: '#e6cdb6' },
    PC: ['#8a9a5a', '#7f8f55', '#95a35e', '#a8a35a', '#8f9a5a'], LC: ['#bfa84e', '#a79c45', '#cfb155', '#93a04e', '#d6a850'], BC: ['#a8a05a', '#b89a58', '#93945a', '#c2a566', '#8a8f58'], FC: ['#ecd2b6', '#d9aa90', '#e2c0a2'], gr: '#dcb486',
    SKY: { gunduz: { sun: '#ffe8c2', si: 4.3, hs: '#aecaf0', hg: '#dab78c', hi: 2.0, cool: '#cdc8cc', warm: '#f2dfc4', top: '#4c90d8', hor: '#f3e8d8', fog: .0017 }, gunbatimi: { sun: '#ffac6c', si: 6.0, hs: '#b2a2de', hg: '#d89e78', hi: 2.1, cool: '#c6a3bb', warm: '#ffc28c', top: '#7489d0', hor: '#ffdcae', fog: .0021 }, safak: { sun: '#ffcb98', si: 4.9, hs: '#b3b9ec', hg: '#d8ac84', hi: 2.0, cool: '#c4b8d6', warm: '#ffd9b0', top: '#7fa2e2', hor: '#ffe9cc', fog: .0021 }, gece: { sun: '#a4b8f4', si: 1.5, hs: '#4a5cae', hg: '#3a3048', cool: '#31406e', warm: '#5a5a88', top: '#0c1840', hor: '#4a5a90', fog: .0026 } } },
  { C: { g1: '#e6ecf5', g2: '#dae4f1', g3: '#cddaec', g4: '#f2f6fb', dirt: '#c8d3e2', dirt2: '#b2c1d5', rock: '#8a93a6', rock2: '#6e788e', mud: '#ebf1f8', grav: '#aab4c4', wet: '#a9bccd', snow: '#f4f8fc', pine: '#dde6f0', c1: '#7f8aa0', c2: '#66718a', c3: '#aab5c9', rk: '#8c95a8', ice: '#86bdd8' },
    PC: ['#47706a', '#3d6460', '#527b74', '#456a6a', '#3a5f5c'], LC: ['#7a8a8a', '#8a9494', '#6f8080', '#94a0a0', '#808e8e'], BC: ['#8a9a9a'], FC: ['#5a7a7a', '#54706f', '#4a6a68'], gr: '#c6d2e0',
    SKY: { gunduz: { sun: '#fff3e2', si: 3.1, hs: '#bcd4f7', hg: '#b6c6de', hi: 1.55, cool: '#bfd1e8', warm: '#e8edf5', top: '#5990d0', hor: '#e4eef8', fog: .0026 }, gunbatimi: { sun: '#ffb494', si: 4.2, hs: '#9fb0ec', hg: '#b8a8c8', hi: 1.5, cool: '#a6b1dd', warm: '#ffc7b2', top: '#6782ca', hor: '#ffdccc', fog: .0029 }, safak: { sun: '#ffc4b4', si: 3.6, hs: '#abbdf0', hg: '#b4b4cc', hi: 1.5, cool: '#b0c0e2', warm: '#fcd0c6', fog: .0032 }, gece: { sun: '#a2c6ff', si: 1.55, hs: '#4574b8', hg: '#24405f', hi: 1.0, cool: '#1f4a78', warm: '#3a7098', top: '#081c40', hor: '#2f6c98', fog: .0036, el: 40 } } },
];
let LK = LOOK[0]; const BASE = {};
export function setRegion(id, quiet) { LK = LOOK[id]; if (!BASE.C) { BASE.C = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, v.clone()])); BASE.S = JSON.parse(JSON.stringify(SKY)); } for (const k in C) C[k].copy(BASE.C[k]); for (const k in LK.C || {}) C[k].set(LK.C[k]); if (quiet) return; for (const k in SKY) Object.assign(SKY[k], BASE.S[k], LK.SKY?.[k]); U.uSnow.value = id === 3 ? 1 : 0; GRY.set(LK.gr || '#8f9bb0'); }
// geçiş: zemin rengi iki bölgenin ortasına doğru kayar (a: 0 kendi rengi, 1 tam orta)
const avg = (i, k1, k2, e) => zr(i, e, k1).lerp(zr(i, e, k2), .5);
export const sonRenk = (id, son) => ({ g: avg(id, 'g1', 'g2', son ? 2 : 0), d: avg(id, 'dirt', 'dirt2', son ? 2 : 0) });
export function blend(id, to, a) { const f = (u, k1, k2) => { if (a <= 0) return u.value.setRGB(1, 1, 1); const son = to > id, A = avg(id, k1, k2, son ? 2 : 0), B = avg(to, k1, k2, son ? 0 : 2), q = (x, y) => lerp(1, (x + y) / 2 / Math.max(x, .02), a); u.value.setRGB(q(A.r, B.r), q(A.g, B.g), q(A.b, B.b)); }; f(U.uTG, 'g1', 'g2'); f(U.uTD, 'dirt', 'dirt2'); U.uSnow.value = id === 3 ? 1 - .5 * a : to === 3 ? .5 * a : 0; }
const GRY = new THREE.Color('#8f9bb0');
// ---- gölge: araca uzaklığa göre yumuşakça söner; böylece haritanın kenarı ve açılıp kapanan karolar görünmez ----
// ışık kamerasının derinliği hep 7 yarıçap: bu yüzden gölge koordinatından gerçek uzaklık bulunur
{ const a = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )', q = THREE.ShaderChunk.lights_fragment_begin; if (!q.includes(a)) throw new Error('gölge parçası bulunamadı');
  THREE.ShaderChunk.lights_fragment_begin = q.replace(a, 'mix( 1.0, ' + a + ', 1.0 - smoothstep( 0.72, 0.95, length( ( vDirectionalShadowCoord[ i ].xyz - 0.5 ) * vec3( 2.0, 2.0, 7.0 ) ) ) )'); }
const GO = { x: 0, y: 0, z: 0, dx: 0, dz: 0, s: 1, R: 46 };
// bu kutunun gölgesi görünür gölge alanına düşüyor mu? (güneşin tersine doğru uzayan izini dener)
export const GOY = () => GO.y;
export const golgede = (x, z, r, ust) => { const L = Math.min(170, Math.max(0, ust - GO.y + 4) * GO.s), n = Math.ceil(L / 24); for (let i = 0; i <= n; i++) { const t = n ? L * i / n : 0, a = Math.max(0, Math.abs(x + GO.dx * t - GO.x) - r), b = Math.max(0, Math.abs(z + GO.dz * t - GO.z) - r); if (a * a + b * b < (GO.R + 6) ** 2) return true; } return false; };

export const U = { // bütün malzemelerin paylaştığı değerler
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uCool: { value: col('#a78bb5') }, uWarm: { value: col('#ffb37e') }, uFogD: { value: .0042 },
  uTop: { value: col('#6f86c4') }, uHor: { value: col('#ffd0a6') }, uSunC: { value: col('#ffb070') }, uTime: { value: 0 }, uSnow: { value: 0 }, uNight: { value: 0 }, uVeil: { value: 0 }, uTG: { value: col('#fff') }, uTD: { value: col('#fff') }, uCar: { value: new THREE.Vector3() }, uRp: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 99, 0)) },
};
const FOG = `
uniform vec3 uSun,uCool,uWarm;uniform float uFogD;uniform float uVeil;
vec3 corFog(vec3 c,vec3 d){float L=length(d);vec3 v=d/max(L,.001);
 float s=pow(clamp(dot(normalize(v.xz+1e-5),normalize(uSun.xz+1e-5))*.5+.5,0.,1.),2.2);
 float hy=cameraPosition.y+d.y; float dens=uFogD*mix(1.25,.55,smoothstep(0.,130.,hy));
 float hv=smoothstep(.0045,.014,uFogD),Le=mix(min(L,260.)+max(L-260.,0.)*.30,L,hv);
 float f=1.-exp(-pow(Le*dens,1.25)); return mix(c,mix(uCool,uWarm,s),max(f*mix(.80,.97,hv),min(1.,uVeil*1.7)*(1.-exp(-pow(L*mix(.0032,.105,uVeil*uVeil*uVeil),2.4)))));}`;
// her malzemeye sis + isteğe bağlı parça ekler
export function patch(m, o = {}) {
  m.fog = false;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {}); s.uniforms.uTime2 = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;varying vec3 vWP;' + (o.vHead || ''));
    if (o.normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', o.normal);
    if (o.pos) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', o.pos);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvD=mvPosition.xyz*mat3(viewMatrix);vWP=vD+cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;varying vec3 vWP;uniform float uTime2,uSnow;float ch(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}' + FOG + (o.fHead || ''));
    if (o.color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
    if (!o.noSnow) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'if(uSnow>.002){float un=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.97),uSnow*smoothstep(.38,.66,un+.10*cn(vWP.xz*2.3)));}\n#include <lights_fragment_begin>');
    if (o.nrm) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + o.nrm);
    if (o.oneNormal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    if (LITE.on) { const N = 'float ch2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float cn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch2(i),ch2(i+vec2(1,0)),f.x),mix(ch2(i+vec2(0,1)),ch2(i+vec2(1,1)),f.x),f.y);}'; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCs;uniform float uTime2;' + N).replace('vWP=vD+cameraPosition;', 'vWP=vD+cameraPosition;{vec2 cq=vWP.xz*.0085+vec2(uTime2*.012,uTime2*.005);vCs=mix(.80,1.08,smoothstep(.34,.66,cn2(cq)*.65+cn2(cq*2.3+5.)*.35));}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCs;'); }
    if (LITE.on) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', (o.out || '') + 'outgoingLight*=vCs;\n#include <opaque_fragment>\ngl_FragColor.rgb=corFog(gl_FragColor.rgb,vD);');
    else s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', (o.out || '') + '{vec2 cq=vWP.xz*.0085+vec2(uTime2*.012,uTime2*.005);float cs=smoothstep(.34,.66,cn(cq)*.65+cn(cq*2.3+5.)*.35);outgoingLight*=mix(.80,1.08,cs);}\n#include <opaque_fragment>\ngl_FragColor.rgb=corFog(gl_FragColor.rgb,vD);');
  };
  m.customProgramCacheKey = () => o.key || 'cor';
  return m;
}
export const lambert = (p, o) => patch(new THREE.MeshLambertMaterial(p), o);

// ---- günün saatleri ----
export const SKY = {
  gunbatimi: { ad: 'Gün batımı', az: 2.25, el: 15, sun: '#ffa869', si: 7.2, hs: '#a7a4ea', hg: '#c98058', hi: 2.35, cool: '#b9a0cf', warm: '#ffbd8a', top: '#6f8fd6', hor: '#ffd9ae', fog: .0026, night: 0 },
  gunduz: { ad: 'Gündüz', az: 2.5, el: 38, sun: '#ffe3b8', si: 5.0, hs: '#a9c8f5', hg: '#b89a68', hi: 2.3, cool: '#a4c3e0', warm: '#e8dcc8', top: '#4d8fd6', hor: '#d8ebf2', fog: .0020, night: 0 },
  safak: { ad: 'Şafak', az: 1.2, el: 12, sun: '#ffb0a0', si: 5.6, hs: '#a9b4f0', hg: '#b98a88', hi: 2.3, cool: '#b3b4dc', warm: '#ffc4bd', top: '#7fa0e0', hor: '#ffdcd2', fog: .0034, night: 0 },
  gece: { ad: 'Mavi gece', az: 2.0, el: 34, sun: '#7fb0ff', si: 1.35, hs: '#3a70c0', hg: '#142c4a', hi: 1.15, cool: '#174a73', warm: '#2b6f96', top: '#081a38', hor: '#2a6c92', fog: .0048, night: 1 },
};
export function makeSky(scene) {
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
  sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 1; c.far = 420; sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  scene.add(sun, sun.target, hemi);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader: SKYF + `varying vec3 d;void main(){vec3 v=normalize(d);gl_FragColor=vec4(corSky(v,1.),1.);\n#include <colorspace_fragment>\n}`,
  })); dome.frustumCulled = false; dome.renderOrder = 9; for (const o of [dome, sun, hemi]) o.layers.enable(1); scene.add(dome);
  const az0 = { a: null, e: 0 }, dn = q => ((q + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  const S = { sun, hemi, dome, cur: null, t: 1, from: null, to: null };
  const get = p => ({ az: p.az, el: p.el, si: p.si, hi: p.hi, fog: p.fog, night: p.night, c: ['sun', 'hs', 'hg', 'cool', 'warm', 'top', 'hor'].map(k => col(p[k])) });
  S.rain = S.mist = 0; S.dur = 40; S.fk = 1;
  S.set = (k, now) => { S.name = k; if (now) S.ani = 1; S.from = S.val; S.to = get(SKY[k]); S.t = now || !S.from ? 1 : 0; S.apply(0); };
  const gry = new THREE.Color(), GR = GRY;
  S.apply = dt => {
    S.t = Math.min(1, S.t + dt / S.dur); const k = S.t * S.t * (3 - 2 * S.t), a = S.from, b = S.to;
    const v = S.t >= 1 ? b : { ...Object.fromEntries(['az', 'el', 'si', 'hi', 'fog', 'night'].map(q => [q, lerp(a[q], b[q], k)])), c: a.c.map((x, i) => x.clone().lerp(b.c[i], k)) };
    S.val = v; // güneş gökte yavaş yürür (saniyede en çok 0,28 derece); gölgeler gözle görülür biçimde koşmaz
    if (az0.a === null || S.t >= 1 && !S.from || S.ani) { az0.a = v.az; az0.e = v.el; S.ani = 0; } else { const h = dt * .0049; az0.a += Math.max(-h, Math.min(h, dn(v.az - az0.a))); az0.e += Math.max(-dt * .16, Math.min(dt * .16, v.el - az0.e)); }
    const e = az0.e * Math.PI / 180, r = S.rain, m = S.mist, w = Math.max(r * .55, Math.min(.93, m * .34));
    U.uSun.value.set(Math.sin(az0.a) * Math.cos(e), Math.sin(e), Math.cos(az0.a) * Math.cos(e)); gry.copy(GR).multiplyScalar(1 - .72 * v.night);
    sun.color.copy(v.c[0]).lerp(gry, w * .6); sun.intensity = v.si * (1 - .62 * r) * (1 - .55 * Math.min(1, m * .5)); hemi.color.copy(v.c[1]).lerp(gry, w * .5); hemi.groundColor.copy(v.c[2]); hemi.intensity = v.hi * (1 + .12 * r);
    U.uSunC.value.copy(v.c[0]).multiplyScalar(1 - .6 * r) * (1 - .8 * Math.min(1, m * .5)); U.uCool.value.copy(v.c[3]).lerp(gry, w); U.uWarm.value.copy(v.c[4]).lerp(gry, w); U.uTop.value.copy(v.c[5]).lerp(gry, w * 1.2); U.uHor.value.copy(v.c[6]).lerp(gry, w); U.uFogD.value = v.fog * S.fk * (1 + 1.1 * r + 2.6 * m); U.uNight.value = v.night;
  };
  let SR = 46; S.range = (r, z) => { SR = GO.R = r; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 1 + 7 * r; sun.shadow.bias = -.024 / r; c.updateProjectionMatrix(); if (sun.shadow.mapSize.x !== z) { sun.shadow.mapSize.setScalar(z); sun.shadow.map?.dispose(); sun.shadow.map = null; } };
  const son = new THREE.Vector3(1e9, 0, 0), yan = new THREE.Vector3(), yuk = new THREE.Vector3(), fk = new THREE.Vector3(), gd = new THREE.Vector3();
  // güneş çok alçakken bütün vadi karanlıkta kalmasın: gölge en az 22 dereceden düşer, ışığın kendisi değişmez
  { const um = sun.shadow.updateMatrices; sun.shadow.updateMatrices = function (l) { const e = l.matrixWorld.elements, a = e[12], b = e[13], q = e[14]; e[12] = gp.x; e[13] = gp.y; e[14] = gp.z; um.call(this, l); e[12] = a; e[13] = b; e[14] = q; }; }
  const gp = new THREE.Vector3(0, 1, 0), EN = .3746, YN = Math.sqrt(1 - EN * EN);
  S.follow = p => { // gölge haritası, ışığın kendi eksenlerinde tam piksel adımlarla kayar: kenarlar titremez
    const w = U.uSun.value, wh = Math.hypot(w.x, w.z) || 1, d = w.y < EN ? gd.set(w.x / wh * YN, EN, w.z / wh * YN) : gd.copy(w), s = SR * 2 / sun.shadow.mapSize.x; yan.set(d.z, 0, -d.x).normalize(); yuk.crossVectors(d, yan).normalize();
    fk.copy(p).sub(son); if (fk.lengthSq() > 900) son.copy(p); else { const a = Math.round(fk.dot(yan) / s) * s, b = Math.round(fk.dot(yuk) / s) * s, k = fk.dot(d); son.addScaledVector(yan, a).addScaledVector(yuk, b).addScaledVector(d, k); }
    sun.target.position.copy(son); gp.copy(d).multiplyScalar(1 + 3.5 * SR).add(son); sun.position.copy(w).multiplyScalar(1 + 3.5 * SR).add(son);
    const h = Math.hypot(d.x, d.z) || 1; GO.x = p.x; GO.y = p.y; GO.z = p.z; GO.dx = -d.x / h; GO.dz = -d.z / h; GO.s = h / Math.max(.12, d.y);
  };
  return S;
}
export const SKYF = `
uniform vec3 uSun,uCool,uWarm,uTop,uHor,uSunC;uniform float uNight,uTime,uVeil;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.14+vn(p*8.7)*.07;}
vec3 corSky(vec3 v,float cl){
 float s=pow(clamp(dot(normalize(v.xz+1e-5),normalize(uSun.xz+1e-5))*.5+.5,0.,1.),2.2),y=max(v.y,0.);
 vec3 c=mix(mix(uCool,uWarm,s),mix(mix(uCool,uHor,.55),uHor,s),smoothstep(0.,.12,y));
 c=mix(c,uTop,smoothstep(.06,.62,y));
 float d=max(dot(v,uSun),0.);
 c+=uSunC*(pow(d,14.)*.22+pow(d,220.)*.5)*(1.-uNight*.55);
 c=mix(c,mix(vec3(1.,.93,.78),vec3(.88,.95,1.),uNight),smoothstep(.99935,.9996,d));
 if(cl>.5&&v.y>.015){vec2 q=v.xz/(v.y+.16);float n=fb(q*vec2(.55,1.25)+vec2(uTime*.004,0.));
  float m=smoothstep(.52,.74,n)*smoothstep(.02,.16,v.y)*(1.-.75*uNight);
  vec3 lit=mix(mix(uCool,vec3(1.),.35),uSunC*1.05+.12,pow(s,.8)*.75);c=mix(c,mix(lit,uTop*.9+uCool*.25,smoothstep(.62,.9,n)*.45),m*.62);
  if(uNight>.01){vec2 g=vec2(atan(v.x,v.z)*90.,v.y*140.);vec2 i=floor(g);float r=h2(i);vec2 o=vec2(h2(i+3.),h2(i+9.))*.6+.2;
   c+=uNight*step(.965,r)*smoothstep(.13,.0,length(fract(g)-o))*(.5+.5*sin(uTime*2.+r*900.))*smoothstep(.08,.3,v.y);}}
 return mix(c,mix(uCool,uWarm,s),uVeil);}`;

// ---- renkler ----
const C = { g1: col('#e2943a'), g2: col('#c7a042'), g3: col('#93994a'), g4: col('#f0ad58'), dirt: col('#c99a70'), dirt2: col('#b07c5a'), rock: col('#a59da6'), rock2: col('#8a8290'), mud: col('#4b3129'), grav: col('#948b8d'), wet: col('#6b5a58'), snow: col('#f3dfe2'), c1: col('#c79a78'), c2: col('#a2705a'), c3: col('#dcb48c'), rk: col('#aaa2aa'), ice: col('#86bdd8'), pine: col('#4d6350') };
// Ege yolculuk boyunca değişir: yeşil çayır, buğday ve zeytin, sonunda lavanta. ZG: yolun neresinde olunduğu (0..1), yumuşatılmış ızgara
let ZG = null; const ZS = 65, ZK = {}, ZP = { 0: [
  { g1: '#86a94c', g2: '#9ab656', g3: '#658f42', g4: '#b4c268', dirt: '#ab8560', dirt2: '#8e6b48', rock: '#bdb8a8', rock2: '#9b968a', mud: '#5a3d2c', grav: '#b9b09c', wet: '#75604c', c1: '#bcb096', c2: '#988a70', c3: '#d6cdb4', rk: '#b9b4a4', pine: '#54744a' },
  { g1: '#c6bd78', g2: '#b3b472', g3: '#97a866', g4: '#d6c98c', dirt: '#c38a5e', dirt2: '#a7683f', rock: '#d6cbb2', rock2: '#b9aa8f', mud: '#6d3d28', grav: '#cfc0a2', wet: '#8c624a', c1: '#d2c2a0', c2: '#b8936a', c3: '#e8dbbc', rk: '#d0c4aa', pine: '#76784e' }],
  // Karadeniz: koyu orman, çay yeşili tepeler, sisli yayla
  1: [{ g1: '#477a3a', g2: '#588b40', g3: '#315f38', g4: '#6a9645', dirt: '#7c5f49', dirt2: '#5f4838', rock: '#7f8a80', rock2: '#626f66', mud: '#3a2a24', grav: '#7a7a72', wet: '#48443e', c1: '#727c6c', c2: '#54604f', c3: '#8f9a84', rk: '#87928a', pine: '#335f42' }, { g1: '#5f9a3f', g2: '#82ad48', g3: '#467d3a', g4: '#99b853' }],
  // Kapadokya: bozkır, bal rengi vadi, gül rengi kayalar
  2: [{ g1: '#c0b969', g2: '#aaab60', g3: '#929c55', g4: '#d2c67e', dirt: '#c8a274', dirt2: '#ab865a', rock: '#dccdb4', rock2: '#c4b397', mud: '#cfae7c', grav: '#c9b492', wet: '#9a8060', c1: '#e2cda8', c2: '#c9a882', c3: '#f2e6cc', rk: '#dccab0', pine: '#b5a878' }, {}],
  // Erzurum: otların arasından görünen ilk kar, derin kar, buz mavisi zirve
  3: [{ g1: '#cdc9ae', g2: '#dde0df', g3: '#b3a982', g4: '#e8ecee', dirt: '#b3a28c', dirt2: '#988672', rock: '#93928f', rock2: '#77787a', mud: '#d3cfc4', grav: '#aaa89f', wet: '#9aa0a2', c1: '#8d8e8f', c2: '#73757c', c3: '#b3b4b6', rk: '#96979a', pine: '#c9cdc8' }, {}] };
// yolun sonundaki renkler; yazılmayanlar bölgenin kendi rengi
const ZE = { 0: {}, 1: { g1: '#a3b87c', g2: '#b9c08c', g3: '#84a070', g4: '#cdc89c', dirt: '#9c8570', dirt2: '#7d6856', rock: '#aeb0ae', rock2: '#8d908f', grav: '#a3a19a', c1: '#9ba09c', c2: '#7a807e', c3: '#bcc0ba', rk: '#b3b6b2', pine: '#5f8468' }, 2: { g1: '#dfae88', g2: '#d3997a', g3: '#c98d70', g4: '#ecc4a0', dirt: '#cc8f72', dirt2: '#b0705a', rock: '#eabdaa', rock2: '#d69c8b', mud: '#d9a184', grav: '#d5a792', wet: '#a56f5a', c1: '#eaad99', c2: '#d07f6e', c3: '#f6dac9', rk: '#e4b5a2', pine: '#d3937c' }, 3: { g1: '#d0e4f6', g2: '#bcd7ef', g3: '#a6c9e7', g4: '#e4f2fc', dirt: '#b2cde5', dirt2: '#98b9d7', rock: '#7e9abb', rock2: '#5e7da4', mud: '#d6e8f7', grav: '#93b0cd', wet: '#8fb4d3', c1: '#7b9cc0', c2: '#5a7da6', c3: '#b2ceea', rk: '#85a3c4', pine: '#c3dcf0' } };
const zr = (i, e, k) => col((e < 2 ? ZP[i][e][k] : ZE[i][k]) || LOOK[i].C[k]);
function kurZG() { const id = T.REG.id, n = ZS, A = new Float32Array(n * n), B = new Float32Array(n * n), d = T.SIZE / (n - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) A[j * n + i] = T.pathNear(T.clamp(i * d - T.HALF, -T.HALF + 4, T.HALF - 4), T.clamp(j * d - T.HALF, -T.HALF + 4, T.HALF - 4)).s / T.LV.total; for (let q = 0; q < 3; q++) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let t = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= n || y >= n) continue; t += A[y * n + x]; w++; } B[j * n + i] = t / w; } A.set(B); } ZG = A; for (const k in ZK) delete ZK[k]; for (const k in ZP[id][0]) ZK[k] = [0, 1, 2].map(e => zr(id, e, k)); }
export const zone = (x, z) => { if (!ZG) return 1; const d = T.SIZE / (ZS - 1), u = T.clamp((x + T.HALF) / d, 0, ZS - 1.001), v = T.clamp((z + T.HALF) / d, 0, ZS - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * ZS + i; return (ZG[k] * (1 - f) + ZG[k + 1] * f) * (1 - g) + (ZG[k + ZS] * (1 - f) + ZG[k + ZS + 1] * f) * g; };
export const evre = (x, z) => { const q = zone(x, z) + T.noise(x * .012, z * .012, 88) * .05; return T.REG.id ? [T.smooth(.20, .42, q), T.smooth(.52, .80, q)] : [T.smooth(.21, .40, q), T.smooth(.44, .66, q)]; };
function ton(x, z) { if (!ZG) return; const [a, b] = evre(x, z); for (const k in ZK) { const K = ZK[k]; C[k].copy(K[0]).lerp(K[1], a).lerp(K[2], b); } }
// ağaç türü: 0 çam, 2 yapraklı, 12 erguvan, 13 uzun mor ağaç, 14 zeytin
const AGC = { 0: ['#5c8a4a', '#4f7d45', '#699650', '#77a055', '#5a8a4c'], 2: ['#86b04a', '#9abd54', '#729f45', '#aac35e', '#8fb64e'], 12: ['#dc6aa2', '#cb5590', '#e78db8', '#f3d3e0', '#f1e4ea'], 13: ['#8f6ad6', '#a17fe4', '#7e5bc8', '#b498ec', '#9774da'], 14: ['#aab38f', '#99a57f', '#bac09f', '#a2ad86', '#c6c8a6'] }; for (const k in AGC) AGC[k] = AGC[k].map(col);
const AGR = { 1: [[['#2c6044', '#356b49', '#244f39'], ['#4f8a38', '#5f9640', '#447d36']], [['#3a7850', '#468656', '#326d49'], ['#79b045', '#93bf50', '#69a243']], [['#4a7a62', '#56866c', '#3f6d58'], ['#a9b862', '#c2b65e', '#8fae66']]],
  2: [[['#7f9550', '#8da25a', '#728a4a'], ['#a9b058', '#bdb65c', '#94a252']], [['#8a9a5a', '#98a35e', '#7f8f55'], ['#cfb155', '#bfa84e', '#d6a850']], [['#9a8f58', '#a89660', '#8c8552'], ['#e08a4a', '#d9764a', '#e8a24e']]],
  3: [[['#3f6a55', '#4a765e', '#365f4c'], ['#a89a78', '#b8a988', '#97896a']], [['#47706a', '#527b74', '#3d6460'], ['#8a9494', '#94a0a0', '#7a8a8a']], [['#86a9c0', '#9dbdd2', '#7299b4'], ['#a9c0d2', '#bcd0de', '#98b2c8']]] };
for (const k in AGR) AGR[k] = AGR[k].map(a => a.map(b => b.map(col)));
const agR = (x, z, leaf, h) => { const [a, b] = evre(x, z), p = h * 7.13 % 1; return AGR[T.REG.id][p < b ? 2 : p < a ? 1 : 0][leaf ? 1 : 0][(h * 97 | 0) % 3]; };
const tur = (x, z, leaf, h) => { const [a, b] = evre(x, z), p = h * 7.13 % 1, r = T.clamp(.5 + T.noise(x * .019 + 5, z * .019, 89) * .95 + (h * 53.7 % 1 - .5) * .34, 0, 1); if (p < b) return r < .46 ? 14 : r < .60 ? 12 : 13; if (p < a) return r < .80 ? 14 : 12; return leaf || r < .55 ? 2 : 0; };
const CIC = ['#ffffff', '#fff6dc', '#ffe066', '#ffd34f', '#ffffff'].map(col), BUT = [[['#7fa04a', '#93ae54', '#6c8f44'], ['#a9ab7c', '#c0b27c', '#98a372'], ['#a9ab84', '#8f74cc', '#b48fd8']], [['#3f7a3a', '#4f8a40', '#356b36'], ['#5f9440', '#7aa648', '#d9708f'], ['#d96a94', '#c9b84e', '#8aa06a']], [['#8f9a55', '#a3a45c', '#7f8c4e'], ['#a8a05a', '#c2a566', '#93945a'], ['#d9784e', '#c98a5a', '#b5694a']], [['#a39a7c', '#b3a888', '#8f886c'], ['#8a9a9a', '#9aa8a8', '#7f9090'], ['#a9c4d8', '#bcd2e2', '#94b2c8']]].map(q => q.map(a => a.map(col)));
function grassCol(x, z, o) { ton(x, z);
  const a = T.fbm(x * .013, z * .013, 3, 201), b = T.noise(x * .06, z * .06, 205);
  o.copy(C.g1).lerp(C.g2, T.smooth(-.1, .55, a + b * .2)).lerp(C.g3, T.smooth(.35, .9, a + b * .25) * .8).lerp(C.g4, T.smooth(.1, .8, -a + b * .3) * .7); return o;
}
export function* terrain(scene) {
  kurZG(); yield;
  const V = T.V, N = T.N, cd = new Uint8Array(V * V * 4), hd = new Float32Array(V * V * 4), cf = new Float32Array(V * V * 3), mk = new Uint8Array(V * V), c = col('#fff'), R = T.rng(9);
  for (let j = 0; j < V; j++) { if (!(j & 1)) yield; for (let i = 0; i < V; i++) {
    const k = j * V + i, x = i * T.CELL - T.HALF, z = j * T.CELL - T.HALF, s = T.SF[k], y = T.H[k], v = T.noise(x * .35, z * .35, 210);
    grassCol(x, z, c); let g = 1;
    if (s === T.S_DIRT) { c.copy(C.dirt).lerp(C.dirt2, .5 + .5 * v); g = 0; }
    else if (s === T.S_ROCK) { const cliff = T.PD[k] > 5.5, b = T.noise(y * .62 + 1.6 * T.noise(x * .03, z * .03, 231), 3, 230), b2 = T.noise(y * 1.7 + T.noise(x * .06, z * .06, 233), 9, 232); if (cliff) c.copy(C.c1).lerp(C.c2, T.smooth(-.15, .5, b)).lerp(C.c3, T.smooth(.1, .6, b2) * .55).lerp(C.rock, .16 + .14 * v); else c.copy(C.rock).lerp(C.rock2, .5 + .5 * v).lerp(C.dirt, .28 + .34 * T.smooth(-.3, .5, T.noise(x * .13, z * .13, 236))); g = 0; if (cliff) { const sl = Math.hypot(T.NX[k], T.NZ[k]), gr = 1 - T.smooth(.85, 1.25, sl + .3 * T.noise(x * .2, z * .2, 234)); if (gr > .05) { const q = grassCol(x, z, col('#fff')); c.lerp(q, gr * .8); g = gr * .7; } } }
    else if (s === T.S_MUD) { c.copy(C.mud); c.multiplyScalar(1 + .25 * v); g = 0; }
    else if (s === T.S_GRAVEL) { c.copy(C.grav).lerp(C.dirt, .48 + .25 * v); g = 0; }
    else if (s === T.S_SCREE) { c.copy(C.grav).lerp(C.dirt, .6 + .3 * v).multiplyScalar(1.05); g = 0; }
    else if (s === T.S_ICE) { c.copy(C.ice).lerp(C.g1, .12 + .16 * v + .5 * T.smooth(.25, .6, T.noise(x * .12, z * .12, 240))); g = 0; }
    else if (T.PD[k] < 4) g = .5;
    if (T.PD[k] < 5.5 && i > 2 && j > 2 && i < V - 2 && j < V - 2) { const o = (T.H[k - 2] + T.H[k + 2] + T.H[k - 2 * V] + T.H[k + 2 * V]) / 4 - y; c.multiplyScalar(1 - T.clamp(o * 1.7, -.16, .46)); } // çukurlar koyu, tepeler açık: engel uzaktan okunsun
    if (T.REG.grassK !== undefined && g > 0) g *= T.REG.grassK * (T.REG.grassK < .9 ? .35 + 1.25 * T.smooth(-.35, .4, T.noise(x * .035, z * .035, 241)) : 1);
    for (const c0 of T.CAMPS) if (Math.abs(c0.x - x) < 7 && Math.abs(c0.z - z) < 7) g *= T.smooth(4.5, 6.5, Math.hypot(c0.x - x, c0.z - z));
    if (g > 0 && T.PD[k] < 8) { const q = T.secOf(T.pathNear(x, z).s); if (q.t === 'tunnel' || q.t === 'cokme' || q.t === 'gol') g = 0; else if (q.t === 'slalom' || q.t === 'chase' || q.t === 'gap') g *= .5; else if (q.t === 'set') g *= T.LV.oz.some(o => o.tip === 4 && Math.abs(-(x - o.x) * o.s + (z - o.z) * o.c + .4) < 1.5 && Math.abs((x - o.x) * o.c + (z - o.z) * o.s) < o.rx + 1) ? 0 : .45; }
    if (g > 0) { const o = T.sideAt(x, z); if (o.q && o.d < o.q.r * 1.25) g *= o.q.t === 'kamp' ? T.smooth(4, 7, o.d) : .26 + .74 * T.smooth(o.q.r * .7, o.q.r * 1.25, o.d); } const wl = T.WL[k]; if (wl > -900) { const q = y - wl; if (q < .55) c.lerp(C.wet, (1 - T.smooth(0, .55, q)) * .7); if (q < .22) g = 0; }
    cf[k * 3] = c.r; cf[k * 3 + 1] = c.g; cf[k * 3 + 2] = c.b;
    cd[k * 4] = Math.sqrt(c.r) * 255; cd[k * 4 + 1] = Math.sqrt(c.g) * 255; cd[k * 4 + 2] = Math.sqrt(c.b) * 255; cd[k * 4 + 3] = g * 255;
    hd[k * 4] = y; hd[k * 4 + 1] = T.NX[k]; hd[k * 4 + 2] = T.NZ[k]; hd[k * 4 + 3] = g; mk[k] = s === T.S_GRASS && T.PD[k] > 2 ? 255 : 0;
  } }
  const hTex = new THREE.DataTexture(hd, V, V, THREE.RGBAFormat, THREE.FloatType); hTex.needsUpdate = true;
  const cTex = new THREE.DataTexture(cd, V, V); cTex.minFilter = cTex.magFilter = THREE.LinearFilter; cTex.needsUpdate = true;
  const mat = lambert({ vertexColors: true }, { key: 'ter', noSnow: true, uniforms: { uRk: RT.t }, nrm: `{vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float sr=smoothstep(.20,.36,1.-wn.y)*(1.-vColor.a);vec3 d1,d2;vec3 a1=wall(vWP,wn,.074,d1);${LITE.on ? 'd2=d1*.6;float al=a1.x;' : 'vec3 a2=wall(vWP,wn,.021,d2);float al=.5+(a1.x-.5)*.7*(1.-.7*smoothstep(60.,220.,length(vD)))+(a2.x-.5)*.95;'}diffuseColor.rgb*=mix(1.,.55+.95*al,sr);wn=normalize(wn+(d1*.42*(1.-.7*smoothstep(60.,220.,length(vD)))+d2*.5)*sr);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`, fHead: WALL()+'uniform vec3 uTG,uTD;float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}', color: 'diffuseColor.rgb=vColor.rgb*vColor.rgb*mix(uTD,uTG,vColor.a);diffuseColor.a=1.;' + (LITE.on ? 'float fd=exp(-length(vD)*.03);vec4 ga=texture2D(uRk,vWP.xz*.0113),gc=texture2D(uRk,vWP.zx*.071);diffuseColor.rgb*=mix(.80,1.16,smoothstep(.2,.8,nn(vWP.xz*.085)*.6+ga.b*.4))*(1.+(gc.b-.5)*.38*(.4+.6*fd));' : 'float fd=exp(-length(vD)*.03);float pa=nn(vWP.xz*.085),pb=nn(vWP.xz*.31+7.);diffuseColor.rgb*=mix(.80,1.16,smoothstep(.2,.8,pa*.6+pb*.4))*(1.+(nn(vWP.xz*1.7)-.5)*.22+(nn(vWP.xz*9.)-.5)*.26*fd);diffuseColor.rgb*=1.-.22*step(.86,nn(vWP.xz*5.3+3.))*(1.-vColor.a)*fd;') });
  const M = LITE.on ? 128 : 64, n = M + 1, sk = n * n, ix = [1, 2, 4, 8].map(st => { const id = [], at = (i, j) => j * n + i; for (let j = 0; j < M; j += st) for (let i = 0; i < M; i += st) { const a = at(i, j), b = at(i + st, j), c = at(i, j + st), d = at(i + st, j + st); id.push(a, c, b, b, c, d); }
    const ed = [i => at(i, 0), i => at(i, M), i => at(0, i), i => at(M, i)]; ed.forEach((f, e) => { for (let i = 0; i < M; i += st) { const a = f(i), b = f(i + st), c = sk + e * n + i, d = sk + e * n + i + st; if (e === 0 || e === 3) id.push(a, b, c, b, d, c); else id.push(a, c, b, b, c, d); } }); return new THREE.BufferAttribute(new Uint16Array(id), 1); }), CH = [];
  for (let cj = 0; cj < N / M; cj++) for (let ci = 0; ci < N / M; ci++) { yield;
    const tot = n * n + 4 * n, p = new Float32Array(tot * 3), nr = new Int8Array(tot * 4), cc = new Uint8Array(tot * 4); let lo = 1e9, hi2 = -1e9;
    const put = (o, i, j, dy) => { const k = (cj * M + j) * V + ci * M + i, l = 127 / Math.hypot(T.NX[k], 1, T.NZ[k]), y = T.H[k] - dy; p[o * 3] = (ci * M + i) * T.CELL - T.HALF; p[o * 3 + 1] = y; p[o * 3 + 2] = (cj * M + j) * T.CELL - T.HALF; nr[o * 4] = T.NX[k] * l; nr[o * 4 + 1] = l; nr[o * 4 + 2] = T.NZ[k] * l; for (let q = 0; q < 3; q++) cc[o * 4 + q] = Math.min(255, Math.sqrt(cf[k * 3 + q]) * 255); cc[o * 4 + 3] = mk[k]; lo = Math.min(lo, y); hi2 = Math.max(hi2, y); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(j * n + i, i, j, 0); for (let i = 0; i < n; i++) { put(sk + i, i, 0, 3); put(sk + n + i, i, M, 3); put(sk + 2 * n + i, 0, i, 3); put(sk + 3 * n + i, M, i, 3); }
    const A = [new THREE.BufferAttribute(p, 3), new THREE.BufferAttribute(nr, 4, true), new THREE.BufferAttribute(cc, 4, true)], X = (ci + .5) * M * T.CELL - T.HALF, Z = (cj + .5) * M * T.CELL - T.HALF, bs = new THREE.Sphere(new THREE.Vector3(X, (lo + hi2) / 2, Z), Math.hypot(M * .71 * T.CELL, (hi2 - lo) / 2));
    const G = ix.map(x => { const g = new THREE.BufferGeometry(); g.setAttribute('position', A[0]); g.setAttribute('normal', A[1]); g.setAttribute('color', A[2]); g.setIndex(x); g.boundingSphere = bs; return g; });
    const m = new THREE.Mesh(G[3], mat); m.renderOrder = 1; m.receiveShadow = true; m.layers.enable(1); scene.add(m); CH.push({ m, G, X, Z, l: 3 });
  }
  const BG = []; if (!LITE.on) { const B = 256, st = 8, m1 = B / st + 1, tot = m1 * m1 + 4 * m1, id = []; for (let j = 0; j < m1 - 1; j++) for (let i = 0; i < m1 - 1; i++) { const a = j * m1 + i; id.push(a, a + m1, a + 1, a + 1, a + m1, a + m1 + 1); } const at = [i => i, i => (m1 - 1) * m1 + i, i => i * m1, i => i * m1 + m1 - 1]; at.forEach((f, e) => { for (let i = 0; i < m1 - 1; i++) { const a = f(i), b = f(i + 1), c = m1 * m1 + e * m1 + i, d = c + 1; if (e === 0 || e === 3) id.push(a, b, c, b, d, c); else id.push(a, c, b, b, c, d); } }); const IX = new THREE.BufferAttribute(new Uint16Array(id), 1);
    for (let cj = 0; cj < N / B; cj++) for (let ci = 0; ci < N / B; ci++) { yield; const p = new Float32Array(tot * 3), nr = new Int8Array(tot * 4), cc = new Uint8Array(tot * 4), put = (o, i, j, dy) => { const k = (cj * B + j * st) * V + ci * B + i * st, l = 127 / Math.hypot(T.NX[k], 1, T.NZ[k]); p[o * 3] = (ci * B + i * st) * T.CELL - T.HALF; p[o * 3 + 1] = T.H[k] - dy; p[o * 3 + 2] = (cj * B + j * st) * T.CELL - T.HALF; nr[o * 4] = T.NX[k] * l; nr[o * 4 + 1] = l; nr[o * 4 + 2] = T.NZ[k] * l; for (let q = 0; q < 3; q++) cc[o * 4 + q] = Math.min(255, Math.sqrt(cf[k * 3 + q]) * 255); cc[o * 4 + 3] = mk[k]; };
      for (let j = 0; j < m1; j++) for (let i = 0; i < m1; i++) put(j * m1 + i, i, j, 0); for (let i = 0; i < m1; i++) { put(m1 * m1 + i, i, 0, 5); put(m1 * m1 + m1 + i, i, m1 - 1, 5); put(m1 * m1 + 2 * m1 + i, 0, i, 5); put(m1 * m1 + 3 * m1 + i, m1 - 1, i, 5); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(cc, 4, true)); g.setIndex(IX); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = false; m.renderOrder = 1.1; m.visible = false; m.layers.enable(1); scene.add(m); const X = (ci + .5) * B * T.CELL - T.HALF, Z = (cj + .5) * B * T.CELL - T.HALF; BG.push({ m, X, Z, L: CH.filter(q => Math.abs(q.X - X) < B * T.CELL / 2 && Math.abs(q.Z - Z) < B * T.CELL / 2) }); } }
  const lod = c => { for (const b of BG) { b.m.visible = Math.max(Math.abs(b.X - c.x), Math.abs(b.Z - c.z)) - 128 > 165; for (const q of b.L) q.uz = b.m.visible; } for (const q of CH) { const d = Math.max(Math.abs(q.X - c.x), Math.abs(q.Z - c.z)) - M / 2, l = LITE.on ? d < 5 ? 1 : d < 90 ? 2 : 3 : d < 34 ? 0 : d < 110 ? 1 : d < 240 ? 2 : 3; if (l !== q.l) { q.l = l; q.m.geometry = q.G[l]; } q.m.castShadow = LITE.on ? d < 8 : d < 20 || golgede(q.X, q.Z, M / 2, q.u ??= q.G[3].boundingSphere.center.y + Math.sqrt(Math.max(0, q.G[3].boundingSphere.radius ** 2 - (M * .71 * T.CELL) ** 2))); q.m.visible = !q.uz && d < 620; } };
  yield* outer(scene);
  return { hTex, cTex, lod };
}
const NR = { k: 1 }; export const nearK = k => { NR.k = k; uLod.uNR.value = 70 * k; };
const ridge = (x, z) => { const a = 1 - Math.abs(T.noise(x * .0062 + 11, z * .0062, 61)) * 2, b = 1 - Math.abs(T.noise(x * .0155, z * .0155 + 5, 62)) * 2, c = T.noise(x * .036, z * .036, 63); return a * a * a * 62 + b * Math.abs(b) * 24 * (.4 + .6 * a) + c * 8 - 26; };
// ---- kaya dokusu: yontulmuş yüzeyler, çatlaklar, basamaklar; bir kez ekran kartında pişer, her uzaklıkta keskin kalır ----
const RT = { t: { value: null } };
export function bakeRock(ren) {
  if (RT.t.value) return; const n = LITE.on ? 512 : 1024, rt = new THREE.WebGLRenderTarget(n, n, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false }); rt.texture.anisotropy = LITE.on ? 2 : 8;
  const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;
    vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
    float vn(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(mod(i,P)).x,h2(mod(i+vec2(1,0),P)).x,f.x),mix(h2(mod(i+vec2(0,1),P)).x,h2(mod(i+vec2(1,1),P)).x,f.x),f.y);}
    vec4 vo(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p),id=vec2(0.);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P),o=h2(c+17.)*.9+.05;float d=length(g+o-f);if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}return vec4(id,b-a,a);}
    void main(){vec2 w=u+vec2(vn(u*6.,vec2(6.))-.5,vn(u*6.+3.,vec2(6.))-.5)*.05;
      vec4 A=vo(w*vec2(9.,5.),vec2(9.,5.)),B=vo(w*vec2(23.,13.)+.3,vec2(23.,13.)),D=vo(w*vec2(57.,37.),vec2(57.,37.));
      vec2 na=(h2(A.xy+3.)-.5)*1.7,nb=(h2(B.xy+7.)-.5)*1.15,nd=(h2(D.xy+5.)-.5)*.6;
      float v=u.y*7.+(vn(u*4.,vec2(4.))-.5)*1.1+(h2(A.xy+9.).x-.5)*.35,fv=fract(v),lip=smoothstep(.0,.07,fv)*(1.-smoothstep(.09,.30,fv));
      vec2 n=na+nb+nd+vec2(0.,lip*1.1-.10);
      float al=.5+(h2(A.xy+1.).x-.5)*.26+(h2(B.xy+2.).x-.5)*.22+(h2(D.xy+4.).x-.5)*.16+lip*.12;
      al-=.26*(1.-smoothstep(.0,.055,A.z))+.17*(1.-smoothstep(.0,.07,B.z))+.16*smoothstep(.93,1.,fv);
      vec4 S=vo(u*vec2(21.),vec2(21.)),S2=vo(u*vec2(47.)+.5,vec2(47.));float r1=.18+.30*h2(S.xy+11.).x,r2=.16+.26*h2(S2.xy+13.).x;
      float bl=max(smoothstep(r1,r1-.09,S.w)*step(.45,h2(S.xy+21.).y),.8*smoothstep(r2,r2-.10,S2.w)*step(.62,h2(S2.xy+23.).y));
      gl_FragColor=vec4(clamp(n*.32+.5,0.,1.),clamp(al,0.,1.),bl);}` });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), o = ren.getRenderTarget(); q.frustumCulled = false; sc.add(q); ren.setRenderTarget(rt); ren.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); ren.setRenderTarget(o); m.dispose(); q.geometry.dispose(); RT.t.value = rt.texture;
}
// duvara iki yandan yansıt; n: dünya normali, dönen: rg eğim, b parlaklık
const WALL_PC = `uniform sampler2D uRk;vec3 wall(vec3 p,vec3 n,float k,out vec3 dn){vec2 a=abs(n.xz);float w=smoothstep(.36,.64,a.x/(a.x+a.y+1e-4));vec4 X=texture2D(uRk,p.zy*k+.37),Z=texture2D(uRk,p.xy*k);vec2 x=X.rg-.5,z=Z.rg-.5;dn=vec3(z.x*(1.-w),mix(z.y,x.y,w),x.x*w)*3.1;return vec3(mix(Z.b,X.b,w));}`;
const WALL_TEL = `uniform sampler2D uRk;vec3 wall(vec3 p,vec3 n,float k,out vec3 dn){vec2 a=abs(n.xz);float w=step(a.y,a.x);vec4 X=texture2D(uRk,mix(p.xy,p.zy,w)*k);vec2 x=(X.rg-.5)*3.1;dn=vec3(x.x*(1.-w),x.y,x.x*w);return X.bbb;}`;
const WALL = () => LITE.on ? WALL_TEL : WALL_PC;
// uzak dağların yüzü: keskin kaya, bölgeye özel katmanlar, sırtlarda çalı ve kar
const FCOL = [['#dfc9a2', '#c19270', '#eedfbe', '#a9ab86'], ['#77796c', '#515b53', '#a3a486', '#2f5f45'], ['#e6b283', '#c67a54', '#f9e4c2', '#9a9152'], ['#6d7892', '#505b78', '#a0adc6', '#47706a']];
const FARM = () => lambert({ vertexColors: true }, {
  key: LITE.on ? 'farL' : 'far', noSnow: true, uniforms: { uRk: RT.t, uR1: { value: col(FCOL[T.REG.id][0]) }, uR2: { value: col(FCOL[T.REG.id][1]) }, uR3: { value: col(FCOL[T.REG.id][2]) }, uPn: { value: col(FCOL[T.REG.id][3]) }, uSw: { value: C.snow.clone() }, uFr: { value: new THREE.Vector4(...[[.8, 900, 0, .45], [1, 255, 1, .22], [.62, 900, .0, 1], [.5, 60, 1, .18]][T.REG.id]) } },
  fHead: `uniform vec3 uTG;uniform vec3 uR1,uR2,uR3,uPn,uSw;uniform vec4 uFr;` + WALL(),
  nrm: `{vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float L=length(vD),sl=1.-wn.y;vec3 d1,d2;
    vec3 a2=wall(vWP,wn,${LITE.on ? '.0038' : '.0036'},d2);${LITE.on ? 'float al=a2.x;d1=d2;' : 'vec3 a1=wall(vWP,wn,.0137,d1);float fa=1.-.8*smoothstep(350.,1300.,L);float al=.5+(a2.x-.5)*1.05+(a1.x-.5)*.8*fa;d1=d2*.8+d1*.62*fa;'}
    vec4 gt=texture2D(uRk,vWP.xz*.0105),gb=${LITE.on ? 'gt.grba' : 'texture2D(uRk,vWP.zx*.0029+.2)'};float n1=cn(vWP.xz*.016+3.);
    float st=smoothstep(.15,.27,sl+(al-.5)*.20+(n1-.5)*.10);
    float yb=vWP.y*.045+(n1-.5)*1.5+(al-.5)*.5,bi=floor(yb),bf=yb-bi;float b1=ch(vec2(bi,3.)),b2=ch(vec2(bi+1.,3.)),bd=mix(b1,b2,smoothstep(.80,.92,bf));
    vec3 rk=mix(uR1,mix(uR2,uR3,smoothstep(.40,.60,bd)),smoothstep(.12,.42,abs(bd-.5))*(.35+.65*uFr.w));rk*=.62+.86*al;
    float hi=1.-smoothstep(uFr.y-60.,uFr.y+40.,vWP.y);
    vec3 gr=diffuseColor.rgb*uTG*(.74+.52*gb.b);gr=mix(gr,uPn*(.72+.5*gt.b),gt.a*uFr.x*.85*smoothstep(.25,.6,n1+.25)*mix(1.,.35,smoothstep(500.,1500.,L)));
    vec3 cc=mix(gr,rk,st);
    wn=normalize(wn+mix(vec3(gb.r-.5,0.,gb.g-.5)*.75,d1,st));
    float sn=uFr.z*smoothstep(uFr.y-45.,uFr.y+45.,vWP.y+34.*(n1-.5)+40.*(al-.5))*smoothstep(.50,.64,wn.y+.12*(1.-hi));
    diffuseColor.rgb=mix(cc,uSw,sn);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
});
function* outer(scene) {
  const S = LITE.on ? 32 : 16, n = LITE.on ? 125 : 249, H0 = (n - 1) / 2 * S, p = new Float32Array(n * n * 3), cc = new Float32Array(n * n * 3), id = [], c = col('#fff'), hs = new Float32Array(n * n), K = T.REG.id === 2 ? .55 : 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (!(i & 63)) yield; const x = i * S - H0, z = j * S - H0, m = Math.max(Math.abs(x), Math.abs(z)), k = j * n + i; let y = 0;
    if (m > T.HALF - S * 3) { y = Math.max(T.baseHeight(x, z), 1.5); y += K * ridge(x, z) * T.smooth(T.HALF + 50, T.HALF + 420, m) * T.smooth(45, 190, y); if (m < T.HALF - 1) y -= 7; }
    p[k * 3] = x; p[k * 3 + 1] = y; p[k * 3 + 2] = z; hs[k] = y;
    if (m > T.HALF - S * 3) { grassCol(x, z, c); c.lerp(C.pine, T.smooth(90, 200, y) * .45); cc[k * 3] = c.r; cc[k * 3 + 1] = c.g; cc[k * 3 + 2] = c.b; }
    if (i < n - 1 && j < n - 1) { const mx = Math.max(Math.abs(x + S / 2), Math.abs(z + S / 2)); if (mx > T.HALF - S) id.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  }
  const mat = FARM(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.setIndex(id); yield; g.computeVertexNormals(); yield;
  { const Q = Array.from({ length: 16 }, () => []); for (let i = 0; i < id.length; i += 3) { const k = id[i], a = Math.atan2(p[k * 3 + 2], p[k * 3]); Q[Math.min(15, (a + Math.PI) / 6.28319 * 16 | 0)].push(id[i], id[i + 1], id[i + 2]); }
    for (const q of Q) { yield; const h = new THREE.BufferGeometry(), bb = new THREE.Box3(), v = new THREE.Vector3(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(q); for (const k of q) bb.expandByPoint(v.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2])); h.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(h, mat); m.renderOrder = 2; m.layers.enable(1); scene.add(m); } }
  { // en arkada ikinci sıradağ
    const A = 220, B = 9, q = [], qc = [], qi = []; for (let b = 0; b < B; b++) for (let a = 0; a <= A; a++) { if (!(a & 63)) yield; const an = a % A / A * 6.28318, t = b / (B - 1), r = 1850 + t * 1500, x = Math.cos(an) * r, z = Math.sin(an) * r, pk = .5 + .5 * T.noise(Math.cos(an) * 3.1 + 7, Math.sin(an) * 3.1, 71), y = -30 + Math.sin(Math.min(1, t * 1.35) * 1.5708) * (T.REG.mount || 1) * (330 + 520 * pk * pk) * (T.REG.id === 2 ? .6 : 1) + K * (ridge(x, z) * 1.7 + 60 * T.noise(an * 14, t * 3, 72)) * t; q.push(x, y, z); grassCol(x, z, c); c.lerp(C.pine, .5); qc.push(c.r, c.g, c.b); if (b < B - 1 && a < A) { const k = b * (A + 1) + a; qi.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(qc, 3)); G.setIndex(qi); G.computeVertexNormals(); if (G.attributes.normal.getY(A * 3) < 0) { G.setIndex(qi.map((_, i) => qi[i - i % 3 + [0, 2, 1][i % 3]])); G.computeVertexNormals(); }
    const M = new THREE.Mesh(G, mat); M.frustumCulled = false; M.renderOrder = 2.5; M.layers.enable(1); scene.add(M); }
  // uzak orman ve peri bacaları: resimler
  const R = T.rng(31), id2 = T.REG.id === 2, L = [], q = (LK.PC || ['#4f8263', '#43725d', '#5d8d62', '#e2a93a', '#e9b850']).map(col), w = (LK.LC || ['#f08e2c', '#e25c2c', '#f6ba42', '#cc4640', '#eea832']).map(col), st = (LK.FC || []).map(col), bc = (LK.BC || ['#c86c34', '#a39d48', '#dc9a3c']).map(col), max = (id2 ? 9000 : 26000) * (LITE.on ? .45 : 1);
  const hAt = (x, z) => { const i0 = Math.floor((x + H0) / S), j0 = Math.floor((z + H0) / S), fx = (x + H0) / S - i0, fz = (z + H0) / S - j0, k = j0 * n + i0; return fx + fz < 1 ? hs[k] + (hs[k + 1] - hs[k]) * fx + (hs[k + n] - hs[k]) * fz : hs[k + n + 1] + (hs[k + n] - hs[k + n + 1]) * (1 - fx) + (hs[k + 1] - hs[k + n + 1]) * (1 - fz); };
  for (let i = 0; i < 150000 && L.length < max; i++) { if (!(i & 1023)) yield;
    const a = R() * 6.283, r = 520 + R() * R() * 950, x = Math.cos(a) * r * 1.05, z = Math.sin(a) * r * 1.05, m = Math.max(Math.abs(x), Math.abs(z)); if (m < T.HALF + 3 || m > H0 - S * 2) continue;
    const f = T.fbm(x * .006, z * .006, 3, 301); if (f < (id2 ? -.35 : -.2)) continue; const y = hAt(x, z); if (y > 290 || Math.abs(hAt(x + 6, z) - y) + Math.abs(hAt(x, z + 6) - y) > 9) continue; const h = R(), sg = R() < .5 ? -1 : 1, b = .8 + R() * .42;
    if (id2) { if (h < .34 && f > -.05) { const v = AT.stone + (R() * 3 | 0), D = AT.d[v], k = .8 + R() * R() * 2.3; L.push([x, y - .8, z, v, D[0] * k * sg, D[1] * k * (.9 + R() * .5), st[R() * 3 | 0].clone().multiplyScalar(1.05 * b), 0]); } else if (h < .62) { const v = 2 + (R() * 2 | 0), D = AT.d[v], k = .7 + R() * .6; L.push([x, y - .2, z, v, D[0] * k * sg, D[1] * k, w[R() * 5 | 0].clone().multiplyScalar(b), 0]); } else { const D = AT.d[4], k = 1.1 + R() * 1.8; L.push([x, y - .1, z, 4, D[0] * k * sg, D[1] * k, bc[R() * 3 | 0].clone().multiplyScalar(b), 0]); } continue; }
    if (!T.REG.id) { const h2 = R(), ty = tur(x, z, h2 < .5, h), u = ty === 13 ? 1.5 : 1, v = (ty < 12 ? ty : ty === 14 ? AT.ege + 2 : AT.ege) + (R() * 2 | 0), D = AT.d[v], k = .8 + R() * .75; L.push([x, y - .3, z, v, D[0] * k * sg, D[1] * k * u, AGC[ty][R() * 5 | 0].clone().multiplyScalar(b), 0]); continue; }
    const lf = h < (T.REG.id === 3 ? 0 : T.REG.id ? .24 : .80), v = (T.REG.id === 0 ? AT.ege : 0) + (lf ? 2 : 0) + (R() * 2 | 0), D = AT.d[v], k = (lf ? .85 : .75) + R() * .85; L.push([x, y - .3, z, v, D[0] * k * sg, D[1] * k * (1 + R() * .25), agR(x, z, lf, R()).clone().multiplyScalar(b), 0]);
  }
  if (id2) for (let i = 0, k0 = 0; i < 9000 && k0 < 300; i++) { if (!(i & 255)) yield; const x = (R() - .5) * (T.SIZE - 20), z = (R() - .5) * (T.SIZE - 20); if (T.fbm(x * .016 + 7, z * .016, 2, 701) < 0 || T.pathNear(x, z).d < 42 || T.sideD(x, z) < 12 || T.inView(x, z)) continue; const v = AT.stone + (R() * 3 | 0), D = AT.d[v], k = .7 + R() * R() * 1.9; L.push([x, T.gridH(x, z) - .5, z, v, D[0] * k * (R() < .5 ? -1 : 1), D[1] * k * (.9 + R() * .5), st[R() * 3 | 0].clone().multiplyScalar(1.05), 0]); k0++; }
  yield* billboards(scene, L, LITE.on ? 480 : 320);
}

// ---- ağaçlar: dokulu dal kartları, uzakta sade model, araca yakınken saydam ----
let FTX = null; const foliageTex = () => FTX ||= foliageTex0();
function foliageTex0() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), R = T.rng(12), g = v => { v = Math.round(v * 255); return `rgb(${v},${v},${v})`; };
  // sol: yaprak kümesi
  for (let i = 0; i < 150; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 100, k = i / 150, s = 15 + R() * 13, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r; x.save(); x.translate(px, py); x.rotate(a + (R() - .5) * 1.8); x.fillStyle = g(.56 + k * .30 + R() * .14); x.beginPath(); x.moveTo(-s * .8, 0); x.quadraticCurveTo(-s * .1, -s * .62, s, 0); x.quadraticCurveTo(-s * .1, s * .62, -s * .8, 0); x.fill(); x.strokeStyle = g(.5 + k * .28); x.lineWidth = 1.3; x.beginPath(); x.moveTo(-s * .7, 0); x.lineTo(s * .8, 0); x.stroke(); x.restore(); }
  // sağ: çam saçağı (üst kenar dolu, aşağı doğru iğneli dallar)
  x.fillStyle = g(.62); x.fillRect(256, 0, 256, 104);
  for (let L = 0; L < 4; L++) for (let i = 0; i < 15; i++) { const px = (i + (L % 2) * .5 + (R() - .5) * .4) / 15 * 256, y0 = 20 + L * 22, l = 118 + R() * 46 - L * 6, w = 13 + R() * 6; for (const o of [-256, 0, 256]) { const X = 256 + px + o; if (X < 226 || X > 542) continue; x.save(); x.beginPath(); x.rect(256, 0, 256, 256); x.clip(); const y1 = Math.min(250, y0 + l); x.fillStyle = g(.58 + L * .09 + R() * .05); x.beginPath(); x.moveTo(X - w, y0); for (let q = 0; q < 6; q++) { const t = q / 6, yy = y0 + (y1 - y0) * t, ww = w * (1.05 - t * .9); x.lineTo(X - ww * 1.35, yy + 13); x.lineTo(X - ww * .72, yy + 14); } x.lineTo(X, y1); for (let q = 5; q >= 0; q--) { const t = q / 6, yy = y0 + (y1 - y0) * t, ww = w * (1.05 - t * .9); x.lineTo(X + ww * .72, yy + 14); x.lineTo(X + ww * 1.35, yy + 13); } x.lineTo(X + w, y0); x.fill(); x.restore(); } }
  const d = x.getImageData(0, 0, W, H).data, o = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3], v = a > 8 ? d[i] : 190; o[i] = o[i + 1] = o[i + 2] = v; o[i + 3] = a; }
  const t = new THREE.DataTexture(o, W, H); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const geo = (p, n, c, u, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('bk', new THREE.Float32BufferAttribute(k, 1)); return g; };
function wood(P, list, bk) { // gövde silindirleri; dokunun dolu yerini kullanır
  for (const [r0, r1, a, b, s] of list) { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), l = D.length(), v = new THREE.Vector3(), f = (t, i, r) => { const an = i / s * 6.283; v.set(Math.cos(an), 0, Math.sin(an)).applyQuaternion(q); const n = v.toArray(); return [[A.x + D.x * t + n[0] * r, A.y + D.y * t + n[1] * r, A.z + D.z * t + n[2] * r], n]; };
    for (let i = 0; i < s; i++) { const w = f(0, i, r0), x = f(0, i + 1, r0), y = f(1, i, r1), z = f(1, i + 1, r1); for (const [p, n] of [w, y, x, x, y, z]) { P.p.push(...p); P.n.push(...n); P.c.push(1, 1, 1); P.u.push(.75, .02); P.k.push(bk); } } }
}
function pineGeo(seed) {
  const R = T.rng(seed), P = { p: [], n: [], c: [], u: [], k: [] }, Ht = 7.7, tiers = 10, S = 9;
  wood(P, [[.24, .09, [0, -.3, 0], [0, 4, 0], 6]], 1);
  for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = 1.25 + (Ht - 1.95) * Math.pow(f, .94), r = 2.1 * Math.pow(1 - f, .85) + .20, dr = .78 + .55 * (1 - f), up = .30 + .25 * (1 - f), of = R() * 6.28, J = Array.from({ length: S }, () => [.86 + R() * .28, (R() - .5) * .22]);
    for (let i = 0; i < S; i++) { const a = of + i / S * 6.283, b = of + (i + 1) / S * 6.283, j0 = J[i], j1 = J[(i + 1) % S], u0 = .505 + .49 * (i % 3) / 3, u1 = .505 + .49 * (i % 3 + 1) / 3, r0 = r * .10, V = [[Math.cos(a) * r0, y + up, Math.sin(a) * r0], [Math.cos(b) * r0, y + up, Math.sin(b) * r0], [Math.cos(a) * r * j0[0], y - dr * .62 + j0[1], Math.sin(a) * r * j0[0]], [Math.cos(b) * r * j1[0], y - dr * .62 + j1[1], Math.sin(b) * r * j1[0]]], N = [a, b, a, b].map(q => [Math.cos(q) * .78, .62, Math.sin(q) * .78]), Uv = [[u0, .01], [u1, .01], [u0, .985], [u1, .985]], K = [.42 + .2 * f, .42 + .2 * f, 1.12, 1.12];
      for (const q of [0, 1, 2, 1, 3, 2]) { P.p.push(...V[q]); P.n.push(...N[q]); P.c.push(K[q], K[q], K[q]); P.u.push(...Uv[q]); P.k.push(0); } } }
  for (const [dx, dz] of [[.13, 0], [0, .13]]) { P.p.push(-dx, Ht - .7, -dz, dx, Ht - .7, dz, 0, Ht + .7, 0); P.n.push(0, .8, .5, 0, .8, .5, 0, .8, .5); P.c.push(.8, .8, .8, .8, .8, .8, 1.1, 1.1, 1.1); P.u.push(.75, .02, .75, .02, .75, .02); P.k.push(0, 0, 0); }
  return geo(P.p, P.n, P.c, P.u, P.k);
}
function crown(P, R, B, per, sz) { for (const b of B) for (let i = 0; i < Math.round(per * b[3] * b[3]); i++) { const u = 1 - 2 * (i + .5) / Math.round(per * b[3] * b[3]), a = i * 2.4 + R(), s = Math.sqrt(1 - u * u), d = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a)), r = b[3] * (.60 + R() * .26), o = new THREE.Vector3(b[0], b[1], b[2]).addScaledVector(d, r), z = sz * (.8 + R() * .45);
  const f = d.clone().add(new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.1)).normalize(), t = new THREE.Vector3(R() - .5, R() - .5, R() - .5).cross(f).normalize().multiplyScalar(z), w = new THREE.Vector3().crossVectors(f, t).normalize().multiplyScalar(z), n = [d.x, d.y * .75 + .4, d.z], k = .66 + .36 * (u * .5 + .5) + R() * .10, V = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const q of [0, 1, 2, 0, 2, 3]) { const [e, g] = V[q]; P.p.push(o.x + t.x * e + w.x * g, o.y + t.y * e + w.y * g, o.z + t.z * e + w.z * g); P.n.push(...n); P.c.push(k, k, k); P.u.push(.25 + e * .245, .5 + g * .49); P.k.push(0); } } }
function leafGeo(seed) {
  const R = T.rng(seed), P = { p: [], n: [], c: [], u: [], k: [] };
  wood(P, [[.19, .11, [0, -.3, 0], [.05, 2.5, 0], 7], [.10, .04, [.04, 2.2, 0], [.75, 3.5, .25], 5], [.10, .04, [.04, 2.0, 0], [-.7, 3.5, -.3], 5], [.09, .03, [.05, 2.4, 0], [.05, 4.4, .1], 5]], 2);
  crown(P, R, [[0, 4.2, 0, 1.4], [.98, 3.5, .3, 1.0], [-.9, 3.6, -.35, 1.05], [.1, 3.3, -.98, .9], [-.2, 3.2, .98, .9], [.25, 5.2, .1, .9]], 15, .56); return geo(P.p, P.n, P.c, P.u, P.k);
}
// Ege ağaçları: pembe çiçekli erguvan; kısa ve burgulu gövdeli, geniş taçlı zeytin
function erguvanGeo(seed) { const R = T.rng(seed + 20), P = { p: [], n: [], c: [], u: [], k: [] }, b = seed % 2 ? 1 : -1; wood(P, [[.17, .12, [0, -.3, 0], [.10 * b, 1.6, 0], 7], [.11, .05, [.08 * b, 1.4, 0], [.95 * b, 3.0, .35], 5], [.11, .05, [.08 * b, 1.5, 0], [-.85 * b, 3.1, -.4], 5], [.09, .03, [.1 * b, 1.6, 0], [.05, 4.0, .1], 5]], 2); crown(P, R, [[0, 4.0, 0, 1.35], [1.15 * b, 3.3, .4, 1.05], [-1.1 * b, 3.4, -.45, 1.10], [.15, 3.1, -1.1, .95], [-.2, 3.0, 1.1, .92], [.3 * b, 4.95, .1, .85]], 15, .56); return geo(P.p, P.n, P.c, P.u, P.k); }
function zeytinGeo(seed) { const R = T.rng(seed), P = { p: [], n: [], c: [], u: [], k: [] }, b = seed % 2 ? 1 : -1; wood(P, [[.34, .24, [0, -.3, 0], [.12 * b, .75, .05], 7], [.24, .20, [.12 * b, .7, .05], [-.05 * b, 1.35, -.05], 7], [.17, .07, [-.05 * b, 1.25, -.05], [.95 * b, 2.35, .3], 5], [.17, .06, [-.05 * b, 1.3, -.05], [-.95 * b, 2.4, -.25], 5], [.13, .05, [0, 1.3, 0], [.1, 2.6, -.8], 5]], 2); crown(P, R, [[.95 * b, 2.65, .35, 1.05], [-1.0 * b, 2.7, -.3, 1.05], [.05, 3.15, 0, 1.15], [.15, 2.65, -1.0, .85], [-.15, 2.6, .95, .85]], 17, .46); return geo(P.p, P.n, P.c, P.u, P.k); }
function bushGeo(seed) { const P = { p: [], n: [], c: [], u: [], k: [] }; crown(P, T.rng(seed), [[0, .35, 0, .62], [.5, .25, .2, .45], [-.45, .25, -.15, .5]], 26, .30); return geo(P.p, P.n, P.c, P.u, P.k); }
function lowPine() { const P = { p: [], n: [], c: [], u: [], k: [] }; for (const [y0, y1, r] of [[.8, 4.2, 2.0], [2.9, 6.2, 1.5], [5, 8.3, .95]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, m = (a + b) / 2; P.p.push(Math.cos(a) * r, y0, Math.sin(a) * r, 0, y1, 0, Math.cos(b) * r, y0, Math.sin(b) * r); for (let q = 0; q < 3; q++) { P.n.push(Math.cos(m) * .8, .6, Math.sin(m) * .8); P.u.push(.75, .02); P.k.push(0); } P.c.push(1.15, 1.15, 1.15, .9, .9, .9, 1.15, 1.15, 1.15); } return geo(P.p, P.n, P.c, P.u, P.k); }
function lowLeaf() { const P = { p: [], n: [], c: [], u: [], k: [] }; wood(P, [[.17, .10, [0, -.2, 0], [0, 3.2, 0], 4]], 2); for (const [x, y, z, r] of [[0, 4.3, 0, 1.45], [.7, 3.6, .3, 1.15], [-.65, 3.6, -.3, 1.15]]) { const g = new THREE.IcosahedronGeometry(r * 1.16, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { P.p.push(a.getX(i) + x, a.getY(i) * .9 + y, a.getZ(i) + z); P.n.push(a.getX(i) / r, a.getY(i) / r * .7 + .35, a.getZ(i) / r); const k = .82 + .2 * a.getY(i) / r; P.c.push(k, k, k); P.u.push(...[[.03, .06], [.47, .06], [.25, .97]][i % 3]); P.k.push(0); } } return geo(P.p, P.n, P.c, P.u, P.k); }
const FADE = `{vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec2 A=uCar.xz-cameraPosition.xz,B=o.xz-cameraPosition.xz;float L=max(length(A),.1),t=dot(B,A)/(L*L),ds=length(B-A*clamp(t,0.,1.));float sc=length(instanceMatrix[0].xyz);float W=fW*sc;
  float oc=(1.-smoothstep(W*.75,W*1.35,ds))*step(L,45.),nc=1.-smoothstep(W*1.1,W*1.9,length(B)),nr=1.-smoothstep(W*.95,W*1.7,length(o.xz-uCar.xz));vFd=1.-max(max(oc*.93,nc),nr*.62);
  if(uEk>0.){vec2 P=o.xz,a=uE[1]-uE[0],b=uE[2]-uE[1];float d1=length(P-uE[0]-a*clamp(dot(P-uE[0],a)/max(dot(a,a),.01),0.,1.)),d2=length(P-uE[1]-b*clamp(dot(P-uE[1],b)/max(dot(b,b),.01),0.,1.));vFd=mix(vFd,step(W+4.5,min(d1,d2))*step(W*.8+1.2,length(P-uCar.xz)),uEk);}}`;
export const uLod = { uNR: { value: 70 }, uLP: { value: new THREE.Vector2(1e6, 1e6) }, uAll: { value: 0 }, uEk: { value: 0 }, uE: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] } };
export const reflAll = v => uLod.uAll.value = v;
function foliage(tex, fW, sway, far) {
  return lambert({ vertexColors: true, side: THREE.DoubleSide, map: tex, alphaTest: .42 }, {
    key: 'fol' + fW + sway + !!far, oneNormal: true, uniforms: uLod, vHead: `uniform vec2 uLP,uE[3];uniform float uAll,uNR,uEk;attribute float bk;varying float vBk,vFd;uniform float uTime;uniform vec3 uCar;const float fW=${fW.toFixed(2)};`,
    pos: `vec3 transformed=position;vBk=bk;{vec4 o=instanceMatrix[3];float h=max(position.y-1.,0.)*${sway.toFixed(2)};transformed.x+=sin(uTime*1.1+o.x*.3+position.y*.5)*.020*h;transformed.z+=cos(uTime*.9+o.z*.3+position.x)*.016*h;}` + (far ? 'vFd=1.;{vec2 o=instanceMatrix[3].xz,g=abs(floor(o/64.)*64.+32.-uLP);if(uAll<.5&&max(g.x,g.y)-32.<uNR)transformed=vec3(0.);}' : FADE),
    fHead: 'varying float vBk,vFd;uniform vec3 uSunC;',
    color: 'if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>vFd)discard;if(vBk>1.5)diffuseColor.rgb=mix(vec3(.62,.52,.49),vec3(.20,.14,.14),step(.80,fract(vWP.y*2.7+sin(vWP.x*9.+vWP.z*7.)*.22)));else if(vBk>.5)diffuseColor.rgb=vec3(.115,.062,.058)*(.8+.4*fract(vWP.y*3.1));',
    out: 'if(vBk<.5)outgoingLight+=diffuseColor.rgb*uSunC*pow(max(dot(normalize(vD),uSun),0.),5.)*.75;',
  });
}

// ================= 2B uzak resimler (impostor) =================
// Gerçek modeller açılışta bir kez dokuya çizilir; uzakta her ağaç iki üçgenlik, kameraya dönen bir resimdir.
// Doku: R parlaklık, G gövde/taç yaprağı maskesi, B yan normal, A örtü
const AT = { t: { value: null }, d: [] }, ACX = 8, ACY = 2; // hücre: 0-1 çam, 2-3 yapraklı, 4 çalı, 5-7 peri bacası, 8-11 ot, 12-13 erguvan, 14-15 zeytin
function tuftGeo(seed, fl) { const R = T.rng(seed), P = { p: [], n: [], c: [], u: [], k: [] }, tri = (v, ks, b) => v.forEach((q, i) => { P.p.push(...q); P.n.push((q[0]) * .5, .8, .3); P.c.push(ks[i], ks[i], ks[i]); P.u.push(0, 0); P.k.push(b); });
  for (let i = 0; i < 64; i++) { const x = (R() * 1.3 + R() * .7 - 1) * 1.12, e = 1 - Math.abs(x) / 1.9, h = (.34 + R() * .72) * (.62 + .42 * e), w = .024 + R() * .022, l = (R() - .5) * .42 + x * .10, z = R(), m = .82 + .3 * R(); tri([[x - w, 0, z], [x + w, 0, z], [x + l * .3 + w * .7, h * .55, z]], [.62 * m, .62 * m, .95 * m], 0); tri([[x - w, 0, z], [x + l * .3 + w * .7, h * .55, z], [x + l * .3 - w * .7, h * .55, z]], [.62 * m, .95 * m, .95 * m], 0); tri([[x + l * .3 - w * .7, h * .55, z], [x + l * .3 + w * .7, h * .55, z], [x + l, h, z]], [.95 * m, .95 * m, 1.25 * m], 0); }
  for (let i = 0; i < fl; i++) { const x = (R() + R() - 1) * 1.0, y = .55 + R() * .5, r = .042 + R() * .03; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283, b = (j + 1) / 6 * 6.283; tri([[x, y, 2], [x + Math.cos(a) * r, y + Math.sin(a) * r, 2], [x + Math.cos(b) * r, y + Math.sin(b) * r, 2]], [1, 1.2, 1.2], 1); } }
  return geo(P.p, P.n, P.c, P.u, P.k); }
export function bakeImp(ren, stones) {
  if (AT.t.value) return; const cw = 256, ch = cw * 2, rt = new THREE.WebGLRenderTarget(cw * ACX, ch * ACY, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  rt.texture.anisotropy = LITE.on ? 2 : 4; const sc = new THREE.Scene(), tx = foliageTex(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 200);
  const mt = (m, st) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: tx }, um: { value: m }, st: { value: st } }, vertexShader: 'attribute vec3 color;attribute float bk;uniform float st;varying vec3 c,n;varying vec2 u;varying float b;varying vec3 P;void main(){c=color;n=normal;u=uv;b=st>.5?0.:bk;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform float um,st;varying vec3 c,n;varying vec2 u;varying float b;varying vec3 P;void main(){vec4 t=um>.5?texture2D(map,u):vec4(1.);if(t.a<.42)discard;float l=dot(c*t.rgb,vec3(.3333))*.7,g=0.;if(st>.5){float q=dot(c,vec3(.3333));g=step(q,.33);l=g>.5?q:q*.92;}else if(b>1.5&&um>.5){l=mix(.54,.16,step(.80,fract(P.y*2.7+sin(P.x*9.+P.z*7.)*.22)));g=1.;}else if(b>.5){g=1.;l=um>.5?.08:.7*c.r;}gl_FragColor=vec4(l,g,normalize(n).x*(gl_FrontFacing||um<.5&&st<.5?1.:-1.)*.5+.5,1.);}' });
  const L = [pineGeo(1), pineGeo(2), leafGeo(4), leafGeo(5), bushGeo(8), ...stones, tuftGeo(1, 0), tuftGeo(2, 0), tuftGeo(3, 20), tuftGeo(4, 11), erguvanGeo(1), erguvanGeo(2), zeytinGeo(3), zeytinGeo(4)], M = [mt(1, 0), mt(0, 1), mt(0, 0)], o0 = ren.getRenderTarget(), cc = new THREE.Color(), ca = ren.getClearAlpha(), ac = ren.autoClear; ren.getClearColor(cc); ren.setClearColor('#000', 0); ren.autoClear = false; ren.setRenderTarget(rt); ren.clear();
  L.forEach((g, i) => { if (!g.attributes.bk) g.setAttribute('bk', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); g.computeBoundingBox(); const B = g.boundingBox, w = Math.max(Math.abs(B.min.x), B.max.x) * 2 * 1.06, y0 = i > 7 && i < 9 + stones.length || i === 4 ? 0 : Math.max(B.min.y, -.15), h = (B.max.y - y0) * 1.03; AT.d[i] = [w, h, y0]; const m = new THREE.Mesh(g, M[i < 5 || i >= 9 + stones.length ? 0 : i < 5 + stones.length ? 1 : 2]); m.frustumCulled = false; sc.children = [m]; Object.assign(cam, { left: -w / 2, right: w / 2, top: y0 + h, bottom: y0 }); cam.position.z = 100; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const pd = cw * .04, X = (i % ACX) * cw, Y = (i / ACX | 0) * ch; rt.viewport.set(X + pd, Y + pd, cw - pd * 2, ch - pd * 2); rt.scissor.copy(rt.viewport); rt.scissorTest = true; ren.setRenderTarget(rt); ren.render(sc, cam); });
  rt.scissorTest = false; rt.viewport.set(0, 0, cw * ACX, ch * ACY); ren.setRenderTarget(o0); ren.autoClear = ac; ren.setClearColor(cc, ca); AT.t.value = rt.texture; AT.stone = 5; AT.tuft = 5 + stones.length; AT.ege = 9 + stones.length;
  for (const m of M) m.dispose();
}
const CELL = `vec2 aUv(float c,vec2 u){return (vec2(mod(c,${ACX}.),floor(c/${ACX}.))+vec2(.04,.02)+u*vec2(.92,.96))/vec2(${ACX}.,${ACY}.);}`;
const impMat = () => lambert({}, { key: 'imp', noSnow: true, uniforms: { ...uLod, uAt: AT.t }, vHead: `attribute vec4 ib;varying vec2 vUa;varying vec3 vR,vF;varying float vFl;uniform vec2 uLP;uniform float uAll,uNR,uTime;` + CELL,
  pos: `vec3 transformed;{vec3 o=instanceMatrix[3].xyz;vec2 f=normalize(cameraPosition.xz-o.xz+1e-4);vR=vec3(f.y,0.,-f.x);vF=vec3(f.x,0.,f.y);vFl=sign(ib.x);transformed=vR*position.x*abs(ib.x)+vec3(0.,position.y*ib.y,0.);transformed.x+=sin(uTime*.9+o.x*.3)*.012*ib.y*position.y*step(ib.z,4.5);vUa=aUv(ib.z,vec2(.5+position.x*vFl,position.y));vec2 g=abs(floor(o.xz/64.)*64.+32.-uLP);if(ib.w>.5&&uAll<.5&&max(g.x,g.y)-32.<uNR)transformed=vec3(0.);}`,
  fHead: 'uniform sampler2D uAt;uniform vec3 uSunC;varying vec2 vUa;varying vec3 vR,vF;varying float vFl;float iN,iB;',
  color: `{vec4 q=texture2D(uAt,vUa);if(q.a<mix(.5,.26,smoothstep(50.,260.,length(vD))))discard;vec3 p=q.rgb/q.a;iB=step(.5,p.g);iN=(p.b*2.-1.)*vFl;vec3 fc=diffuseColor.rgb*p.r/.7;fc=mix(fc,vec3(.86,.91,.97),uSnow*smoothstep(.60,.98,p.r/.7)*.8);diffuseColor.rgb=mix(fc,vec3(1.,.80,.72)*p.r,iB);}`,
  nrm: 'normal=normalize((viewMatrix*vec4(vR*iN+vec3(0.,.55,0.)+vF*sqrt(max(0.,1.-iN*iN))*.55,0.)).xyz);',
  out: 'if(iB<.5)outgoingLight+=diffuseColor.rgb*uSunC*pow(max(dot(normalize(vD),uSun),0.),5.)*.5;' });
// L: [x, y, z, hücre, genişlik, yükseklik, renk, yakında gizlen]
function* billboards(scene, L, FC = LITE.on ? 256 : 512) {
  const C = new Map(), m = impMat(), Q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), M4 = new THREE.Matrix4(); Q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); let n = 0;
  for (const t of L) { if (!(++n & 2047)) yield; const k = Math.floor(t[0] / FC) + ',' + Math.floor(t[2] / FC); if (!C.has(k)) C.set(k, []); C.get(k).push(t); }
  for (const A of C.values()) { yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', Q.attributes.position); g.setAttribute('normal', Q.attributes.normal); g.setAttribute('uv', Q.attributes.uv); g.setIndex(Q.index); const im = new Float32Array(A.length * 4), F = new THREE.InstancedMesh(g, m, A.length), bb = new THREE.Box3(), v = new THREE.Vector3(); A.forEach((t, i) => { im.set([t[4], t[5], t[3], t[7]], i * 4); F.setMatrixAt(i, M4.makeTranslation(t[0], t[1], t[2])); F.setColorAt(i, t[6]); bb.expandByPoint(v.set(t[0], t[1], t[2])); bb.expandByPoint(v.set(t[0], t[1] + t[5], t[2])); }); g.setAttribute('ib', new THREE.InstancedBufferAttribute(im, 4)); F.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); F.boundingSphere.radius += 4; F.renderOrder = 1.2; F.layers.enable(1); scene.add(F); }
}
// yoldan uzak yamaçlara fazladan orman: araç oraya gidemez, fizik yükü yok
function* deco() {
  const id = T.REG.id, R = T.rng(909), O = [], want = [7500, 8500, 2600, 6500][id] * (LITE.on ? .6 : 1), cut = [-.06, -.12, .02, -.02][id];
  for (let i = 0; i < 90000 && O.length < want; i++) { if (!(i & 255)) yield; const x = (R() - .5) * (T.SIZE - 8), z = (R() - .5) * (T.SIZE - 8); if (T.fbm(x * .011 + 70, z * .011, 3, 777) + (R() - .5) * .25 < cut) continue; const P = T.pathNear(x, z); if (P.d < 37 || T.inView(x, z) || T.sideD(x, z) < 6) continue; const y = T.gridH(x, z), w = T.waterAt(x, z), k = Math.round((z + T.HALF) / T.CELL) * T.V + Math.round((x + T.HALF) / T.CELL); if (w > -900 && y < w + 1 || T.SF[k] !== T.S_GRASS) continue; const leaf = T.noise(x * .02, z * .02, 111) + (R() - .5) * .7 > (T.REG.leafCut ?? .28); O.push({ x, z, y, s: leaf ? .8 + R() * .6 : .7 + R() * R() * 1.2, leaf, rot: R() * 6.28, c: R() }); }
  return O;
}
// ---- uzun otların ufka uzanan hali: ot öbeği ve çiçek resimleri ----
export function meadow(scene, tex) {
  const id = T.REG.id, TS = 48, RAD = LITE.on ? 125 : 215, n = LITE.on ? 460 : 1000, N0 = LITE.on ? 14 : 24, R = T.rng(8), HT = GHT[id], o = new Float32Array(n * 4); for (let i = 0; i < n; i++) o.set([R(), R(), (i + .5) / n, R()], i * 4); const ofs = new THREE.InstancedBufferAttribute(o, 4);
  const mk = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ofs', ofs); g.instanceCount = 0; return g; };
  const pal = [['#7e57cf', '#f4ecff', '#9b74e6', '#e8453a'], ['#ffffff', '#ffe066', '#c77be0', '#7fa4ff'], ['#e8412f', '#ffd98a', '#e8412f', '#fff1dc'], ['#dfe8f4', '#dfe8f4', '#dfe8f4', '#dfe8f4']][id].map(col);
  const u = { hT: { value: tex.hTex }, cT: { value: tex.cTex }, uC: { value: new THREE.Vector2() }, uQ: { value: 1 }, uAt: AT.t, uPl: { value: pal }, gT: { value: GTN[id] } };
  const m = lambert({}, { key: 'mdw' + id, noSnow: true, oneNormal: true, uniforms: u, vHead: `attribute vec4 ofs;uniform sampler2D hT,cT;uniform vec2 uC;uniform float uQ,uTime;uniform vec3 uCar;uniform vec4 gT;varying vec3 gC;varying vec2 vUa;varying float vPi;` + CELL + HAT,
    normal: `vec2 O=modelMatrix[3].xz,lo=ofs.xy;float th=fract(sin(dot(O,vec2(.1271,.3117)))*4375.5);if(th<.25)lo=lo.yx;else if(th<.5)lo=1.-lo;else if(th<.75)lo=vec2(1.-lo.x,lo.y);vec2 gw=O+lo*${TS}.;float gd=length(gw-uC),den=min(1.,pow(${N0}./max(gd,1.),1.12)),pr=clamp((den*uQ-ofs.z)/(.2*den*uQ),0.,1.)*smoothstep(${(N0 * .55).toFixed(1)},${(N0 * 1.15).toFixed(1)},gd)*(1.-smoothstep(${(RAD * .82).toFixed(1)},${RAD}.,gd));vec4 gh=hAt(gw);vec3 objectNormal=normalize(vec3(gh.y,1.,gh.z));`,
    pos: `float pt=sin(gw.x*.09)*sin(gw.y*.11)+.6*sin(gw.x*.031+2.)*sin(gw.y*.037);float gs=pr*step(fract(ofs.w*13.7),gh.w*1.08-.04)*(.78+.42*ofs.w)*(1.+.34*pt)*${HT};gs*=mix(.55,1.,smoothstep(.3,.95,gh.w));if(max(abs(gw.x),abs(gw.y))>${T.HALF - 1}.)gs=0.;
      vec2 f=normalize(cameraPosition.xz-gw+1e-4);float wd=(1.7+1.1*fract(ofs.w*7.3))*min(${LITE.on ? '1.5' : '2.3'},pow(den,-.40)),sg=step(.5,fract(ofs.w*31.))*2.-1.;float wv=sin(uTime*1.5+gw.x*.23+gw.y*.17)*.09+sin(uTime*.9+gw.x*.055)*.08;
      vec3 transformed=gs>.03?vec3(gw.x-O.x,gh.x-.05,gw.y-O.y)+vec3(f.y,0.,-f.x)*(position.x*wd+position.y*wv)+vec3(0.,position.y*gs*1.18,0.):vec3(0.,-900.,0.);
      float fl=sin(gw.x*.071+1.3)*sin(gw.y*.063+.4)+.5*sin(gw.x*.021+gw.y*.027),fr=fract(ofs.w*53.);float cl=${AT.tuft}.+(fl>${[.42, .36, .46, 9][id].toFixed(2)}&&fr<.72?2.+step(.36,fr):step(.5,fr));vPi=floor(fract(ofs.w*17.+fl*.4)*3.99);vUa=aUv(cl,vec2(.5+position.x*sg,position.y));
      gC=texture2D(cT,(gw+${T.HALF}.5)/${T.V}.).rgb;gC*=gC;gC=mix(gC,gT.rgb*(.8+.4*ofs.w),gT.a${T.REG.id === 3 ? '*(1.-smoothstep(-.06,.30,gC.b-gC.r))' : ''});`,
    fHead: 'uniform sampler2D uAt;uniform vec3 uTG,uPl[4];varying vec3 gC;varying vec2 vUa;varying float vPi;', color: `{vec4 q=texture2D(uAt,vUa);if(q.a<mix(.46,${LITE.on ? '.36' : '.24'},smoothstep(25.,170.,length(vD))))discard;vec3 p=q.rgb/q.a;float l=p.r/.7;diffuseColor.rgb=gC*uTG*mix(.86,l,.8)*mix(vec3(1.),vec3(1.06,1.03,.84),smoothstep(.7,1.2,l));int k=int(vPi+.5);${T.REG.id === 0 ? 'if(gC.g>gC.b*1.12)k=k==0?1:k==2?4:k;' : ''}if(p.g>.5)diffuseColor.rgb=k>3?vec3(.93,.62,.06):k<1?uPl[0]:k<2?uPl[1]:k<3?uPl[2]:uPl[3];}` });
  const G = new THREE.Group(), pool = [], F = new THREE.Frustum(), M4 = new THREE.Matrix4(), S = new THREE.Sphere(new THREE.Vector3(), 37); scene.add(G);
  const get = i => { if (!pool[i]) { const q = new THREE.Mesh(mk(), m); q.frustumCulled = false; q.receiveShadow = !LITE.on; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.renderOrder = .5; pool[i] = q; G.add(q); } return pool[i]; };
  G.quality = q => u.uQ.value = Math.min(1, q); G.free = () => { for (const q of pool) q.geometry.dispose(); };
  G.at = cam => { const cx = cam.position.x, cz = cam.position.z; u.uC.value.set(cx, cz); F.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let k = 0; const Q = u.uQ.value; for (let a = Math.floor((cx - RAD) / TS); a <= Math.floor((cx + RAD) / TS); a++) for (let b = Math.floor((cz - RAD) / TS); b <= Math.floor((cz + RAD) / TS); b++) { const x = a * TS, z = b * TS, d = Math.hypot(Math.max(x - cx, 0, cx - x - TS), Math.max(z - cz, 0, cz - z - TS)); if (d > RAD || Math.abs(x + TS / 2) > T.HALF + TS / 2 || Math.abs(z + TS / 2) > T.HALF + TS / 2) continue; S.center.set(x + TS / 2, T.gridH(Math.max(-511, Math.min(511, x + TS / 2)), Math.max(-511, Math.min(511, z + TS / 2))), z + TS / 2); if (!F.intersectsSphere(S)) continue; const q = get(k++); q.geometry.instanceCount = Math.ceil(n * Math.min(1, Math.min(1, Math.pow(N0 / Math.max(d, 1), 1.12)) * Q)); q.visible = true; q.matrix.makeTranslation(x, 0, z); q.matrixWorld.copy(q.matrix); } for (let i = k; i < pool.length; i++) pool[i].visible = false; };
  return G;
}
const GHT = [1.12, 1.24, 1.14, .84], GTN = [[1, 1, 1, 0], [1, 1, 1, 0], [.80, .56, .20, .24], [.64, .60, .52, .50]].map(a => new THREE.Vector4(...a));
const HAT = `vec4 hAt(vec2 w){vec2 g=clamp((w+${T.HALF}.)/${T.CELL.toFixed(1)},0.,${T.N}.-.001);ivec2 i=ivec2(g);vec2 f=fract(g);vec4 a=texelFetch(hT,i,0),b=texelFetch(hT,i+ivec2(1,0),0),c=texelFetch(hT,i+ivec2(0,1),0),d=texelFetch(hT,i+ivec2(1,1),0);return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`;
export function* trees(scene) {
  const tex = foliageTex(), mP = foliage(tex, 1.9, 1), mL = foliage(tex, 1.8, 1), eg = !T.REG.id, pines = [pineGeo(1), pineGeo(2)], leafs = [leafGeo(4), leafGeo(5)], EG = eg && { 12: [erguvanGeo(1), erguvanGeo(2)], 14: [zeytinGeo(3), zeytinGeo(4)] }, lp = lowPine(), ll = lowLeaf(), ALL = T.TREES.concat(yield* deco());
  const PC = (LK.PC || ['#4f8263', '#43725d', '#5d8d62', '#e2a93a', '#e9b850']).map(col), LC = (LK.LC || ['#f08e2c', '#e25c2c', '#f6ba42', '#cc4640', '#eea832']).map(col), G = new Map(), O = [], q = new THREE.Object3D(), c = col('#fff');
  ALL.forEach((t, i) => { const X = Math.floor(t.x / 64), Z = Math.floor(t.z / 64), ty = eg ? tur(t.x, t.z, t.leaf, t.c) : t.leaf ? 2 : 0, k = [ty, X, Z].join(); if (!G.has(k)) G.set(k, { ty, lf: ty !== 0, X, Z, L: [] }); G.get(k).L.push(t); });
  const renk = (t, lf, ty) => eg ? AGC[ty][(t.c * 97 | 0) % 5] : agR(t.x, t.z, lf, t.c), put = (M, i, t, lf, ty) => { q.position.set(t.x, t.y - .1, t.z); q.rotation.set((t.c - .5) * .08, t.rot, (t.c * 7 % 1 - .5) * .08); q.scale.set(t.s, t.s * (ty === 13 ? 1.5 : lf ? 1 : .94 + t.c * .3), t.s); q.updateMatrix(); M.setMatrixAt(i, q.matrix); M.setColorAt(i, c.copy(renk(t, lf, ty)).multiplyScalar(.9 + .25 * ((t.c * 13) % 1))); };
  const BB = [], shM = LITE.on ? new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) : null; let gi = 0; for (const { ty, lf, X, Z, L } of G.values()) { yield; const v = gi++ % 2, A = new THREE.InstancedMesh(ty > 11 ? EG[ty === 14 ? 14 : 12][v] : lf ? leafs[v] : pines[v], lf ? mL : mP, L.length); L.forEach((t, i) => put(A, i, t, lf, ty)); A.computeBoundingSphere(); A.receiveShadow = true; scene.add(A); let S = null; if (LITE.on) { S = new THREE.InstancedMesh(lf ? ll : lp, shM, L.length); L.forEach((t, i) => put(S, i, t, lf, ty)); S.computeBoundingSphere(); scene.add(S); } O.push({ A, S, X: X * 64 + 32, Z: Z * 64 + 32 }); for (const t of L) { const cl = (ty === 14 ? AT.ege + 2 : ty > 11 ? AT.ege : ty) + v, D = AT.d[cl], k = t.s, b = .9 + .25 * ((t.c * 13) % 1); BB.push([t.x, t.y - .1 + D[2] * k, t.z, cl, D[0] * k * (t.c > .5 ? 1 : -1), D[1] * k * (ty === 13 ? 1.5 : lf ? 1 : .94 + t.c * .3), renk(t, lf, ty).clone().multiplyScalar(b), 1]); } }
  // uzaktakilerin hepsi iki üçgenlik resim; yakındaki karolar gölgelendiricide gizlenir
  yield* billboards(scene, BB);
  return cam => { uLod.uLP.value.set(cam.x, cam.z); for (const o of O) { const d = Math.max(Math.abs(o.X - cam.x), Math.abs(o.Z - cam.z)) - 32; o.A.visible = d < 70 * NR.k; if (o.S) o.S.visible = o.S.castShadow = d < 8; else o.A.castShadow = o.A.visible && golgede(o.X, o.Z, 33, o.A.boundingSphere.center.y + o.A.boundingSphere.radius * .5 + 6); } };
}
export function* bushes(scene) {
  const R = T.rng(61), G = new Map(), g = bushGeo(8), q = new THREE.Object3D(), C2 = (LK.BC || ['#c86c34', '#a39d48', '#dc9a3c', '#b8543c', '#7f9250']).map(col), m = foliage(foliageTex(), .8, 0), O = [], BB = []; let n = 0;
  for (let i = 0; i < 40000 && n < (LITE.on ? 2600 : 4600) * (T.REG.bushK ?? 1); i++) { if (!(i & 255)) yield; const x = (R() - .5) * (T.SIZE - 14), z = (R() - .5) * (T.SIZE - 14); if (T.fbm(x * .02, z * .02, 2, 501) < .05) continue; const P = T.pathNear(x, z); if (P.d < 4.4 || T.sideD(x, z) < 3) continue; const wl = T.waterAt(x, z), y = T.gridH(x, z); if (wl > -900 && y < wl + .3) continue; const X = Math.floor(x / 64), Z = Math.floor(z / 64), k = X + ',' + Z; if (!G.has(k)) G.set(k, { X, Z, L: [] }); G.get(k).L.push([x, y, z]); n++; }
  for (const { X, Z, L } of G.values()) { yield; const M = new THREE.InstancedMesh(g, m, L.length); L.forEach((p, i) => { q.position.set(p[0], p[1] - .05, p[2]); q.rotation.y = R() * 6; const s = .8 + R() * 1.0, w = 1 + R() * .4, cc = (([a, b]) => BUT[T.REG.id][R() < b ? 2 : R() < a ? 1 : 0][(R() * 3) | 0])(evre(p[0], p[2])), D = AT.d[4]; q.scale.set(s * w, s, s); q.updateMatrix(); M.setMatrixAt(i, q.matrix); M.setColorAt(i, cc); BB.push([p[0], p[1] - .05, p[2], 4, D[0] * s * w * (i & 1 ? 1 : -1), D[1] * s, cc, 1]); }); M.receiveShadow = true; scene.add(M); O.push({ M, X: X * 64 + 32, Z: Z * 64 + 32 }); }
  yield* billboards(scene, BB);
  return c => { for (const o of O) { const d = Math.max(Math.abs(o.X - c.x), Math.abs(o.Z - c.z)) - 32; o.M.visible = d < 70 * NR.k; o.M.castShadow = o.M.visible && golgede(o.X, o.Z, 33, GO.y + 3); } };
}
// ---- kır çiçekleri: çayırda öbek öbek ----
export function* flowers(scene, tex) {
  const pal = [['#7e57cf', '#9b74e6', '#f4ecff', '#e8453a', '#7e57cf'], ['#ffffff', '#ffe066', '#c77be0', '#ff8fc0', '#7fa4ff'], ['#e8412f', '#e8412f', '#ffd98a', '#fff1dc'], null][T.REG.id]; if (!pal) return () => { };
  const R = T.rng(77), P = { p: [], n: [], c: [], u: [], k: [] }, tri = (v, k) => { for (const q of v) { P.p.push(...q); P.n.push(0, 1, 0); P.c.push(1, 1, 1); P.u.push(0, 0); P.k.push(k); } };
  for (let f = 0; f < 6; f++) { const a = R() * 6.283, r = .1 + R() * .5, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .98 + R() * .42, w = .014; tri([[x - w, 0, z], [x + w, 0, z], [x, h, z]], 1); const o = R() * 6, s = .085 + R() * .04; for (let i = 0; i < 5; i++) { const b = o + i * 1.2566, d = .42; tri([[x, h, z], [x + Math.cos(b - d) * s, h + .022, z + Math.sin(b - d) * s], [x + Math.cos(b + d) * s, h + .022, z + Math.sin(b + d) * s]], 0); } tri([[x - .017, h + .018, z - .014], [x + .017, h + .018, z - .014], [x, h + .018, z + .02]], 2); }
  const FK = LITE.on ? 64 : 32, g = geo(P.p, P.n, P.c, P.u, P.k), D = tex.hTex.image.data, G = new Map(), q = new THREE.Object3D(), O = [], cl = pal.map(col); let n = 0;
  const m = lambert({ side: THREE.DoubleSide }, { key: 'flw', noSnow: true, oneNormal: true, vHead: 'attribute float bk;varying float vBk;uniform float uTime;uniform vec3 uCar;', pos: 'vec3 transformed=position;vBk=bk;{vec4 o=instanceMatrix[3];float y=position.y;transformed.x+=sin(uTime*1.6+o.x*.6+o.z*.4)*.05*y*y;transformed.y*=mix(.2,1.,smoothstep(1.,1.9,length(o.xz-uCar.xz)));}', fHead: 'varying float vBk;', color: 'if(vBk>1.5)diffuseColor.rgb=vec3(.85,.52,.08);else if(vBk>.5)diffuseColor.rgb=vec3(.14,.24,.05);' });
  for (let i = 0; i < 160000 && n < (LITE.on ? 5000 : 14000); i++) { if (!(i & 1023)) yield; const x = (R() - .5) * (T.SIZE - 14), z = (R() - .5) * (T.SIZE - 14), f = T.noise(x * .045, z * .045, 511); if (f < .08) continue; const gi = Math.round((z + T.HALF) / T.CELL) * T.V + Math.round((x + T.HALF) / T.CELL); if (D[gi * 4 + 3] < .75) continue; const d = T.pathNear(x, z).d; if (d < 2.6 || d > 45) continue; const X = Math.floor(x / FK), Z = Math.floor(z / FK), k = X + ',' + Z; if (!G.has(k)) G.set(k, { X, Z, L: [] }); G.get(k).L.push([x, T.gridH(x, z), z, T.noise(x * .02, z * .02, 512)]); n++; }
  for (const { X, Z, L } of G.values()) { yield; const M = new THREE.InstancedMesh(g, m, L.length); L.forEach((t, i) => { q.position.set(t[0], t[1], t[2]); q.rotation.y = R() * 6; q.scale.setScalar((.85 + R() * .5) * [1, 1, .6][T.REG.id]); q.updateMatrix(); M.setMatrixAt(i, q.matrix); M.setColorAt(i, !T.REG.id && R() > evre(t[0], t[2])[1] ? CIC[(R() * 5) | 0] : cl[Math.floor((t[3] * .5 + .5 + R() * .35) * cl.length * .99) % cl.length]); }); M.receiveShadow = true; M.computeBoundingSphere(); scene.add(M); O.push({ M, X: (X + .5) * FK, Z: (Z + .5) * FK }); }
  return c => { for (const o of O) o.M.visible = Math.max(Math.abs(o.X - c.x), Math.abs(o.Z - c.z)) - FK / 2 < 42 * NR.k; };
}
// ---- kayalar: fizikle aynı fonksiyondan ----
export function* rocks(scene) {
  const RK = LITE.on ? 64 : 128, G = new Map(), c = col('#fff');
  let ry = 0; for (const r of T.ROCKS) { if (r.log || r.deck) continue; if (!(++ry & 15)) yield;
    ton(r.x, r.z); const nr = r.rx > 2 ? 7 : 5, na = r.rx > 2 ? 18 : 12, p = [], id = [], cc = [];
    const at = (t, a) => { // rim'e kadar
      const th = a, rim = 1 + .13 * Math.sin(th * 2 + r.p1) + .09 * Math.sin(th * 3 + r.p2) + .05 * Math.sin(th * 5 + r.p3), q = t * rim, lx = Math.cos(th) * q * r.rx, lz = Math.sin(th) * q * r.rz;
      const y = t >= .9999 ? -.35 * r.h : T.rockTop(r, lx, lz); p.push(r.x + lx * r.c - lz * r.s, r.y + y, r.z + lx * r.s + lz * r.c);
      const k = .86 + .2 * T.noise(p.at(-3) * 1.1, p.at(-1) * 1.1 + y, 400); c.copy(C.rk).multiplyScalar(k * (.72 + .3 * Math.max(0, y / r.h))); cc.push(c.r, c.g, c.b);
    };
    at(0, 0);
    for (let i = 1; i <= nr; i++) for (let j = 0; j < na; j++) at(i === nr ? 1 : 1 - Math.pow(1 - i / nr, 1.7), j / na * 6.28318);
    for (let j = 0; j < na; j++) { const k = (j + 1) % na; id.push(0, 1 + k, 1 + j); for (let i = 0; i < nr - 1; i++) { const a = 1 + i * na + j, b = 1 + i * na + k, d = a + na, e = b + na; id.push(a, b, d, b, e, d); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(id); g.computeVertexNormals();
    const k = Math.floor(r.x / RK) + ',' + Math.floor(r.z / RK); if (!G.has(k)) G.set(k, []); G.get(k).push(g);
  }
  const lg = []; yield; for (const r of T.ROCKS) if (r.log) { if (lg.length % 4 === 3) yield; const g = new THREE.CylinderGeometry(r.rz, r.rz * 1.03, r.rx * 2, 12, 5).toNonIndexed(), p = g.attributes.position, k = new Float32Array(p.count * 3), nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const end = Math.abs(nn.getY(i)) > .5; c.set(end ? '#d8ac78' : '#7a5442').multiplyScalar(end ? 1 : .8 + .4 * T.noise(Math.atan2(p.getZ(i), p.getX(i)) * 4, p.getY(i) * .7, r.x | 0)); k.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.deleteAttribute('uv'); g.rotateZ(Math.PI / 2).rotateY(-r.rot).translate(r.x, r.y, r.z); lg.push(g); }
  const m = lambert({ vertexColors: true }); if (lg.length) { const x = new THREE.Mesh(mergeGeometries(lg), m); x.castShadow = x.receiveShadow = true; scene.add(x); }
  const O = []; for (const [k, L] of G) { yield; const x = new THREE.Mesh(mergeGeometries(L), m), [i, j] = k.split(',').map(Number); x.receiveShadow = true; scene.add(x); O.push({ x, X: i * RK + RK / 2, Z: j * RK + RK / 2 }); }
  return c => { for (const o of O) { const d = Math.max(Math.abs(o.X - c.x), Math.abs(o.Z - c.z)) - RK / 2; o.x.visible = d < (LITE.on ? 95 : 250); if (LITE.on) o.x.castShadow = d < 4; else { if (o.u === undefined) { o.x.geometry.computeBoundingBox(); o.u = o.x.geometry.boundingBox.max.y; } o.x.castShadow = o.x.visible && golgede(o.X, o.Z, RK / 2, Math.min(o.u, GO.y + 14)); } } };
}
// ---- ot: kamera çevresinde sarmalanan demetler ----
export function grass(scene, tex, hi) {
  // karolara bölünmüş çayır: yalnız kameranın gördüğü karolar çizilir, uzaklaştıkça seyrelip genişler
  const R = T.rng(3), TS = 11, RAD = hi ? 72 : 46, n = hi ? 1750 : 620, id = T.REG.id, HT = GHT[id], attr = [0, 1].map(far => { const p = [], ix = []; for (let b = 0; b < 5; b++) { const a = R() * 6.283, r = .04 + R() * .27, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .026 + R() * .020, t = R() * 6.283, cx = Math.cos(t) * w, cz = Math.sin(t) * w, h = .66 + R() * .5, la = R() * 6.283, ll = .12 + R() * .26, lx = Math.cos(la) * ll, lz = Math.sin(la) * ll, o = p.length / 3; if (far) { p.push(x - cx * 1.25, 0, z - cz * 1.25, x + cx * 1.25, 0, z + cz * 1.25, x + lx, h, z + lz); ix.push(o, o + 1, o + 2); } else { p.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + lx * .3 - cx * .72, h * .55, z + lz * .3 - cz * .72, x + lx * .3 + cx * .72, h * .55, z + lz * .3 + cz * .72, x + lx, h, z + lz); ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); } } return [new THREE.Float32BufferAttribute(p, 3), new THREE.BufferAttribute(new Uint16Array(ix), 1), new THREE.BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)]; });
  const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = R(); o[i * 4 + 1] = R(); o[i * 4 + 2] = (i + .5) / n; o[i * 4 + 3] = R(); } const ofs = new THREE.InstancedBufferAttribute(o, 4);
  const mkG = f => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', attr[f][0]); g.setAttribute('normal', attr[f][2]); g.setIndex(attr[f][1]); g.setAttribute('ofs', ofs); g.instanceCount = 0; return g; };
  const tr = new THREE.DataTexture(new Uint8Array(256 * 256), 256, 256, THREE.RedFormat); tr.minFilter = tr.magFilter = THREE.LinearFilter; tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.needsUpdate = true;
  const u = { tT: { value: tr }, hT: { value: tex.hTex }, cT: { value: tex.cTex }, uC: { value: new THREE.Vector2() }, uQ: { value: 1 }, gT: { value: new THREE.Vector4(...[[1, 1, 1, 0], [1, 1, 1, 0], [.80, .56, .20, .24], [.64, .60, .52, .50]][id]) } };
  const m = lambert({ side: THREE.DoubleSide }, {
    key: 'grass' + id + hi, noSnow: true, oneNormal: true, uniforms: u,
    vHead: `attribute vec4 ofs;uniform sampler2D hT,cT,tT;uniform vec2 uC;uniform float uQ,uTime;uniform vec3 uCar;uniform vec4 gT;varying vec3 gC;varying vec2 gH;
      vec4 hAt(vec2 w){vec2 g=clamp((w+${T.HALF}.)/${T.CELL.toFixed(1)},0.,${T.N}.-.001);ivec2 i=ivec2(g);vec2 f=fract(g);
      vec4 a=texelFetch(hT,i,0),b=texelFetch(hT,i+ivec2(1,0),0),c=texelFetch(hT,i+ivec2(0,1),0),d=texelFetch(hT,i+ivec2(1,1),0);
      return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`,
    normal: `vec2 O=modelMatrix[3].xz,lo=ofs.xy;float th=fract(sin(dot(O,vec2(.1271,.3117)))*4375.5);if(th<.25)lo=lo.yx;else if(th<.5)lo=1.-lo;else if(th<.75)lo=vec2(1.-lo.x,lo.y);
      vec2 gw=O+lo*${TS}.;float gd=length(gw-uC),den=min(1.,pow(${(hi ? 15 : 11)}./max(gd,1.),1.2)),pr=clamp((den*uQ-ofs.z)/(.18*den*uQ),0.,1.)*(1.-smoothstep(${(RAD * .8).toFixed(1)},${RAD}.,gd));vec4 gh=hAt(gw);vec3 objectNormal=normalize(vec3(gh.y,1.,gh.z));`,
    pos: `float pt=sin(gw.x*.09)*sin(gw.y*.11)+.6*sin(gw.x*.031+2.)*sin(gw.y*.037);float gs=pr*step(fract(ofs.w*13.7),gh.w*1.08-.04)*(.55+.55*ofs.w)*(1.+.34*pt)*${HT};
      gs*=mix(.55,1.,smoothstep(.3,.95,gh.w))*smoothstep(.5,2.4,gd);
      vec2 cd=gw-uCar.xz;float press=smoothstep(1.55,.7,length(cd));gs*=1.-.74*press;float tk=texture2D(tT,gw/128.).r;gs*=1.-.70*tk;
      if(max(abs(gw.x),abs(gw.y))>${T.HALF - 1}.)gs=0.;
      float ca=cos(ofs.w*40.),sa=sin(ofs.w*40.),wk=min(3.2,pow(den*uQ,-.46));vec3 q=position;q.xz=mat2(ca,sa,-sa,ca)*q.xz*wk;
      float gu=sin(uTime*.9+gw.x*.055+gw.y*.04)*.5+.5,wv=sin(uTime*1.7+gw.x*.23+gw.y*.17)*(.5+gu)+.5*sin(uTime*3.1+gw.x*.7);q.xz+=vec2(.085,.055)*(wv+gu*1.3)*q.y*q.y;q.xz+=normalize(cd+.001)*press*q.y*.5;
      vec3 transformed=gs>.02?vec3(gw.x-O.x,gh.x-.04,gw.y-O.y)+q*vec3(1.,gs,1.):vec3(0.,-900.,0.);
      gC=texture2D(cT,(gw+${T.HALF}.5)/${T.V}.).rgb;gC*=gC;gC=mix(gC,gT.rgb*(.8+.4*ofs.w),gT.a${T.REG.id === 3 ? '*(1.-smoothstep(-.06,.30,gC.b-gC.r))' : ''});gH=vec2(position.y,smoothstep(10.,60.,gd))+vec2(0.);gC*=1.+.13*gu*position.y;`,
    fHead: 'uniform vec3 uTG;varying vec3 gC;varying vec2 gH;', color: 'diffuseColor.rgb=gC*uTG*mix(mix(.60,.86,gH.y),1.24,gH.x)*mix(vec3(1.),vec3(1.06,1.03,.84),gH.x);',
  });
  const G = new THREE.Group(), pool = [], F = new THREE.Frustum(), M4 = new THREE.Matrix4(), S = new THREE.Sphere(new THREE.Vector3(), 9.6); scene.add(G);
  const get = i => { if (!pool[i]) { const q = new THREE.Mesh(mkG(0), m); q.g = [q.geometry, mkG(1)]; q.frustumCulled = false; q.receiveShadow = true; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.renderOrder = -1; pool[i] = q; G.add(q); } return pool[i]; };
  let td = 0, lx = null, lz = null; const TD = tr.image.data, wr = i => ((i % 256) + 256) % 256;
  G.press = (x, z) => { const i = Math.round(x * 2), j = Math.round(z * 2); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = wr(j + a) * 256 + wr(i + b), v = a || b ? 110 : 255; if (TD[k] < v) { TD[k] = v; td = 1; } } };
  G.roll = (x, z) => { const i = Math.round(x * 2), j = Math.round(z * 2); if (lx === null || Math.abs(i - lx) > 120 || Math.abs(j - lz) > 120) { TD.fill(0); td = 1; } else { for (let q = lx; q !== i; q += Math.sign(i - lx)) { const c = wr(q + Math.sign(i - lx) * 122); for (let r = 0; r < 256; r++) TD[r * 256 + c] = 0; td = 1; } for (let q = lz; q !== j; q += Math.sign(j - lz)) { const c = wr(q + Math.sign(j - lz) * 122); TD.fill(0, c * 256, c * 256 + 256); td = 1; } } lx = i; lz = j; if (td) { tr.needsUpdate = true; td = 0; } };
  G.quality = q => u.uQ.value = q; G.free = () => { for (const q of pool) q.g.forEach(g => g.dispose()); tr.dispose(); };
  G.at = cam => { const cx = cam.position.x, cz = cam.position.z; u.uC.value.set(cx, cz); cam.updateMatrixWorld(); F.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, M4.copy(cam.matrixWorld).invert())); let k = 0; const Q = u.uQ.value, a0 = Math.floor((cx - RAD) / TS), a1 = Math.floor((cx + RAD) / TS), b0 = Math.floor((cz - RAD) / TS), b1 = Math.floor((cz + RAD) / TS);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const x = a * TS, z = b * TS, mx = Math.max(x - cx, 0, cx - x - TS), mz = Math.max(z - cz, 0, cz - z - TS), d = Math.hypot(mx, mz); if (d > RAD || Math.abs(x + 5) > T.HALF + 4 || Math.abs(z + 5) > T.HALF + 4) continue; S.center.set(x + TS / 2, T.gridH(x + TS / 2, z + TS / 2) + .4, z + TS / 2); if (!F.intersectsSphere(S)) continue;
      const c = Math.ceil(n * Math.min(1, Math.min(1, Math.pow((hi ? 15 : 11) / Math.max(d, 1), 1.2)) * Q)), q = get(k++), g = q.g[d > 19 ? 1 : 0]; g.instanceCount = c; q.geometry = g; q.visible = true; q.matrix.makeTranslation(x, 0, z); q.matrixWorld.copy(q.matrix); }
    for (let i = k; i < pool.length; i++) pool[i].visible = false; G.n = k; };
  return G;
}
// ---- su: her gövde kendi seviyesinde ----
export function* water(scene, hi) {
  const n = T.V * T.V, d = new Uint16Array(n * 2), H = THREE.DataUtils.toHalfFloat, one = H(1); for (let i = 0; i < n; i++) { if (!(i & 65535)) yield; const w = T.WL[i]; d[i * 2] = H(w > -900 ? Math.max(-8, Math.min(8, w - T.H[i])) : -4); d[i * 2 + 1] = w > -900 ? one : 0; }
  const ht = new THREE.DataTexture(d, T.V, T.V, THREE.RGFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
  const sh = {
    name: 'CorSu', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, hT: { value: null }, uRef: { value: 0 } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vU;varying vec3 vD,w;void main(){vU=textureMatrix*vec4(position,1.);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vD=w-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: SKYF + FOG.replace(/uniform[^;]+uSun[^;]+;/, '').replace('uniform float uVeil;', '') + `uniform sampler2D tDiffuse,hT;uniform float uRef;uniform vec3 uCar;uniform vec4 uRp[12];varying vec4 vU;varying vec3 vD,w;
      void main(){vec2 hm=texture2D(hT,(w.xz+${T.HALF}.5)/${T.V}.).rg;if(hm.g<.98)discard;float dp=hm.r;if(dp<-.05)discard;
       vec2 q=w.xz;float t=uTime;vec2 n=vec2(vn(q*.9+vec2(t*.5,t*.2))-vn(q*.9+vec2(4.+t*.5,t*.2)),vn(q*1.1-vec2(t*.3,t*.6))-vn(q*1.1+vec2(-t*.3,4.-t*.6)))*.5+vec2(vn(q*3.1+t)-.5,vn(q*3.3-t)-.5)*.35;
       float dist=length(vD);n*=mix(1.,.35,smoothstep(20.,140.,dist));float rf=0.;
       if(dist<70.)for(int i=0;i<12;i++){vec4 r=uRp[i];if(r.z>3.2)continue;vec2 e=q-r.xy;float l=length(e),R=.25+r.z*(1.25+r.w*.35),b=(l-R)/(.16+r.z*.13);float g=exp(-b*b)*r.w*(1.-r.z/3.2);n+=e/max(l,.01)*(-2.*b)*g*.9;rf+=exp(-pow((l-R+.05)/(.09+r.z*.10),2.))*r.w*pow(1.-r.z/3.2,1.6);}
       vec3 V=vD/dist,N=normalize(vec3(n.x*.16,1.,n.y*.16));float fr=.06+.94*pow(1.-clamp(-V.y,0.,1.),3.4);
       vec3 r=reflect(V,N);r.y=abs(r.y);vec3 sky=corSky(r,0.);vec3 ref=sky;if(uRef>.5){vec2 u=vU.xy/vU.w+n*.024;ref=mix(texture2D(tDiffuse,u).rgb,sky,.10);}
       vec3 sh=mix(vec3(.16,.50,.52),uCool,.12),de=vec3(.03,.17,.26);float day=mix(1.,.28,uNight);vec3 wc=mix(sh,de,smoothstep(.1,2.,dp))*day*(.55+.45*clamp(uSun.y*2.2,0.,1.));
       float ca=pow(1.-abs(vn(q*1.9+n*.6+t*.35)-vn(q*2.1-t*.3)),14.)*smoothstep(1.1,.15,dp);wc+=uSunC*ca*.10*day;
       vec3 c=mix(wc,ref,clamp(fr+.10,0.,.92));
       float gl=pow(max(dot(reflect(V,normalize(vec3(n.x*.5,1.,n.y*.5))),uSun),0.),420.);c+=uSunC*gl*1.7;
       float nz=vn(q*4.2+t*.4)*.6+vn(q*9.-t*.6)*.4;
       float e=dp+(vn(q*1.6+t*.25)-.5)*.16;float fo=smoothstep(.13,.05,e)+.65*smoothstep(.05,.0,abs(e-.26-.05*sin(t*.9+q.x*.3)))*smoothstep(.4,.6,vn(q*2.2-t*.2));
       fo+=smoothstep(.42,.62,nz*.75+min(rf,1.1)*.55)*min(rf*1.7,1.);
       c=mix(c,(uSunC*.35+uHor*.65)*mix(1.,.5,uNight)*(.82+.3*nz),clamp(fo,0.,1.)*.86);
       float al=smoothstep(-.02,.10,dp)*mix(.62,.97,smoothstep(.1,1.4,dp));gl_FragColor=vec4(corFog(c,vD),max(al,clamp(fo,0.,.9)*step(0.,dp)));
       #include <colorspace_fragment>
      }`,
  };
  const set = m => { Object.assign(m.uniforms, U); m.uniforms.hT.value = ht; m.transparent = true; m.depthWrite = false; }, g = new THREE.PlaneGeometry(1, 1), ms = [];
  const base = new THREE.ShaderMaterial({ ...sh, uniforms: { ...sh.uniforms, textureMatrix: { value: new THREE.Matrix4() } } }); set(base);
  const place = (m, b) => { m.rotation.x = -Math.PI / 2; m.scale.set(b.w, b.h, 1); m.position.set(b.x, b.level, b.z); m.renderOrder = 2; };
  for (const b of T.LV.bodies) { const m = new THREE.Mesh(g, base); place(m, b); scene.add(m); ms.push(m); }
  let R = null; if (hi) { R = new Reflector(g, { shader: sh, textureWidth: 720, textureHeight: 405, clipBias: .02, multisample: 0 }); set(R.material); R.material.uniforms.uRef.value = 1; R.camera?.layers.set(1); scene.add(R); }
  return { R, ms, tex: ht, pick(p) { if (!R) return; let k = -1, d = 1e9; T.LV.bodies.forEach((b, i) => { const q = Math.max(Math.abs(p.x - b.x) - b.w * .25, Math.abs(p.z - b.z) - b.h * .25, 0) + Math.abs(p.y - b.level) * .3; if (q < d) { d = q; k = i; } }); const on = !this.off && k >= 0 && d < 95; ms.forEach((m, i) => m.visible = i !== k || !on); R.visible = on; if (R.visible) place(R, T.LV.bodies[k]); } };
}
