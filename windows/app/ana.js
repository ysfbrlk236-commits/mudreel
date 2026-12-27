// Mudreel - Windows sürümü. Oyun bir görünüm, araç içi ekranın sayfası ayrı ve kapalı bir görünüm.
const { app, BaseWindow, WebContentsView, protocol, session, ipcMain, net, shell } = require('electron'); const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
void shell; const KOK = path.join(__dirname, 'oyun'), ANA = 'ovm://ana/', OYUN = 'ovm://oyun/index.html';
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('js-flags', '--max-semi-space-size=64'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
protocol.registerSchemesAsPrivileged([{ scheme: 'ovm', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
{ const eski = path.join(app.getPath('appData'), 'Overmoor'); if (fs.existsSync(eski)) app.setPath('userData', eski); } // eski adla tutulan kayıtlar kaybolmasın
if (!app.requestSingleInstanceLock()) app.quit();
// yayını şifreli olduğu için burada oynamayan siteler
const SIFRELI = /(^|\.)(netflix\.com|primevideo\.com|disneyplus\.com|max\.com|hbomax\.com|tv\.apple\.com|hulu\.com|gain\.tv|exxen\.com|todtv\.com\.tr|open\.spotify\.com|mubi\.com|crunchyroll\.com)$/i;
let win, oyun, ekr = null, yer = null, sesK = 1, durdu = false;
const dosya = kok => r => { const u = new URL(r.url); const p = path.normalize(path.join(kok, decodeURIComponent(u.pathname))); if (!p.startsWith(kok + path.sep)) return new Response('', { status: 404 }); return fs.existsSync(p) ? net.fetch(pathToFileURL(p).toString()) : new Response('', { status: 404 }); };
const yolla = o => { if (oyun && !oyun.webContents.isDestroyed()) oyun.webContents.send('olay', o); };
function boy() { const [w, h] = win.getContentSize(); oyun.setBounds({ x: 0, y: 0, width: w, height: h }); }
function izinli(u) { try { const q = new URL(u); return q.protocol === 'https:' || q.protocol === 'http:' || u.startsWith(ANA); } catch { return false; } }
const sifreli = a => { const q = new URL(a); return SIFRELI.test(q.hostname) || /(^|\.)amazon\./i.test(q.hostname) && /\/(gp\/video|Prime-Video|prime-video)/i.test(q.pathname); }, dort = (a, n) => { let h = ''; try { h = new URL(a).hostname.replace(/^www\./, ''); } catch { } ekr?.webContents.loadURL(ANA + '404.html?n=' + n + '&s=' + encodeURIComponent(h)).catch(() => { }); };
function git(u) { if (!ekr || !izinli(u)) return; if (sifreli(u)) { dort(u, 'sifre'); return; } ekr.webContents.loadURL(u).catch(() => { }); }
function ekranAc() {
  if (ekr) return; const ses = session.fromPartition('persist:ekran'); if (!ses.kurulu) { ses.kurulu = true; ses.protocol.handle('ovm', r => new URL(r.url).host === 'ana' ? dosya(path.join(__dirname, 'ekran'))(r.url.endsWith('/') ? { url: r.url + 'index.html' } : r) : new Response('', { status: 404 })); ses.setPermissionRequestHandler((w, p, cb) => cb(p === 'fullscreen')); ses.setPermissionCheckHandler((w, p) => p === 'fullscreen'); ses.on('will-download', e => e.preventDefault()); ses.setUserAgent(ses.getUserAgent().replace(/ (Electron|overmoor|Overmoor)\/\S+/g, '')); }
  ekr = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, disableHtmlFullscreenWindowResize: true, preload: path.join(__dirname, 'ekran.js') } }); ekr.setBackgroundColor('#e9ddbf'); const w = ekr.webContents;
  w.setWindowOpenHandler(({ url }) => { git(url); return { action: 'deny' }; });
  const bak = (e, u) => { const a = typeof u === 'string' ? u : e.url; if (!izinli(a)) e.preventDefault(); else if (sifreli(a)) { e.preventDefault(); dort(a, 'sifre'); } }; w.on('will-navigate', bak); w.on('will-redirect', bak);
  const url = () => yolla({ t: 'url', u: w.getURL().startsWith(ANA) ? '' : w.getURL() }); w.on('did-navigate', () => { yolla({ t: 'oynuyor', v: false }); url(); }); w.on('did-navigate-in-page', (e, u, m) => { if (m) url(); }); w.on('did-fail-load', (e, c, d, u, m) => { if (m && c !== -3 && !u.startsWith(ANA)) dort(u, 'yok'); }); w.on('dom-ready', () => ses2());
  w.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'Escape') { e.preventDefault(); yolla({ t: 'esc' }); } if (i.type === 'keyDown' && i.key === 'F11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } });
  win.contentView.addChildView(ekr, 0); const [W, H] = win.getContentSize(); ekr.setBounds({ x: 0, y: 0, width: Math.min(W, 1280), height: Math.min(H, 720) }); w.loadURL(ANA);
}
const ses2 = () => { if (ekr) for (const f of ekr.webContents.mainFrame.framesInSubtree) f.send('ses', durdu ? 0 : sesK, durdu); };
const gelen = (k, f) => ipcMain.on(k, (e, ...a) => { if (oyun && e.sender === oyun.webContents) f(...a); });
gelen('ac', ekranAc); gelen('git', u => git(String(u))); gelen('ana', () => git(ANA)); gelen('ileri', () => { const h = ekr?.webContents.navigationHistory; if (h?.canGoForward()) h.goForward(); }); gelen('yenile', () => ekr?.webContents.reload()); const herkes = (k, ...a) => { if (ekr) for (const f of ekr.webContents.mainFrame.framesInSubtree) f.send(k, ...a); }; gelen('oynat', v => herkes('oynat', !!v)); gelen('atla', t => herkes('atla', Math.max(0, +t || 0)));
gelen('geri', () => { const h = ekr?.webContents.navigationHistory; if (h?.canGoBack()) h.goBack(); });
gelen('yer', r => { if (!ekr) return; yer = r; if (r) { ekr.setBounds({ x: r.x | 0, y: r.y | 0, width: Math.max(320, r.width | 0), height: Math.max(180, r.height | 0) }); win.contentView.addChildView(ekr); ekr.webContents.focus(); } else { win.contentView.addChildView(ekr, 0); oyun.webContents.focus(); } });
gelen('ses', k => { sesK = Math.max(0, Math.min(1, +k || 0)); ses2(); }); gelen('dur', v => { durdu = !!v; ses2(); });
gelen('kapat', () => { if (!ekr) return; const e = ekr; ekr = null; win.contentView.removeChildView(e); e.webContents.close(); oyun.webContents.focus(); });
gelen('cik', () => app.quit()); gelen('tam', () => win.setFullScreen(!win.isFullScreen()));
ipcMain.on('medya', (e, o) => { if (ekr && e.sender === ekr.webContents && o) { if (o.t === 'oynuyor' || o.t === 'zaman') yolla({ t: o.t, v: !!o.v, s: +o.s || 0 }); if (o.t === 'sifreli') dort(ekr.webContents.getURL(), 'sifre'); } });
app.whenReady().then(() => {
  protocol.handle('ovm', r => new URL(r.url).host === 'oyun' ? dosya(KOK)(r) : new Response('', { status: 404 }));
  win = new BaseWindow({ width: 1280, height: 720, minWidth: 960, minHeight: 540, title: 'Mudreel', backgroundColor: '#2a1f18', autoHideMenuBar: true, fullscreen: !process.env.OVM_PENCERE, icon: path.join(__dirname, 'simge.png') }); win.removeMenu?.();
  const hz = Math.round(require('electron').screen.getPrimaryDisplay().displayFrequency || 0); oyun = new WebContentsView({ webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, additionalArguments: ['--hz=' + hz], preload: path.join(__dirname, 'oyun.js') } }); win.contentView.addChildView(oyun); boy(); for (const e of ['resize', 'enter-full-screen', 'leave-full-screen']) win.on(e, boy);
  const w = oyun.webContents; w.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('will-navigate', (e, u) => { if (!(e.url || u).startsWith('ovm://oyun/')) e.preventDefault(); }); w.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } if (i.type === 'keyDown' && i.control && ['r', 'w', '+', '-', '='].includes(i.key.toLowerCase())) e.preventDefault(); });
  w.session.setPermissionRequestHandler((c, p, cb) => cb(p === 'media' || p === 'display-capture' || p === 'fullscreen' || p === 'pointerLock')); w.session.setDisplayMediaRequestHandler((r, cb) => { try { cb(ekr && r.frame === oyun.webContents.mainFrame ? { video: ekr.webContents.mainFrame } : {}); } catch { cb(null); } }); w.loadURL(OYUN); w.focus(); if (process.env.OVM_DENE) require(process.env.OVM_DENE)({ win, oyun, get ekr() { return ekr; } });
  win.on('closed', () => app.quit());
}); app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }); app.on('window-all-closed', () => app.quit());
