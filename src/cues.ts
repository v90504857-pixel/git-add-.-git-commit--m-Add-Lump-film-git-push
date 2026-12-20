// THE CONTRACT for "The Lump Under the Nose" (bulbous bow). Timing, sets, hull state, palettes, camera.
// Words come from src/words.json (forced alignment of the real voice take). Cuts, faces and camera moves hang on words.
import words from './words.json';

export const FPS = 30;
const WD = words as { w: string; s: number; e: number }[];
const s = (i: number) => WD[i].s, e = (i: number) => WD[i].e;
export const DURATION = Math.round((e(WD.length - 1) + 0.6) * FPS) / FPS;

// word anchors
export const T = {
  launch: s(28), speed: s(33), engine: s(40), tank: s(49), win: s(53), ram: s(56), anyway: s(68), fast: s(71), care: s(76),
  bow: s(78), shoulders: s(83), stern: s(88), piled: s(95), remembered: s(104), ownwave: s(117), lump: s(128), ran: s(134),
  dipped: s(140), rose: s(146), cancelled: s(152), percent: s(168), erases: s(179),
};
// first word of each shot (22 shots, about 2.2 s each)
const SHOT_WORDS = [0, 10, 19, 29, 41, 50, 55, 64, 72, 77, 82, 87, 92, 102, 114, 121, 133, 137, 147, 153, 158, 171];

// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => { const x = clamp(u); return x * x * (3 - 2 * x); };
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sprog = (t: number, a: number, b: number) => smooth(prog(t, a, b));
export type V3 = [number, number, number];
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const cutAt = (t: number) => (Math.floor(t * FPS) + 0.5) / FPS;

// ---------- cuts ----------
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SHOT_WORDS.map((i) => (i === 0 ? 0 : cutAt(s(i) - 0.08))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);

// ---------- the ship ----------
// Model units: hull length L = 5, beam 0.9, draft 0.28, freeboard 0.22. `sc` scales the whole ship (1 = the tank model, 6 = the
// battleship in the yard). Bow = +x. The tank runs along x, the camera side is +z.
export const HULL = { L: 5, B: 0.9, draft: 0.28, free: 0.22 };
export type SetId = 'yard' | 'hall';
export type Tod = 'yard' | 'hall' | 'dusk';
export type HullKind = 'sharp' | 'ram' | 'bulb';
// bow, shoulder, stern wave strength (1 = a full wave); the bulb's strength is bulbMix(t)
type Sh = { set: SetId; hull: HullKind; sc: number; x0: number; U: number; amp: [number, number, number]; tod: Tod };
const SH: Sh[] = [
  /* 1 hook: the lump under the nose   */ { set: 'yard', hull: 'bulb', sc: 6, x0: -40, U: 0.8, amp: [0.5, 0.4, 0.4], tod: 'yard' },
  /* 2 sharp bows cut water best       */ { set: 'yard', hull: 'sharp', sc: 6, x0: -44, U: 2.4, amp: [0.8, 0.7, 0.7], tod: 'yard' },
  /* 3 1909, about to launch           */ { set: 'yard', hull: 'sharp', sc: 6, x0: -18, U: 0.3, amp: [0.2, 0.2, 0.2], tod: 'yard' },
  /* 4 more speed, no bigger engine    */ { set: 'yard', hull: 'sharp', sc: 6, x0: -18, U: 0.0, amp: [0.1, 0.1, 0.1], tod: 'yard' },
  /* 5 tested models in a long tank    */ { set: 'hall', hull: 'sharp', sc: 1, x0: -14, U: 1.5, amp: [0.5, 0.4, 0.4], tod: 'hall' },
  /* 6 sharp bows should win           */ { set: 'hall', hull: 'sharp', sc: 1, x0: -9, U: 1.8, amp: [0.5, 0.4, 0.4], tod: 'hall' },
  /* 7 old ram-bow models ran easier   */ { set: 'hall', hull: 'ram', sc: 1, x0: -9, U: 1.8, amp: [0.35, 0.3, 0.3], tod: 'hall' },
  /* 8 sharpened the bow, looked fast  */ { set: 'hall', hull: 'sharp', sc: 1, x0: 2, U: 0.0, amp: [0, 0, 0], tod: 'hall' },
  /* 9 but the tank didn't care        */ { set: 'hall', hull: 'sharp', sc: 1, x0: -6, U: 2.2, amp: [0.9, 0.8, 0.8], tod: 'hall' },
  /* 10 the bow made a wave            */ { set: 'hall', hull: 'sharp', sc: 1, x0: -4, U: 1.8, amp: [1.0, 0.0, 0.0], tod: 'hall' },
  /* 11 the shoulders made a wave      */ { set: 'hall', hull: 'sharp', sc: 1, x0: -2, U: 1.8, amp: [0.0, 1.0, 0.0], tod: 'hall' },
  /* 12 the stern made a wave          */ { set: 'hall', hull: 'sharp', sc: 1, x0: 0, U: 1.8, amp: [0.0, 0.0, 1.0], tod: 'hall' },
  /* 13 at speed they piled up         */ { set: 'hall', hull: 'sharp', sc: 1, x0: -8, U: 2.2, amp: [1.0, 1.0, 1.0], tod: 'hall' },
  /* 14 remembered the old ram         */ { set: 'hall', hull: 'ram', sc: 1, x0: 4, U: 0.0, amp: [0, 0, 0], tod: 'hall' },
  /* 15 it made a wave of its own      */ { set: 'hall', hull: 'ram', sc: 1, x0: -8, U: 1.8, amp: [0.0, 0.0, 0.0], tod: 'hall' },
  /* 16 one quiet evening, bolts lump  */ { set: 'hall', hull: 'bulb', sc: 1, x0: 2, U: 0.0, amp: [0, 0, 0], tod: 'dusk' },
  /* 17 ran the tank                   */ { set: 'hall', hull: 'bulb', sc: 1, x0: -8, U: 1.8, amp: [1.0, 1.0, 1.0], tod: 'dusk' },
  /* 18 the lump's wave dipped         */ { set: 'hall', hull: 'bulb', sc: 1, x0: -4, U: 1.8, amp: [1.0, 1.0, 1.0], tod: 'dusk' },
  /* 19 crest met trough, cancelled    */ { set: 'hall', hull: 'bulb', sc: 1, x0: -3, U: 1.8, amp: [1.0, 1.0, 1.0], tod: 'dusk' },
  /* 20 less wave, less wasted power   */ { set: 'hall', hull: 'bulb', sc: 1, x0: -1, U: 1.8, amp: [1.0, 1.0, 1.0], tod: 'dusk' },
  /* 21 saves twelve to fifteen percent*/ { set: 'yard', hull: 'bulb', sc: 6, x0: -46, U: 2.4, amp: [1.0, 1.0, 1.0], tod: 'yard' },
  /* 22 closer: erases its own wave    */ { set: 'yard', hull: 'bulb', sc: 6, x0: -30, U: 2.0, amp: [1.0, 1.0, 1.0], tod: 'yard' },
];
export const shotInfo = (t: number) => SH[shotNo(t) - 1];
export const hullX = (t: number) => { const n = shotNo(t); return SH[n - 1].x0 + SH[n - 1].U * (t - cutOf(n)); };
// how much of the bow wave the bulb's own wave cancels (0 none, 1 all): it grows as the narration says "dipped ... cancelled"
export const bulbMix = (t: number) => {
  const n = shotNo(t);
  if (n < 17) return n === 1 ? 0.0 : 0;
  if (n === 17) return 0.0;
  if (n === 18) return lerp(0.25, 0.6, sprog(t, T.dipped, T.rose));
  if (n === 19) return lerp(0.6, 1, sprog(t, T.rose, T.cancelled + 0.3));
  return 1;
};
// the world and hull-relative points
export const WALK = { yard: 0.6, hall: 0.3 };   // the quay top / the tank rim above the water
export const QUAY_Z = 7.5;           // the quay edge in the yard (world metres, +z side)
export const TANK_W = 2.3;           // tank half width in the hall
export const hullPt = (t: number, p: V3): V3 => { const sc = shotInfo(t).sc; return [hullX(t) + p[0] * sc, p[1] * sc, p[2] * sc]; };

// ---------- light ----------
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; zen: string; hor: string; fog: string; elev: number; az: number; exp: number; fogNear: number; fogFar: number; cover: number; belly: string; cloud: string; amb: string; ambI: number; sea: string; seaFar: string };
const PALS: Record<Tod, Pal> = {
  yard: { sun: '#FFF0D2', sunI: 3.1, hemiTop: '#8C9CFF', hemiBot: '#6A5A8C', hemi: 1.0, zen: '#2E62C2', hor: '#D8E6F0', fog: '#C4D4E0', elev: 0.62, az: 0.5, exp: 1.8, fogNear: 80, fogFar: 700, cover: 0.3, belly: '#C8CCDC', cloud: '#F6F4F0', amb: '#DCDCFF', ambI: 0.5, sea: '#1E6E8E', seaFar: '#6FA4BE' },
  hall: { sun: '#FFE9C4', sunI: 4.2, hemiTop: '#8A94E0', hemiBot: '#5A4A70', hemi: 0.75, zen: '#3A6ACA', hor: '#D8E4F0', fog: '#9AA0B8', elev: 0.55, az: 0.35, exp: 1.7, fogNear: 25, fogFar: 160, cover: 0.3, belly: '#C8CCDC', cloud: '#F6F4F0', amb: '#C8C8F4', ambI: 0.45, sea: '#1E6E8E', seaFar: '#6FA4BE' },
  dusk: { sun: '#FFB070', sunI: 2.6, hemiTop: '#5A5CB0', hemiBot: '#2E2250', hemi: 0.5, zen: '#3A3C88', hor: '#F2A67A', fog: '#5A4E7A', elev: 0.16, az: 0.5, exp: 1.55, fogNear: 20, fogFar: 140, cover: 0.2, belly: '#D8A890', cloud: '#F8C8A0', amb: '#B0A0E8', ambI: 0.4, sea: '#2A4A78', seaFar: '#8A7AA8' },
};
export const todOf = (n: number): Tod => SH[n - 1].tod;
export const palette = (t: number): Pal => PALS[todOf(shotNo(t))];
export const sunDir = (t: number): V3 => { const p = palette(t); return [Math.sin(p.az) * Math.cos(p.elev) * 0.6, Math.sin(p.elev), Math.cos(p.az) * Math.cos(p.elev)]; };
// the practical lamp in the dusk shots: hangs over the bow of the model (tank hall)
export const lampPos = (t: number): V3 => [hullX(t) + 1.6, 2.6, 1.4];

// ---------- camera ----------
// Keys per shot (cut: true opens a shot); monotone Hermite through a shot's keys. Points are hull-relative in MODEL units (the
// helper H scales them with the ship). f = vertical fov (deg), ap = depth-of-field blur, fd = focus distance.
type Key = { t: number; p: V3; l: V3; f: number; r?: number; cut?: boolean; fd?: number; ap?: number; near?: number };
const K = (): Key[] => {
  const c = (n: number) => cutOf(n), end = (n: number) => cutOf(n + 1);
  const H = (n: number, t: number, p: V3): V3 => { const sc = SH[n - 1].sc; return [SH[n - 1].x0 + SH[n - 1].U * (t - cutOf(n)) + p[0] * sc, p[1] * sc, p[2] * sc]; };
  const k = (n: number, t: number, p: V3, l: V3, f: number, o: Partial<Key> = {}): Key => ({ t, p: H(n, t, p), l: H(n, t, l), f, ...o });
  return [
    // 1 the hook: low in front of the battleship's nose, the lump showing through the water; the lens rises
    k(1, c(1), [3.35, 0.06, 0.55], [2.8, -0.15, 0], 52, { cut: true, ap: 3 }),
    k(1, end(1), [3.1, 0.14, 1.0], [2.75, -0.15, 0], 46, { ap: 3 }),
    // 2 sharp bows: a long side pass, the stem slicing the water
    k(2, c(2), [1.0, 0.34, 3.3], [2.2, 0.3, 0], 44, { cut: true, ap: 6 }),
    k(2, end(2), [2.6, 0.44, 3.0], [2.5, 0.3, 0], 40, { ap: 6 }),
    // 3 1909: wide from the quay, the engineer small in front of the great hull
    k(3, c(3), [-0.5, 0.5, 4.8], [0.1, 0.5, 0], 52, { cut: true, ap: 6 }),
    k(3, end(3), [-0.1, 0.55, 4.2], [0.3, 0.55, 0], 46, { ap: 6 }),
    // 4 no bigger engine: the engineer big, the hull behind
    k(4, c(4), [-0.62, 0.33, 2.2], [-0.8, 0.31, 0.2], 44, { cut: true, ap: 12, fd: 4 }),
    k(4, end(4), [-0.68, 0.34, 2.0], [-0.84, 0.32, 0.2], 40, { ap: 12, fd: 4 }),
    // 5 the tank: from the far end, the model small in the long hall
    k(5, c(5), [-5.5, 0.9, 1.2], [4.0, 0.2, 0], 46, { cut: true, ap: 6 }),
    k(5, end(5), [-3.0, 0.8, 1.2], [4.5, 0.2, 0], 44, { ap: 6 }),
    // 6 sharp bows should win: side, low
    k(6, c(6), [0.8, 0.25, 2.4], [1.6, 0.1, 0], 46, { cut: true, ap: 6 }),
    k(6, end(6), [1.8, 0.28, 2.2], [1.9, 0.1, 0], 42, { ap: 6 }),
    // 7 the old ram-bow model
    k(7, c(7), [1.5, 0.22, 2.1], [2.0, 0.0, 0], 42, { cut: true, ap: 6 }),
    k(7, end(7), [2.4, 0.26, 1.7], [2.3, 0.0, 0], 38, { ap: 6 }),
    // 8 the engineer sharpens the bow
    k(8, c(8), [1.2, 0.5, 2.0], [1.5, 0.35, 0.6], 38, { cut: true, ap: 12, fd: 2.2 }),
    k(8, end(8), [1.3, 0.55, 1.7], [1.7, 0.4, 0.5], 34, { ap: 12, fd: 2.0 }),
    // 9 the tank doesn't care: the engineer deadpan, the model whooshing by
    k(9, c(9), [0.0, 0.55, 2.2], [0.8, 0.45, 0], 44, { cut: true, ap: 6 }),
    k(9, end(9), [0.4, 0.5, 2.3], [1.2, 0.35, 0], 40, { ap: 6 }),
    // 10 the bow wave: at the stem
    k(10, c(10), [2.0, 0.2, 1.4], [2.5, 0.06, 0], 42, { cut: true, ap: 5 }),
    k(10, end(10), [2.4, 0.26, 1.5], [2.5, 0.06, 0], 38, { ap: 5 }),
    // 11 the shoulders
    k(11, c(11), [0.6, 0.22, 1.6], [0.9, 0.04, 0], 42, { cut: true, ap: 5 }),
    k(11, end(11), [1.0, 0.26, 1.7], [0.9, 0.04, 0], 38, { ap: 5 }),
    // 12 the stern
    k(12, c(12), [-1.8, 0.24, 1.5], [-2.4, 0.04, 0], 42, { cut: true, ap: 5 }),
    k(12, end(12), [-2.3, 0.3, 1.7], [-2.6, 0.04, 0], 38, { ap: 5 }),
    // 13 piled up: high three-quarter over the whole wake
    k(13, c(13), [3.8, 2.3, 3.4], [-1.0, 0.0, 0], 46, { cut: true, ap: 4 }),
    k(13, end(13), [2.2, 2.7, 3.0], [-2.0, 0.0, 0], 46, { ap: 4 }),
    // 14 he remembers the ram: the engineer thinking, the ram model behind
    k(14, c(14), [1.8, 0.62, 2.1], [2.0, 0.5, 0.4], 42, { cut: true, ap: 12, fd: 2.3 }),
    k(14, end(14), [1.85, 0.64, 1.9], [2.05, 0.52, 0.4], 38, { ap: 12, fd: 2.1 }),
    // 15 the ram's own little wave
    k(15, c(15), [2.2, 0.16, 1.0], [2.6, -0.02, 0], 40, { cut: true, ap: 4 }),
    k(15, end(15), [2.6, 0.2, 1.2], [2.8, -0.02, 0], 36, { ap: 4 }),
    // 16 one quiet evening: he bolts the lump on, the lamp over the bow
    k(16, c(16), [2.6, 0.6, 1.9], [2.7, 0.3, 0.2], 40, { cut: true, ap: 10, fd: 2.0 }),
    k(16, end(16), [2.55, 0.5, 1.6], [2.75, 0.2, 0.2], 34, { ap: 10, fd: 1.8 }),
    // 17 he runs the tank: low in front of the nose
    k(17, c(17), [4.0, 0.2, 1.3], [2.5, -0.05, 0], 46, { cut: true, ap: 5 }),
    k(17, end(17), [3.7, 0.28, 1.6], [2.5, -0.05, 0], 44, { ap: 5 }),
    // 18 side macro on the bow: crest and trough
    k(18, c(18), [1.4, 0.22, 2.0], [2.4, 0.02, 0], 40, { cut: true, ap: 4 }),
    k(18, end(18), [2.0, 0.26, 2.0], [2.8, 0.02, 0], 36, { ap: 4 }),
    // 19 cancelled: the flat water behind
    k(19, c(19), [0.6, 0.5, 2.6], [-1.2, 0.0, 0], 46, { cut: true, ap: 4 }),
    k(19, end(19), [-0.4, 0.45, 2.6], [-2.0, 0.0, 0], 44, { ap: 4 }),
    // 20 less wave: glassy wake, high and wide
    k(20, c(20), [-1.2, 1.2, 3.4], [-3.0, 0.0, 0], 46, { cut: true, ap: 4 }),
    k(20, end(20), [-2.2, 1.5, 3.0], [-3.6, 0.0, 0], 46, { ap: 4 }),
    // 21 the big ship cruises, the calm wake: a sweep from the quay
    k(21, c(21), [-0.2, 0.42, 4.6], [0.4, 0.45, 0], 50, { cut: true, ap: 6 }),
    k(21, end(21), [0.5, 0.5, 4.0], [0.9, 0.5, 0], 44, { ap: 6 }),
    // 22 the closer: the lump through the water again, slow push
    k(22, c(22), [3.9, 0.22, 1.6], [2.4, -0.18, 0], 50, { cut: true, ap: 5 }),
    k(22, DURATION, [3.3, 0.3, 1.9], [2.35, -0.16, 0], 44, { ap: 5 }),
  ];
};
let KEYS: Key[] | null = null;
const keys = () => (KEYS ??= K());
const herm = (ks: Key[], t: number, get: (k: Key) => number) => {
  if (t <= ks[0].t) return get(ks[0]);
  if (t >= ks[ks.length - 1].t) return get(ks[ks.length - 1]);
  let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const k0 = ks[i], k1 = ks[i + 1], h = k1.t - k0.t, u = (t - k0.t) / h;
  const d = (j: number) => {
    if (j <= 0 || j >= ks.length - 1) return 0;
    const a = (get(ks[j]) - get(ks[j - 1])) / (ks[j].t - ks[j - 1].t), b = (get(ks[j + 1]) - get(ks[j])) / (ks[j + 1].t - ks[j].t);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const m0 = d(i) * h, m1 = d(i + 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(k0) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(k1) + (u3 - u2) * m1;
};
const shotOf = (t: number) => { const ks = keys(); let a = 0; for (let i = 0; i < ks.length; i++) if (ks[i].cut && ks[i].t <= t) a = i; let b = ks.length; for (let i = a + 1; i < ks.length; i++) { if (ks[i].cut) { b = i; break; } } return ks.slice(a, b); };
export const shotStart = (t: number) => shotOf(t)[0].t;
export const camAt = (t: number) => {
  const ks = shotOf(t);
  const gg = (f: (k: Key) => number) => herm(ks, t, f);
  const p: V3 = [gg((k) => k.p[0]), gg((k) => k.p[1]), gg((k) => k.p[2])];
  const l: V3 = [gg((k) => k.l[0]), gg((k) => k.l[1]), gg((k) => k.l[2])];
  const dist = Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]);
  return { p, l, f: gg((k) => k.f), r: gg((k) => k.r ?? 0), ap: gg((k) => k.ap ?? 10), fd: gg((k) => k.fd ?? dist), near: ks[0].near ?? 0.05 };
};
