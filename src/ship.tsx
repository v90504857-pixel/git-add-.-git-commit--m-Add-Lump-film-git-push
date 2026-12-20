// The ship and the water. Model units (hull length 5, bow +x); the parent group scales it (1 = tank model, 6 = battleship).
// The water is a hull-fixed displaced grid: a bow wave, a shoulder wave, a stern wave, a ram's wave, and the bulb's wave, which
// starts half a wavelength ahead of the bow so its crest sits where the bow wave has a trough: crest meets trough and they cancel.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { HULL, HullKind, clamp, shotNo, shotInfo, bulbMix, hullX } from './cues';

export const LAM = 0.9;                                   // the wavelength (model units)
const { L, B, draft, free } = HULL;
const BOW = L / 2, SHOULDER = 0.9, STERN = -L / 2 + 0.1;

// ---------- the wave field ----------
const src = (x: number, z: number, sx: number, A: number, w0: number, off = 0) => {
  if (A === 0) return 0;
  const d = sx - x, dd = Math.max(0, d - off);   // decay and spread count from the wave's own start, so the bulb's wave matches the bow's exactly
  if (d < 0) return A * Math.exp(-((d / (0.22 * LAM)) ** 2)) * Math.exp(-((z / w0) ** 2));
  const w = w0 + 0.07 * dd;
  return A * Math.cos((2 * Math.PI * d) / LAM) * Math.exp(-dd / (3.6 * LAM)) * Math.exp(-((z / w) ** 2));
};
export type Amps = { bow: number; sh: number; st: number; ram: number; bulb: number };
export const ampsAt = (t: number): Amps => {
  const n = shotNo(t), s = shotInfo(t), m = bulbMix(t);
  const kill = 1 - 0.78 * m;                            // with the bulb, the shoulder and stern waves shrink too
  const calm = s.hull === 'bulb' && n >= 17 ? 1 : 0;
  return {
    bow: 0.11 * s.amp[0], sh: 0.09 * s.amp[1] * (calm ? kill : 1), st: 0.1 * s.amp[2] * (calm ? kill : 1),
    ram: s.hull === 'ram' ? (n === 15 ? 0.1 : 0.035) : 0,
    bulb: s.hull === 'bulb' ? 0.11 * s.amp[0] * m : 0,
  };
};
export const waveH = (x: number, z: number, a: Amps, t: number) =>
  src(x, z, BOW, a.bow, 0.5) + src(x, z, SHOULDER, a.sh, 0.5) + src(x, z, STERN, a.st, 0.5) + src(x, z, BOW + 0.3, a.ram, 0.12) +
  src(x, z, BOW + 0.5 * LAM, a.bulb, 0.5, 0.5 * LAM) +
  0.0035 * (Math.sin(3.1 * x + 1.7 * z + 2 * t) + Math.sin(2.3 * x - 2.9 * z - 1.3 * t));

// ---------- the water ----------
const X0 = -4.2 * L, X1 = 1.3 * L;
export const Water: React.FC<{ t: number; wide: boolean; col: string; opacity: number }> = ({ t, wide, col, opacity }) => {
  const NX = 300, NZ = wide ? 70 : 52, ZW = wide ? 6.5 : 2.3;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NX + 1) * (NZ + 1) * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((NX + 1) * (NZ + 1) * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + 1, c = a + (NZ + 1), d = c + 1; idx.push(a, b, c, b, d, c); }
    g.setIndex(idx); return g;
  }, [NX, NZ]);
  const a = ampsAt(t);
  const P = geo.getAttribute('position') as THREE.BufferAttribute, C = geo.getAttribute('color') as THREE.BufferAttribute;
  const base = new THREE.Color(col), foam = new THREE.Color('#F4FBFF'), deep = new THREE.Color(col).multiplyScalar(0.62);
  const H = new Float32Array((NX + 1) * (NZ + 1));
  const at = (i: number, j: number) => i * (NZ + 1) + j;
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
    const x = X0 + (i / NX) * (X1 - X0), z = -ZW + (j / NZ) * 2 * ZW;
    H[at(i, j)] = waveH(x, z, a, t); P.setXYZ(at(i, j), x, H[at(i, j)], z);
  }
  const A0 = Math.max(0.02, a.bow, a.sh, a.st);
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(NX, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(NZ, j + 1);
    const gx = (H[at(i1, j)] - H[at(i0, j)]) / (((i1 - i0) / NX) * (X1 - X0)), gz = (H[at(i, j1)] - H[at(i, j0)]) / (((j1 - j0) / NZ) * 2 * ZW);
    const s = clamp((Math.hypot(gx, gz) - 0.2) * 2.2) + clamp((H[at(i, j)] - 0.7 * A0) / (0.3 * A0 + 1e-4)) * 0.35 * (A0 > 0.03 ? 1 : 0);
    const k = clamp(s) * 0.9, dp = clamp(-H[at(i, j)] / (A0 * 2)) * 0.5;
    const c = base.clone().lerp(deep, dp).lerp(foam, k); C.setXYZ(at(i, j), c.r, c.g, c.b);
  }
  P.needsUpdate = true; C.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  return <mesh geometry={geo} receiveShadow renderOrder={1} frustumCulled={false}><meshStandardMaterial vertexColors roughness={0.16} metalness={0.05} transparent opacity={opacity} envMapIntensity={1.6} /></mesh>;
};

// ---------- the hull ----------
const hullGeo = (navy: boolean) => {
  const NU = 72, NV = 16, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const hi = new THREE.Color(navy ? '#8E98A2' : '#B27B46'), lo = new THREE.Color(navy ? '#7A2C22' : '#6A3A22'), deck = new THREE.Color(navy ? '#6E7078' : '#D2B07C');
  const plan = (u: number) => u < 0.1 ? 0.55 + 4.5 * u : u <= 0.5 ? 1 : Math.pow(Math.max(0, 1 - ((u - 0.5) / 0.5) ** 2.1), 0.8);
  const sect = (v: number) => 0.22 + 0.78 * Math.pow(v, 0.55) * (1 + 0.09 * Math.max(0, v - draft / (draft + free)));
  const P = (u: number, v: number, side: number) => {
    const rake = u > 0.8 ? 0.05 * L * v * v * ((u - 0.8) / 0.2) : 0;
    return [(u - 0.5) * L + rake, -draft + v * (draft + free), side * (B / 2) * plan(u) * sect(v)];
  };
  const push = (p: number[], c: THREE.Color) => { pos.push(...p); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const grid: number[][][] = [[], []];
  [1, -1].forEach((side, si) => {
    for (let i = 0; i <= NU; i++) { grid[si][i] = []; for (let j = 0; j <= NV; j++) { const p = P(i / NU, j / NV, side); grid[si][i][j] = push(p, p[1] < 0.015 ? lo : hi); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = grid[si][i][j], b = grid[si][i + 1][j], c = grid[si][i][j + 1], d = grid[si][i + 1][j + 1]; if (side > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
  });
  // deck and transom get their own vertices (a hard edge)
  const dk: number[][] = [];
  for (let i = 0; i <= NU; i++) { const l = P(i / NU, 1, 1), r = P(i / NU, 1, -1); dk[i] = [push(l, deck), push(r, deck)]; }
  for (let i = 0; i < NU; i++) idx.push(dk[i][0], dk[i + 1][0], dk[i][1], dk[i + 1][0], dk[i + 1][1], dk[i][1]);
  const tr: number[][] = [];
  for (let j = 0; j <= NV; j++) { const l = P(0, j / NV, 1), r = P(0, j / NV, -1); const c = l[1] < 0.015 ? lo : hi; tr[j] = [push(l, c), push(r, c)]; }
  for (let j = 0; j < NV; j++) idx.push(tr[j][0], tr[j][1], tr[j + 1][0], tr[j + 1][0], tr[j][1], tr[j + 1][1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
};
let GEO: Record<string, THREE.BufferGeometry> = {};
const Mat: React.FC<{ c: string; metal?: number; r?: number }> = ({ c, metal = 0.1, r = 0.55 }) => <meshStandardMaterial color={c} roughness={r} metalness={metal} />;

export const Hull: React.FC<{ kind: HullKind; navy: boolean }> = ({ kind, navy }) => {
  const g = (GEO[navy ? 'n' : 'w'] ??= hullGeo(navy));
  const top = -draft + draft + free;                       // deck height
  const grey = navy ? '#9AA2AA' : '#C8A070', dark = navy ? '#4A4E56' : '#5A3A22';
  return (
    <group>
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={navy ? 0.5 : 0.35} metalness={navy ? 0.25 : 0.0} side={THREE.DoubleSide} /></mesh>
      {/* bridge, funnel, mast, two turrets: the same shapes in both scales so the model reads as the ship */}
      <mesh position={[0.5, top + 0.12, 0]} castShadow><boxGeometry args={[0.7, 0.24, 0.5]} /><Mat c={grey} /></mesh>
      <mesh position={[0.52, top + 0.32, 0]} castShadow><boxGeometry args={[0.36, 0.16, 0.34]} /><Mat c={grey} /></mesh>
      <mesh position={[-0.55, top + 0.28, 0]} castShadow><cylinderGeometry args={[0.13, 0.16, 0.56, 20]} /><Mat c={dark} /></mesh>
      <mesh position={[-0.55, top + 0.5, 0]}><cylinderGeometry args={[0.135, 0.135, 0.06, 20]} /><Mat c="#B03828" /></mesh>
      <mesh position={[0.62, top + 0.6, 0]} castShadow><cylinderGeometry args={[0.012, 0.016, 0.7, 8]} /><Mat c={dark} /></mesh>
      {[1.45, -1.7].map((x) => (
        <group key={x} position={[x, top, 0]}>
          <mesh position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.2, 0.22, 0.14, 24]} /><Mat c={grey} /></mesh>
          {[-0.06, 0.06].map((zz) => <mesh key={zz} position={[x > 0 ? 0.3 : -0.3, 0.1, zz]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.02, 0.022, 0.5, 10]} /><Mat c={dark} metal={0.4} /></mesh>)}
        </group>
      ))}
      {/* the bulb: a fat round lump low on the nose */}
      {kind === 'bulb' && <mesh position={[BOW - 0.02, -0.17, 0]} scale={[0.42, 0.14, 0.15]} castShadow><sphereGeometry args={[1, 36, 24]} /><meshStandardMaterial color={navy ? '#C8402E' : '#9A4A26'} roughness={0.4} metalness={0.15} /></mesh>}
      {/* the old ram: a steel spike at the waterline */}
      {kind === 'ram' && <mesh position={[BOW + 0.18, -0.06, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[0.07, 0.42, 20]} /><meshStandardMaterial color="#5C5F66" roughness={0.3} metalness={0.8} /></mesh>}
    </group>
  );
};
export const hullAt = (t: number) => hullX(t);
