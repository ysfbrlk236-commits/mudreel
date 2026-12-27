// MUDREEL - ses: serbest lisanslı gerçek kayıtlar (ses.mp3, kaynaklar SESLER.txt). Üç aracın motoru ayrı.
import T from './sesler.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rn = Math.random;
// [kayıt, kaydın devri, açılış başı/sonu, kapanış başı/sonu, seviye]
const MOT = [
  [['kI', 1290, 0, 1, 1350, 2150, 1.15], ['kH', 2610, 1350, 2150, 1e5, 2e5, .85]],
  [['b1', 1080, 0, 1, 1250, 1850, .9], ['b2', 1965, 1250, 1850, 2350, 3100, 1.2], ['b3', 3510, 2350, 3100, 1e5, 2e5, 1.1]],
  [['tI', 800, 0, 1, 1500, 2300, 1.25], ['kH', 3300, 1500, 2300, 1e5, 2e5, .75], ['tT', 2300, 0, 1, 1e5, 2e5, .5]],
], TON = [[420, 2600], [700, 4200], [330, 1900]];
export function sound(get, SET) {
  let c, B = null, out, oyun, cev, dis, mg, md, eb, ef, L = {}, kind = -1, E = [], rm = 800, mis = 1, cT = 0, cv = 0, sonT = 0, em = 1, mk = 0, uz = []; const S = { mute: false, menu: true, ic: false, hava: {}, uzak: [],
    get ctx() { return c; }, get out() { return out; },
    start() { if (c) { if (c.state === 'suspended') c.resume(); return; } try { c = new (window.AudioContext || webkitAudioContext)(); } catch { return; }
      const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; const cm = c.createDynamicsCompressor(); cm.threshold.value = -14; cm.ratio.value = 5; cm.attack.value = .004; cm.release.value = .18; cm.connect(c.destination); out = G(0, cm); S.anons = G(1, c.destination);
      dis = c.createBiquadFilter(); dis.type = 'lowpass'; dis.frequency.value = 18000; dis.connect(out); oyun = G(1, dis); cev = G(1, dis); ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 900; ef.Q.value = .4; eb = G(0, oyun); ef.connect(eb); mg = c.createGain(); md = c.createGain(); mg.gain.value = 0; mg.connect(md).connect(c.destination);
      if (window.__test) return; const al = f => fetch(f).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b));
      al('ses2.mp3').then(b => { B = b; for (const k of ['suY', 'ruzgar', 'kus', 'dere', 'bocek', 'yagmur', 'vinc']) L[k] = dongu(k, k === 'suY' || k === 'vinc' ? oyun : cev); kur(); }).catch(() => { });
      al('muzik.mp3').then(b => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = b.duration > 115 ? .5 : 0; s.loopEnd = b.duration > 115 ? .5 + 160 * 60 / 84 : b.duration; s.connect(mg); s.start(0, b.duration > 115 ? 1.04 : 0); S.level(); }).catch(() => { }); },
    level() { if (!c || !mg) return; mg.gain.setTargetAtTime(S.mute || !S.menu ? 0 : (SET.muz / 100) ** 1.6 * .55, c.currentTime, S.menu ? .5 : .9); },
    dur(v) { S.mola = v; if (c && out) { out.gain.cancelScheduledValues(c.currentTime); if (v) out.gain.setTargetAtTime(0, c.currentTime, .05); } }, uyu(v) { if (c && !window.__test) (v ? c.suspend() : c.resume()).catch(() => { }); },
    duck(L) { if (!c) return; const t = c.currentTime; em = .4; setTimeout(() => em = 1, L * 900); md.gain.cancelScheduledValues(t); },
    cal(k, v = 1, r = 1, to = oyun, at = 0) { if (!B || !T[k]) return null; const s = c.createBufferSource(), g = c.createGain(); s.buffer = B; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(to); s.start(c.currentTime + at, T[k][0], T[k][1]); return g; },
    update(dt = .016) {
      if (!c || !B) { if (c) out.gain.value = 0; return; } const car = get(), t = c.currentTime, set = (p, v, k = .06) => p.setTargetAtTime(v, t, k); if (car.kind !== kind) kur();
      set(out.gain, S.mute || S.menu || S.mola ? 0 : (SET.ses / 70) ** 1.5 * .95 * (S.film ? .22 : S.medya ? .5 : 1) * (S.konusan ? .4 : 1), S.konusan ? .12 : .35); set(cev.gain, SET.cev / 100, .1); set(dis.frequency, S.ic && kind !== 1 ? 2600 : 18000, .1);
      // motor: devire göre katmanlar arasında geçer, gaza göre açılır; hasarlı motor tekler
      rm += (car.rpm * (1 + .012 * Math.sin(t * 9.1) * (car.rpm < 1100 ? 1 : .3)) - rm) * Math.min(1, dt * 16); if ((cT -= dt) < 0) { cT = .05 + rn() * .16; mis = car.eng < .8 && rn() < (.85 - car.eng) * 1.3 ? .25 + rn() * .3 : 1; }
      for (const [o, q] of E) { set(o.s.playbackRate, rm / q[1], .03); set(o.g.gain, sm(q[2], q[3], rm) * (1 - sm(q[4], q[5], rm)) * q[6], .05); } const [f0, f1] = TON[kind]; set(ef.frequency, f0 + car.gas * f1 * .75 + rm * .28, .07); set(eb.gain, (.20 + car.gas * .22 + rm / 4600 * .10) * mis * em * (S.kontak === false ? 0 : 1) * SET.mot / 100, mis < 1 ? .015 : .06);
      // zemin sesi yok; yalnız suda ses çıkar
      const sp = Math.hypot(...car.v), wet = cl((car.wet || 0) / 4); set(L.suY.g.gain, wet > .05 ? cl(.12 + sp * .16) * .8 : 0, .15); set(L.suY.s.playbackRate, .85 + cl(sp * .05, 0, .4), .2);
      set(L.vinc.g.gain, car.winch && (car.winch.T || 0) > 20 ? .55 : car.winch ? .22 : 0, .08);
      // çevre
      const H = S.hava, g = H.gece || 0, rg = H.rg | 0; set(L.ruzgar.g.gain, [.06, .055, .09, .11][rg] + (H.firtina || 0) * .26 + cl(sp * .008, 0, .10), .5); set(L.ruzgar.s.playbackRate, .9 + (H.firtina || 0) * .25, .8); set(L.kus.g.gain, [.11, .13, .035, 0][rg] * (1 - g) * (1 - (H.yagmur || 0) * .8) * (1 - (H.firtina || 0)), 1); set(L.bocek.g.gain, [.07, .06, .05, 0][rg] * g * (1 - (H.yagmur || 0)), 1); set(L.yagmur.g.gain, (H.yagmur || 0) * .24, .5); set(L.dere.g.gain, cl(H.dere || 0) * .2, .5);
      // arkadaşların motorları
      S.uzak.forEach((o, i) => { let u = uz[i]; if (!u || u.kind !== o.kind) { u?.o.s.stop(); const q = MOT[o.kind][o.kind === 1 ? 1 : o.kind === 2 ? 0 : 1]; uz[i] = u = { kind: o.kind, q, o: dongu(q[0], oyun) }; } const r = cl(900 + (o.sp % 3.2) / 3.2 * 1500 + (o.sp > .5 ? 500 : 0), 800, 3000); set(u.o.s.playbackRate, r / u.q[1], .12); set(u.o.g.gain, .34 * cl(1 - o.d / 85) ** 2, .12); }); for (let i = S.uzak.length; i < uz.length; i++) set(uz[i].o.g.gain, 0);
    },
    crash(v) { if (!B || c.currentTime - sonT < .09) return; sonT = c.currentTime; const k = cl(v / 8), r = () => .85 + rn() * .3; S.cal(v < 2.2 ? 'tas' : rn() < .5 ? 'carp0' : 'carp1', .22 + k * .75, r() * (1 - k * .2)); if (v > 2) S.cal('sac' + (rn() * 3 | 0), k * .7, r() * .85, oyun, .01); if (v > 4) S.cal('metal' + (rn() * 3 | 0), k * .6, r() * .7, oyun, .03); if (v > 6) S.cal('parca1', .4, r(), oyun, .18); },
    // keçi çanı: dövme demirin kendi titreşimleri, sönümü ayrı ayrı
    can(v = .3) { if (!c || S.mute || !oyun || window.__test) return; const t = c.currentTime + .01, g = c.createGain(), f0 = 735 * (.985 + rn() * .03); g.gain.value = v * .30; g.connect(oyun); for (const [r, a, d] of [[1, .9, .42], [1.52, .55, .30], [2.21, .7, .24], [2.87, .34, .16], [3.96, .30, .11], [5.6, .16, .06]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f0 * r; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(a, t + .002); q.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(q); q.connect(g); o.start(t); o.stop(t + d + .02); } setTimeout(() => g.disconnect(), 700); },
    kop() { S.cal('parca' + (rn() * 3 | 0), .75, .85 + rn() * .3, oyun, .06); }, kaya() { S.cal('kaya', .9, .5 + rn() * .2); S.cal('tas', .7, .6); }, shift() { S.cal('vites' + (rn() * 3 | 0), .42, .95 + rn() * .12); }, glass() { S.cal('cam' + (rn() * 3 | 0), .55, .9 + rn() * .25); },
    wave(v) { if (cv > c?.currentTime) return; cv = (c?.currentTime || 0) + .5; S.cal('sicra' + (rn() * 4 | 0), cl(.25 + v * .09), .75 + rn() * .3); }, mars() { S.cal('mars', .5); }, korna() { S.cal('korna', .4, 1.0); S.cal('korna', .4, 1.0, oyun, .42); },
    tik(v = .3, r = 1) { S.cal('agac', v, r); }, adim(rg) { S.cal(rg === 2 ? 'tas' : 'agac', .10, .55 + rn() * .25); }, ding() { S.tik(.16, .7); },
    // manzara: sakin, tiz olmayan yumuşak akor
    epic() { const g = S.cal('man' + (mk++ & 1), .62, 1, out); void g; },
  };
  function dongu(k, to) { const s = c.createBufferSource(), g = c.createGain(), [a, d] = T[k]; s.buffer = B; s.loop = true; s.loopStart = a; s.loopEnd = a + d; g.gain.value = 0; s.connect(g).connect(to); s.start(0, a + rn() * d * .9); return { s, g }; }
  function kur() { for (const [o] of E) { o.g.gain.setTargetAtTime(0, c.currentTime, .05); o.s.stop(c.currentTime + .4); } kind = get().kind; E = MOT[kind].map(q => [dongu(q[0], ef), q]); if (!S.menu && S.kontak !== false) S.mars(); }
  return S;
}
