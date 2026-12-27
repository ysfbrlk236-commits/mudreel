// MUDREEL - yakınlık sohbeti. Doğrudan bağlantıda gerçek ses hattı (WebRTC), yoksa oda durumunun içinde Opus paketleri. Uzaklaştıkça kısılır.
const FR = 60000, b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const KISA = 20, UZUN = 120, kis = d => Math.max(0, Math.min(1, 1 - (d - KISA) / (UZUN - KISA))) ** 1.5;
export function konus(H) {
  let on = false, st = null, cx = null, sp = null, enc = null, rd = null, L = [], bek = [], seq = 0, son = 0, hold = 0, ts = 0, msg = 0; const S = {
    get on() { return on; }, get iz() { return on ? st?.getAudioTracks()[0] || null : null; }, get sesli() { return on && performance.now() < hold; }, var: () => !!(navigator.mediaDevices?.getUserMedia && window.AudioContext && (window.AudioEncoder || window.OVM)),
    async ac() { // yalnız tıklamayla çağrılır
      if (on) { S.kapat(); return 'kapali'; } if (!S.var()) return 'yok';
      try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); const c = { codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 22000, opus: { frameDuration: FR, application: 'voip' } };
        if (window.AudioEncoder && (await AudioEncoder.isConfigSupported(c)).supported) { enc = new AudioEncoder({ output: k => { const u = new Uint8Array(k.byteLength); k.copyTo(u); bek.push([++seq, b64(u)]); if (bek.length > 4) bek.shift(); const n = performance.now(); if (n > hold) return; L.push(...bek.splice(0)); while (L.length > 6) L.shift(); son = n; }, error: () => { enc = null; } }); enc.configure(c); await dinle(); }
        st.getTracks()[0].onended = () => S.kapat(); on = true; H.degisti(); return 'acik';
      } catch (e) { S.kapat(); return e?.name === 'NotFoundError' ? 'mikyok' : 'izin'; } },
    kapat() { const d = on; on = false; st?.getTracks().forEach(t => t.stop()); try { enc?.close(); } catch { } try { rd?.cancel(); } catch { } sp && (sp.onaudioprocess = null); cx?.close().catch(() => { }); st = enc = cx = sp = rd = null; L = []; bek = []; if (d) H.degisti(); },
    yaz(t) { t = String(t).trim().slice(0, 70); if (t) S.m = [++msg, t, performance.now()]; }, m: null,
    // hat: herkesle gerçek ses hattı varsa paket gönderilmez
    paket(hat) { const now = performance.now(); if (S.m && now - S.m[2] > 7000) S.m = null; return { m: !hat && L.length && now - son < 500 ? L : null, i: S.m ? [S.m[0], S.m[1]] : null, k: on ? 1 : null }; },
    // karşı taraf: o arkadaş nesnesi, d gelen durum, u uzaklık (null: başka bölge)
    al(o, d, u, C, now) {
      const g = H.heryer() ? 1 : u === null ? 0 : kis(u); let t = o.kn ||= { n: 0, at: 0, i: 0, w: 0 }; o.mik = !!d.k; o.konusuyor = now - t.at < 350 && g > .02; if (t.g) t.g.gain.setTargetAtTime(H.sustu() ? 0 : g * 1.05 * H.duzey(), C.currentTime, .08);
      if (Array.isArray(d.i) && typeof d.i[1] === 'string' && d.i[0] !== t.i) { t.i = d.i[0]; if (g > 0 && t.w) { o.soz = d.i[1].replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 70); o.sozT = now; } } t.w = 1; if (!C) return;
      const cik = () => { if (t.g) return t.g; const n = t.g = C.createGain(), q = t.q = C.createDynamicsCompressor(); q.threshold.value = -30; q.ratio.value = 4; q.attack.value = .005; q.release.value = .2; n.gain.value = 0; q.connect(n).connect(C.destination); return n; };
      if (o.ses && t.st !== o.ses) { t.src?.disconnect(); cik(); t.st = o.ses; t.el = new Audio(); t.el.muted = true; t.el.srcObject = o.ses; t.el.play().catch(() => { }); t.src = C.createMediaStreamSource(o.ses); t.an = C.createAnalyser(); t.an.fftSize = 1024; t.bf = new Float32Array(1024); t.src.connect(t.q); t.src.connect(t.an); }
      if (o.ses && d.k) { t.an.getFloatTimeDomainData(t.bf); let r = 0; for (const x of t.bf) r += x * x; if (Math.sqrt(r / 1024) > .008) t.at = now; }
      if (o.hat || !window.AudioDecoder || !Array.isArray(d.m)) return; for (const q of d.m.slice(-6)) { if (!Array.isArray(q) || !(Number.isInteger(q[0]) && q[0] > t.n || q[0] < t.n - 1000) || typeof q[1] !== 'string' || q[1].length > 900) continue; if (g <= 0) { t.n = q[0]; continue; }
        if (!t.d || t.d.state === 'closed') { cik(); t.d = new AudioDecoder({ output: a => { const n = a.numberOfFrames, f = new Float32Array(n); a.copyTo(f, { planeIndex: 0, format: 'f32-planar' }); const b = C.createBuffer(1, n, a.sampleRate); a.close(); b.copyToChannel(f, 0); const s = C.createBufferSource(); s.buffer = b; s.connect(t.q); if (!(t.t > C.currentTime + .01) || t.t > C.currentTime + .9) t.t = C.currentTime + .18; s.start(t.t); t.t += b.duration; }, error: () => { t.d = null; } }); try { t.d.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1 }); } catch { t.d = null; return; } }
        t.n = q[0]; t.at = now; try { t.d.decode(new EncodedAudioChunk({ type: 'key', timestamp: q[0] * FR, data: un(q[1]) })); } catch { t.d = null; } } },
    birak(o) { const t = o.kn; if (!t) return; try { t.d?.close(); } catch { } t.src?.disconnect(); if (t.el) t.el.srcObject = null; t.q?.disconnect(); t.g?.disconnect(); },
  };
  const olc = f => { let r = 0; for (const x of f) r += x * x; if (Math.sqrt(r / f.length) > .006) hold = performance.now() + 550; };
  // ses kareleri kuyruktan okunur: oyun takılsa da konuşmadan parça eksilmez
  async function dinle() {
    if (window.MediaStreamTrackProcessor) { const r = new MediaStreamTrackProcessor({ track: st.getAudioTracks()[0].clone() }).readable.getReader(), a = await r.read(); if (a.value) { const ok = a.value.sampleRate === 48000; a.value.close(); if (ok) { rd = r; (async () => { for (;;) { const { value: v, done } = await r.read(); if (done || !v) return; if (!enc || enc.state !== 'configured') { v.close(); if (!on && !st) return; continue; } const n = v.numberOfFrames, f = new Float32Array(n); v.copyTo(f, { planeIndex: 0, format: 'f32-planar' }); v.close(); olc(f); if (!H.acik()) continue; const q = new AudioData({ format: 'f32', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 1, timestamp: ts, data: f }); ts += n / 48000 * 1e6; enc.encode(q); q.close(); } })().catch(() => { }); return; } } r.cancel().catch(() => { }); }
    cx = new AudioContext({ sampleRate: 48000 }); const q = cx.createMediaStreamSource(st), z = cx.createGain(); z.gain.value = 0; sp = cx.createScriptProcessor(4096, 1, 1); q.connect(sp).connect(z).connect(cx.destination); sp.onaudioprocess = e => { const d = e.inputBuffer.getChannelData(0); olc(d); if (!H.acik() || enc?.state !== 'configured') return; const a = new AudioData({ format: 'f32', sampleRate: 48000, numberOfFrames: d.length, numberOfChannels: 1, timestamp: ts, data: new Float32Array(d) }); ts += d.length / 48000 * 1e6; enc.encode(a); a.close(); };
  }
  return S;
}
