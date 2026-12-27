// MUDREEL - her yeni kaydın başında bir kez: sinema perdesinden kopan film şeridinin peşinde dört bölgeden araca tek uçuş (film2.py ile oyunun kendi sahnelerinden çekilir)
export function ucus({ $, store }) {
  const el = $('ucus'), v = $('ucusV'); let yuk = null, bit = null, zam = 0;
  if (!matchMedia('(pointer:coarse)').matches) el.querySelector('span').textContent = 'Geçmek için bir tuşa bas';
  const S = { on: false, gerek: () => !store.get('ucus', 0), hazirla() { if (!yuk && S.gerek()) yuk = fetch('ucus.webm').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { v.src = URL.createObjectURL(new Blob([b], { type: 'video/webm' })); v.load(); return true; }).catch(() => false); return yuk; },
    // son: film biterken çağrılır; film açılamazsa hemen
    async basla(son) { S.on = true; bit = son; el.className = 'ac'; el.hidden = false; const ok = await Promise.race([S.hazirla(), new Promise(r => setTimeout(r, 12000, false))]); if (!S.on) return; if (!ok) { S.bitir(false); return; } zam = setTimeout(() => { if (v.currentTime < .05) S.bitir(false); }, 8000); try { v.currentTime = 0; await v.play(); } catch { S.bitir(false); } },
    bitir(goruldu = true) { if (!S.on) return; S.on = false; clearTimeout(zam); if (goruldu) store.set('ucus', 1); // açılamadıysa bir dahaki sefere yine denenir
      el.className = 'git'; bit?.(); bit = null; setTimeout(() => { el.hidden = true; v.pause(); if (v.src) URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); yuk = null; }, 950); } };
  // film araca varırken yalnız oyunun adı çıkar
  const ad = $('ucusA'); ad.textContent = 'MUDREEL'; v.ontimeupdate = () => { ad.className = S.on && v.duration && v.currentTime > v.duration - 2.3 ? 'on' : ''; }; v.onended = () => S.bitir(); v.onerror = () => S.bitir(false); el.onpointerdown = e => { e.preventDefault(); if (v.currentTime > .4 || v.paused) S.bitir(); };
  addEventListener('keydown', e => { if (!S.on) return; e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat && v.currentTime > .4) S.bitir(); }, true); return S;
}
