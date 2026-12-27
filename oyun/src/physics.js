// OVM - araç fiziği. 480 Hz; +Z ileri, +X sol, +Y yukarı. SI birimleri.
import { ground, heightAt, gridH, SURF, waterAt, treesNear, clamp } from './terrain.js';

export const DT = 1 / 480;
export const TUNE = { grip: 1, spring: 1, damp: 1, power: 1, cog: 0 };   // canlı ayar paneli
const hullOf = (w, f, r, top, roofF, roofR, h = 0) => { const L = []; for (const x of [-w, w]) L.push([x, .62 + h, f], [x, .60 + h, r], [x, 1.12 + h, f - .2], [x, 1.18 + h, r + .04], [x * .82, top, roofF], [x * .82, top, roofR], [x, .47 + h, .55], [x, .47 + h, -.5], [x * .98, 1.12 + h, .6], [x * .98, 1.12 + h, -.8]); L.push([0, .60 + h, f + .05], [0, .44 + h, 0]); return L; };
// üç araç: aynı fizik, farklı gövde. com: zeminden ağırlık merkezi
export const VEH = [
  { ad: 'Keçi', tur: 'Arazi aracı', huy: 'Dengeli, her yola gelir', plaka: '61 MDR 01', renk: '#4f7a4a', stat: [3, 4, 4],
    m: 1650, mu: 48, I: [2500, 2850, 820], half: { w: .76, f: 1.27, r: -1.27 }, R: .42, W: .27, com: .74, k: 27000, cb: 2300, cr: 3400, arb: [5200, 3600], bump: .17, droop: -.21,
    steer: .60, gears: [9.9, 5.9, 3.55, 2.25, 1.45, 1.0], rev: 6.6, final: 4.1, tq: 1, wf: 36000, wb: 2.6, tough: 1, box: [.86, -1.98, 2.02], nose: [0, .6, 2.06],
    hull: [...hullOf(.8, 1.95, -1.92, 1.93, .35, -1.75), [.12, .27, 1.27], [-.12, .27, -1.27], [0, 2.0, -.7]] },
  { ad: 'Çekirge', tur: 'Buggy', huy: 'Hafif ve atik, kolay kırılır', plaka: '50 MDR 07', renk: '#e0922f', stat: [4, 2, 2],
    m: 860, mu: 34, I: [1120, 1330, 430], half: { w: .84, f: 1.26, r: -1.16 }, R: .42, W: .29, com: .64, k: 14500, cb: 1250, cr: 1800, arb: [2300, 1700], bump: .20, droop: -.25,
    steer: .66, gears: [9.9, 5.9, 3.55, 2.25, 1.45, 1.0], rev: 6.6, final: 4.1, tq: .62, wf: 23000, wb: 3.0, tough: 1.35, box: [.88, -1.72, 1.78], nose: [0, .62, 1.80],
    hull: [...hullOf(.66, 1.70, -1.62, 1.82, .12, -.72, .02), [0, .34, 1.26], [0, .34, -1.16], [0, 1.86, -.3]] },
  { ad: 'Katır', tur: 'Kamyonet', huy: 'Ağır ve güçlü, dönüşü geniş', plaka: '38 MDR 42', renk: '#b8503c', stat: [5, 3, 5],
    m: 2080, mu: 54, I: [4100, 4500, 1080], half: { w: .80, f: 1.50, r: -1.46 }, R: .45, W: .29, com: .80, k: 34000, cb: 2900, cr: 4300, arb: [6800, 4600], bump: .17, droop: -.22,
    steer: .64, gears: [9.9, 5.9, 3.55, 2.25, 1.45, 1.0], rev: 6.6, final: 4.3, tq: 1.24, wf: 44000, wb: 2.7, tough: .8, box: [.90, -2.32, 2.24], nose: [0, .66, 2.28],
    hull: [...hullOf(.83, 2.16, -2.26, 1.97, .45, -.5, .05), [.12, .30, 1.50], [-.12, .30, -1.46], [0, 1.99, -.05]] },
];
export const P = { ...VEH[0] }; // oyuncunun seçtiği araç
export const setVeh = i => Object.assign(P, VEH[i]);
const G9 = 9.81;
const torque = r => .74 * (r < 700 ? 150 : r < 1600 ? 150 + (r - 700) / 900 * 145 : r < 2800 ? 295 : r < 4400 ? 295 - (r - 2800) / 1600 * 105 : Math.max(0, 190 - (r - 4400) * .5));

export class Car {
  constructor(kind = 0) {
    const P = this.P = VEH[kind]; this.kind = kind;
    this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.w = [0, 0, 0]; // w: gövde ekseninde
    this.R = new Float64Array(9);
    this.in = { gas: 0, brake: 0, steer: 0, hand: 0 };
    this.ekM = { cm: 1, cb: 1, km: 1, kb: 1, su: 1, on: 1, yan: 1, ark: 1 }; this.lock = true; this.psi = 15; this.pcd = 0; this.gear = 1; this.dir = 1; this.shiftT = 0; this.gearHold = 0;
    this.we = 90; this.rpm = 850; this.steer = 0; this.gas = 0; this.impact = 0; this.time = 0;
    const h = P.half;
    this.wh = [[h.w, h.f], [-h.w, h.f], [h.w, h.r], [-h.w, h.r]].map(([x, z], i) => ({
      i, x, z, s: 0, vs: 0, om: 0, ang: 0, dx: 0, dy: 0, Fn: 0, slip: 0, surf: 0, sink: 0, touch: false, st: 0, fx: 0, fy: 0, cx: 0, cy: 0, cz: 0, n: [0, 1, 0], wet: 0, sat: 0,
    }));
    // gövde çarpışma noktaları (ağırlık merkezine göre)
    this.hull = P.hull.map(h => [h[0], h[1] - P.com, h[2]]);
    this.tr = []; this.hull0 = this.hull.map(h => [...h]); this.hits = []; this.winch = null; this.fix();
  }
  fix() { this.sK = 1; this.gM = 6; this.kT = -9; /* kırık direksiyon az döner, kırık vites 4'ün üstüne çıkmaz */ this.eng = 1; this.dmg = 0; this.hits.length = 0; for (const w of this.wh) { w.off = false; w.dmg = 0; w.bend = 0; w.weak = 1; } this.hull.forEach((h, i) => { h[0] = this.hull0[i][0]; h[1] = this.hull0[i][1]; h[2] = this.hull0[i][2]; h.cd = 0; }); }
  hit(p, n, v, kind) { if (this.time > .6) this.hits.push({ p, n, v, kind }); }
  hurtWheel(t, d) { if (t.off || this.time < .6) return; t.dmg += d; t.bend = (t.x > 0 ? -1 : 1) * Math.min(.09, Math.max(0, t.dmg - .25) * .11); t.weak = 1 - Math.min(.35, t.dmg * .3); this.dmg = Math.min(1, this.dmg + d * .12); if (t.dmg > 1.5) { t.off = true; this.hits.push({ wheel: t.i }); } }
  place(x, z, yaw) {
    const P = this.P;
    this.p = [x, heightAt(x, z) + P.com + .12, z]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    const g = ground(x, z), n = [g.nx, g.ny, g.nz];          // zemine yatır
    let f = [Math.sin(yaw), 0, Math.cos(yaw)]; const d = f[0] * n[0] + f[2] * n[2]; f = [f[0] - n[0] * d, -n[1] * d, f[2] - n[2] * d];
    const l = Math.hypot(...f); f = f.map(a => a / l);
    const r = [n[1] * f[2] - n[2] * f[1], n[2] * f[0] - n[0] * f[2], n[0] * f[1] - n[1] * f[0]];
    this.q = m2q(r[0], n[0], f[0], r[1], n[1], f[1], r[2], n[2], f[2]);
    let mx = -9; this.rot(); for (const w of this.wh) { const h = this.pt([w.x, P.R - P.com, w.z]); mx = Math.max(mx, heightAt(h[0], h[2]) + P.R - h[1]); }
    this.p[1] += mx + .02;
    for (const w of this.wh) { w.s = w.vs = w.om = w.dx = w.dy = w.sink = 0; }
this.gear = 1; this.dir = 1; this.we = 90; this.gas = 0; this.steer = 0; this.impact = 0; this.winch = null; this.time = 0; for (const h of this.hull) h.cd = 0;
  }
  rot() {
    const [x, y, z, w] = this.q, R = this.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
    R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
    R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
  }
  dirW(a) { const R = this.R; return [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]]; }
  pt(a) { const d = this.dirW(a); return [d[0] + this.p[0], d[1] + this.p[1], d[2] + this.p[2]]; }
  get speed() { return this.v[0] * this.R[2] + this.v[1] * this.R[5] + this.v[2] * this.R[8]; }

  control(dt) { // kare başına: girdileri yumuşat, vites seç
    const P = this.P;
    const I = this.in, sp = this.speed, mv = Math.hypot(...this.v);
    let gas = I.gas, br = I.brake;
    if (this.dir > 0 && br > .1 && gas < .05 && sp < .35 && mv < .8) { this.revT = (this.revT || 0) + dt; if (this.revT > .22) { this.dir = -1; } }
    else if (this.dir < 0 && gas > .1 && sp > -.35 && mv < .8) { this.revT = (this.revT || 0) + dt; if (this.revT > .12) { this.dir = 1; this.gear = 1; } }
    else this.revT = 0;
    if (this.dir < 0) [gas, br] = [br, gas];
    this.gas += clamp(gas - this.gas, -dt * 6, dt * (this.gear < 3 ? 1.9 : 2.8)); this.brk = br;
    const max = P.steer * this.sK * (1 / (1 + (Math.max(0, Math.abs(sp) - 4) / 13) ** 1.5));
    const rate = (1.9 - clamp(mv / 40, 0, .8)) * dt;
    this.steer += clamp(I.steer * max - this.steer, -rate * (I.steer ? 1 : 1.5), rate * (I.steer ? 1 : 1.5));
    if (this.shiftT > 0) this.shiftT -= dt;
    this.lock = this.gear < 3 || this.dir < 0; // diferansiyel kilidi 1, 2 ve geride kendiliğinden
  }
  shift(d) { const g = clamp(this.gear + d, 1, this.gM); if (g === this.gear) return false; this.gear = g; this.shiftT = .16; return true; }
  ratio() { const P = this.P; return (this.dir > 0 ? P.gears[this.gear - 1] : -P.rev) * P.final; }

  step() {
    const P = this.P, BX = P.box;
    const dt = DT, R = (this.rot(), this.R), W = this.wh, p = this.p, v = this.v, w = this.w, pf = clamp((this.psi - 12) / 20, 0, 1); // 0 = inik
    const F = [0, -P.m * G9, 0], T = [0, 0, 0]; // T gövde ekseninde
    const com = P.com + TUNE.cog;
    const wx = R[0] * w[0] + R[1] * w[1] + R[2] * w[2], wy = R[3] * w[0] + R[4] * w[1] + R[5] * w[2], wz = R[6] * w[0] + R[7] * w[1] + R[8] * w[2];
    const Tw = [0, 0, 0];
    const push = (fx, fy, fz, x, y, z) => { const a = x - p[0], b = y - p[1], c = z - p[2]; F[0] += fx; F[1] += fy; F[2] += fz; Tw[0] += b * fz - c * fy; Tw[1] += c * fx - a * fz; Tw[2] += a * fy - b * fx; };
    const ux = R[1], uy = R[4], uz = R[7];
    const kt = 150000 + 130000 * pf, Fst = P.m * G9 / 4;
    // --- tekerlek temasları ---
    for (const t of W) {
      const ly = P.R - .012 - com + t.s, hx = R[0] * t.x + R[1] * ly + R[2] * t.z + p[0], hy = R[3] * t.x + R[4] * ly + R[5] * t.z + p[1], hz = R[6] * t.x + R[7] * ly + R[8] * t.z + p[2];
      let st = 0; if (t.z > 0) { const tn = Math.tan(this.steer); st = Math.atan(tn / (1 - tn * t.x / (P.half.f - P.half.r))); } st += t.bend; t.st = st;
      const cs = Math.cos(st), sn = Math.sin(st);
      const fx = R[0] * sn + R[2] * cs, fy = R[3] * sn + R[5] * cs, fz = R[6] * sn + R[8] * cs; // teker ileri
      const ax = R[0] * cs - R[2] * sn, ay = R[3] * cs - R[5] * sn, az = R[6] * cs - R[8] * sn; // teker aksı (sol)
      let sw = 0, sx = 0, sy = 0, sz = 0, best = 0, bx = 0, bz = 0;
      const lower = t.sink;
      if (!t.off) for (let a = -4; a <= 4; a++) {
        const th = a * .29, c = Math.cos(th) * P.R, s = Math.sin(th) * P.R;
        const px = hx - ux * c + fx * s, py = hy - uy * c + fy * s, pz = hz - uz * c + fz * s;
        const d = heightAt(px, pz) - lower - py;
        if (d > 0) { const rel = d * (Math.cos(th) * .85 + .15); sw += rel; sx += (hx - px) * rel; sy += (hy - py) * rel; sz += (hz - pz) * rel; if (rel > best) { best = rel; bx = px; bz = pz; } }
      }
      t.hx = hx; t.hy = hy; t.hz = hz; t.touch = sw > 0;
      if (!sw) { t.Fn = 0; t.dx = t.dy = 0; t.slip = 0; t.nF = 0; t.lx = t.ly2 = t.lz = 0; t.sink = Math.max(0, t.sink - dt * .3); t.vh = undefined; t.Fsu = 0; t.Fl = 0; continue; }
      const g = ground(bx, bz), S = SURF[g.s]; t.surf = g.s;
      let nx = sx, ny = sy, nz = sz, l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      const la = g.nx * ax + g.ny * ay + g.nz * az, nA = nx * ax + ny * ay + nz * az; // yanal eğim zeminden
      nx += ax * (la - nA) * .9; ny += ay * (la - nA) * .9; nz += az * (la - nA) * .9; l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      const cx = hx - nx * (P.R - best), cy = hy - ny * (P.R - best), cz = hz - nz * (P.R - best);
      t.cx = cx; t.cy = cy; t.cz = cz; t.n[0] = nx; t.n[1] = ny; t.n[2] = nz;
      const rx = cx - p[0], ry = cy - p[1], rz = cz - p[2];
      const vx = v[0] + wy * rz - wz * ry + ux * t.vs, vy = v[1] + wz * rx - wx * rz + uy * t.vs, vz = v[2] + wx * ry - wy * rx + uz * t.vs;
      const vn = vx * nx + vy * ny + vz * nz;
      const Fn = clamp(kt * best * (1 + best * 6) - 900 * vn, 0, 45000); t.Fn = Fn;
      if (Fn > P.wf && this.time > (t.cd || 0)) { t.cd = this.time + .3; this.hurtWheel(t, (Fn - P.wf * .92) / (P.wf * .89)); }
      // teğet eksenler
      let lx = ay * nz - az * ny, ly2 = az * nx - ax * nz, lz = ax * ny - ay * nx; l = 1 / Math.hypot(lx, ly2, lz); lx *= l; ly2 *= l; lz *= l; // ileri
      const sxx = ny * lz - nz * ly2, syy = nz * lx - nx * lz, szz = nx * ly2 - ny * lx; // sol
      const vl = vx * lx + vy * ly2 + vz * lz, vs = vx * sxx + vy * syy + vz * szz, slx = vl - t.om * P.R;
      // fırça modeli: temas yüzeyinin esnemesi (düşük hızda gerçek yapışma, yüksekte kayma açısı)
      const Lr = .20 + .12 * (1 - pf), roll = Math.abs(t.om * P.R) / Lr;
      const ks = (g.s === 3 ? 26000 : 60000) + 22 * Fn / Lr * .35, cd = 420;
      t.dx += (slx - t.dx * roll) * dt; t.dy += (vs - t.dy * roll) * dt;
      let fl = -(ks * t.dx + cd * slx), fs = -(ks * t.dy + cd * vs);
      const slip = Math.hypot(slx, vs); t.slip = slip; t.vl = vl;
      const press = (1 - pf);
      let mp = S.mu * (1 + press * (g.s === 2 ? .16 : .14)), mk = S.muk * (1 + press * .14);
      const wet = waterAt(cx, cz) > cy ? 1 : 0; if (wet) { mp *= .86; mk *= .86; } const E = this.ekM, kum = this.kumda; if (g.s === 3 && !kum) { mp *= E.cm; mk *= E.cm; } else if (kum && (g.s === 0 || g.s === 3 || g.s === 1)) { mp *= E.km; mk *= E.km; }
      const mu = TUNE.grip * (mk + (mp - mk) * Math.exp(-Math.max(0, slip - .4) / 1.6)) * (1 - .06 * clamp(Fn / 4500 - 1, 0, 3));
      const lim = mu * Fn, f = Math.hypot(fl, fs); t.sat = f / (lim + 1); t.lim = lim;
      if (f > lim) { const q = lim / f; fl *= q; fs *= q; const e = Math.hypot(t.dx, t.dy), mxd = lim / ks; if (e > mxd) { t.dx *= mxd / e; t.dy *= mxd / e; } }
      // batma ve yuvarlanma direnci
      const tgt = (kum ? E.kb : g.s === 3 ? E.cb : 1) * S.sink * (Fn / Fst) * (.45 + .55 * pf) + S.dig * clamp((slip - .8) / 7, 0, 1);
      t.sink += (Math.min(tgt, .24) - t.sink) * dt * (tgt > t.sink ? 2.2 : 1.2 + Math.abs(vl) * 1.5);
      const rr = Fn * (S.rr * (g.s === 3 ? 1.15 - .3 * (1 - pf) : 1) + .012 * (1 - pf) + t.sink * .95);
      const frr = -rr * clamp(vl * 3, -1, 1);
      t.Fl = fl;
      const Fx = nx * Fn + lx * (fl + frr) + sxx * fs, Fy = ny * Fn + ly2 * (fl + frr) + syy * fs, Fz = nz * Fn + lz * (fl + frr) + szz * fs;
      t.fx = fl; t.fy = fs;
      const Fu = Fx * ux + Fy * uy + Fz * uz; t.Fu = Fu;
      push(Fx - Fu * ux, Fy - Fu * uy, Fz - Fu * uz, cx, cy, cz);
    }
    // --- süspansiyon ---
    const k = P.k * TUNE.spring;
    for (let i = 0; i < 4; i++) {
      const t = W[i], o = W[i ^ 1];
      let Fs = Fst + k * t.weak * t.s + (t.vs > 0 ? P.cb : P.cr) * TUNE.damp * t.vs + P.arb[i >> 1] * (t.s - o.s);
      if (t.off) Fs = 0; if (t.s > P.bump - .035 && t.vs > P.wb && this.time > (t.cb || 0)) { t.cb = this.time + .3; this.hurtWheel(t, (t.vs - P.wb + .4) * .22); }
      if (t.s > P.bump - .035) Fs += 260000 * (t.s - P.bump + .035);
      if (t.s < P.droop + .03) Fs += 160000 * (t.s - P.droop - .03);
      const aHub = ((t.touch ? t.Fu : 0) - Fs) / P.mu - G9 * uy;
      // gövde ivmesi de tekeri etkiler (bağıl eksen)
      t.aB = Fs; t.vs += (aHub - (this.aUp ? this.aUp[i] : 0)) * dt; t.s += t.vs * dt;
      if (t.s > P.bump + .02) { t.s = P.bump + .02; t.vs = Math.min(0, t.vs); } if (t.s < P.droop) { t.s = P.droop; t.vs = Math.max(0, t.vs); }
      push(Fs * ux, Fs * uy, Fs * uz, t.hx, t.hy, t.hz);
    }
    // --- motor, tork konvertörü, aktarma ---
    const ra = this.ratio(), wsF = (W[0].om + W[1].om) / 2, wsR = (W[2].om + W[3].om) / 2, shaft = (wsF * .5 + wsR * .5) * ra;
    this.rpm = this.we * 9.5493;
    const idle = clamp((88 - this.we) * 9, 0, 120), lim = this.rpm > 4700 ? 0 : 1;
    let Te = this.gas * torque(this.rpm) * P.tq * TUNE.power * this.eng * lim + idle * (1 - this.gas) - 14 - .055 * this.we * (1 - this.gas * .7);
    let Tt = 0, Tp = 0;
    if (this.shiftT <= 0) {
      const sr = clamp(shaft / Math.max(this.we, 20), -.5, 1.6);
      if (sr < 1) { const cap = .0046 * this.we * this.we * Math.min(1, (1 - sr) * 3.2); Tp = cap; Tt = cap * (1 + 1.05 * clamp((.86 - sr) / .86, 0, 1)); }
      else { const c = Math.min(230, (shaft - this.we) * 3.2); Tp = -c; Tt = -c; }
      if (sr > .78) { const c = clamp((this.we - shaft) * 2.6, -200, 260); Tp += c; Tt += c; } // kilitleme kavraması
    }
    this.we = clamp(this.we + (Te - Tp) / .24 * dt, 30, 520);
    const Tax = Tt * ra * .88 / 4;
    const bMax = this.brk * 2300 * P.m / 1650, park = (this.gas < .02 && this.brk < .05 && Math.abs(this.speed) < .45) ? 1 : 0; // yokuşta otomatik tutma
    const Iw = 1.5 + .22 * 0;
    for (const t of W) {
      let Tq = (park ? 0 : Tax) - t.Fl * P.R;
      t.om += Tq / Iw * dt;
      const B = bMax * (t.z > 0 ? 1.15 : .85) + (t.z < 0 ? this.in.hand * 2600 : 0) + park * 2200 * P.m / 1650, db = B / Iw * dt;
      t.om = Math.abs(t.om) <= db ? 0 : t.om - Math.sign(t.om) * db;
    }
    // diferansiyeller: açık (küçük sürtünme) ya da kilitli
    const lockA = (a, b, c) => { const d = (a.om - b.om) / 2, m = Math.min(Math.abs(d), c); a.om -= Math.sign(d) * m; b.om += Math.sign(d) * m; };
    const fr = this.lock ? 1e9 : 45 / Iw * dt; lockA(W[0], W[1], fr); lockA(W[2], W[3], fr);
    { const d = ((W[0].om + W[1].om) - (W[2].om + W[3].om)) / 4, m = Math.min(Math.abs(d), this.lock ? 1e9 : 260 / Iw * dt) * Math.sign(d); W[0].om -= m; W[1].om -= m; W[2].om += m; W[3].om += m; }
    for (const t of W) t.ang += t.om * dt;
    // --- gövde temasları, su ---
    let imp = 0, wetN = 0; const v2 = Math.hypot(...v); if (this.wind) { F[0] += this.wind[0]; F[2] += this.wind[1]; }
    if (v2 > 0) { const c = .95 * v2; F[0] -= c * v[0]; F[1] -= c * v[1]; F[2] -= c * v[2]; }
    for (const h of this.hull) {
      const hy = h[1] - TUNE.cog, ox = R[0] * h[0] + R[1] * hy + R[2] * h[2], oy = R[3] * h[0] + R[4] * hy + R[5] * h[2], oz = R[6] * h[0] + R[7] * hy + R[8] * h[2];
      const x = ox + p[0], y = oy + p[1], z = oz + p[2];
      const vx = v[0] + wy * oz - wz * oy, vy = v[1] + wz * ox - wx * oz, vz = v[2] + wx * oy - wy * ox;
      const wl = waterAt(x, z); if (y < wl + .1 && gridH(x, z) < wl) { const d = clamp((wl - y) / .3, 0, 1); wetN += d; const e = this.ekM.su; push((-vx * 95 * d - vx * Math.abs(vx) * 45 * d) * e, 380 * d - vy * 130 * d, (-vz * 95 * d - vz * Math.abs(vz) * 45 * d) * e, x, y, z); }
      const dd = heightAt(x, z) - y;
      if (dd > 0) {
        const g = ground(x, z), dn = Math.min(dd * g.ny, .4), vn = vx * g.nx + vy * g.ny + vz * g.nz;
        const N0 = clamp(90000 * dn - 3200 * vn, 0, 60000);
        const tx = vx - vn * g.nx, ty = vy - vn * g.ny, tz = vz - vn * g.nz, tv = Math.hypot(tx, ty, tz), fr = Math.min(.42 * N0, tv * 2500) / (tv + 1e-6);
        push(g.nx * N0 - tx * fr, g.ny * N0 - ty * fr, g.nz * N0 - tz * fr, x, y, z);
        if (-vn > 1.5 && this.time > h.cd) { h.cd = this.time + .12; this.hit([h[0], hy, h[2]], [R[0] * g.nx + R[3] * g.ny + R[6] * g.nz, R[1] * g.nx + R[4] * g.ny + R[7] * g.nz, R[2] * g.nx + R[5] * g.ny + R[8] * g.nz], -vn, 0); }
        if (-vn > imp) imp = -vn; this.scrape = tv; this.sx = x; this.sy = y; this.sz = z;
      }
    }
    // ağaçlar: gövde dikdörtgeni - daire
    if ((this.tick = (this.tick | 0) + 1) % 24 === 1) { treesNear(p[0], p[2], this.tr); for (const m of this.movers || []) if ((m.x - p[0]) ** 2 + (m.z - p[2]) ** 2 < 64) this.tr.push(m); }
    for (const t of this.tr) {
      const dx = t.x - p[0], dy = 0, dz = t.z - p[2], lx = R[0] * dx + R[6] * dz, lz = R[2] * dx + R[8] * dz;
      const qx = clamp(lx, -BX[0], BX[0]), qz = clamp(lz, BX[1], BX[2]), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
      if (d < t.r && d > 1e-4) {
        const cx = -(R[0] * ex + R[2] * ez) / d, cz = -(R[6] * ex + R[8] * ez) / d, ox = R[0] * qx + R[2] * qz, oz = R[6] * qx + R[8] * qz;
        const vn = (v[0] + wy * oz) * cx + (v[2] - wy * ox) * cz - (t.vx || 0) * cx - (t.vz || 0) * cz, N0 = clamp(140000 * (t.r - d) - 5000 * vn, 0, t.vx === undefined ? 120000 : t.big ? 42000 : 26000); if (t.vx !== undefined) t.touched = 1;
        push(cx * N0, 0, cz * N0, p[0] + ox, p[1] - .1, p[2] + oz); if (-vn > 1.1 && this.time > (t.cd || 0)) { t.cd = this.time + .2; this.hit([qx, 0, qz], [-ex / d, 0, -ez / d], -vn, 1); } if (-vn > imp) imp = -vn;
      }
    }
    // arkadaşların araçları: gövde boyunca üç daire, her adımda ilerletilir
    if (this.peers) for (const t of this.peers) { t.x += t.vx * dt; t.z += t.vz * dt; if (Math.abs(t.y - p[1]) > 1.7) continue; const dx = t.x - p[0], dz = t.z - p[2]; if (dx * dx + dz * dz > 25) continue; const lx = R[0] * dx + R[6] * dz, lz = R[2] * dx + R[8] * dz, qx = clamp(lx, -BX[0], BX[0]), qz = clamp(lz, BX[1], BX[2]); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= t.r) continue; let s = 1; if (d < 1e-4) { const a = BX[0] - Math.abs(lx), b = lz > 0 ? BX[2] - lz : lz - BX[1]; if (a < b) { ex = Math.sign(lx) || 1; ez = 0; d = -a; } else { ez = Math.sign(lz) || 1; ex = 0; d = -b; } } else { s = 1 / d; ex *= s; ez *= s; }
      const nx = -(R[0] * ex + R[2] * ez), nz = -(R[6] * ex + R[8] * ez), ox = R[0] * qx + R[2] * qz, oz = R[6] * qx + R[8] * qz, vn = (v[0] + wy * oz - t.vx) * nx + (v[2] - wy * ox - t.vz) * nz, N0 = clamp(95000 * Math.min(.5, t.r - d) - 4200 * vn, 0, 60000); push(nx * N0, 0, nz * N0, p[0] + ox, p[1] - .15, p[2] + oz); this.degdi = this.time; if (-vn > 1.1 && this.time > (this.pcd || 0)) { this.pcd = this.time + .22; this.hit([qx, 0, qz], [-ex, 0, -ez], -vn * .8, 1); } if (-vn > imp) imp = -vn; }
    // vinç halatı
    if (this.winch) { const A = this.winch, l = [0, P.nose[1] - com, A.rear ? -P.nose[2] : P.nose[2]], o = this.dirW(l), x = o[0] + p[0], y = o[1] + p[1], z = o[2] + p[2]; let dx = A.x - x, dy = A.y - y, dz = A.z - z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
      A.len = Math.min(A.len, d); if (A.T < (A.lim || 27000)) A.len = Math.max(1.6, A.len - .62 * dt); const ex = d - A.len, vv = (v[0] + wy * o[2] - wz * o[1]) * dx + (v[1] + wz * o[0] - wx * o[2]) * dy + (v[2] + wx * o[1] - wy * o[0]) * dz; const Tn = clamp(70000 * ex - 2600 * vv, 0, 30000); A.T = Tn; A.d = d; push(dx * Tn, dy * Tn, dz * Tn, x, y, z); }
    // arkadaşın vinci bizi çekiyor
    if (this.pulls) for (const A of this.pulls) { const o = this.dirW([0, P.nose[1] - com, A.rear ? -P.nose[2] : P.nose[2]]), x = o[0] + p[0], y = o[1] + p[1], z = o[2] + p[2]; let dx = A.x - x, dy = A.y - y, dz = A.z - z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d; const vv = v[0] * dx + v[1] * dy + v[2] * dz, F0 = d < 1.8 ? 0 : clamp(A.T - 2200 * Math.max(0, vv), 0, 26000); push(dx * F0, dy * F0, dz * F0, x, y, z); }
    this.wet = wetN; if (imp > this.impact) this.impact = imp;
    // --- integrasyon ---
    T[0] = R[0] * Tw[0] + R[3] * Tw[1] + R[6] * Tw[2]; T[1] = R[1] * Tw[0] + R[4] * Tw[1] + R[7] * Tw[2]; T[2] = R[2] * Tw[0] + R[5] * Tw[1] + R[8] * Tw[2];
    const I = P.I, a0 = (T[0] - (I[2] - I[1]) * w[1] * w[2]) / I[0], a1 = (T[1] - (I[0] - I[2]) * w[2] * w[0]) / I[1], a2 = (T[2] - (I[1] - I[0]) * w[0] * w[1]) / I[2];
    const Ax = F[0] / P.m, Ay = F[1] / P.m, Az = F[2] / P.m, au = Ax * ux + Ay * uy + Az * uz;
    this.aUp = W.map(t => au + a2 * t.x - a0 * t.z);
    this.acc = [Ax, Ay, Az];
    v[0] += Ax * dt; v[1] += Ay * dt; v[2] += Az * dt;
    w[0] = (w[0] + a0 * dt) * .99985; w[1] = (w[1] + a1 * dt) * .99985; w[2] = (w[2] + a2 * dt) * .99985;
    { const h = Math.hypot(v[0], v[1], v[2]); if (h > 42) { const k = 42 / h; v[0] *= k; v[1] *= k; v[2] *= k; } }
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    const q = this.q, hx = w[0] * dt / 2, hy = w[1] * dt / 2, hz = w[2] * dt / 2, [x, y, z, s] = q;
    q[0] = x + s * hx + y * hz - z * hy; q[1] = y + s * hy + z * hx - x * hz; q[2] = z + s * hz + x * hy - y * hx; q[3] = s - x * hx - y * hy - z * hz;
    const l = 1 / Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] *= l;
    this.time += dt;
  }
  pitch() { return Math.asin(clamp(this.R[5], -1, 1)) * 57.2958; }
  roll() { return Math.atan2(this.R[3], this.R[4]) * 57.2958; }
}
function m2q(a, b, c, d, e, f, g, h, i) {
  const t = a + e + i; let x, y, z, w, s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; w = s / 4; x = (h - f) / s; y = (c - g) / s; z = (d - b) / s; }
  else if (a > e && a > i) { s = Math.sqrt(1 + a - e - i) * 2; w = (h - f) / s; x = s / 4; y = (b + d) / s; z = (c + g) / s; }
  else if (e > i) { s = Math.sqrt(1 + e - a - i) * 2; w = (c - g) / s; x = (b + d) / s; y = s / 4; z = (f + h) / s; }
  else { s = Math.sqrt(1 + i - a - e) * 2; w = (d - b) / s; x = (c + g) / s; y = (f + h) / s; z = s / 4; }
  return [x, y, z, w];
}
