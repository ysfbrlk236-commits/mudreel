// araç ekranındaki sayfada çalışır: oynuyor mu, şifreli mi, ses düzeyi
const { ipcRenderer: R } = require('electron'); let k = 1; const M = new Set(), D = new Set(), hep = () => document.querySelectorAll('video,audio'); let son = null, el = new WeakMap();
const bildir = () => { const v = [...M].some(m => m.isConnected && !m.paused && !m.ended); if (v !== son) { son = v; R.send('medya', { t: 'oynuyor', v }); } };
// oyuncunun sitede seçtiği düzey korunur, oyun yalnız kısar
const uygula = m => { const q = el.get(m) || { u: m.volume, y: -1 }; if (Math.abs(m.volume - q.y) > .01) q.u = m.volume; q.y = Math.min(1, q.u * k); el.set(m, q); if (Math.abs(m.volume - q.y) > .005) m.volume = q.y; };
for (const t of ['play', 'playing', 'pause', 'ended', 'emptied']) document.addEventListener(t, e => { if (e.target instanceof HTMLMediaElement) { M.add(e.target); if (t === 'playing') uygula(e.target); bildir(); } }, true); document.addEventListener('encrypted', () => R.send('medya', { t: 'sifreli', v: true }), true);
R.on('ses', (e, v, dur) => { if (dur) { hep().forEach(m => { if (!m.paused) { D.add(m); m.pause(); } }); return; } k = v; hep().forEach(uygula); D.forEach(m => m.play().catch(() => { })); D.clear(); });
const buyuk = () => [...document.querySelectorAll('video')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
setInterval(() => { const m = buyuk(); if (m && m.currentTime > 0) R.send('medya', { t: 'zaman', s: m.currentTime, v: !m.paused && !m.ended }); }, 1000);
R.on('oynat', (e, v) => { const m = buyuk(); if (m) v ? m.play().catch(() => { }) : m.pause(); }); R.on('atla', (e, t) => { const m = buyuk(); if (m && isFinite(m.duration) && t < m.duration) m.currentTime = t; });
