// COR - bölgeler: arazi düzeni, zemin, yerel engeller, renk, hava
// Etap şablonları sırayla dizilir; k: bölüm sertliği yol boyunca artar.
const zig = (axis, n, sp, Lx, amp, wl, flip) => { // kıvrımları birbirine paralel, uzun kollar
  const o = [], f = a => amp * Math.sin(a / wl * 6.283) + amp * .45 * Math.sin(a / wl * 2.9 + 1);
  for (let r = 0; r < n; r++) { const c = (r - (n - 1) / 2) * sp * (flip ? -1 : 1), up = r % 2 === 0; for (let i = 0; i <= 9; i++) { const a = (up ? -1 : 1) * Lx * (1 - 2 * i / 9); o.push(axis ? [c + f(a), a] : [a, c + f(a)]); }
    if (r < n - 1) { const a = (up ? 1 : -1) * (Lx + 32), m = c + sp * (flip ? -.5 : .5) + f((up ? 1 : -1) * Lx); o.push(axis ? [m, a] : [a, m]); } } return o; };
const flower = (r0, dr, turns, amp, k, dir) => { const o = [], n = Math.round(turns * 34); for (let i = 0; i <= n; i++) { const a = i / n * turns * 6.283, r = r0 - dr * a / 6.283, q = r + amp * Math.min(1, r / 230) * Math.sin(a * k); o.push([Math.cos(a * dir + 2.4) * q, Math.sin(a * dir + 2.4) * q]); } return o; };

export const REGIONS = [
  { id: 0, ad: 'Ege', leafCut: -.42 },
  { id: 1, ad: 'Karadeniz', seed: 3, y0: 12, amp: 21, mount: 1.15, grassK: 1, treeK: 1.35, treeMax: 6200, leafCut: .42, cloudY: 118,
    ctrl: () => zig(0, 8, 104, 415, 25, 330, true), want: t => 14 + 205 * t + 19 * Math.sin(t * 40) * (.4 + t * .6), rest: 17,
    surf: { 0: { ad: 'Islak çayır', mu: .66, muk: .47, sink: .03, dig: .06 }, 1: { ad: 'Islak toprak', mu: .74, muk: .55, sink: .02, dust: 0 }, 2: { ad: 'Yosunlu kaya', mu: .84, muk: .64 }, 3: { mu: .52, muk: .36, sink: .12 } },
    lakes: [[-250, 262, 17], [150, 262, 18], [250, 52, 18], [-120, 52, 17], [60, -158, 18]],
    kit: {
      mega: { t: 'climb', len: 118, deg: 23, surf: 1 }, cayir: { t: 'climb', len: 82, deg: 22, surf: 0 }, dik: { t: 'climb', len: 60, deg: 27, surf: 1 }, kopru: { t: 'bridge', len: 56 }, eksik: { t: 'bridge', len: 62, gap: 1 }, kutuk: { t: 'beams', len: 42 },
      camur: { t: 'mud', len: 64, dep: .34 }, heyelan: { t: 'slide', len: 68, deg: 15 }, gecit: { t: 'ford', len: 52, dep: .74, rocks: 18 }, dere: { t: 'river', len: 104, dep: .42, n: 34, smin: .35, smax: .75, h: .22 }, ucurum: { t: 'ledge', len: 92, side: 1, w: 2.5 },
      iz: { t: 'ruts', len: 66, a: .38 }, tomruk: { t: 'logs', len: 54, n: 7, r: .22, skew: .5 }, cay: { t: 'terrace', len: 84, n: 12, h: .42 }, yuvar: { t: 'roll', len: 78, deg: 10 }, burgu: { t: 'twist', len: 62, deg: 16 }, kaya: { t: 'rocks', len: 62, n: 80, smin: .4, smax: .9, h: .28 },
      asma: { t: 'asma', len: 62 }, sirt: { t: 'ridge', len: 84, w: 2.4, tw: 5 }, akis: { t: 'flow', len: 130, a: .5 }, levha: { t: 'slabs', len: 60, n: 16, h: .34 }, slalom: { t: 'slalom', len: 108, n: 5 }, atla: { t: 'gap', len: 100, g: 3.2 },
      yarma: { t: 'climb', len: 70, deg: 22, surf: 1, gy: .52 }, yarma2: { t: 'climb', len: 92, deg: 22, surf: 1, gy: .6 }, kademe: { t: 'climb', len: 66, deg: 20, surf: 2, kd: .6, kn: 10 }, kademe2: { t: 'climb', len: 74, deg: 22, surf: 2, kd: .7, kn: 11 }, yamac: { t: 'climb', len: 70, deg: 21, surf: 1, oc: 11 }, catal: { t: 'fork', len: 82 }, vkanal: { t: 'vee', len: 80, a: .42 }, deve: { t: 'crest', len: 78, n: 4, h: 1.9 }, cukur: { t: 'pits', len: 60, dep: .6 } },
    seq: `deve kopru camur mega dere | cay asma iz catal ucurum cukur | gecit kademe tomruk slalom heyelan yamac | akis eksik kaya vkanal sirt asma | dere burgu asma levha yuvar deve | ucurum kutuk catal mega cukur | heyelan iz yamac atla vkanal sirt kademe2`,
  },
  { id: 2, ad: 'Kapadokya', seed: 5, y0: 40, amp: 7, mount: .62, grassK: .89, treeK: .16, treeMax: 520, leafCut: -.3, bushK: 1.25,
    ctrl: () => flower(420, 104, 3.12, 36, 6, 1), want: t => 42 + 17 * Math.sin(t * 27) + 26 * t, rest: 16,
    surf: { 0: { ad: 'Kum', mu: .62, muk: .52, rr: .05, sink: .055, dig: .12, dust: 1.2 }, 1: { ad: 'Kumlu yol', mu: .76, muk: .62, rr: .03, sink: .02, dig: .04, dust: 1.2 }, 2: { ad: 'Tüf kaya', mu: .96, muk: .76, dust: .4 }, 3: { ad: 'Yumuşak kum', mu: .56, muk: .46, rr: .07, sink: .11, dig: .17, dust: 1.5 }, 5: { mu: .64, dust: 1.2 } },
    lakes: [],
    kit: {
      cokme: { t: 'cokme', len: 74 }, kum: { t: 'dune', len: 112, a: .86 }, buyukkum: { t: 'dune', len: 138, a: 1.0 }, kanyon: { t: 'slot', len: 92, n: 26, smin: .35, smax: .65, h: .2 }, magara: { t: 'tunnel', len: 92 }, gevsek: { t: 'sand', len: 66 }, kaya: { t: 'rocks', len: 66, n: 84, smin: .45, smax: 1.0, h: .30 }, tirman: { t: 'climb', len: 52, deg: 19, surf: 0 }, duvar: { t: 'climb', len: 46, deg: 29, surf: 2 },
      hendek: { t: 'trench', len: 60, n: 5, dep: .52 }, basamak: { t: 'steps', len: 50, n: 8, h: .46 }, yan: { t: 'side', len: 62, deg: 22, surf: 0 }, ucurum: { t: 'ledge', len: 88, side: -1, w: 2.4 }, tumsek: { t: 'moguls', len: 56, a: .36 }, sirt: { t: 'ridge', len: 80, w: 2.3, tw: 6 },
      boru: { t: 'pipe', len: 112, n: 5 }, atla: { t: 'gap', len: 104, g: 3.4 }, slalom: { t: 'slalom', len: 108, n: 5 }, top: { t: 'chase', len: 168 }, akis: { t: 'flow', len: 130, a: .55 }, levha: { t: 'slabs', len: 60, n: 16, h: .36 }, kutuk: { t: 'beams', len: 40 },
      yarma: { t: 'climb', len: 66, deg: 20, surf: 1, gy: .55 }, kademe: { t: 'climb', len: 64, deg: 22, surf: 2, kd: .72, kn: 9 }, yamac: { t: 'climb', len: 62, deg: 19, surf: 1, oc: 12 }, catal: { t: 'fork', len: 80 }, vkanal: { t: 'vee', len: 82, a: .48 }, deve: { t: 'crest', len: 80, n: 4, h: 2.1 }, cukur: { t: 'pits', len: 60, dep: .66 } },
    seq: `kum slalom magara cokme cukur | deve boru basamak top gevsek kademe | ucurum levha buyukkum kanyon duvar | cukur kutuk hendek cokme catal | yan atla kaya vkanal yarma | kum tumsek sirt cokme deve akis`,
  },
  { id: 3, ad: 'Erzurum', seed: 8, y0: 14, amp: 14, mount: 1.5, grassK: .62, treeK: .9, treeMax: 4200, leafCut: 9, bushK: 0, cloudY: 176, snow: 1, poles: 1,
    ctrl: () => zig(1, 8, 104, 412, 23, 290), want: t => 16 + 218 * t + 12 * Math.sin(t * 34), rest: 17,
    surf: { 0: { ad: 'Kar', mu: .47, muk: .37, rr: .05, sink: .07, dig: .13, dust: 1 }, 1: { ad: 'Sıkışmış kar', mu: .54, muk: .41, rr: .03, sink: .025, dig: .05, dust: .8 }, 2: { ad: 'Buzlu kaya', mu: .70, muk: .50 }, 3: { ad: 'Derin kar', mu: .46, muk: .37, rr: .08, sink: .15, dig: .17, dust: 1.4 }, 4: { mu: .60 }, 7: { ad: 'Buz', mu: .19, muk: .12, rr: .01, sink: 0, dig: 0, dust: 0 } },
    lakes: [],
    kit: {
      gol: { t: 'gol', len: 78 }, yigin: { t: 'drift', len: 74, a: .30 }, buz: { t: 'ice', len: 66, deg: 3 }, egribuz: { t: 'ice', len: 78, deg: 4 }, tirman: { t: 'climb', len: 80, deg: 14, surf: 1 }, dik: { t: 'climb', len: 66, deg: 16, surf: 1 }, ucurum: { t: 'ledge', len: 92, side: 1, w: 2.8 }, kaya: { t: 'rocks', len: 60, n: 66, smin: .4, smax: .85, h: .23 },
      kopru: { t: 'bridge', len: 56 }, kutuk: { t: 'beams', len: 40 }, yan: { t: 'side', len: 60, deg: 11, surf: 1 }, sirt: { t: 'ridge', len: 84, w: 2.7 }, burgu: { t: 'twist', len: 64, deg: 11 }, tomruk: { t: 'logs', len: 50, n: 6, r: .19, skew: .3 }, basamak: { t: 'steps', len: 48, n: 7, h: .30 }, derin: { t: 'mud', len: 56, dep: .30 },
      magara: { t: 'tunnel', len: 96 }, cig: { t: 'chase', len: 180 }, yuvar: { t: 'roll', len: 76, deg: 7 }, slalom: { t: 'slalom', len: 108, n: 5 }, akis: { t: 'flow', len: 120, a: .4 }, levha: { t: 'slabs', len: 58, n: 14, h: .26 },
      yarma: { t: 'climb', len: 70, deg: 13, surf: 1, gy: .42 }, kademe: { t: 'climb', len: 64, deg: 13, surf: 2, kd: .46, kn: 9 }, yamac: { t: 'climb', len: 64, deg: 12, surf: 1, oc: 6 }, catal: { t: 'fork', len: 80 }, vkanal: { t: 'vee', len: 78, a: .34 }, deve: { t: 'crest', len: 84, n: 4, h: 1.35 }, cukur: { t: 'pits', len: 58, dep: .46 } },
    seq: `yigin yarma buz ucurum | magara kaya deve slalom cig | kopru derin yan sirt gol | egribuz yuvar catal kutuk cukur | vkanal burgu gol tomruk tirman | ucurum levha dik buz yigin | slalom sirt gol deve derin kademe egribuz`,
  },
];
