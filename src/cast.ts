// Who stands where, with which face, at time t. One strong face per phrase, changed on its word and held (ACTING.md);
// dead still between accents, every action a slow wind-up, a short fast move, then a hold (LOOK_MOTION.md, act()).
// Nobody speaks on screen: the narrator carries every line, so the mouth stays shut.
import { CharSpec } from './draw';
import { ENGINEER } from './chars';
import { T, V3, shotNo, clamp, lerp, hullX, WALK, QUAY_Z, TANK_W } from './cues';

export type Actor = { id: string; spec: CharSpec; pos: V3; facing: 1 | -1; roll?: number; s?: number; noShadow?: boolean; lie?: boolean; air?: boolean; ground?: boolean; pivot?: number; deck?: string };
export const handWorld = (a: Actor, _cam: V3, _side: 'L' | 'R', _fwd = 0.03): V3 => [a.pos[0], a.pos[1] + 1.0, a.pos[2]];

type F = Partial<CharSpec>;
const MOOD: Record<string, F> = {
  deadpan: { eyes: 'half', mouth: 'line', brow: 0.05, headRot: 0.12, headDY: 2, look: 0 },
  intent: { eyes: 'half', mouth: 'line', brow: 0.5, headRot: 0.05, headDY: 3, look: 0.6 },
  puzzled: { eyes: 'dot', mouth: 'squiggle', brow: -0.45, headRot: 0.2, headDY: 4, look: 0 },
  grin: { eyes: 'arc', mouth: 'grin', brow: -0.3, headRot: -0.14, headDY: -3, look: 0 },
  smug: { eyes: 'half', mouth: 'smirk', brow: 0.25, headRot: -0.16, headDY: -2, look: 0.45 },
  bored: { eyes: 'line', mouth: 'line', brow: -0.1, headRot: 0.16, headDY: 3, look: 0 },
};
const face = (m: string, extra: F = {}): F => ({ ...MOOD[m], ...extra });
const life = (t: number, ph: number, k = 1): F => ({ __life: true, headDY: k * 1.0 * Math.sin(t * 2.1 + ph) } as F);
const mix = (base: CharSpec, ...fs: F[]): CharSpec => {
  const out = { ...base } as Record<string, unknown>;
  const adds: F[] = [];
  for (const f of fs) { if ((f as Record<string, unknown>).__life) { adds.push(f); continue; } for (const [k, v] of Object.entries(f)) out[k] = v; }
  for (const f of adds) for (const [k, v] of Object.entries(f)) if (k !== '__life') out[k] = ((out[k] as number | undefined) ?? 0) + (v as number);
  return out as CharSpec;
};
const beats = (t: number, list: [number, string, F?][]): F => { let cur: F = {}; for (const [a, m, x] of list) if (t >= a) cur = face(m, x ?? {}); return cur; };
const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const act = (t: number, at: number, wind = 0.3, hit = 0.14) => t < at - wind ? 0 : t < at ? -0.18 * ease((t - (at - wind)) / wind) : -0.18 + 1.18 * (1 - (1 - clamp((t - at) / hit)) ** 3);

export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t);
  const out: Actor[] = [];
  const id = (s: string) => s + n;
  const quay = (x: number, z = QUAY_Z + 1.6): V3 => [x, WALK.yard, z];
  const rim = (x: number, z = TANK_W + 0.85): V3 => [x, WALK.hall, z];
  const put = (pos: V3, spec: CharSpec) => out.push({ id: id('eng'), pos, facing: 1, ground: true, spec });
  switch (n) {
    case 3: // "1909 ... about to launch": small on the quay, pleased, the hull looming
      put(quay(hullX(t) - 3.6, QUAY_Z + 1.8), mix(ENGINEER, beats(t, [[0, 'deadpan', { look: -0.5 }], [T.launch, 'smug', { look: -0.3 }]]), { armR: 0.3, armL: 0.3 }, life(t, 0.3)));
      break;
    case 4: { // "wanted more speed, but wouldn't pay for a bigger engine": arms out wide on "bigger", then a flat look
      const sc = act(t, T.engine - 0.25, 0.3, 0.16);
      put(quay(hullX(t) - 4.5, QUAY_Z + 1.5), mix(ENGINEER, beats(t, [[0, 'intent', { look: 0.2 }], [T.engine, 'bored', { look: 0.4 }]]), { armL: lerp(0.3, 1.5, sc), armR: lerp(0.3, 1.5, sc), bendL: lerp(20, 35, sc), bendR: lerp(20, 35, sc) }, life(t, 0.7)));
      break;
    }
    case 5: // "tested models in a long water tank": he watches the model pass
      put(rim(-6, TANK_W + 0.9), mix(ENGINEER, beats(t, [[0, 'intent', { look: 0.7 }]]), { armR: 0.3, armL: 0.3 }, life(t, 0.2)));
      break;
    case 8: { // "He sharpened the bow anyway. It looked fast.": pencil up on "anyway", a grin on "fast"
      const sc = act(t, T.anyway, 0.3, 0.16);
      put(rim(2.9, TANK_W + 0.7), mix(ENGINEER, beats(t, [[0, 'intent', { look: 0.1 }], [T.fast, 'grin', { look: 0.2 }]]), { armR: lerp(0.3, 2.2, sc), bendR: lerp(20, 80, sc), armL: 0.3 }, life(t, 0.5)));
      break;
    }
    case 9: { // "But the tank didn't care.": deadpan, one slow blink-length stare, a shrug on "care"
      const sc = act(t, T.care, 0.3, 0.16);
      put(rim(-3.2, TANK_W + 0.9), mix(ENGINEER, beats(t, [[0, 'deadpan', { look: 0.7 }], [T.care, 'bored', { look: 0.3 }]]), { armL: lerp(0.3, 0.9, sc), armR: lerp(0.3, 0.9, sc) }, life(t, 0.9)));
      break;
    }
    case 14: { // "Then he remembered the old ram": the thought lands on "ram", a hand to the chin
      const sc = act(t, T.remembered + 0.55, 0.3, 0.16);
      put(rim(1.8, TANK_W + 0.7), mix(ENGINEER, beats(t, [[0, 'puzzled', { look: 0.2 }], [T.remembered + 0.55, 'grin', { look: 0.1 }]]), { armR: lerp(0.3, 2.5, sc), bendR: lerp(20, 100, sc), armL: 0.3 }, life(t, 0.4)));
      break;
    }
    case 16: { // "he bolted a round lump low on the nose": a wrench stroke on "bolted" and again on "lump"
      const w = (t * 1.2) % 1, st = w < 0.5 ? ease(w / 0.5) : 1 - ease((w - 0.5) / 0.5);
      put(rim(4.2, TANK_W + 0.55), mix(ENGINEER, beats(t, [[0, 'intent', { look: 0.4 }], [T.lump, 'grin', { look: 0.3 }]]), { armR: lerp(0.9, 1.5, st), bendR: lerp(30, 60, st), armL: 0.5 }, life(t, 0.6)));
      break;
    }
    case 17: // "and ran the tank": hands behind, waiting
      put(rim(-3.6, TANK_W + 0.9), mix(ENGINEER, beats(t, [[0, 'intent', { look: 0.7 }]]), { armL: 0.3, armR: 0.3 }, life(t, 0.3)));
      break;
    case 21: // "saves about twelve to fifteen percent of fuel": smug on the quay as the ship glides by
      put(quay(-35.5, QUAY_Z + 1.8), mix(ENGINEER, beats(t, [[0, 'smug', { look: 0.5 }]]), { armL: 0.3, armR: 0.3 }, life(t, 0.8)));
      break;
  }
  return out;
}
