// MUDREEL - oyundan önce çalışan küçük bekçi: eksikleri tamamlar, açılış takılırsa nedenini yazar
(function () {
  function ek(o, k, v) { if (!o[k]) Object.defineProperty(o, k, { value: v, writable: true, configurable: true }); }
  var at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; };
  ek(Array.prototype, 'at', at); ek(String.prototype, 'at', at); ek(Object.getPrototypeOf(Int8Array.prototype), 'at', at);
  ek(Element.prototype, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.append.apply(this, arguments); });
  [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D, window.Path2D].forEach(function (C) { if (C) ek(C.prototype, 'roundRect', function (x, y, w, h, r) { r = Math.min(+(r && r.length ? r[0] : r) || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }); });
  var son = '', soz = 0, t0 = Date.now(), v = (/Chrom(?:e|ium)\/([\d.]+)/.exec(navigator.userAgent) || [])[1] || '?', app = !!window.OVMA;
  var bitti = function () { return document.body.classList.contains('ready'); };
  var yaz = function (bas, ne) {
    var L = document.getElementById('load'); if (!L || soz === 2) return; soz = 2;
    var d = document.createElement('div'), b = document.createElement('b'), p = document.createElement('span'), s = document.createElement('small'), t = document.createElement('button');
    d.className = 'dert'; b.textContent = bas; p.textContent = ne; s.textContent = (son ? son.slice(0, 260) + ' · ' : '') + (app ? 'WebView ' : 'Chrome ') + v + ' · adım ' + (window.__adim || 0);
    t.className = 'lev'; t.textContent = 'Yeniden dene'; t.onclick = function () { location.reload(); }; d.append(b, p, s, t); L.append(d); L.classList.add('durdu');
  };
  window.__dert = yaz;
  var eski = parseInt(v, 10) < 90 ? 'Play Store\'dan "Android System WebView" ve Chrome\'u güncelleyip yeniden dene.' : 'Yeniden dene. Yine olursa bu ekranın görüntüsünü gönder.';
  addEventListener('error', function (e) { if (bitti() || e.target !== window && e.target) return; son = String(e.message || e.error) + (e.lineno ? ' @' + e.lineno + ':' + e.colno : ''); yaz('Oyun açılamadı', eski); });
  addEventListener('unhandledrejection', function (e) { if (bitti()) return; son = String(e.reason && e.reason.stack || e.reason); yaz('Oyun açılamadı', eski); });
  var m = /cokme=(\d)/.exec(location.hash); window.__hafif = m ? +m[1] : 0;
  // ilerleme 60 saniye boyunca hiç kıpırdamazsa
  var a0 = -1; setInterval(function () { if (bitti() || soz) return; var a = window.__adim || 0; if (a !== a0) { a0 = a; t0 = Date.now(); } else if (!document.hidden && Date.now() - t0 > 60000) yaz('Yükleme takıldı', eski); }, 1000);
})();
