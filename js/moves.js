// Bewegungen als Posen. u läuft von 0 (Start) bis 1 (Umkehrpunkt); „wrong“ zeigt den wichtigsten Fehler.
import { V, lerp, upOf, fwdOf, shoulder, spine, barbell, shape, kurzhantel, kugelhantel, seil, LEN } from './figure.js';
const { add, mul } = V;
const at = (o, ...p) => p.reduce((r, [v, s]) => add(r, mul(v, s)), o);
const Z = [0, 0, 1];
const L = lerp;
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const ARM = LEN.upper + LEN.fore + LEN.fist;

// Stange liegt oben auf dem Nacken/Trapez
const trapBar = (p) => { const S = spine(p); return at(S.n, [S.up3, -1.5], [S.f3, -10.2]); };

export function squatPose(k, wrong) {
  const foot = { a: [0, 8.2, 17], yaw: 16 };
  const pitch = L(4, 40, k);
  const p = { hip: [0, L(91.6, 49, k), 0], pelvis: pitch, chest: pitch - 3 * k, head: L(2, 20, k), foot,
    knee: wrong ? [1, 0, L(0.3, -0.2, sm(k * 1.3))] : [1, 0, 0.42], hand: { a: [0, 0, 34], pole: [-0.5, -1, 0.15] } };
  p.hip[0] = 5 - trapBar(p)[0]; // Stange bleibt über der Fußmitte
  return p;
}
export const kniebeuge = {
  cam: [52, 10], wrongCam: [84, 8], tempo: [2.2, 0.35, 1.4, 0.5], fitBoth: true, thumb: 0.92,
  muscles: { p: ['quadrizeps', 'gesaess'], s: ['beinbeuger', 'adduktoren', 'rueckenstrecker', 'waden'] },
  pose(k, wrong) { const p = squatPose(k, wrong), b = trapBar(p); p.hand.a = [b[0], b[1], 34]; return p; },
  gear: (k, J) => barbell(trapBar(J.pose)),
  mark: (J) => J.kneeR,
};

export const rdl = {
  cam: [-38, 9], wrongCam: [-14, 6], tempo: [2.4, 0.3, 1.5, 0.5], fitBoth: true, thumb: 0.95,
  muscles: { p: ['beinbeuger', 'gesaess'], s: ['rueckenstrecker', 'ruecken', 'unterarm', 'adduktoren'] },
  pose(k, wrong) {
    const pel = wrong ? L(2, 42, k) : L(2, 74, k), ch = wrong ? L(4, 104, k) : L(2, 73, k);
    const p = { hip: [L(-1, -23, k), L(92.2, 83, k), 0], pelvis: pel, chest: ch, head: wrong ? L(4, 100, k) : L(2, 60, k),
      foot: { a: [0, 8.2, 11], yaw: 6 }, knee: [1, 0, 0.08], hand: { a: [0, 0, 0], pole: [-1, 0, 0.35] } };
    const s = shoulder(p), x = wrong ? L(12, 22, k) : L(11.5, 9.5, Math.min(1, k * 1.3)), z = 24;
    const r = ARM - 0.25, dy = Math.sqrt(r * r - (x - s[0]) ** 2 - (z - s[2]) ** 2);
    p.hand.a = [x, s[1] - dy, z]; return p;
  },
  gear: (k, J) => barbell([J.fistR[0], J.fistR[1], 0]),
  mark: (J) => at(J.S.c, [J.S.f3, -7]),
};

const benchY = 44;
export const bankdruecken = {
  cam: [60, 30], wrongCam: [90, 62], tempo: [2, 0.3, 1.3, 0.5], fitBoth: true, thumb: 0.6, floor: [-70, 66, 46],
  muscles: { p: ['brust'], s: ['trizeps', 'schulter-v'] },
  pose(k, wrong) {
    const p = { hip: [12, benchY + 9.5, 0], pelvis: -80, chest: -95, head: -88, protract: L(1.5, -1, k),
      foot: { a: [44, 8.2, 25], yaw: 14 }, knee: [0.6, 1, 0.25], hand: { a: [0, 0, 37], pole: wrong ? [-0.12, -0.35, 1] : [0.55, -1, 0.45] } };
    const s = shoulder(p), r = ARM - 1.2, zG = wrong ? 44 : 37, top = s[1] + Math.sqrt(r * r - (zG - 18) ** 2 - 9);
    p.hand.a = [L(s[0] + 3, s[0] + (wrong ? 4 : 17), k), L(top, benchY + 25.5, k), zG];
    return p;
  },
  gear: (k, J) => [
    { key: 'bank', at: [-14, benchY - 4, 0], z: -900, shapes: [
      shape.box([-14, benchY - 2.5, 0], [44, 2.8, 16], 'pad'), shape.box([-46, 20, 0], [2, 20, 12], 'frame'), shape.box([18, 20, 0], [2, 20, 12], 'frame')] },
    ...barbell([J.fistR[0], J.fistR[1], 0]).map((g) => (g.key === 'bar-m' ? { ...g, bias: 14 } : g))],
  mark: (J) => J.elR,
};

export const latzug = {
  cam: [-142, 12], wrongCam: [-22, 8], tempo: [1.6, 0.4, 2.2, 0.4], fitBoth: false, thumb: 0.75, floor: [-40, 72, 48],
  muscles: { p: ['lat'], s: ['bizeps', 'ruecken', 'schulter-h', 'unterarm'] },
  pose(k, wrong) {
    const lean = wrong ? L(-6, -46, sm(k)) : L(-6, -14, k);
    const p = { hip: [0, 55.5, 0], pelvis: lean * 0.7, chest: lean, head: wrong ? lean * 0.7 : -4, shrug: L(4, -1.5, sm(k * 1.6)), protract: L(1, -1.5, k),
      foot: { a: [43, 8.2, 13], yaw: 5 }, knee: [0.2, 1, 0.15], hand: { a: [0, 0, 40], pole: [-0.35, -1, 0.12] } };
    const s = shoulder({ ...p, shrug: 4, chest: -6, pelvis: -4.2, protract: 1 }), r = ARM - 1.5, x0 = 13;
    const top = s[1] + Math.sqrt(r * r - 22 ** 2 - (x0 - s[0]) ** 2);
    const S = spine(p), chest = at(S.n, [S.up3, -7], [S.f3, 13.5]);
    p.hand.a = [L(x0, chest[0], k), L(top, chest[1], k), 40]; return p;
  },
  gear(k, J) {
    const b = [J.fistR[0], J.fistR[1], 0], T = [16, 192, 0];
    const lift = 172 - J.fistR[1], bar = [];
    for (const s of [1, -1]) bar.push(shape.rod([b[0], b[1], s * 34], [b[0], b[1] - 5, s * 52], 1.5, 'steel'));
    return [
      { key: 'turm', at: [62, 90, 0], z: undefined, shapes: [shape.box([62, 98, 17], [2.4, 98, 2], 'frame'), shape.box([62, 98, -17], [2.4, 98, 2], 'frame'), shape.box([39, 194, 0], [26, 2.4, 3], 'frame'),
        shape.box([62, 26 + Math.max(0, lift) * 0.55, 0], [6, 20, 13], 'plate')] },
      { key: 'sitz', at: [-20, 40, 0], bias: -14, shapes: [shape.box([1, 20, 0], [3, 20, 3], 'frame'), shape.box([3, 43.5, 0], [17, 2.8, 15], 'pad')] },
      { key: 'polster', at: [24, 66, 0], shapes: [shape.rod([24, 67.5, -24], [24, 67.5, 24], 5, 'pad')] },
      { key: 'seil', at: [16, 150, 0], shapes: [shape.rod(T, b, 0.7, 'cable'), shape.rod([b[0], b[1], -34], [b[0], b[1], 34], 1.5, 'steel'), ...bar] },
    ];
  },
  mark: (J) => J.S.c,
};

function prone(ankle, _, a, sag = 0) { // gerader Körper von Knöchel zur Schulter; mit sag hängt die Hüfte bei gleicher Schulterhöhe durch
  if (sag) { const y = shoulder(prone(ankle, 0, a))[1]; let lo = a - 25, hi = a + 25; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (shoulder(proneRaw(ankle, m, sag))[1] < y) lo = m; else hi = m; } return proneRaw(ankle, lo, sag); }
  return proneRaw(ankle, a, 0);
}
function proneRaw(ankle, a, sag) {
  const p = { pelvis: 90 - a, chest: 90 - a, head: 86 - a };
  if (sag) { p.pelvis = 90 - a + sag; p.chest = 90 - a - sag * 1.25; p.head = p.chest - 8; }
  const legL = LEN.thigh + LEN.shin + 0.9, aa = (a - sag) * Math.PI / 180;
  p.hip = [ankle[0] + legL * Math.cos(aa), ankle[1] + legL * Math.sin(aa), 0];
  return p;
}
const toes = (z) => ({ a: [0, 16.5, z], pitch: 78, toe: 0 });
export const liegestuetz = {
  cam: [48, 7], wrongCam: [12, 4], tempo: [2, 0.25, 1.2, 0.4], fitBoth: true, thumb: 0.5, floor: [-22, 172, 52],
  muscles: { p: ['brust', 'trizeps'], s: ['schulter-v', 'bauch'] },
  pose(k, wrong) {
    const p = { ...prone([0, 16.5], 0, L(19.7, 5, k), wrong ? L(9, 13, k) : 0), knee: [0.1, -1, 0], foot: toes(8), protract: L(2, -2, k), hand: { a: [118, 4, 26], flat: [1, 0, 0.12], pole: [-1, 0.25, 0.75] } };
    return p;
  },
  mark: (J) => at(J.S.w, [J.S.f1, 4]),
};
export const plank = {
  cam: [34, 5], wrongCam: [10, 4], tempo: [1.9, 0.2, 1.9, 0.2], fitBoth: true, thumb: 0, floor: [-22, 172, 48],
  muscles: { p: ['bauch'], s: ['bauchseite', 'gesaess', 'schulter-v', 'quadrizeps'] },
  pose(k, wrong) {
    const p = { ...prone([0, 16.5], 0, 8.9, wrong ? L(13, 15, k) : 0), knee: [0.1, -1, 0], foot: toes(8), protract: 1, breath: k * 0.9, hand: { a: [0, 4, 18], flat: [1, 0, 0], pole: [-1, -1, 0] } };
    const s = shoulder(p), y = s[1] - 3.8, el = [s[0] - Math.sqrt(Math.max(0, 900 - y * y)), 3.8];
    p.hand.a = [el[0] + 25.9, 3.6, 18]; return p;
  },
  mark: (J) => at(J.S.w, [J.S.f1, 4]),
};

/* ---------- Aufwärmen ---------- */
const stand = (o = {}) => ({ hip: [0, 92.2, 0], pelvis: 2, chest: 2, head: 0, foot: { a: [0, 8.2, 11], yaw: 7 }, knee: [1, 0, 0.12], hand: { a: [6, 82, 25], pole: [-1, 0, 0.3] }, ...o });
export const marschieren = {
  cam: [36, 8], cycle: 1.5, thumb: 0.25, muscles: { p: ['quadrizeps'], s: ['waden', 'gesaess', 'bauch'] },
  pose(u) {
    const w = Math.sin(u * 2 * Math.PI), leg = (v) => { const h = sm(Math.max(0, v)); return { a: [L(0, 14, h) - 0, 8.2 + 38 * h, 10], pitch: 12 * h, yaw: 5 }; };
    const arm = (v) => ({ a: [L(4, 27, (v + 1) / 2), L(97, 112, (v + 1) / 2), 21], pole: [-1, -0.5, 0.2] });
    return stand({ foot: leg(w), footL: leg(-w), hand: arm(-w), handL: arm(w) });
  },
};
export const armkreisen = {
  cam: [48, 8], cycle: 2.6, thumb: 0.62, muscles: { p: ['schulter', 'schulter-v'], s: ['schulter-h', 'ruecken'] },
  pose(u) {
    const p = stand(), a = u * 2 * Math.PI, s = shoulder(p), r = ARM - 0.3;
    const d = V.norm([Math.sin(a), -Math.cos(a), 0.42]); p.shrug = 1.6 - 1.6 * Math.cos(a);
    const s2 = shoulder(p); p.hand = { a: at(s2, [d, r]), pole: [-Math.cos(a), -Math.sin(a), 0.2] }; return p;
  },
};
export const hueftbeuge = {
  cam: [-30, 9], tempo: [2, 0.4, 1.6, 0.3], thumb: 0.95, muscles: { p: ['beinbeuger', 'gesaess'], s: ['rueckenstrecker'] },
  pose(k) { const p = rdl.pose(k, false); p.hand = { a: [L(9, 6, k), L(86, 52, k), 19], pole: [-1, 0.2, 0.4] };
    const s = shoulder(p), y = s[1] - Math.sqrt((ARM - 2) ** 2 - (p.hand.a[0] - s[0]) ** 2 - 1); p.hand.a[1] = y; return p; },
};
export const kniebeugeFrei = {
  cam: [52, 10], tempo: [2, 0.8, 1.5, 0.3], thumb: 0.9, muscles: { p: ['quadrizeps', 'gesaess'], s: ['adduktoren'] },
  pose(k) { const p = squatPose(k), s = shoulder(p); p.hip[0] += L(2, -6, k); const t = shoulder(p), a = L(8, 88, sm(k * 1.4)) * Math.PI / 180;
    p.hand = { a: [t[0] + Math.sin(a) * (ARM - 2), t[1] - Math.cos(a) * (ARM - 2), L(24, 15, k)], pole: [-0.3, -1, 0.5] }; return p; },
};

/* ---------- Bausteine für den Katalog ---------- */
const reach = (s, d, r) => at(s, [V.norm(d), r]);
const rad = (g) => g * Math.PI / 180;
const FULL = ARM - 0.5;
// Hände hängen unter den Schultern (Stange, Kurzhantel, Kettlebell)
function hang(p, x, z, r = FULL, pole = [-1, 0, 0.35]) { const s = shoulder(p); const y = s[1] - Math.sqrt(Math.max(0, r * r - (x - s[0]) ** 2 - (z - s[2]) ** 2)); p.hand = { a: [x, y, z], pole }; return p; }
const bar = (o) => (k, J) => barbell([J.fistR[0], J.fistR[1], 0], o);
const X = [1, 0, 0], Y = [0, 1, 0];
const dbs = (ax) => (k, J) => ['R', 'L'].map((s) => kurzhantel('kh' + s, J['fist' + s], ax));
const kbs = (dir) => (k, J) => ['R', 'L'].map((s) => kugelhantel('kb' + s, J['fist' + s], dir, X));
const flachbank = (y = 44) => ({ key: 'bank', at: [-14, y - 4, 0], z: -900, shapes: [shape.box([-14, y - 2.5, 0], [44, 2.8, 16], 'pad'), shape.box([-46, y / 2 - 2, 0], [2, y / 2 - 2, 12], 'frame'), shape.box([18, y / 2 - 2, 0], [2, y / 2 - 2, 12], 'frame')] });
const sitz = (lehne = -8) => ({ key: 'sitz', at: [-30, 40, 0], z: -900, shapes: [shape.box([-2, 20, 0], [3, 20, 3], 'frame'), shape.box([4, 43.5, 0], [18, 2.8, 15], 'pad'), shape.slab(at([-13, 47, 0], [upOf(lehne), 26]), upOf(lehne), 26, fwdOf(lehne), 2.4, Z, 13, 'pad')] });
const turm = (x, z = 0, h = 98) => ({ key: 'turm' + x + z, at: [x, 60, z], shapes: [shape.box([x, h, z + 9], [2.2, h, 1.8], 'frame'), shape.box([x, h, z - 9], [2.2, h, 1.8], 'frame'), shape.box([x, 24, z], [4.5, 16, 7], 'plate')] });
const sit = (o = {}) => ({ hip: [0, 55.5, 0], pelvis: -4, chest: -6, head: -2, foot: { a: [43, 8.2, 14], yaw: 6 }, knee: [0.2, 1, 0.15], hand: { a: [10, 60, 26], pole: [-1, 0, 0.3] }, ...o });
const lie = (y, o = {}) => ({ hip: [12, y + 9.5, 0], pelvis: y ? -80 : -86, chest: y ? -95 : -92, head: -88, foot: { a: [y ? 44 : 52, 8.2, y ? 25 : 14], yaw: 10 }, knee: [0.4, 1, 0.15], hand: { a: [20, y + 6, 26], pole: [0, -1, 1] }, ...o });
const hinge = (k, tief = 73, o = {}) => ({ hip: [L(-1, -23, k), L(92.2, 83, k), 0], pelvis: L(2, tief, k), chest: L(2, tief, k), head: L(2, tief * 0.8, k), foot: { a: [0, 8.2, 11], yaw: 6 }, knee: [1, 0, 0.08], ...o });
const rund = (p, k, g = 34) => { p.pelvis -= g * 0.7 * k; p.chest += g * k; p.head = p.chest; return p; }; // runder Rücken als Fehler
const quad = (o = {}) => ({ hip: [0, 47.5, 0], pelvis: 86, chest: 88, head: 84, foot: { a: [-41.5, 6, 9], pitch: 178 }, knee: [1, -0.4, 0], hand: { a: [44, 4, 17], flat: [1, 0, 0], pole: [-1, 0, 0.4] }, ...o });
const puls = (u) => [sm(1 - Math.abs(u * 4 - 1)), sm(1 - Math.abs(u * 4 - 3))]; // abwechselnd rechts, links
const back = (J) => at(J.S.c, [J.S.f3, -7]), belly = (J) => at(J.S.w, [J.S.f1, 6]);
const mv = (cam, wrongCam, tempo, pose, gear, mark, o = {}) => ({ cam, wrongCam, ...(typeof tempo === 'number' ? { cycle: tempo } : { tempo }), pose, gear, mark, thumb: 0.85, ...o });
const T1 = [2.1, 0.3, 1.4, 0.4], T2 = [1.3, 0.4, 2, 0.4], TH = [1.9, 0.2, 1.9, 0.2];

export const M = { kniebeuge, rdl, bankdruecken, latzug, liegestuetz, plank };

/* ----- Knie-dominant ----- */
const squatFree = (k, o = {}) => { const pitch = L(2, o.pitch ?? 26, k); return { hip: [L(-1, o.back ?? -17, k), L(91.6, o.tief ?? 49, k), 0], pelvis: pitch, chest: pitch - 2 * k, head: pitch * 0.5, foot: { a: [0, 8.2, o.z ?? 17], yaw: o.yaw ?? 16 }, knee: [1, 0, o.out ?? 0.42] }; };
M.frontkniebeuge = mv([48, 9], [38, 8], T1, (k, w) => {
  const p = squatFree(k, { pitch: w ? 52 : 24 }), f = (q) => { const S = spine(q); return at(S.n, [S.up3, -4.5], [S.f3, 10.5]); };
  p.hip[0] = (w ? 14 : 6) - f(p)[0] + p.hip[0]; const b = f(p); p.hand = { a: [b[0], b[1], 29], pole: w ? [0.5, -1, 0.3] : [1, -0.12, 0.25] }; return p;
}, (k, J) => { const S = J.S, b = at(S.n, [S.up3, -4.5], [S.f3, 10.5]); return barbell([b[0], b[1], 0]); }, (J) => J.elR);
M.goblet = mv([50, 9], [8, 6], T1, (k, w) => { const p = squatFree(k, { pitch: w ? 50 : 22, back: w ? -22 : -15 }); if (w) p.chest += 22 * k; const S = spine(p), c = at(S.n, [S.up3, -10], [S.f3, 17]); p.hand = { a: [c[0], c[1], 5], pole: [0.1, -1, 0.5] }; return p; },
  (k, J) => [kugelhantel('kb', [J.fistR[0], J.fistR[1], 0], [0, -1, 0])], back);
M.beinpresse = mv([18, 10], [8, 6], T1, (k, w) => {
  const d = V.norm([1, 0.9, 0]), hip = [0, 40, 0], c = at(hip, [d, L(81, w ? 40 : 50, k)]);
  return { hip: w ? at(hip, [d, 5 * k]) : hip, pelvis: w ? -52 + 26 * k : -52, chest: -48, head: -36, foot: { a: [c[0], c[1], 15], pitch: -138, yaw: 0 }, knee: [-1, 1, 0.35], hand: { a: [6, 30, 26], pole: [-1, -0.4, 0.4] } };
}, (k, J) => { const d = V.norm([1, 0.9, 0]), q = V.norm([-0.9, 1, 0]), c = at([J.ankleR[0], J.ankleR[1], 0], [d, 7.5], [q, 4]), b = upOf(-50), n = fwdOf(-50);
  return [{ key: 'schiene', at: [40, 40, 0], z: -950, shapes: [shape.rod([12, 22, 26], [96, 98, 26], 1.8, 'frame'), shape.rod([12, 22, -26], [96, 98, -26], 1.8, 'frame'), shape.slab([-2, 27, 0], X, 12, Y, 2.6, Z, 16, 'pad'), shape.slab(at([-4, 34, 0], [b, 30], [n, -10]), b, 32, n, 2.6, Z, 16, 'pad')] },
    { key: 'platte', at: c, bias: 30, shapes: [shape.slab(c, d, 1.6, q, 19, Z, 27, 'plate')] }]; }, (J) => J.S.w, { floor: [-55, 95, 40] });
M.beinstrecker = mv([32, 8], [10, 6], T2, (k, w) => { const t = rad(L(-12, w ? 60 : 82, k)), kn = [41.5, 56]; return sit({ hip: [w ? 6 * k : 0, w ? 55.5 + 7 * k : 55.5, 0], pelvis: w ? L(-8, -26, k) : -8, chest: w ? L(-10, -30, k) : -10, foot: { a: [kn[0] + 41.5 * Math.sin(t), kn[1] - 41.5 * Math.cos(t), 10], pitch: -t * 57.3 }, knee: [0, 1, 0.05], hand: { a: [2, 48, 24], pole: [-1, 0, 0.3] } }); },
  (k, J) => [sitz(-10), { key: 'rolle', at: J.ankleR, bias: 6, shapes: [shape.rod([J.ankleR[0], J.ankleR[1], -17].map((v, i) => v + [Math.cos(rad(L(-12, 82, k))) * 6, Math.sin(rad(L(-12, 82, k))) * 6, 0][i]), [J.ankleR[0], J.ankleR[1], 17].map((v, i) => v + [Math.cos(rad(L(-12, 82, k))) * 6, Math.sin(rad(L(-12, 82, k))) * 6, 0][i]), 4.2, 'pad')] }], (J) => J.hipR, { floor: [-40, 90, 40] });
const split = (k, w, o = {}) => ({ hip: [L(-4, o.hx ?? -6, k), L(o.y0 ?? 82, o.y1 ?? 50, k), 0], pelvis: w ? 4 + 36 * k : 6, chest: w ? 4 + 40 * k : 6, head: 2, foot: { a: [30, 8.2, 10], yaw: 3 }, footL: { a: [-46, 20.5, -10 * -1], pitch: 52, toe: 0 }, knee: [1, 0, 0.06], kneeL: [1, -0.5, 0.05], ...o.p });
M.splitsquat = mv([40, 8], [6, 5], T1, (k, w) => { const p = split(k, w); const s = shoulder(p); return hang(p, s[0], 27); }, dbs(X), back);
M.bulgarisch = mv([40, 8], [6, 5], T1, (k, w) => { const p = split(k, w, { y0: 86, y1: 55, hx: -10, p: { footL: { a: [-60, 53, 9], pitch: 150, toe: 178 } } }); const s = shoulder(p); return hang(p, s[0], 27); }, (k, J) => [{ key: 'bank', at: [-62, 20, 0], z: -900, shapes: [shape.box([-66, 40, 0], [14, 3, 30], 'pad'), shape.box([-66, 18, 22], [3, 18, 2], 'frame'), shape.box([-66, 18, -22], [3, 18, 2], 'frame')] }, ...dbs(X)(k, J)], back, { floor: [-85, 55, 44] });
M.stepup = mv([42, 9], [84, 8], [1.6, 0.4, 1.9, 0.4], (k, w) => { const q = sm(k); const p = { hip: [L(-4, 26, q), L(90, 131.5, q), 0], pelvis: L(16, 3, q), chest: L(16, 3, q), head: 2, foot: { a: [28, 48.2, 9], yaw: 4 }, footL: { a: [L(-8, 25, sm(k * 1.15 - 0.1)), L(8.2, 50, q), 9], pitch: 24 * Math.sin(Math.PI * q) }, knee: [1, 0, w ? L(-0.55, -0.1, q) : 0.1], kneeL: [1, 0, 0.1] }; const s = shoulder(p); return hang(p, s[0], 27); },
  (k, J) => [{ key: 'box', at: [34, 20, 0], z: -900, shapes: [shape.box([36, 21.3, 0], [21, 21.3, 26], 'pad')] }, ...dbs(X)(k, J)], (J) => J.kneeR, { thumb: 0.15 });
M.kniebeuge_frei = { ...kniebeugeFrei, wrongCam: [84, 8], pose(k, w) { const p = kniebeugeFrei.pose(k); if (w) p.knee = [1, 0, L(0.3, -0.2, sm(k * 1.3))]; return p; }, mark: (J) => J.kneeR };
M.ausfallschritt = mv([40, 8], [84, 8], [1.7, 0.2, 1.5, 0.4], (k, w) => { const q = sm(k), p = { hip: [L(0, -14, q), L(92, 51, q), 0], pelvis: 6 * q, chest: 6 * q, head: 2, foot: { a: [8, 8.2, 10], yaw: 4 }, footL: { a: [L(8, -62, q), 8.2 + 12.3 * q + 7 * Math.sin(Math.PI * q), 10], pitch: 52 * q, toe: 0 }, knee: [1, 0, w ? L(0.1, -0.5, q) : 0.08], kneeL: [1, -0.5 * q, 0.05] }; p.hand = { a: [p.hip[0] + 5, p.hip[1] + 4, 21], pole: [-0.6, 0.1, 1] }; return p; }, null, (J) => J.kneeR, { floor: [-80, 45, 44] });
M.wandsitzen = mv([36, 8], [8, 5], TH, (k, w) => ({ hip: [0, w ? 72 : 50.5, 0], pelvis: 0, chest: 0, head: 0, breath: k * 0.9, foot: { a: [w ? 30 : 42, 8.2, 13], yaw: 6 }, knee: [1, 0.4, 0.12], hand: { a: [2, w ? 72 : 60, 25], pole: [-1, 0, 0.3] } }), () => [{ key: 'wand', at: [-16, 70, 0], z: -900, shapes: [shape.box([-15, 78, 0], [2, 78, 44], 'pad')] }], (J) => J.hipR, { floor: [-13, 66, 44] });
M.sumo_kb = mv([64, 8], [84, 7], T1, (k, w) => { const p = squatFree(k, { pitch: 16, z: 34, yaw: 38, out: w ? L(0.9, 0.05, k) : 1.15, tief: 52, back: -12 }); p.hip[1] = L(86, 52, k); const s = shoulder(p); return hang(p, L(s[0] + 4, 6, k), 5, FULL, [-1, 0, 0.8]); }, (k, J) => [kugelhantel('kb', [J.fistR[0], J.fistR[1], 0])], (J) => J.kneeR);
M.band_kniebeuge = mv([50, 9], [84, 8], T1, (k, w) => { const p = squatFree(k, { pitch: 28, out: w ? L(0.3, -0.18, k) : 0.42 }), S = spine(p), c = at(S.n, [S.up3, -5], [S.f3, 13]); p.hand = { a: [c[0], c[1], 24], pole: [0.2, -1, 0.5] }; return p; }, (k, J) => ['R', 'L'].map((s) => seil('band' + s, J['ball' + s], J['fist' + s], 'band')), (J) => J.kneeR);

/* ----- Hüft-dominant ----- */
M.kreuzheben = mv([-38, 9], [-14, 6], [1.5, 0.4, 1.9, 0.35], (k, w) => { const q = 1 - k, p = { hip: [L(-1, -26, q), L(92.2, 60, q), 0], pelvis: L(2, 60, q), chest: L(2, 58, q), head: L(2, 40, q), foot: { a: [0, 8.2, 11], yaw: 8 }, knee: [1, 0, 0.14] }; if (w) { rund(p, q, 30); } return hang(p, L(12, 8, q), 25); }, bar(), back, { thumb: 0.25 });
M.kh_rdl = mv([-38, 9], [-14, 6], T1, (k, w) => { const p = hinge(k, 73); if (w) rund(p, k); return hang(p, L(14, 11, k), 19); }, dbs(Z), back);
M.kb_kreuzheben = mv([-40, 9], [-14, 6], T1, (k, w) => { const p = hinge(k, 64, { foot: { a: [0, 8.2, 16], yaw: 14 }, knee: [1, 0, 0.3] }); p.hip = [L(-1, -26, k), L(91.8, 70, k), 0]; if (w) rund(p, k, 30); return hang(p, L(13, 7, k), 5, FULL, [-1, 0, 0.8]); }, (k, J) => [kugelhantel('kb', [J.fistR[0], J.fistR[1], 0])], back);
M.kb_swing = mv([-36, 8], [-12, 5], [0.62, 0.12, 0.78, 0.06], (k, w) => { const q = 1 - k, p = hinge(q, w ? 40 : 62, { foot: { a: [0, 8.2, 16], yaw: 12 }, knee: [1, 0, 0.25] }); if (w) p.hip = [L(-1, -12, q), L(92, 62, q), 0]; const s = shoulder(p), g = rad(L(w ? 128 : 88, w ? -20 : -28, q)); p.hand = { a: [s[0] + Math.sin(g) * 56, s[1] - Math.cos(g) * 56, 4], pole: [-Math.cos(g), -Math.sin(g), 0.5] }; return p; }, (k, J) => { const d = V.norm(V.sub(J.fistR, J.shR)); return [kugelhantel('kb', [J.fistR[0], J.fistR[1], 0], V.norm([d[0], d[1], 0]))]; }, (J) => J.shR, { thumb: 0.3 });
M.band_hinge = mv([-38, 9], [-14, 6], T1, (k, w) => { const p = hinge(k, 70); if (w) rund(p, k); return hang(p, L(12, 10, k), 18); }, (k, J) => ['R', 'L'].map((s) => seil('band' + s, J['ball' + s], J['fist' + s], 'band')), back);
const bridge = (k, y, x, a0, a1, over) => { const a = rad(L(a0, a1, k)), S = [x, y, 0], hip = at(S, [[Math.cos(a), -Math.sin(a), 0], 46]), pit = -(90 - a * 57.3); return { hip, pelvis: pit - (over || 0) * k, chest: pit + (over || 0) * k, head: -80, foot: { a: [hip[0] * 0 + x + 46 + 40, 8.2, 14], yaw: 8 }, knee: [0.2, 1, 0.12] }; };
M.hipthrust = mv([26, 9], [6, 6], T2, (k, w) => { const p = bridge(k, 47, -38, 30, w ? -14 : 0, w ? 16 : 0); p.head = L(-50, -42, k); const S = spine(p), c = at(p.hip, [S.up1, 1], [S.f1, 13]); p.hand = { a: [c[0], c[1], 27], pole: [0, -0.6, 1] }; return p; }, (k, J) => { const c = at(J.pose.hip, [J.S.up1, 1], [J.S.f1, 13]); return [{ key: 'bank', at: [-44, 20, 0], z: -900, shapes: [shape.box([-50, 36, 0], [15, 3, 34], 'pad'), shape.box([-50, 16.5, 26], [3, 16.5, 2], 'frame'), shape.box([-50, 16.5, -26], [3, 16.5, 2], 'frame')] }, ...barbell([c[0], c[1], 0])]; }, (J) => J.S.w, { floor: [-70, 70, 44] });
M.glutebridge = mv([28, 9], [6, 5], T2, (k, w) => { const p = bridge(k, 11, -45, 1, w ? -38 : -27, w ? 18 : 0); p.head = -88; p.hand = { a: [8, 4, 26], flat: [1, 0, 0], pole: [0, -0.3, 1] }; return p; }, null, (J) => J.S.w, { floor: [-75, 62, 40] });
M.beinbeuger = mv([-24, 12], [-8, 6], T2, (k, w) => { const t = rad(L(8, 112, k)), lift = w ? 13 * k : 0, y = 67, kn = [-41, y - 3]; return { hip: [0, y + lift, 0], pelvis: w ? L(90, 118, k) : 92, chest: 90, head: 78, foot: { a: [kn[0] - 41.5 * Math.cos(t), kn[1] + 41.5 * Math.sin(t), 10], pitch: 90 + 90 - 90 * 1 + (90 - t * 57.3) * 1 - 90 + 90 }, knee: [-0.2, -1, 0], hand: { a: [62, 44, 20], pole: [0.2, -1, 0.5] } }; }, (k, J) => [{ key: 'liege', at: [10, 40, 0], z: -900, shapes: [shape.box([12, 54, 0], [50, 3, 15], 'pad'), shape.box([-20, 26, 0], [3, 26, 10], 'frame'), shape.box([45, 26, 0], [3, 26, 10], 'frame')] }, { key: 'rolle', at: J.ankleR, bias: 5, shapes: [shape.rod([J.ankleR[0] + 1, J.ankleR[1] + 5, -17], [J.ankleR[0] + 1, J.ankleR[1] + 5, 17], 4, 'pad')] }], (J) => J.hipR, { floor: [-90, 75, 40] });
M.kabel_hueftstrecken = mv([-42, 9], [-12, 6], T1, (k, w) => { const p = hinge(k, 66, { foot: { a: [0, 8.2, 17], yaw: 10 }, knee: [1, 0, 0.25] }); if (w) rund(p, k, 30); const s = shoulder(p), g = rad(L(2, -34, k)); p.hand = { a: [s[0] + Math.sin(g) * 58, s[1] - Math.cos(g) * 58, 4], pole: [-1, 0, 0.6] }; return p; }, (k, J) => [turm(-92, 0, 60), seil('seil', [-92, 28, 0], [J.fistR[0], J.fistR[1], 0])], back, { floor: [-98, 50, 40] });
M.rueckenstrecken = mv([-30, 8], [-10, 5], T1, (k, w) => { const d = [0.66, 0.751, 0], an = [-46, 24], hip = at([an[0], an[1], 0], [d, 84.6]), t = w ? L(12, 128, k) : L(41, 128, k); const p = { hip, pelvis: w ? L(28, 86, k) : L(41, 100, k), chest: t, head: t - 4, foot: { a: [an[0], an[1], 9], pitch: 38 }, knee: [1, -1, 0] }, S = spine(p), c = at(S.n, [S.up3, -11], [S.f3, 13]); p.hand = { a: [c[0], c[1], -7], pole: [S.f3[0] * 0.5 - S.up3[0], S.f3[1] * 0.5 - S.up3[1], 1] }; return p; }, () => [{ key: 'bock', at: [0, 40, 0], z: -900, shapes: [shape.slab([9, 72, 0], V.norm([0.66, 0.751, 0]), 12, V.norm([-0.751, 0.66, 0]), 3, Z, 15, 'pad'), shape.rod([10, 68, 0], [-6, 2, 0], 2, 'frame'), shape.slab([-52, 17, 0], [0.66, 0.751, 0], 1.6, V.norm([-0.751, 0.66, 0]), 12, Z, 18, 'frame'), shape.rod([-50, 14, 0], [4, 40, 0], 1.8, 'frame')] }], back, { floor: [-70, 60, 36] });
M.standwaage = mv([-40, 9], [-14, 6], T1, (k, w) => { const t = L(2, 74, k), p = { hip: [L(0, -10, k), L(92, 88, k), 0], pelvis: w ? t - 26 * k : t, chest: w ? t + 26 * k : t, head: t * 0.8, foot: { a: [0, 8.2, 7], yaw: 2 }, footL: { a: [L(-4, -88, k), L(12, 88, k), 9], pitch: L(10, 88, k) }, knee: [1, 0, 0.05], kneeL: [0.3, -1, 0] }; const s = shoulder(p); return hang(p, s[0] + 2, 20, 57); }, null, back, { floor: [-70, 55, 40] });

/* ----- Drücken, horizontal ----- */
const press = (y, z0, z1, o = {}) => (k, w) => { const p = lie(y, { protract: L(1.5, -1, k) }), s = shoulder(p), r = FULL - 0.8, top = s[1] + Math.sqrt(r * r - (z1 - 18) ** 2 - 9); p.hand = { a: [L(s[0] + 3, s[0] + (w ? 2 : o.x ?? 14), k), L(top, y + (o.tief ?? 27), k), L(z1, w ? z0 + 14 : z0, k)], pole: w ? [-0.1, -0.35, 1] : [0.5, -1, 0.45] }; return p; };
M.kh_bank = mv([60, 30], [90, 62], T1, press(44, 38, 22), (k, J) => [flachbank(), ...dbs(Z)(k, J)], (J) => J.elR, { floor: [-70, 66, 46], thumb: 0.6 });
M.kb_boden = mv([56, 26], [90, 62], T1, press(0, 36, 22, { tief: 34, x: 10 }), (k, J) => kbs([0.25, -0.6, 0].map((v, i) => [-0.35, -0.94, 0][i]))(k, J), (J) => J.elR, { floor: [-75, 66, 46], thumb: 0.6 });
M.schraegbank = mv([52, 14], [90, 30], T1, (k, w) => { const p = { hip: [8, 53, 0], pelvis: -44, chest: -50, head: -42, protract: L(1.5, -1, k), foot: { a: [48, 8.2, 22], yaw: 10 }, knee: [0.4, 1, 0.2], hand: {} }, s = shoulder(p), z = L(22, w ? 52 : 38, k); p.hand = { a: [L(s[0] + 4, s[0] + (w ? 2 : 13), k), L(s[1] + 59, s[1] + 13, k), z], pole: w ? [-0.1, -0.3, 1] : [0.5, -1, 0.5] }; return p; }, (k, J) => [{ key: 'bank', at: [-20, 30, 0], z: -900, shapes: [shape.slab(at([-2, 47, 0], [upOf(-50), 30], [fwdOf(-50), -6]), upOf(-50), 33, fwdOf(-50), 2.6, Z, 15, 'pad'), shape.box([10, 40, 0], [15, 2.8, 15], 'pad'), shape.box([8, 19, 0], [2.4, 19, 10], 'frame'), shape.box([-38, 26, 0], [2.4, 26, 10], 'frame')] }, ...dbs(Z)(k, J)], (J) => J.elR, { floor: [-62, 66, 44], thumb: 0.6 });
const vorn = (p, k, w, o = {}) => { const s = shoulder(p), z = o.z ?? 27; p.hand = { a: [L(s[0] + (o.x0 ?? 15), s[0] + Math.sqrt((FULL - 1) ** 2 - (z - 4 - 18) ** 2 - (o.y1 ?? 2) ** 2), k), L(s[1] + (o.y0 ?? -9), s[1] - (o.y1 ?? 2), k), L(z, z - 4, k)], pole: w ? [-0.2, 0.35, 1] : [-0.35, -0.8, 0.75] }; return p; };
M.brustpresse = mv([48, 10], [74, 12], [1.4, 0.3, 2, 0.4], (k, w) => vorn(sit({ pelvis: -6, chest: -8, protract: L(-1, 1.5, k) }), k, w), (k, J) => [sitz(-8), ...['R', 'L'].map((s) => ({ key: 'griff' + s, at: J['fist' + s], bias: 2, shapes: [shape.rod(at(J['fist' + s], [Y, -7]), at(J['fist' + s], [Y, 7]), 1.6, 'steel'), shape.rod(at(J['fist' + s], [Y, 7]), [-24, 152, J['fist' + s][2] * 1.3], 1.7, 'frame')] }))], (J) => J.elR);
const schritt = (p) => ({ ...p, foot: { a: [16, 8.2, 11], yaw: 5 }, footL: { a: [-22, 11, 11], pitch: 14, toe: 0 }, hip: [-3, 88.5, 0], kneeL: [1, 0, 0.1] });
M.kabel_fly = mv([62, 10], [84, 18], [1.5, 0.4, 2, 0.4], (k, w) => { const p = schritt(stand({ pelvis: 8, chest: 10, head: 4 })), s = shoulder(p), a = rad(L(w ? -24 : -4, 82, k)); const b = rad(L(10, 14, k)), r = 57, zc = Math.cos(a) * r; p.hand = { a: [s[0] + Math.sin(a) * r, s[1] - Math.sin(b) * r * 0.9, L(18 + zc * 0.93, 4, sm(k))], pole: [-0.6, -0.5, 0.8] }; const d = V.sub(p.hand.a, s); p.hand.a = reach(s, d, L(56, 55, k)); return p; }, (k, J) => [{ key: 'tR', at: [-14, 60, 112], shapes: turm(-14, 112).shapes }, { key: 'tL', at: [-14, 60, -112], shapes: turm(-14, -112).shapes }, seil('sR', [-14, 165, 112], J.fistR), seil('sL', [-14, 165, -112], J.fistL)], (J) => J.shR, { floor: [-45, 60, 110] });
M.band_druecken = mv([46, 9], [70, 28], [1.4, 0.3, 2, 0.4], (k, w) => vorn(schritt(stand({ pelvis: 5, chest: 6, head: 2 })), k, w), (k, J) => [seil('bandR', [-75, 124, 6], J.fistR, 'band'), seil('bandL', [-75, 124, -6], J.fistL, 'band'), { key: 'anker', at: [-77, 80, 0], shapes: [shape.box([-77, 70, 0], [2, 70, 3], 'frame')] }], (J) => J.elR, { floor: [-80, 62, 40] });
M.enge_liegestuetz = { ...liegestuetz, muscles: undefined, wrongCam: [78, 22], pose(k, w) { const p = liegestuetz.pose(k, false); p.hand = { a: [L(116, 116, k), 4, 15], flat: [1, 0, 0.05], pole: w ? [-0.35, 0.2, 1] : [-1, 0.2, 0.12] }; return p; }, mark: (J) => J.elR };

/* ----- Drücken, vertikal ----- */
const overhead = (p, k, w, o = {}) => { const s0 = shoulder(p), z0 = o.z0 ?? 26, z1 = o.z1 ?? 25; p.shrug = 4 * k; const s = shoulder(p), top = s[1] + Math.sqrt((FULL - 0.6) ** 2 - (z1 - 18) ** 2 - 4); p.hand = { a: [L(s0[0] + (o.x0 ?? 14.5), s[0] + (w && !o.lean ? 14 : 2), sm(k)), L(s0[1] + (o.y0 ?? 3), top - (w && !o.lean ? 3 : 0), k), L(z0, z1, k)], pole: o.pole || [0.6, -1, 0.35] }; return p; };
const hohl = (p, k) => { p.pelvis = L(2, 16, k); p.chest = L(0, -20, k); p.hip[0] = L(0, 9, k); p.head = -6; return p; };
const PV = [1.4, 0.35, 1.9, 0.35];
M.schulterdruecken = mv([42, 8], [4, 5], PV, (k, w) => { let p = stand({ head: 0, chest: L(-5, 0, k) }); if (w) p = hohl(p, L(0.5, 1, k)); return overhead(p, k, w, { lean: 1 }); }, bar(), (J) => J.S.w);
M.kh_schulter = mv([54, 8], [6, 5], PV, (k, w) => { const p = sit({ hip: [w ? 7 : 0, 55.5, 0], pelvis: w ? 2 : -8, chest: w ? -26 : -8 }); return overhead(p, k, w, { lean: 1, z0: 36, z1: 21, x0: 4, y0: 6, pole: [0.25, -1, 0.7] }); }, (k, J) => [sitz(-8), ...dbs(Z)(k, J)], (J) => J.S.w);
M.schulterpresse = mv([50, 8], [6, 5], PV, (k, w) => { const p = sit({ hip: [w ? 7 : 0, 55.5, 0], pelvis: w ? 2 : -8, chest: w ? -26 : -8 }); return overhead(p, k, w, { lean: 1, z0: 32, z1: 27, x0: 7, y0: 3, pole: [0.35, -1, 0.6] }); }, (k, J) => [sitz(-8), ...['R', 'L'].map((s) => ({ key: 'griff' + s, at: J['fist' + s], bias: 1, shapes: [shape.rod(at(J['fist' + s], [X, -6]), at(J['fist' + s], [X, 7]), 1.7, 'steel'), shape.rod(at(J['fist' + s], [X, -6]), [-34, 92, J['fist' + s][2] * 1.3], 1.8, 'frame')] }))], (J) => J.S.w);
M.kb_schulter = mv([48, 8], [84, 6], PV, (k, w) => { const p = stand(w ? { chestLat: -20 * L(0.5, 1, k), pelvisLat: -7 } : {}); overhead(p, k, false, { z0: 27, z1: 20, x0: 12, y0: 4 }); p.handL = { a: [4, 92, 25], pole: [-0.6, 0, 1] }; return p; }, (k, J) => [kugelhantel('kb', J.fistR, V.norm([-0.35, -0.9, L(0.6, 0.35, k)]), X)], (J) => J.S.c);
M.band_schulter = mv([44, 8], [4, 5], PV, (k, w) => { let p = stand({}); if (w) p = hohl(p, L(0.5, 1, k)); return overhead(p, k, w, { lean: 1, z0: 27, z1: 22, x0: 13 }); }, (k, J) => ['R', 'L'].map((s) => seil('band' + s, J['ball' + s], J['fist' + s], 'band')), (J) => J.S.w);
M.pike = mv([26, 7], [6, 5], T1, (k, w) => { const a = rad(w ? L(30, 22, k) : L(58, 47, k)), b = w ? L(14, 24, k) : L(50, 66, k), hip = [83.2 * Math.cos(a), 16.5 + 83.2 * Math.sin(a), 0]; const p = { hip, pelvis: 90 + b, chest: 90 + b, head: 90 + b, foot: { a: [0, 16.5, 10], pitch: 72, toe: 0 }, knee: [0.6, -1, 0], hand: {} }; const top = shoulder({ ...p, hip: [83.2 * Math.cos(rad(w ? 30 : 58)), 16.5 + 83.2 * Math.sin(rad(w ? 30 : 58)), 0], pelvis: 90 + (w ? 14 : 50), chest: 90 + (w ? 14 : 50) }); p.hand = { a: [top[0] + Math.sqrt(Math.max(0, 54 ** 2 - (top[1] - 4) ** 2 - 25)), 4, 23], flat: [1, 0, 0.1], pole: [-0.6, 0.3, 0.9] }; return p; }, null, (J) => J.hipR, { floor: [-20, 130, 44] });
M.seitheben = mv([66, 7], [86, 6], T2, (k, w) => { const p = stand({ shrug: w ? 6 * k : 0 }), s = shoulder(p), g = rad(L(9, w ? 122 : 86, k)); p.hand = { a: at(s, [[Math.sin(g) * 0.22, -Math.cos(g), Math.sin(g)], 0]), pole: [-1, -0.1, 0] }; p.hand.a = reach(s, [Math.sin(g) * 0.22 + 0.05, -Math.cos(g), Math.sin(g)], 59.5); return p; }, dbs(X), (J) => J.shR);

/* ----- Ziehen, horizontal ----- */
const zug = (p, k, h0, h1, w, pole = [-1, 0.45, 0.35]) => { p.protract = L(2.5, -2.5, k); const s = shoulder(p), a = [L(h0[0], h1[0], k), L(h0[1], h1[1], k), L(h0[2], h1[2], k)], d = V.sub(a, s), n = V.len(d); p.hand = { a: n > FULL ? reach(s, d, FULL) : a, pole }; return p; };
const T3 = [1.3, 0.4, 1.9, 0.35];
M.lh_rudern = mv([-34, 9], [-12, 6], T3, (k, w) => { const p = { ...hinge(0.86, 74), hip: [-19, 84, 0] }; if (w) rund(p, 1, 28); const s = shoulder(p), S = spine(p), b = at(S.c, [S.up3, -3], [S.f3, 13]); return zug(p, k, [s[0] - 2, s[1] - 60, 27], [b[0], b[1], 27], w); }, bar(), back);
M.kabelrudern = mv([-136, 11], [-14, 6], T3, (k, w) => { const t = w ? L(34, -28, k) : L(4, -4, k), p = sit({ hip: [0, 44, 0], pelvis: t * 0.7 - 2, chest: t, head: 0, foot: { a: [74, 34, 12], pitch: -72, yaw: 0 }, knee: [0.1, 1, 0.1] }), s = shoulder(p), S = spine(p), b = at(S.c, [S.up3, 0], [S.f3, 16]); return zug(p, k, [s[0] + 58, s[1] - 10, 9], [b[0], b[1], 9], w, [-1, -0.5, 0.25]); }, (k, J) => [{ key: 'bank', at: [0, 20, 0], z: -900, shapes: [shape.box([4, 32, 0], [28, 2.8, 14], 'pad'), shape.box([4, 14.5, 0], [3, 14.5, 10], 'frame')] }, turm(118, 0, 62), { key: 'platte', at: [84, 30, 0], bias: 0, shapes: [shape.slab([83, 33, 0], [0.31, 0.95, 0], 13, [0.95, -0.31, 0], 1.5, Z, 21, 'frame')] }, seil('seil', [118, 72, 0], [J.fistR[0], J.fistR[1], 0]), { key: 'griff', at: J.fistR, shapes: [shape.rod([J.fistR[0], J.fistR[1], -10], [J.fistR[0], J.fistR[1], 10], 1.5, 'steel')] }], back, { floor: [-45, 125, 40] });
M.kh_rudern = mv([34, 10], [-20, 6], T3, (k, w) => { const p = { hip: [-20, 82, 0], pelvis: 76, chest: 74, head: 64, twist: w ? 30 * k : 0, foot: { a: [-8, 8.2, 15], yaw: 8 }, footL: { a: [-26, 8.2, 12], yaw: 8 }, knee: [1, 0, 0.2] }; const s = shoulder(p), sl = shoulder(p, -1); zug(p, k, [s[0] + 2, s[1] - 60, 20], [s[0] - 27, s[1] - 9 + (w ? 12 : 0), 24], w); p.handL = { a: [sl[0] + 6, 48.5, 16], flat: [1, 0, 0], pole: [-1, 0, 0.3] }; return p; }, (k, J) => [{ key: 'bank', at: [34, 30, -14], z: -900, shapes: [shape.box([40, 41, -16], [32, 2.8, 14], 'pad'), shape.box([16, 19, -16], [2, 19, 10], 'frame'), shape.box([64, 19, -16], [2, 19, 10], 'frame')] }, kurzhantel('kh', J.fistR, X)], (J) => J.shR, { floor: [-50, 78, 42] });
M.kb_rudern = mv([-34, 9], [-12, 6], T3, (k, w) => { const p = { ...hinge(0.8, 68), hip: [-18, 84, 0] }; if (w) rund(p, 1, 28); const s = shoulder(p); return zug(p, k, [s[0] - 1, s[1] - 60, 20], [s[0] - 25, s[1] - 17, 24], w); }, kbs(), back);
M.bandrudern = mv([-138, 9], [-14, 6], T3, (k, w) => { const t = w ? L(20, -26, k) : 2, p = stand({ pelvis: t * 0.5, chest: t, head: 0, hip: [0, 90, 0] }), s = shoulder(p), S = spine(p), b = at(S.c, [S.up3, 4], [S.f3, 14]); return zug(p, k, [s[0] + 57, s[1] - 14, 14], [b[0], b[1], 21], w, [-1, -0.4, 0.3]); }, (k, J) => [seil('bandR', [118, 118, 3], J.fistR, 'band'), seil('bandL', [118, 118, -3], J.fistL, 'band'), { key: 'anker', at: [120, 80, 0], shapes: [shape.box([120, 72, 0], [2, 72, 3], 'frame')] }], back, { floor: [-40, 126, 40] });
M.rackrudern = mv([30, 10], [8, 5], T3, (k, w) => { const f = (g, sag) => { const a = rad(g), an = [70, 9], hip = [an[0] - 84.6 * Math.cos(a), an[1] + 84.6 * Math.sin(a) - sag, 0]; return { hip, pelvis: -(90 - g) - sag * 0.9, chest: -(90 - g) + sag * 0.9, head: -(86 - g), foot: { a: [an[0], an[1], 9], pitch: -96 }, knee: [0, 1, 0], hand: {} }; }; const p = f(L(17, 34, k), w ? 14 : 0); p.protract = L(2, -2, k); const e = f(34, 0), S = spine(e), b = at(S.n, [S.up3, -11], [S.f3, 14.5]); p.hand = { a: [b[0], b[1], 30], pole: [0.4, -1, 0.5] }; return p; }, (k, J) => [{ key: 'rack', at: [J.fistR[0], 60, 0], z: -900, shapes: [shape.box([J.fistR[0], 66, 58], [2.4, 66, 2.4], 'frame'), shape.box([J.fistR[0], 66, -58], [2.4, 66, 2.4], 'frame')] }, { key: 'stange', at: J.fistR, z: 60, shapes: [shape.rod([J.fistR[0], J.fistR[1], -66], [J.fistR[0], J.fistR[1], 66], 1.5, 'steel')] }], (J) => J.hipR, { floor: [-85, 85, 50] });
M.facepull = mv([-134, 10], [-20, 7], T3, (k, w) => { const t = w ? L(6, -20, k) : 0, p = stand({ pelvis: t * 0.4, chest: t, head: 0 }), s = shoulder(p); p.protract = L(2, -3, k); p.hand = { a: [L(s[0] + 54, s[0] + (w ? 14 : 6), k), L(s[1] + 14, s[1] + (w ? -14 : 14), k), L(9, w ? 20 : 29, k)], pole: w ? [-0.7, -1, 0.3] : [-0.4, 0.1, 1] }; const d = V.sub(p.hand.a, shoulder(p)); if (V.len(d) > FULL) p.hand.a = reach(shoulder(p), d, FULL); return p; }, (k, J) => [turm(112), seil('sR', [112, 162, 0], [L(J.fistR[0], 112, 0.18), J.fistR[1], 0]), seil('rR', [L(J.fistR[0], 112, 0.18), J.fistR[1], 0], J.fistR, 'band'), seil('rL', [L(J.fistR[0], 112, 0.18), J.fistR[1], 0], J.fistL, 'band')], (J) => J.elR, { floor: [-40, 118, 40] });
M.reversefly = mv([-46, 14], [-90, 12], T2, (k, w) => { const p = { ...hinge(0.86, 74), hip: [-19, 84, 0], shrug: w ? 5 * k : 0 }, s = shoulder(p), g = rad(L(4, w ? 50 : 82, k)); p.protract = L(2, -2, k); const s2 = shoulder(p); p.hand = { a: reach(s2, [L(0.04, w ? -0.5 : 0.08, k), -Math.cos(g), Math.sin(g)], w ? L(58, 46, k) : 57), pole: [-0.3, 0.7, 0.2] }; return p; }, dbs(X), (J) => J.elR);
const bauch = (k, o = {}) => ({ hip: [0, 11, 0], pelvis: 91, chest: L(89, 82, k), head: L(88, 84, k), foot: { a: [-83.6, 11, 9], pitch: 172, toe: 178 }, knee: [0, -1, 0], ...o });
M.t_heben = mv([-40, 24], [-10, 7], T2, (k, w) => { const p = bauch(k, w ? { chest: L(89, 54, k), head: L(88, 30, k) } : {}); p.protract = L(2, -3, k); const s = shoulder(p); p.hand = { a: reach(s, [0.05, L(-0.09, w ? 0 : 0.2, k), 1], 61), pole: [-0.2, 0.8, 0] }; return p; }, null, (J) => J.neck, { floor: [-100, 85, 78] });

/* ----- Ziehen, vertikal ----- */
M.latzug_eng = { ...latzug, muscles: undefined, wrongCam: [-22, 8], pose(k, w) { const p = latzug.pose(k, w), q = { ...p, shrug: 4, chest: -6, pelvis: -4.2, protract: 1 }, s = shoulder(q), S = spine(p), c = at(S.n, [S.up3, -9], [S.f3, 15]); p.hand = { a: [L(13, c[0], k), L(s[1] + 59.3, c[1], k), 13], pole: [0.75, -1, 0.15] }; return p; } };
M.klimmzug = mv([-142, 8], [-16, 5], [1.6, 0.35, 2.2, 0.4], (k, w) => { const by = 224, z = 34, q = w ? k * 0.45 : k; const p = { hip: [0, 0, 0], pelvis: L(4, w ? 24 : -8, k), chest: L(2, w ? 10 : -12, k), head: -4, shrug: L(5, -1.5, sm(q * 1.6)), protract: L(1, -1, k), foot: {}, knee: [1, 0, 0.1], hand: { a: [10, by, z], pole: [-0.2, -1, 0.35] } }; const s = shoulder(p), want = L(by - 59, by - 16, q); p.hip[1] = want - s[1]; p.hip[0] = L(8, -4, q) - s[0]; const kick = w ? 26 * k : 0; p.foot = { a: [p.hip[0] - 22 + kick * 1.6, p.hip[1] - 74 + kick, 9], pitch: 55 }; return p; }, () => [{ key: 'geruest', at: [10, 110, 0], z: -900, shapes: [shape.box([10, 114, 62], [2.6, 114, 2.6], 'frame'), shape.box([10, 114, -62], [2.6, 114, 2.6], 'frame')] }, { key: 'stange', at: [10, 224, 0], shapes: [shape.rod([10, 224, -64], [10, 224, 64], 1.6, 'steel')] }], (J) => J.kneeR, { floor: [-45, 55, 68] });
const knien = (o = {}) => ({ hip: [0, 47.5, 0], pelvis: 0, chest: 0, head: 0, foot: { a: [-41.5, 6, 9], pitch: 178 }, knee: [1, -0.2, 0], ...o });
M.band_latzug = mv([-140, 10], [-20, 7], T3, (k, w) => { const lean = w ? L(0, -34, k) : L(4, -4, k), p = knien({ pelvis: lean * 0.6, chest: lean, shrug: L(4, -1.5, k) }), s = shoulder(p), S = spine(p), c = at(S.n, [S.up3, -6], [S.f3, 14]); p.hand = { a: [L(s[0] + 12, c[0], k), L(s[1] + 54, c[1], k), L(24, 30, k)], pole: [-0.3, -1, 0.2] }; return p; }, (k, J) => [seil('bandR', [22, 206, 0], J.fistR, 'band'), seil('bandL', [22, 206, 0], J.fistL, 'band'), { key: 'anker', at: [30, 206, 0], z: -900, shapes: [shape.box([22, 208, 0], [2.4, 2.4, 46], 'frame')] }], (J) => J.S.c, { floor: [-60, 50, 44] });
M.kabel_ueberzug = mv([-132, 9], [-20, 6], T3, (k, w) => { const t = w ? L(20, 58, k) : 22, p = stand({ hip: [-8, 90.5, 0], pelvis: t, chest: t, head: 8 }), s = shoulder(p), g = rad(L(118, 14, k)); p.hand = { a: at(s, [[Math.sin(g), -Math.cos(g), 0], 58.5]), pole: [-0.2, 0.4, 1] }; p.hand.a[2] = 15; return p; }, (k, J) => [turm(96), seil('seil', [96, 186, 0], [J.fistR[0], J.fistR[1], 0]), { key: 'griff', at: J.fistR, shapes: [shape.rod([J.fistR[0], J.fistR[1], -22], [J.fistR[0], J.fistR[1], 22], 1.5, 'steel')] }], (J) => J.S.w, { floor: [-45, 102, 40] });
const ueberzug = (y) => (k, w) => { const p = lie(y, { shrug: 4 * k }); if (w) { p.pelvis = L(p.pelvis, p.pelvis + 22, k); p.chest = L(p.chest, p.chest - 16, k); p.hip[1] += 2 * k; } const s = shoulder(p), g = rad(L(4, y ? 84 : 76, k)); p.hand = { a: at(s, [[-Math.sin(g), Math.cos(g), 0], 58]), pole: [-Math.cos(g), -Math.sin(g), 0.9] }; p.hand.a[2] = 5; return p; };
M.kh_ueberzug = mv([34, 16], [6, 6], T1, ueberzug(44), (k, J) => { const d = V.norm(V.sub(J.fistR, J.shR)); return [flachbank(), kurzhantel('kh', at([J.fistR[0], J.fistR[1], 0], [V.norm([d[0], d[1], 0]), 7]), V.norm([d[0], d[1], 0]))]; }, (J) => J.S.c, { floor: [-85, 66, 44] });
M.kb_ueberzug = mv([34, 16], [6, 6], T1, ueberzug(0), (k, J) => { const d = V.norm([J.fistR[0] - J.shR[0], J.fistR[1] - J.shR[1], 0]); return [kugelhantel('kb', [J.fistR[0], J.fistR[1], 0], d)]; }, (J) => J.S.c, { floor: [-110, 66, 44] });
M.bauch_latzug = mv([-40, 24], [-10, 7], T2, (k, w) => { const p = bauch(1, w ? { chest: 56, head: 34 } : {}); p.shrug = L(4, -2, k); const s = shoulder(p); p.hand = { a: [L(s[0] + 53, s[0] - 4, k), s[1] + L(3, 1, k), L(30, 42, k)], pole: [-0.8, 0, 1] }; return p; }, null, (J) => J.neck, { floor: [-100, 115, 62] });

/* ----- Rumpf ----- */
M.seitstuetz = mv([152, 9], [166, 5], TH, (k, w) => { const th = w ? L(3, 1.5, k) : 17, hip = [83.2 * Math.cos(rad(th)), 0, 42 - 83.2 * Math.sin(rad(th))], lat = w ? -L(32, 34, k) : -17; const p = { hip, pelvis: 90, chest: 90, pelvisLat: w ? -10 : -17, chestLat: lat, breath: k * 0.8, foot: { a: [0, 0, 47], pitch: 90 }, footL: { a: [0, 0, -39], pitch: 90 }, knee: [0, -1, 0], hand: {} }; const s = shoulder(p); p.hand = { a: [s[0] + 2, s[1] - 25.8, s[2] + 29.8], flat: [0, -1, 0], pole: [0, 0, 1] }; p.handL = { a: [hip[0] + 6, -2, 14 - hip[2]], pole: [0.4, 0.4, 1] }; return p; }, null, (J) => J.S.w, { roll: 90, lift: 52, floor: [-22, 175, 40] });
const deadb = (u, w) => { const [r, l] = puls(u), m = Math.max(r, l); const leg = (q) => ({ a: [L(56, 92, q), L(52, 20, q), 9], pitch: -96 }); const p = { hip: [12, 10, 0], pelvis: w ? L(-86, -66, m) : -88, chest: w ? L(-92, -106, m) : -91, head: -88, foot: leg(r), footL: leg(l), knee: [-0.5, 1, 0] }; if (w) p.hip[1] += 2 * m; const s = shoulder(p), arm = (q) => { const g = rad(L(0, 80, q)); return { a: at(s, [[-Math.sin(g), Math.cos(g), 0], 58]), pole: [-Math.cos(g), -Math.sin(g), 0.6] }; }; p.hand = arm(l); p.handL = arm(r); return p; };
M.deadbug = mv([36, 13], [6, 5], 6, deadb, null, (J) => J.S.w, { thumb: 0.25, floor: [-100, 100, 40] });
M.birddog = mv([36, 10], [8, 5], 6, (u, w) => { const [r, l] = puls(u), m = Math.max(r, l), p = quad({ pelvis: w ? L(86, 74, m) : 86, chest: w ? L(88, 104, m) : 88 }); const leg = (q) => ({ a: [L(-41.5, -84, q), L(6, w ? 66 : 47, q), 9], pitch: L(178, 90, q) }), s = shoulder(p), arm = (q) => ({ a: [L(44, s[0] + 56, q), L(5, s[1] + 2, q), 17], pole: [L(-1, -0.4, q), L(0, -1, q), 0.35] }); p.foot = leg(r); p.footL = leg(l); p.hand = arm(l); p.handL = arm(r); return p; }, null, (J) => at(J.S.w, [J.S.f1, 5]), { thumb: 0.25, floor: [-95, 110, 40] });
M.hollow = mv([30, 9], [6, 5], TH, (k, w) => { const p = { hip: [0, 10, 0], pelvis: w ? -72 : -92, chest: w ? -98 : L(-70, -68, k), head: w ? -92 : -62, breath: k * 0.6, foot: { a: [82, w ? 34 : 27, 6], pitch: -20 }, knee: [0, 1, 0] }, s = shoulder(p), u = spine(p).up3; p.hand = { a: at(s, [V.norm([u[0], u[1] + 0.12, 0]), 58]), pole: [0, -1, 0.6] }; return p; }, null, (J) => J.S.w, { floor: [-115, 100, 40] });
M.crunch = mv([34, 10], [8, 5], T2, (k, w) => { const c = L(-91, w ? -62 : -52, k), p = lie(0, { pelvis: -89, chest: c, head: w ? c + 44 * k : c + 4 }); p.hip = [12, 10, 0]; const S = spine(p), h = w ? upOf(c + 40 * k) : S.up3, q = at(S.n, [S.up3, 4], [h, 8]); p.hand = { a: [q[0], q[1], 13], pole: [S.up3[0] * 0.6, S.up3[1] * 0.6, 1] }; return p; }, null, (J) => J.neck, { floor: [-75, 72, 40] });
M.beinheben = mv([30, 10], [6, 5], [2.2, 0.2, 1.5, 0.3], (k, w) => { const t = L(86, w ? 6 : 22, k), p = { hip: [12, 10 + (w ? 4 * k : 0), 0], pelvis: w ? L(-88, -62, k) : -90, chest: w ? L(-91, -104, k) : -91, head: -88, foot: { a: [12 + 84 * Math.cos(rad(t)), 10 + 84 * Math.sin(rad(t)), 7], pitch: -80 - t }, knee: [-0.6, 1, 0], hand: { a: [10, 4, 24], flat: [1, 0, 0], pole: [0, -0.2, 1] } }; return p; }, null, (J) => J.S.w, { thumb: 0.6, floor: [-75, 105, 40] });
M.bergsteiger = mv([36, 8], [8, 5], 3.4, (u, w) => { const [r, l] = puls(u), p = liegestuetz.pose(0, false); if (w) { p.pelvis += 22; p.chest = 100; p.hip = [68, 66, 0]; p.head = 90; } const leg = (q) => (q > 0.001 ? { a: [L(0, 62, q), L(16.5, w ? 38 : 30, q) + 6 * Math.sin(Math.PI * q), 8], pitch: L(78, 52, q), toe: L(0, 52, q) } : { a: [0, 16.5, 8], pitch: 78, toe: 0 }); p.foot = leg(r); p.footL = leg(l); p.knee = [0.6, -1, 0]; const s = shoulder(p); p.hand = { a: [w ? s[0] + 6 : 118, 4, 22], flat: [1, 0, 0.1], pole: [-1, 0.25, 0.75] }; return p; }, null, (J) => J.hipR, { thumb: 0.25, floor: [-22, 172, 48] });
const pallof = (b) => mv([58, 9], [84, 14], [1.5, 0.7, 1.5, 0.4], (k, w) => { const p = stand({ foot: { a: [0, 8.2, 16], yaw: 6 }, hip: [-1, 90, 0], twist: w ? -38 * k : 0 }), S = spine(p), c = at(S.n, [S.up3, -10]); const d = L(17, 55, k), a = at(c, [S.f3, d]); p.hand = { a: [a[0], a[1], a[2] + 3], pole: [-0.2, -0.8, 1] }; p.handL = { a: [a[0], a[1], -(a[2] - 3)], pole: [-0.2, -0.8, 1] }; return p; }, (k, J) => { const m = V.mix(J.fistR, J.fistL, 0.5); return [b ? { key: 'anker', at: [20, 60, -112], shapes: [shape.box([20, 66, -112], [2.4, 66, 2.4], 'frame')] } : { key: 't', at: [20, 60, -112], shapes: turm(20, -112, 90).shapes }, seil('zug', [20, 124, -108], m, b ? 'band' : 'cable')]; }, (J) => J.shL, { floor: [-45, 65, 112] });
M.pallof = pallof(false); M.band_pallof = pallof(true);
M.farmers = mv([38, 8], [84, 6], 1.5, (u, w) => { const a = Math.sin(u * 2 * Math.PI), leg = (v) => { const h = sm(Math.max(0, v)); return { a: [12 * h, 8.2 + 13 * h, 9], pitch: 8 * h }; }; const p = stand({ foot: leg(a), footL: leg(-a), ...(w ? { chestLat: 9 * a, pelvisLat: -4 * a, shrug: 3, chest: 16, head: 16 } : {}) }); const s = shoulder(p); hang(p, s[0], w ? s[2] + 6 : 25); if (w) { const l = shoulder(p, -1); p.handL = { a: [l[0], l[1] - 60, -l[2] + 6], pole: [-1, 0, 0.35] }; } return p; }, dbs(X), (J) => J.shR, { thumb: 0.25 });
M.kabelcrunch = mv([40, 9], [10, 5], T2, (k, w) => { const c = w ? L(14, 58, k) : L(10, 82, k), p = knien({ hip: [w ? L(0, -26, k) : -4, w ? L(47.5, 38, k) : 47, 0], pelvis: w ? L(14, 58, k) : L(10, 26, k), chest: c, head: c + 6 }), S = spine(p), q = at(S.n, [S.up3, 9], [S.f3, 9]); p.hand = { a: [q[0], q[1], 13], pole: [S.f3[0] - S.up3[0] * 0.5, S.f3[1] - S.up3[1] * 0.5, 0.6] }; return p; }, (k, J) => [turm(64), seil('zug', [64, 186, 0], [J.fistR[0], J.fistR[1] + 8, 0]), seil('rR', [J.fistR[0], J.fistR[1] + 8, 0], J.fistR, 'band'), seil('rL', [J.fistR[0], J.fistR[1] + 8, 0], J.fistL, 'band')], (J) => J.hipR, { floor: [-62, 70, 40] });

export const MOVES = { ...M, marschieren, armkreisen, hueftbeuge, kniebeugeFrei };
// Halteübungen und Startbilder
M.brustpresse.thumb = M.band_druecken.thumb = 0.15; M.kabel_fly.thumb = 0.1; M.schulterdruecken.thumb = M.kh_schulter.thumb = M.schulterpresse.thumb = M.band_schulter.thumb = M.kb_schulter.thumb = 0.55;
M.wandsitzen.thumb = 0; M.seitstuetz.thumb = 0; M.hollow.thumb = 0; M.pallof.thumb = M.band_pallof.thumb = 1;
