// The sets: the shipyard basin (S1-4, S21-22: the battleship, the quay, the cranes) and the model-test tank hall (S5-20: a long
// water tank under a row of tall windows, a towing carriage on rails, wood panelling, drawings). The ship and the water are in ship.tsx.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, palette, sunDir, shotNo, shotInfo, hullX, todOf, lampPos, WALK, QUAY_Z, TANK_W, HULL } from './cues';
import { Actor } from './cast';
import { skyMaterial } from './nature';
import { plankTex, glowTex } from './tex2';
import { tm, canvasTex, stoneTex, tileTex } from './tex3';
import { Hull, Water } from './ship';

const Sky: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const pal = palette(t), sd = sunDir(t);
  const key = pal.zen + pal.hor + sd.map((v) => v.toFixed(2)).join();
  const mat = useMemo(() => skyMaterial({ zen: pal.zen, hor: pal.hor, sun: sd, sunCol: pal.sun, cover: pal.cover, belly: pal.belly, base: 1.1, thick: 1.0, scale: 0.9, off: [3.1, 1.7] }), [key]);
  (mat.uniforms.uOff.value as THREE.Vector2).set(3.1 + t * 0.004, 1.7);
  return <mesh position={cam} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[2500, 32, 16]} /></mesh>;
};
const Box: React.FC<{ p: V3; s: V3; m: THREE.Material; shadow?: boolean; recv?: boolean }> = ({ p, s, m, shadow = true, recv = true }) => (
  <mesh position={p} material={m} castShadow={shadow} receiveShadow={recv}><boxGeometry args={s} /></mesh>
);
const Plane: React.FC<{ p: V3; w: number; d: number; m: THREE.Material }> = ({ p, w, d, m }) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow><planeGeometry args={[w, d]} /></mesh>
);

// ---------------------------------------------------------------- the tank hall
const Hall: React.FC<{ t: number }> = ({ t }) => {
  const M = useMemo(() => ({
    floor: tm('hallfloor', plankTex('hallplank', '#8A6A48', 512, 128), { rep: [60, 8], rough: 0.5, bump: 1.6 }),
    wall: tm('hallwall', plankTex('hallpanel', '#6E5238', 512, 128), { rep: [30, 3], rough: 0.7, bump: 1.6 }),
    stone: tm('hallstone', stoneTex('hall', '#9C9484'), { rep: [40, 1], rough: 0.8 }),
    tile: tm('tanktile', tileTex(), { rep: [160, 6], rough: 0.4 }),
    steel: new THREE.MeshStandardMaterial({ color: '#5E646C', roughness: 0.35, metalness: 0.8 }),
    brass: new THREE.MeshStandardMaterial({ color: '#C8A04A', roughness: 0.3, metalness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: '#D8D2C4', roughness: 0.9 }),
    beam: tm('hallbeam', plankTex('hallbeam', '#4E3826', 512, 128), { rep: [20, 1], rough: 0.7 }),
    paper: new THREE.MeshStandardMaterial({ color: '#E8E0C8', roughness: 0.95 }),
  }), []);
  const hx = hullX(t), dusk = todOf(shotNo(t)) === 'dusk';
  const W = TANK_W, y0 = WALK.hall;
  const piers: number[] = []; for (let x = -44; x <= 44; x += 9) piers.push(x);
  return (
    <group>
      {/* floors, tank basin, coping and rails */}
      <Plane p={[0, y0, W + 6.6]} w={96} d={12.2} m={M.floor} />
      <Plane p={[0, y0, -(W + 6.6)]} w={96} d={12.2} m={M.floor} />
      <Plane p={[0, -1.4, 0]} w={96} d={2 * W} m={M.tile} />
      {[1, -1].map((k) => <Box key={k} p={[0, (y0 - 1.4) / 2, k * (W + 0.25)]} s={[96, y0 + 1.4, 0.5]} m={M.stone} />)}
      {[1, -1].map((k) => <Box key={'r' + k} p={[0, y0 + 0.03, k * (W + 0.1)]} s={[96, 0.06, 0.09]} m={M.steel} shadow={false} />)}
      <Box p={[48, -0.55, 0]} s={[0.5, 1.7, 2 * W]} m={M.stone} />
      <Box p={[-48, -0.55, 0]} s={[0.5, 1.7, 2 * W]} m={M.stone} />
      {/* the towing carriage: a gantry that rides the rails with the model, and the tow rod down to the deck */}
      <group position={[hx + 0.55, y0, 0]}>
        {[1, -1].map((k) => <Box key={k} p={[0, 0.75, k * (W + 0.1)]} s={[0.22, 1.5, 0.14]} m={M.steel} />)}
        <Box p={[0, 1.55, 0]} s={[0.3, 0.16, 2 * W + 0.4]} m={M.steel} />
        <Box p={[0, 1.2, 0]} s={[0.26, 0.5, 0.3]} m={M.brass} />
        {[1, -1].map((k) => <mesh key={'w' + k} position={[0, 0.07, k * (W + 0.1)]} rotation={[0, 0, Math.PI / 2]} material={M.steel}><cylinderGeometry args={[0.07, 0.07, 0.3, 16]} /></mesh>)}
      </group>
      {/* walls: the north wall solid, the south wall with a row of tall windows (the sun comes in through them), a roof */}
      <Box p={[0, 5.2, -(W + 12.6)]} s={[96, 10.4, 0.6]} m={M.wall} shadow={false} />
      <Box p={[0, 5.2, W + 12.6]} s={[96, 0.001, 0.001]} m={M.wall} shadow={false} recv={false} />
      {piers.map((x) => <Box key={'p' + x} p={[x, 5.2, W + 12.6]} s={[3.2, 10.4, 0.8]} m={M.wall} />)}
      {piers.slice(0, -1).map((x) => (
        <group key={'w' + x}>
          <Box p={[x + 4.5, 2.5, W + 12.6]} s={[5.8, 5, 0.8]} m={M.wall} />
          <Box p={[x + 4.5, 9.7, W + 12.6]} s={[5.8, 1.6, 0.8]} m={M.wall} />
          {[-1.9, 0, 1.9].map((d) => <Box key={d} p={[x + 4.5 + d, 7, W + 12.55]} s={[0.12, 4, 0.2]} m={M.beam} />)}
          <Box p={[x + 4.5, 7, W + 12.55]} s={[5.8, 0.12, 0.2]} m={M.beam} />
        </group>
      ))}
      <Box p={[-48, 5.2, 0]} s={[0.6, 10.4, 2 * W + 26]} m={M.wall} shadow={false} />
      <Box p={[48, 5.2, 0]} s={[0.6, 10.4, 2 * W + 26]} m={M.wall} shadow={false} />
      <Box p={[0, 10.7, 0]} s={[96, 0.4, 2 * W + 26]} m={M.beam} recv={false} />
      {Array.from({ length: 24 }, (_, i) => <Box key={'t' + i} p={[-44 + i * 4, 9.9, 0]} s={[0.3, 0.7, 2 * W + 25]} m={M.beam} shadow={false} />)}
      {/* props: the drawing tables along the north wall, a rolled plan, a model of a hull on a stand */}
      {[-14, -4, 6, 16].map((x) => (
        <group key={'tb' + x}>
          <Box p={[x, y0 + 0.45, -(W + 7)]} s={[3.2, 0.08, 1.4]} m={M.floor} />
          {[[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]].map(([a, b], i) => <Box key={i} p={[x + a, y0 + 0.22, -(W + 7) + b]} s={[0.1, 0.44, 0.1]} m={M.beam} />)}
          <Box p={[x, y0 + 0.51, -(W + 7)]} s={[2.4, 0.02, 1.0]} m={M.paper} shadow={false} />
        </group>
      ))}
      <mesh position={[3.4, y0 + 0.62, -(W + 6.4)]} rotation={[0, 0, Math.PI / 2]} material={M.paper} castShadow><cylinderGeometry args={[0.08, 0.08, 1.1, 14]} /></mesh>
      {/* the evening lamp over the bow (dusk only): a green-shaded brass lamp on a cord, lit */}
      {dusk && (
        <group position={lampPos(t)}>
          <mesh position={[0, 1.2, 0]} material={M.steel}><cylinderGeometry args={[0.012, 0.012, 2.4, 6]} /></mesh>
          <mesh material={new THREE.MeshStandardMaterial({ color: '#2E5A44', roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide })}><coneGeometry args={[0.32, 0.26, 24, 1, true]} /></mesh>
          <mesh position={[0, -0.12, 0]}><sphereGeometry args={[0.09, 16, 12]} /><meshBasicMaterial color="#FFE2A8" toneMapped={false} /></mesh>
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- the shipyard
const Yard: React.FC<{ t: number }> = ({ t }) => {
  const M = useMemo(() => ({
    quay: tm('quay', stoneTex('quay', '#B2AA98'), { rep: [300, 14], rough: 0.85 }),
    timber: tm('fender', plankTex('fender', '#5A4228', 512, 128), { rep: [60, 1], rough: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: '#6C727A', roughness: 0.45, metalness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: '#8A3228', roughness: 0.6 }),
    shed: tm('shed', canvasTex('shed', '#8C8678'), { rep: [8, 2], rough: 0.9 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2E3036', roughness: 0.5, metalness: 0.6 }),
    crate: tm('crate', plankTex('crate', '#9A7A50', 512, 128), { rep: [1, 1], rough: 0.8 }),
  }), []);
  const q = WALK.yard;
  const hx = hullX(t);
  return (
    <group>
      <Plane p={[hx, -0.05, 0]} w={4000} d={4000} m={new THREE.MeshStandardMaterial({ color: '#1E6E8E', roughness: 0.3, metalness: 0.1 })} />
      <Box p={[0, q / 2 - 1.2, QUAY_Z + 25]} s={[1400, q + 2.4, 50]} m={M.quay} />
      <Box p={[0, q - 0.35, QUAY_Z + 0.12]} s={[1400, 0.7, 0.35]} m={M.timber} />
      {Array.from({ length: 26 }, (_, i) => { const x = -300 + i * 24 + (i % 3) * 3; return (
        <group key={'b' + i}><mesh position={[x, q + 0.25, QUAY_Z + 1.2]} material={M.iron} castShadow><cylinderGeometry args={[0.3, 0.4, 0.5, 14]} /></mesh></group>); })}
      {/* the great gantry crane over the slip, sheds, chimneys: the yard behind the quay */}
      <group position={[hx - 60, q, QUAY_Z + 18]}>
        {[[-9, -4], [9, -4], [-9, 4], [9, 4]].map(([a, b], i) => <Box key={i} p={[a, 21, b]} s={[1.2, 42, 1.2]} m={M.red} />)}
        <Box p={[0, 42, 0]} s={[22, 2.2, 10]} m={M.red} />
        <Box p={[0, 40, 0]} s={[2, 3, 2]} m={M.iron} />
        <mesh position={[0, 30, 0]} material={M.iron}><cylinderGeometry args={[0.1, 0.1, 20, 6]} /></mesh>
      </group>
      {[-140, -70, 30, 110, 190].map((x, i) => <Box key={'sh' + i} p={[x, q + 6, QUAY_Z + 44]} s={[46, 12, 20]} m={M.shed} />)}
      {[-90, 60, 150].map((x, i) => <mesh key={'ch' + i} position={[x, q + 22, QUAY_Z + 55]} material={M.iron} castShadow><cylinderGeometry args={[2.2, 3, 44, 18]} /></mesh>)}
      {[[-20, 0], [-14, 1.4], [-8, 0], [30, 0.7]].map(([x, d], i) => <Box key={'cr' + i} p={[hx + x, q + 0.7, QUAY_Z + 6 + d]} s={[1.6, 1.4, 1.6]} m={M.crate} />)}
      {/* the far shore of the basin: a low line of sheds in the haze */}
      {[-200, -90, 20, 140, 260].map((x, i) => <Box key={'fs' + i} p={[x, 6, -170]} s={[60, 12, 20]} m={M.shed} shadow={false} />)}
    </group>
  );
};

// ---------------------------------------------------------------- everything
export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t, cam }) => {
  const info = shotInfo(t), hall = info.set === 'hall';
  const hx = hullX(t);
  const navy = !hall;
  return (
    <group>
      <Sky t={t} cam={cam} />
      {hall ? <Hall t={t} /> : <Yard t={t} />}
      {/* the still water beyond the wake: the tank's surface, or (in the yard) the basin plane above */}
      {hall && <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[96, 2 * TANK_W]} /><meshStandardMaterial color="#2A7FA0" roughness={0.2} /></mesh>}
      <group position={[hx, 0, 0]} scale={info.sc}>
        <Hull kind={info.hull} navy={navy} />
        <Water t={t} wide={!hall} col={hall ? '#2F86A8' : '#1E6E8E'} opacity={hall ? 0.9 : 0.34} />
      </group>
    </group>
  );
};
export const fxLights = (t: number): { pos: V3; col: string; i: number }[] => (todOf(shotNo(t)) === 'dusk' ? [{ pos: [lampPos(t)[0], lampPos(t)[1] - 0.15, lampPos(t)[2]], col: '#FFC27A', i: 16 }] : []);
