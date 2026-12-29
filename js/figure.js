// Figurensystem: räumliches Skelett mit festen Knochenlängen, gezeichnet als 2D-SVG.
// Koordinaten in cm: x = nach vorn, y = nach oben, z = rechte Körperseite.
export const LEN = { thigh: 42, shin: 42, upper: 30, fore: 26, fist: 6, pelvis: 13, lumbar: 11, chest: 27, neck: 5.5 };
const SVGNS = 'http://www.w3.org/2000/svg';

export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const { add, sub, mul, dot, cross, len, norm, mix } = V;
export const lerp = (a, b, t) => a + (b - a) * t;
const D = Math.PI / 180;
export const upOf = (p) => [Math.sin(p * D), Math.cos(p * D), 0];
export const fwdOf = (p) => [Math.cos(p * D), -Math.sin(p * D), 0];
const perp = (v, axis) => norm(sub(v, mul(axis, dot(v, axis))));
const at = (o, ...pairs) => { let r = o; for (const [v, s] of pairs) r = add(r, mul(v, s)); return r; };

// Zwei-Knochen-IK: liefert das Zwischengelenk (Knie oder Ellbogen) und die Beugerichtung.
export function ik(a, b, l1, l2, pole) {
  const ab = sub(b, a), raw = len(ab);
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.02);
  const ax = norm(ab), dir = perp(pole, ax);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return { mid: at(a, [ax, x], [dir, h]), end: at(a, [ax, d]), dir, miss: raw - d };
}

// Achsen eines Rumpfteils: Neigung nach vorn, Seitneigung (lat) und Drehung (twist) in Grad
function axes(pitch, lat = 0, twist = 0) {
  const u0 = upOf(pitch), f0 = fwdOf(pitch), z = [0, 0, 1], cl = Math.cos(lat * D), sl = Math.sin(lat * D), ct = Math.cos(twist * D), st = Math.sin(twist * D);
  const u = at(mul(u0, cl), [z, sl]), z1 = at(mul(z, cl), [u0, -sl]);
  return { u, f: at(mul(f0, ct), [z1, st]), z: at(mul(z1, ct), [f0, -st]) };
}
export function spine(p) {
  const A = axes(p.pelvis, p.pelvisLat), B = axes(p.chest, p.chestLat, p.twist), up1 = A.u, up3 = B.u, up2 = norm(add(up1, up3));
  const w = at(p.hip, [up1, LEN.pelvis]), c = at(w, [up2, LEN.lumbar]), n = at(c, [up3, LEN.chest]);
  return { up1, up2, up3, w, c, n, f1: A.f, f3: B.f, z1: A.z, z3: B.z };
}
export function shoulder(p, s = 1) {
  const S = spine(p);
  return at(S.n, [S.up3, -5 + (p.shrug || 0)], [S.f3, p.protract || 0], [S.z3, 18 * s]);
}

// Berechnet alle Gelenke aus einer Pose.
export function skeleton(p) {
  const S = spine(p), J = { S, pose: p, miss: 0 }, z = S.z1, lat = p.chestLat || p.twist;
  const hu = lat ? S.up3 : upOf(p.head ?? p.chest);
  J.neck = at(S.n, [norm(add(hu, S.up3)), LEN.neck]);
  J.hu = hu; J.hf = lat ? S.f3 : fwdOf(p.head ?? p.chest);
  for (const s of [1, -1]) {
    const k = s > 0 ? 'R' : 'L';
    const f = (s < 0 && p.footL) || p.foot, m = (v) => [v[0], v[1], v[2] * s];
    const hipJ = at(p.hip, [z, 9 * s], [S.up1, -1]);
    const leg = ik(hipJ, m(f.a), LEN.thigh, LEN.shin, m((s < 0 && p.kneeL) || p.knee || [1, 0, 0.2]));
    const fp = (f.pitch || 0) * D, fy = (f.yaw || 0) * D;
    const fd = [Math.cos(fp) * Math.cos(fy), -Math.sin(fp), Math.cos(fp) * Math.sin(fy) * s];
    const fu = perp([Math.sin(fp), Math.cos(fp), 0], fd);
    const heel = at(leg.end, [fu, -5], [fd, -4.5]), ball = at(leg.end, [fu, -5.6], [fd, 11]);
    const tp = (f.toe ?? f.pitch ?? 0) * D;
    const td = [Math.cos(tp) * Math.cos(fy), -Math.sin(tp), Math.cos(tp) * Math.sin(fy) * s];
    J['hip' + k] = hipJ; J['knee' + k] = leg.mid; J['ankle' + k] = leg.end; J['kdir' + k] = leg.dir;
    J['heel' + k] = heel; J['ball' + k] = ball; J['toe' + k] = at(ball, [td, 6]);
    const h = (s < 0 && p.handL) || p.hand;
    const sh = shoulder(p, s), flat = !!h.flat, lf = flat ? LEN.fore : LEN.fore + LEN.fist;
    const arm = ik(sh, m(h.a), LEN.upper, lf, m(h.pole));
    const fa = norm(sub(arm.end, arm.mid));
    J['sh' + k] = sh; J['el' + k] = arm.mid; J['edir' + k] = arm.dir;
    J['wr' + k] = at(arm.mid, [fa, LEN.fore]);
    J['fist' + k] = flat ? at(J['wr' + k], [m(h.flat), 13]) : arm.end;
    J['flat' + k] = flat;
    J.miss = Math.max(J.miss, Math.abs(leg.miss), Math.abs(arm.miss));
  }
  return J;
}

/* ---------- Kamera und Pfade ---------- */
export function camera(az, el) {
  const a = az * D, t = el * D, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
  const C = [ct * sa, st, ct * ca], R = [ca, 0, -sa], U = [-st * sa, ct, -st * ca];
  return { C, p: (v) => [dot(v, R), -dot(v, U)], z: (v) => dot(v, C) };
}
// Körper um seine Längsachse gerollt (Seitstütz)
function rolled(cam, deg, lift) {
  const c = Math.cos(deg * D), s = Math.sin(deg * D), T = (v) => [v[0], v[1] * c - v[2] * s + lift, v[1] * s + v[2] * c];
  return { C: [cam.C[0], cam.C[1] * c + cam.C[2] * s, -cam.C[1] * s + cam.C[2] * c], p: (v) => cam.p(T(v)), z: (v) => cam.z(T(v)) };
}
const n1 = (x) => x.toFixed(1);
function circle(c, r) { return `M${n1(c[0] - r)} ${n1(c[1])}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`; }
function capsule(a, ra, b, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  if (d <= Math.abs(ra - rb) + 0.05) return ra > rb ? circle(a, ra) : circle(b, rb);
  const base = Math.atan2(dy, dx), phi = Math.acos((ra - rb) / d), p = (c, r, t) => `${n1(c[0] + r * Math.cos(t))} ${n1(c[1] + r * Math.sin(t))}`;
  return `M${p(a, ra, base + phi)}A${n1(ra)} ${n1(ra)} 0 ${ra > rb ? 1 : 0} 1 ${p(a, ra, base - phi)}L${p(b, rb, base - phi)}A${n1(rb)} ${n1(rb)} 0 ${rb > ra ? 1 : 0} 1 ${p(b, rb, base + phi)}z`;
}
const chain = (cam, pts) => {
  if (pts.length === 1) return circle(cam.p(pts[0][0]), pts[0][1]);
  let d = '';
  for (let i = 1; i < pts.length; i++) d += capsule(cam.p(pts[i - 1][0]), pts[i - 1][1], cam.p(pts[i][0]), pts[i][1]);
  return d;
};
function hullPts(P) {
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (arr) => { const h = []; for (const p of arr) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return half(P).concat(half(P.slice().reverse()));
}
const poly = (pts) => 'M' + pts.map((p) => n1(p[0]) + ' ' + n1(p[1])).join('L') + 'z';
const CS = Array.from({ length: 18 }, (_, i) => [Math.cos(i * Math.PI / 9), Math.sin(i * Math.PI / 9)]);
const hull = (cam, sph) => {
  const P = [];
  for (const [c, r] of sph) { const q = cam.p(c); for (const [x, y] of CS) P.push([q[0] + r * x, q[1] + r * y]); }
  return poly(hullPts(P));
};
// Formen für Geräte
export const shape = {
  rod: (a, b, r, cls) => ({ cls, pts: [a, b], d: (cam) => capsule(cam.p(a), r, cam.p(b), r) }),
  slab: (c, u, hu, v, hv, w, hw, cls) => { // frei gedrehter Quader
    const pts = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push(at(c, [u, x * hu], [v, y * hv], [w, z * hw]));
    return { cls, pts, d: (cam) => poly(hullPts(pts.map(cam.p))) };
  },
  ball: (a, r, cls) => ({ cls, pts: [a], d: (cam) => circle(cam.p(a), r) }),
  box: (c, h, cls) => {
    const pts = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push([c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]]);
    return { cls, pts, d: (cam) => poly(hullPts(pts.map(cam.p))) };
  },
  disc: (c, r, w, cls) => {
    const pts = []; for (const s of [-1, 1]) for (let i = 0; i < 28; i++) pts.push([c[0] + r * Math.cos(i * Math.PI / 14), c[1] + r * Math.sin(i * Math.PI / 14), c[2] + s * w]);
    return { cls, pts, d: (cam) => poly(hullPts(pts.map(cam.p))) };
  },
};
// Langhantel entlang z; nahe Scheiben sind durchscheinend, damit die Figur sichtbar bleibt.
export function barbell(c, { half = 92, plate = 21, gripZ = 60 } = {}) {
  const P = (z) => [c[0], c[1], z], out = [{ key: 'bar-m', at: c, shapes: [shape.rod(P(-gripZ), P(gripZ), 1.5, 'steel')] }];
  for (const s of [1, -1]) out.push({ key: 'bar' + s, at: P(s * 76), shapes: [
    shape.rod(P(s * gripZ), P(s * half), 1.5, 'steel'), shape.disc(P(s * 70), plate, 2, 'plate'), shape.disc(P(s * 75), plate * 0.72, 1.6, 'plate'), shape.disc(P(s * 77.5), 4.2, 1.8, 'steel')] });
  return out;
}

export const kurzhantel = (key, c, ax) => { const P = (d) => at(c, [ax, d]); return { key, at: c, bias: 3, shapes: [shape.rod(P(-13), P(13), 1.3, 'steel'), shape.rod(P(-12), P(-9), 6, 'iron'), shape.rod(P(9), P(12), 6, 'iron')] }; };
export const kugelhantel = (key, c, dir = [0, -1, 0], ax = [0, 0, 1]) => { const P = (d, z) => at(c, [dir, d], [ax, z]); return { key, at: P(9, 0), bias: 3, shapes: [shape.rod(P(0, -4), P(0, 4), 1.5, 'steel'), shape.rod(P(0, -4), P(7, -6), 1.5, 'steel'), shape.rod(P(0, 4), P(7, 6), 1.5, 'steel'), shape.ball(P(13, 0), 8.6, 'iron')] }; };
export const seil = (key, a, b, cls = 'cable') => ({ key, at: mix(a, b, 0.5), shapes: [shape.rod(a, b, cls === 'band' ? 1.1 : 0.7, cls)] });

/* ---------- Körper ---------- */
// [Segment, Muskel, Punkte [Position 0..1, vorn, außen, Radius]]
const LIMB = [
  ['thigh', 'adduktoren', [[0.1, 0, -4, 5], [0.45, 0, -3.5, 3.6]]],
  ['thigh', 'beinbeuger', [[0.14, -3.4, 1.8, 4.6], [0.5, -3.4, 2, 4.7], [0.93, -2.4, 3, 2]]],
  ['thigh', 'beinbeuger', [[0.14, -3.4, -2.2, 4.4], [0.5, -3.2, -2.4, 4.4], [0.95, -2.2, -3, 1.9]]],
  ['thigh', 'quadrizeps', [[0.12, 1.6, 4, 4.4], [0.5, 2, 3.9, 4.8], [0.86, 2, 2.6, 2.8]]],
  ['thigh', 'quadrizeps', [[0.35, 2.2, -2.8, 4], [0.72, 2.2, -3.1, 4], [0.9, 2, -2.6, 2.8]]],
  ['thigh', 'quadrizeps', [[0.08, 3.6, 0.6, 4], [0.45, 4, 0.4, 4.4], [0.86, 3, 0, 2.6]]],
  ['shin', 'schienbein', [[0.12, 1.4, 1.6, 2.6], [0.45, 1.4, 1.4, 2.4], [0.8, 1, 0.4, 1.6]]],
  ['shin', 'waden', [[0.08, -2, 2, 3], [0.3, -3, 1.9, 3.7], [0.55, -2, 1.2, 2.2]]],
  ['shin', 'waden', [[0.08, -2, -2, 3], [0.33, -3, -1.9, 3.8], [0.6, -2, -1.1, 2.2]]],
  ['upper', 'bizeps', [[0.25, 1.6, 0, 2.6], [0.58, 2.1, 0, 3.1], [0.93, 1, 0, 1.7]]],
  ['upper', 'trizeps', [[0.2, -1.7, 0.6, 2.8], [0.5, -2.1, 0.8, 3.2], [0.92, -1, 0, 1.7]]],
  ['fore', 'unterarm', [[0.05, 0.6, 1.2, 2.9], [0.32, 0.4, 1.2, 3], [0.7, 0, 0.4, 2]]],
];
const BASE = {
  thigh: [[0, 8.4], [0.3, 7.8], [0.7, 6], [1, 5.2]], shin: [[0, 5.2], [0.3, 5], [0.7, 3.5], [1, 3.1]],
  upper: [[0, 5], [0.45, 4.2], [1, 3.4]], fore: [[0, 3.6], [0.3, 3.7], [1, 2.3]],
};

export function body(J, cam) {
  const S = J.S, parts = [], Z1 = S.z1, Z3 = S.z3;
  const mus = (id, facing, d, o) => ({ id, d, o: o ?? 0, under: facing < -0.12 });
  const P = (x, y, z) => at(J.pose.hip, [S.up1, y], [S.f1, x], [Z1, z]);   // Beckenraum
  const C = (x, y, z) => at(S.c, [S.up3, y], [S.f3, x], [Z3, z]);          // Brustraum
  const br = J.pose.breath || 0;
  const fF1 = dot(S.f1, cam.C), fF3 = dot(S.f3, cam.C), fZ = dot(Z3, cam.C);
  // Rumpf
  const base = hull(cam, [[P(0, -1, 7), 9], [P(0, -1, -7), 9], [P(0.5, 11, 5.5), 8.4], [P(0.5, 11, -5.5), 8.4]])
    + hull(cam, [[P(0.5, 11, 5.5), 8.4], [P(0.5, 11, -5.5), 8.4], [C(0.5, 3, 6), 8.8 + br], [C(0.5, 3, -6), 8.8 + br]])
    + hull(cam, [[C(0.5, 3, 6), 8.8 + br], [C(0.5, 3, -6), 8.8 + br], [C(0.5, 15, 7.5), 9.6 + br], [C(0.5, 15, -7.5), 9.6 + br], [C(-1, 22, 12), 5.4], [C(-1, 22, -12), 5.4]]);
  const T = [];
  for (const s of [1, -1]) {
    const side = fZ * s;
    T.push(mus('ruecken', -fF3 + side * 0.15, hull(cam, [[C(-6.5, 25, 2.2 * s), 2.6], [C(-6.8, 18, 11 * s), 2.6], [C(-8, 6, 1.8 * s), 2.2]]), 1));
    T.push(mus('lat', -fF3 * 0.8 + side * 0.5, hull(cam, [[C(-4.4, 16, 12.6 * s), 4], [C(-7.6, 9, 3.4 * s), 2.6], [C(-5.6, 2, 9.4 * s), 3.6], [P(-6, 9, 3.4 * s), 2]]), 2));
    T.push(mus('rueckenstrecker', -fF1 + side * 0.1, chain(cam, [[P(-7, 4, 2.6 * s), 2.4], [P(-6.6, 13, 2.8 * s), 2.7], [C(-7.4, 4, 2.7 * s), 2.4]]), 3));
    T.push(mus('nacken', -fF3 * 0.7 + 0.1, hull(cam, [[C(-3.6, 30, 1.8 * s), 2.6], [C(-3.4, 24.5, 12.5 * s), 2.5], [C(-6.4, 22, 1.8 * s), 2.4]]), 4));
    T.push(mus('bauchseite', side * 0.8 + fF1 * 0.35, hull(cam, [[P(2, 4, 10.4 * s), 3.6], [P(2.4, 14, 9.6 * s), 3.8], [C(2.6, 4, 9.4 * s), 3.8], [P(5.4, 9, 6 * s), 2.6]]), 5));
    const strip = [];
    for (let i = 0; i < 4; i++) { const q = at(mix(P(6.3, 1, 0), C(6.7 + br, 6, 0), i / 3), [Z3, 3 * s]); strip.push(q); }
    T.push(mus('bauch', fF1 + side * 0.1, hull(cam, [[strip[0], 2.2], [strip[3], 2.9]]), 6));
    for (const q of strip) T.push(mus('bauch', fF1 - 0.05, hull(cam, [[at(q, [Z3, -0.7], [S.f3, 0.3]), 2.7], [at(q, [Z3, 0.7], [S.f3, 0.3]), 2.7]]), 6));
    T.push(mus('brust', fF3 + side * 0.25, hull(cam, [[C(6.6 + br, 20, 3.4 * s), 3.6], [C(7 + br, 13.5, 4 * s), 3.8], [C(6.4 + br, 13.5, 9 * s), 3.8], [C(3.4, 19.5, 14 * s), 3.2]]), 7));
  }
  parts.push({ key: 'rumpf', at: mix(J.pose.hip, S.n, 0.55), base, mus: T });
  // Kopf und Hals
  const nk = J.neck, hc = at(nk, [J.hu, 8], [J.hf, 1]);
  parts.push({ key: 'kopf', at: hc, base: chain(cam, [[at(S.n, [S.up3, -2]), 5.8], [nk, 5]]) + hull(cam, [[hc, 9], [at(hc, [J.hu, 2.6], [J.hf, -1]), 9], [at(nk, [J.hu, 1.2], [J.hf, 5]), 4.8]]), mus: [], head: 1 });
  // Gliedmaßen
  for (const s of [1, -1]) {
    const k = s > 0 ? 'R' : 'L';
    const segs = [['thigh', J['hip' + k], J['knee' + k], J['kdir' + k], 1], ['shin', J['knee' + k], J['ankle' + k], J['kdir' + k], 1],
      ['upper', J['sh' + k], J['el' + k], J['edir' + k], -1], ['fore', J['el' + k], J['wr' + k], J['edir' + k], -1]];
    for (const [seg, a, b, dir, sg] of segs) {
      const ax = norm(sub(b, a)), L = len(sub(b, a)), f = mul(perp(dir, ax), sg);
      let l = cross(ax, f); if (dot(l, sg > 0 ? Z1 : Z3) * s < 0) l = mul(l, -1);
      const pt = (t, x, y) => at(a, [ax, t * L], [f, x], [l, y]);
      const M = [];
      LIMB.forEach(([sgm, id, pts], i) => {
        if (sgm !== seg) return;
        const m = pts[1], face = dot(norm(add(mul(f, m[1]), mul(l, m[2]))), cam.C);
        M.push(mus(id, face, chain(cam, pts.map((q) => [pt(q[0], q[1], q[2]), q[3]])), face));
      });
      if (seg === 'upper') {
        const top = at(a, [ax, 1]);
        const dl = (x, y, id) => { const face = dot(norm(add(mul(f, x), mul(l, y))), cam.C); M.push(mus(id, face, hull(cam, [[at(top, [f, x], [l, y]), 4], [pt(0.22, x * 0.8, y * 0.9), 3.4], [pt(0.45, x * 0.2, 1), 1.7]]), face)); };
        dl(3, 0.4, 'schulter-v'); dl(-3, 0.4, 'schulter-h'); dl(0, 3.2, 'schulter');
      }
      if (seg === 'thigh') { // Gesäß folgt Becken und Oberschenkel
        const g = [[P(-5, 5, 5.4 * s), 4.6], [P(-5.4, -2.5, 5.6 * s), 6.2], [at(a, [ax, 8], [f, -4], [l, 2.4]), 4.8]];
        M.push(mus('gesaess', -fF1 * 0.8 + fZ * s * 0.45, hull(cam, g), 9));
      }
      M.sort((x, y) => x.o - y.o);
      parts.push({ key: seg + k, at: mix(a, b, seg === 'thigh' ? 0.6 : 0.5), base: chain(cam, BASE[seg].map(([t, r]) => [at(a, [ax, t * L]), r])), mus: M, limb: 1 });
    }
    parts.push({ key: 'fuss' + k, at: J['ball' + k], base: hull(cam, [[J['heel' + k], 3.2], [J['ankle' + k], 3.4], [J['ball' + k], 2.8]]) + chain(cam, [[J['ball' + k], 2.8], [J['toe' + k], 2.1]]), mus: [], shoe: 1, limb: 1 });
    const w = J['wr' + k], fi = J['fist' + k];
    parts.push({ key: 'hand' + k, at: at(fi, [cam.C, 2.5]), base: J['flat' + k] ? chain(cam, [[w, 2.5], [mix(w, fi, 0.5), 2.4], [fi, 1.4]]) : chain(cam, [[w, 2.5], [fi, 3.9]]), mus: [], limb: 1 });
  }
  return parts;
}

/* ---------- Zeichner ---------- */
const NEAR_BIAS = { rumpf: 0, kopf: 0 };
export class Figure {
  constructor(svg, move, { wrong = false, cam, aspect = 1, paused = false, k = 0, speed = 1, pad = 5 } = {}) {
    this.svg = svg; this.m = move; this.wrong = wrong; this.speed = speed; this.t = 0; this.els = new Map(); this.order = '';
    this.both = !!cam && this.m.fitBoth !== undefined; this.cam = camera(...(cam || move.cam)); this.bcam = move.roll ? rolled(this.cam, move.roll, move.lift || 0) : this.cam; this.muscles = move.muscles || { p: [], s: [] };
    this.fit(aspect, pad); this.draw(k); this.paused = paused; this.t0 = 0;
    this.loop = this.loop.bind(this);
    if (!paused) this.play();
  }
  scene(u) {
    const pose = this.m.pose(u, this.wrong), J = skeleton(pose);
    return { J, gear: this.m.gear ? this.m.gear(u, J, this.wrong) : [] };
  }
  fit(aspect, pad) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    const grow = (p, r, c0 = this.bcam) => { const q = c0.p(p); a = Math.min(a, q[0] - r); b = Math.min(b, q[1] - r); c = Math.max(c, q[0] + r); d = Math.max(d, q[1] + r); };
    const N = this.m.cycle ? 16 : 6;
    for (const w of this.both ? [false, true] : [this.wrong]) for (let i = 0; i <= N; i++) {
      const keep = this.wrong; this.wrong = w; const { J, gear } = this.scene(i / N); this.wrong = keep;
      for (const s of ['R', 'L']) { for (const j of ['knee', 'el', 'fist', 'sh', 'hip']) grow(J[j + s], 7); for (const j of ['toe', 'heel']) grow(J[j + s], 3); }
      grow(at(J.neck, [J.hu, 10]), 10);
      for (const g of gear) if (!g.nofit) for (const sh of g.shapes) for (const p of sh.pts) grow(p, 2, this.cam);
    }
    if (!this.m.nofloor) for (const x of [0, 1]) for (const z of [-1, 1]) { const f = this.m.floor || [-48, 58, 48], q = this.cam.p([f[x], 0, z * f[2]]); b = Math.min(b, q[1]); d = Math.max(d, q[1]); }
    let w = c - a + 2 * pad, h = d - b + 2 * pad; const mx = (a + c) / 2, my = (b + d) / 2;
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    this.svg.setAttribute('viewBox', [mx - w / 2, my - h / 2, w, h].map(n1).join(' '));
  }
  draw(u) {
    this.u = u;
    const { J, gear } = this.scene(u), cam = this.cam;
    const items = [];
    if (!this.m.nofloor) {
      const x0 = this.m.floor?.[0] ?? -48, x1 = this.m.floor?.[1] ?? 58, z = this.m.floor?.[2] ?? 48;
      items.push({ key: 'boden', z: -1e6, d: [['boden', poly([[x0, 0, -z], [x1, 0, -z], [x1, 0, z], [x0, 0, z]].map(cam.p))]] });
    }
        const bc = this.bcam;
    for (const p of body(J, bc)) {
      const z = bc.z(p.at), far = p.limb && bc.C[2] * (p.key.endsWith('R') ? 1 : -1) < -0.3, c = (x) => x + (far ? ' far' : '');
      const cls = (m) => c('mu ' + (this.muscles.p.includes(m.id) ? 'm1' : this.muscles.s.includes(m.id) ? 'm2' : 'm0'));
      const d = [];
      for (const m of p.mus) d.push([cls(m), m.under ? m.d : '', m.o]);
      d.push([c(p.shoe ? 'shoe' : 'skin'), p.base]);
      for (const m of p.mus) d.push([cls(m), m.under ? '' : m.d]);
      items.push({ key: p.key, z: z + (NEAR_BIAS[p.key] || 0), d });
    }
    for (const g of gear) items.push({ key: g.key, z: g.z ?? cam.z(g.at) + (g.bias || 0), d: g.shapes.map((s) => [s.cls, s.d(cam)]) });
    items.sort((a, b) => a.z - b.z);
    const order = items.map((i) => i.key).join();
    for (const it of items) {
      let e = this.els.get(it.key);
      if (!e) { const g = document.createElementNS(SVGNS, 'g'); e = { g, p: [] }; this.els.set(it.key, e); }
      it.d.forEach(([cls, d], i) => {
        let q = e.p[i];
        if (!q) { q = document.createElementNS(SVGNS, 'path'); e.g.appendChild(q); e.p[i] = q; }
        if (q._c !== cls) q.setAttribute('class', (q._c = cls));
        if (q._d !== d) q.setAttribute('d', (q._d = d));
      });
    }
    if (order !== this.order) { for (const it of items) this.svg.appendChild(this.els.get(it.key).g); this.order = order; }
    if (this.wrong && this.m.mark) {
      if (!this.mk) { this.mk = document.createElementNS(SVGNS, 'circle'); this.mk.setAttribute('class', 'mark'); this.mk.setAttribute('r', 13); }
      const q = this.bcam.p(this.m.mark(J)); this.mk.setAttribute('cx', n1(q[0])); this.mk.setAttribute('cy', n1(q[1])); this.svg.appendChild(this.mk);
    }
    return J;
  }
  phase(t) { return phase(this.m, t); }
  play() { if (this.on) return; this.on = true; this.last = 0; requestAnimationFrame(this.loop); }
  pause() { this.on = false; }
  loop(ts) {
    if (!this.on) return;
    if (!this.svg.isConnected && this.last) { this.on = false; return; }
    if (this.last) this.t += Math.min(0.1, (ts - this.last) / 1000) * this.speed;
    this.last = ts; this.draw(this.phase(this.t)); requestAnimationFrame(this.loop);
  }
}
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
// Zeit → Bewegungsphase 0..1 (0 = Start, 1 = Umkehrpunkt), nahtlos wiederholt
export function phase(m, t) {
  if (m.cycle) return (t % m.cycle) / m.cycle;
  const [a, b, c, d] = m.tempo; let x = t % (a + b + c + d);
  if (x < a) return ease(x / a); x -= a; if (x < b) return 1; x -= b; if (x < c) return 1 - ease(x / c); return 0;
}
