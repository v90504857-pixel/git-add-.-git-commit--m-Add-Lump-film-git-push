// The cast, in the locked look (one body plan, costume changes only).
// Hero marker: the engineer's round black bowler and tweed coat (a 1909 naval architect). Nobody else wears a hat.
import { CharSpec } from './draw';
const BASE = { eyes: 'half', mouth: 'line', brow: 0, armL: 0.3, armR: 0.3, legL: 0.05, legR: -0.05, bendL: 20, bendR: 20 } as const;
export const ENGINEER: CharSpec = {
  ...BASE, coat: '#8A6240', trousers: '#34343E', accent: '#C9A23A', outfit: 'tweed', hat: 'bowler', hatCol: '#26211E',
  boots: true, headShape: 'squircle', headTilt: 0.04, bodyShape: 'barrel', mustache: true, beard: '#4A3020', beardStyle: 'stache',
};
export const SAILOR = ENGINEER, KEEPER = ENGINEER;   // (the engine's other files import these names)
