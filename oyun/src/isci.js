// COR - arka plan işçisi: sonraki bölgenin arazisini hesaplar
import * as T from './terrain.js';
onmessage = e => { T.build(e.data); T.plantTrees(); const c = T.save(); postMessage(c, [c.WL, c.H, c.SF, c.PD, c.NX, c.NZ].map(a => a.buffer)); };
