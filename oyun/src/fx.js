// COR - parçacıklar: su perdesi, damla, sis, toz, çamur, yaprak, cam
import * as THREE from 'three';
import { U } from './world.js';
export const K_DROP = 0, K_SHEET = 1, K_MIST = 2, K_LEAF = 3, K_SHARD = 4;
export function particles(scene, N) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, ap = A('p', 3), av = A('v', 3), ac = A('c', 4), ak = A('k', 4); // k: boy, ömür, tür, tohum
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U },
    vertexShader: `attribute vec3 p,v;attribute vec4 c,k;varying vec2 q;varying vec4 C,Kk;varying float L;
     void main(){q=position.xy;C=c;Kk=k;vec4 P=viewMatrix*vec4(p,1.);vec3 w=(viewMatrix*vec4(v,0.)).xyz;float s=k.x;vec2 d=vec2(0.,1.);float st=1.;
      if(k.z<1.5){float l=length(w.xy);if(l>.05)d=w.xy/l;st=k.z<.5?1.+min(l*.42,4.5):1.15+min(l*.10,.7);if(k.z<.5)s*=.62;}
      else if(k.z<2.5){float a=k.w*6.28;d=vec2(cos(a),sin(a));}
      else{float a=k.w*40.+k.y*9.;d=vec2(cos(a),sin(a));st=k.z<3.5?.55+.45*sin(k.y*22.+k.w*9.):.35+.65*abs(sin(k.y*30.+k.w*9.));}
      P.xy+=(d*q.y*st+vec2(d.y,-d.x)*q.x)*s*step(.0001,k.y);L=-P.z;gl_Position=projectionMatrix*P;}`,
    fragmentShader: `varying vec2 q;varying vec4 C,Kk;varying float L;uniform float uNight;uniform vec3 uSunC;
     float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){float r=length(q),a=0.;vec3 c=C.rgb;
      if(Kk.z<.5){float w=1.-smoothstep(-.9,1.,q.y)*.0;a=smoothstep(1.,.55,length(vec2(q.x*(1.25-.45*q.y),q.y)));c*=1.+.35*smoothstep(.5,.0,length(q-vec2(-.25,.35)));}
      else if(Kk.z<1.5){vec2 u=q*2.1+Kk.w*37.;float f=n(u)*.6+n(u*2.6)*.4;float e=mix(.92,.30,Kk.y);a=smoothstep(e-.10,e+.10,f+(1.-r)*.72-.12)*smoothstep(1.,.86,r);float f2=smoothstep(e+.12,e+.42,f+(1.-r)*.72-.12);c*=mix(.80,1.12,f2);a*=mix(.62,.95,f2);}
      else if(Kk.z<2.5){vec2 u=q*1.5+Kk.w*37.;a=smoothstep(1.,.1,r)*(.45+.75*n(u+Kk.y));}
      else{if(Kk.z<3.5)a=step(abs(q.x)+abs(q.y)*.6,.62);else a=step(abs(q.x)+q.y*.5,.5);}
      a*=C.a;if(a<.012)discard;gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
     }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  const D = Array.from({ length: N }, () => ({ l: 0 })); let i = 0;
  const S = { mesh,
    emit(kind, x, y, z, vx, vy, vz, c, a, s, grow, life, gv, drag = 0) { const q = D[i]; q.l = q.L = life; q.a = a; q.s = s; q.g = grow; q.gv = gv; q.dr = drag; q.vx = vx; q.vy = vy; q.vz = vz; q.k = kind; ap.array.set([x, y, z], i * 3); av.array.set([vx, vy, vz], i * 3); ac.array.set([c.r, c.g, c.b, a], i * 4); ak.array.set([s, 1, kind, Math.random()], i * 4); i = (i + 1) % N; },
    update(dt, floor) { for (let j = 0; j < N; j++) { const q = D[j]; if (q.l <= 0) continue; q.l -= dt; const o = j * 3; q.vy -= q.gv * dt; const e = Math.max(0, 1 - q.dr * dt); q.vx *= e; q.vz *= e; if (q.dr) q.vy *= e; ap.array[o] += q.vx * dt; ap.array[o + 1] += q.vy * dt; ap.array[o + 2] += q.vz * dt; av.array[o] = q.vx; av.array[o + 1] = q.vy; av.array[o + 2] = q.vz; if (q.k === K_SHARD && q.vy < 0) { const h = floor(ap.array[o], ap.array[o + 2]) + .02; if (ap.array[o + 1] < h) { ap.array[o + 1] = h; q.vy *= -.3; q.vx *= .5; q.vz *= .5; } } const f = Math.max(0, q.l / q.L); ak.array[j * 4] = q.s + q.g * (1 - f); ak.array[j * 4 + 1] = q.l > 0 ? Math.max(f, .0002) : 0; ac.array[j * 4 + 3] = q.a * (q.k === K_MIST ? Math.min(1, (1 - f) * 7) * f : Math.min(1, f * 3)); } ap.needsUpdate = av.needsUpdate = ac.needsUpdate = ak.needsUpdate = true; },
    clear() { for (let j = 0; j < N; j++) { D[j].l = 0; ak.array[j * 4 + 1] = 0; } } };
  return S;
}
// ---- son işlem: ortam gölgesi, güneş huzmesi, parlama, renk ----
export function post(ren) {
  const HF = THREE.HalfFloatType, rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mk = () => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), B = [0, 1, 2, 3].map(mk);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); tri.frustumCulled = false; const sc = new THREE.Scene(); sc.add(tri);
  const KK = { value: new THREE.Vector3(1, 1, 1) }, KS = 'uniform vec3 kk;vec2 K(vec2 q){return min(q*kk.x,kk.yz);}'; // kk: kullanılan bölüm ve kenarı
  const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false });
  const dn = M(KS + `uniform float il;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;vec2 q=u+o*px;vec3 s=texture2D(t,il>.5?K(q):q).rgb;if(th>0.){float m=max(s.r,max(s.g,s.b))+min(s.r,min(s.g,s.b));if(!(m>=0.&&m<200.))s=vec3(0.);s=clamp(s,0.,6.);float l=max(s.r,max(s.g,s.b));s*=max(0.,l-th)/max(l,.001);}c+=s;}gl_FragColor=vec4(c*.25,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 }, il: { value: 0 }, kk: KK });
  const up = M(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=texture2D(t,u+o*px).rgb*2.;}c/=12.;gl_FragColor=vec4(texture2D(b,u).rgb+c*.85,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
  const DEP = KS + `uniform sampler2D d;uniform float nr,fr,tf,as;float lin(vec2 q){float z=texture2D(d,K(q)).r*2.-1.;return 2.*nr*fr/(fr+nr-z*(fr-nr));}vec3 vp(vec2 q){float z=lin(q);return vec3((q*2.-1.)*vec2(as*tf,tf)*z,-z);}float ign(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}`;
  const cu = { d: { value: rt.depthTexture }, nr: { value: 1 }, fr: { value: 1 }, tf: { value: 1 }, as: { value: 1 }, px: { value: new THREE.Vector2() }, kk: KK }, ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, format: THREE.RGFormat });
  const SPU = { value: new THREE.Vector2() }, SVU = { value: 0 }, AOU = { value: 1 }; const aoM = M(DEP + `uniform vec2 px,sp;uniform float sv,useAo;void main(){float s=0.;if(sv>0.){vec2 dl=(sp-u)/13.;vec2 q=u+dl*ign(gl_FragCoord.xy+3.);float w=1.;for(int i=0;i<12;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)s+=step(.99995,texture2D(d,K(q)).r)*w;w*=.92;q+=dl;}s/=12.;}
     if(useAo<.5){gl_FragColor=vec4(1.,s,0.,1.);return;}vec2 u0=(floor(u/px+.25)+.5)*px;float z=lin(u0);if(z>70.){gl_FragColor=vec4(1.,s,0.,1.);return;}
     vec3 P=vp(u0),r=vp(u0+vec2(px.x,0.))-P,l=P-vp(u0-vec2(px.x,0.)),t2=vp(u0+vec2(0.,px.y))-P,b=P-vp(u0-vec2(0.,px.y));vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t2.z)<abs(b.z)?t2:b));float a=ign(gl_FragCoord.xy)*6.283,o=0.,R=.8;
     for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,g=a+float(i)*2.4;vec2 q=u0+vec2(cos(g),sin(g))*sqrt(k)*R/(z*tf*2.)*vec2(1./as,1.);vec3 v=vp(q)-P;float L=length(v);o+=max(0.,dot(v/max(L,.001),N)-.12)*smoothstep(R*1.6,R*.3,L);}
     gl_FragColor=vec4(1.-clamp(o/8.*2.1,0.,.62)*smoothstep(70.,30.,z),s,0.,1.);}`, { ...cu, sp: SPU, sv: SVU, useAo: AOU });
  const fin = M(DEP + `uniform sampler2D t,bl,ao;uniform vec2 px,sp;uniform vec3 uSunC,uCool;uniform float sv,uNight,useAo,kes;
   void main(){vec3 c=texture2D(t,K(u)).rgb;if(kes>0.){vec3 a=texture2D(t,K(u+vec2(px.x,0.))).rgb,b=texture2D(t,K(u-vec2(px.x,0.))).rgb,e=texture2D(t,K(u+vec2(0.,px.y))).rgb,f=texture2D(t,K(u-vec2(0.,px.y))).rgb,lo=min(c,min(min(a,b),min(e,f))),hh=max(c,max(max(a,b),max(e,f)));c=clamp(c+(c*4.-a-b-e-f)*kes,lo,hh);}{float m=max(c.r,max(c.g,c.b))+min(c.r,min(c.g,c.b));if(!(m>=0.&&m<200.)){c=texture2D(t,K(u+vec2(.0016,.0028))).rgb;float n=c.r+c.g+c.b;if(!(n>=0.&&n<400.))c=vec3(.4);}}
    if(useAo+sv>0.){vec2 o=vec2(0.);for(int i=0;i<4;i++)o+=texture2D(ao,K(u+(vec2(i&1,i>>1)*2.-1.)*px*2.)).rg;o*=.25;c*=mix(uCool*.55,vec3(1.),o.r);if(sv>0.)c+=uSunC*o.g*smoothstep(1.15,.0,length((u-sp)*vec2(as,1.)))*sv*.42;}
    c+=texture2D(bl,u).rgb*.30;float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.10);c=c*(1.+c*.10)/(1.+c*.20);c*=1.27;vec2 v=(u-.5)*vec2(1.,.9);c*=1.-dot(v,v)*.5;c+=(ign(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(max(c,0.),1.);
    #include <colorspace_fragment>
   }`, { ...cu, t: { value: rt.texture }, bl: { value: B[0].texture }, ao: { value: ao.texture }, sp: SPU, sv: SVU, useAo: AOU, kes: { value: 0 }, uSunC: U.uSunC, uCool: U.uCool, uNight: U.uNight });
  const opt = { ao: 1, sh: 1 }, dv = { w: 4, h: 4, k: 1 };
  // iç çözünürlük değişince bellek yeniden ayrılmaz (takılma yapıyordu); aynı resmin küçük bir bölümüne çizilir
  const bolum = () => { const w = Math.max(2, Math.round(dv.w * dv.k * .5) * 2), h = Math.max(2, Math.round(dv.h * dv.k * .5) * 2), t = dv.k >= .999; fin.uniforms.kes.value = Math.min(.16, Math.max(0, (.99 - dv.k) * 4)); if (t) { rt.viewport.set(0, 0, dv.w, dv.h); ao.viewport.set(0, 0, dv.w >> 1, dv.h >> 1); KK.value.set(1, 1, 1); fin.uniforms.px.value.set(1 / dv.w, 1 / dv.h); } else { rt.viewport.set(0, 0, w, h); ao.viewport.set(0, 0, w >> 1, h >> 1); KK.value.set(w / dv.w, (w - 1) / dv.w, (h - 1) / dv.h); fin.uniforms.px.value.set(1 / w, 1 / h); } };
  const run = (m, to) => { tri.material = m; ren.setRenderTarget(to); ren.render(sc, cam); }, sv = new THREE.Vector3(), fw = new THREE.Vector3();
  return { opt, rt, samples(n) { if (rt.samples !== n) { rt.samples = n; rt.dispose(); } }, get olcek() { return dv.k; }, olcekle(k) { dv.k = k; bolum(); }, size(w, h) { w = Math.max(4, w); h = Math.max(4, h); dv.w = w; dv.h = h; rt.setSize(w, h); ao.setSize(w >> 1, h >> 1); bolum(); B.forEach((b, i) => b.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); },
    render(scene, c) {
      ren.setRenderTarget(rt); ren.render(scene, c);
      let s = rt; B.forEach((b, i) => { dn.uniforms.t.value = s.texture; dn.uniforms.px.value.set(.5 / s.width * 2, .5 / s.height * 2); dn.uniforms.th.value = i ? 0 : .82; dn.uniforms.il.value = i ? 0 : 1; run(dn, b); s = b; });
      for (let i = B.length - 2; i >= 0; i--) { up.uniforms.t.value = B[i + 1].texture; up.uniforms.b.value = B[i].texture; up.uniforms.px.value.set(1 / B[i + 1].width, 1 / B[i + 1].height); const T = up2(i); run(up, T); B2[i] = B[i]; B[i] = T; }
      const f = fin.uniforms; f.bl.value = B[0].texture; f.nr.value = c.near; f.fr.value = c.far; f.tf.value = Math.tan(c.fov * Math.PI / 360); f.as.value = c.aspect; sv.copy(U.uSun.value).multiplyScalar(500).add(c.position).project(c); c.getWorldDirection(fw); const k = fw.dot(U.uSun.value); f.sp.value.set(sv.x * .5 + .5, sv.y * .5 + .5); f.useAo.value = opt.ao; f.sv.value = opt.sh && k > .1 ? Math.min(1, (k - .1) * 1.6) * (1 - U.uNight.value * .8) : 0;
      if (opt.ao || f.sv.value > 0) run(aoM, ao); run(fin, null);
    } };
  function up2(i) { let t = B2[i]; if (!t) t = B2[i] = mk(); if (t.width !== B[i].width || t.height !== B[i].height) t.setSize(B[i].width, B[i].height); return t; }
}
const B2 = [];

export function rain(scene) {
  const N = 1500, g = new THREE.BufferGeometry(), a = new Float32Array(N * 8); for (let i = 0; i < N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); a.set([x, y, z, 0, x, y, z, 1], i * 8); } g.setAttribute('q', new THREE.BufferAttribute(a, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uCool: U.uCool, k: { value: 0 }, inn: { value: 0 }, fall: { value: new THREE.Vector4(15, 1.5, .55, .42) }, tc: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'attribute vec4 q;uniform float uTime,k,inn;uniform vec4 fall;varying float a;void main(){vec3 B=vec3(26.,15.,26.);vec3 o=q.xyz*B;o.y-=uTime*fall.x*(1.+q.x*.3)+sin(uTime*2.+q.z*40.)*.2*step(fall.x,8.);o.x+=uTime*fall.y*(1.+q.z*.4);vec3 c=cameraPosition;vec3 p=mod(o-c,B)-B*.5+c;p-=normalize(vec3(fall.y,-fall.x,0.))*fall.z*q.w;a=k*step(q.z*.98,k)*mix(.12,fall.w,q.w)*(inn>.5?smoothstep(2.,2.8,length(p-c)):1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;uniform vec3 uCool,tc;void main(){if(a<.004)discard;gl_FragColor=vec4((uCool*.5+.5)*tc,a);\n#include <colorspace_fragment>\n}' });
  const L = new THREE.LineSegments(g, m); L.frustumCulled = false; L.renderOrder = 7; L.visible = false; scene.add(L); return { kind(id) { m.uniforms.fall.value.set(...[[15, 1.5, .55, .42], [15, 1.5, .55, .42], [.7, 13, .45, .5], [3.4, 11, .13, .95]][id]); m.uniforms.tc.value.set(id === 2 ? '#f0c890' : '#ffffff'); }, inside(v) { m.uniforms.inn.value = v ? 1 : 0; }, set(v) { m.uniforms.k.value = v; L.visible = v > .02; } };
}
