import type { PieceId, Placement } from '@/content/fields';
import { HILLS, type Swatch, type WoodsLook } from '@/content/looks';

/**
 * A battle's woods and meadow (1.3.0's look pass), placed from its look (`content/looks.ts`) and a seed, so a battle
 * always looks the same and no two battles alike. Clumps and clearings come from a slow noise; nothing here is solid
 * or inside the soldiers' paths: the woods stand beyond the hedge, the meadow's tufts are knee-high and soldiers walk
 * through them.
 */

/** A small seeded random (mulberry32), 0–1. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise, 0–1, about `scale` metres per bump: clumps of trees and clearings between them. */
export function clumps(x: number, z: number, seed: number, scale: number): number {
  const fx = x / scale;
  const fz = z / scale;
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz, seed) + (hash(ix + 1, iz, seed) - hash(ix, iz, seed)) * sx;
  const b = hash(ix, iz + 1, seed) + (hash(ix + 1, iz + 1, seed) - hash(ix, iz + 1, seed)) * sx;
  return a + (b - a) * sz;
}

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * The far hills round the horizon: the ground rises gently from `HILLS.start` metres out (beyond the Baron's marching
 * reserves) to a wavy ridge, lower in the north so the reserves and the Iron Keep stand against the sky. Each region
 * has its own ridge.
 */
export function farHills(x: number, z: number, region: number): number {
  const r = Math.hypot(x, z);
  if (r <= HILLS.start) return 0;
  const shape = HILLS.regions[region] ?? HILLS.regions[1]!;
  const a = Math.atan2(x, -z);
  const wave = 0.5 + 0.26 * Math.sin(a * 3 + shape.phase) + 0.15 * Math.sin(a * 7 + shape.phase * 2.1) + 0.09 * Math.sin(a * 13 + shape.phase * 0.7);
  const north = 1 - shape.north * Math.max(0, Math.cos(a)) ** 3;
  return smoothstep(HILLS.start, HILLS.start + HILLS.rise, r) * (shape.low + (shape.high - shape.low) * wave) * north;
}

const TREE_PIECE: Record<string, PieceId> = {
  oak: 'f_oak',
  oakB: 'f_oakB',
  umbrella: 'f_umbrella',
  cone: 'f_cone',
  fir: 'f_fir',
  firB: 'f_firB',
  tallPine: 'f_tallPine',
  bare: 'f_bare',
  bareB: 'f_bareB',
};

/** Shuffles in place (so a lower quality tier can draw the first part of a list and still cover the whole field). */
function shuffle<T>(list: T[], rnd: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

function pick<T>(list: readonly T[], rnd: () => number): T {
  return list[Math.floor(rnd() * list.length) % list.length]!;
}

/** Areas beyond the hedge where the woods grow: [x0, x1, z0, z1]. The north keeps open ground for the reserves. */
const WOOD_ZONES: readonly (readonly [number, number, number, number])[] = [
  [-118, -64, -100, 118],
  [64, 118, -100, 118],
  [-64, 64, 64, 118],
  [-150, 150, -150, -98],
];

/**
 * The woods round the field: trees in clumps beyond the hedge (thicker near it, so the field reads as a clearing),
 * bushes along the hedge's outside, and a few boulders among the trees. `clearNorth`: metres either side of the
 * middle kept open in the north (the Iron Keep stands there).
 */
export function woodsPlacements(look: WoodsLook, seed: number, clearNorth = 0): Placement[] {
  const rnd = seeded(seed * 7919 + 17);
  const out: Placement[] = [];
  const total = look.trees.reduce((s, [, , w]) => s + w, 0);
  const tree = (): [PieceId, Swatch] => {
    let r = rnd() * total;
    for (const [kind, swatches, w] of look.trees) {
      r -= w;
      if (r <= 0) return [TREE_PIECE[kind]!, pick(swatches, rnd)];
    }
    const [kind, swatches] = look.trees[0]!;
    return [TREE_PIECE[kind]!, pick(swatches, rnd)];
  };
  const step = 7.5;
  for (const [x0, x1, z0, z1] of WOOD_ZONES) {
    for (let gx = x0; gx < x1; gx += step) {
      for (let gz = z0; gz < z1; gz += step) {
        const x = gx + (rnd() - 0.5) * step * 0.9;
        const z = gz + (rnd() - 0.5) * step * 0.9;
        if (Math.max(Math.abs(x), Math.abs(z)) < 64) continue;
        // The Baron's reserves march across the north (x −80 to 70, z −78 to −92): their road stays clear.
        if (z < -62 && z > -98 && Math.abs(x) < 88) continue;
        if (z < -96 && Math.abs(x) < clearNorth) continue;
        const r = Math.hypot(x, z);
        if (r > 165) continue;
        // Thicker near the hedge, clumps and clearings further out.
        const nearHedge = 1 - smoothstep(64, 80, Math.max(Math.abs(x), Math.abs(z)));
        const keep = look.density * (0.1 + 0.85 * smoothstep(0.32, 0.68, clumps(x, z, seed, 30)) + 0.15 * nearHedge);
        if (rnd() > keep) continue;
        const [piece, swatch] = tree();
        const far = smoothstep(90, 140, r);
        out.push({ piece, x, z, rot: rnd() * Math.PI * 2, size: 0.82 + rnd() * 0.4 + far * 0.35, swatch });
      }
    }
  }
  // Bushes grown into the hedge, so its top is a row of rounded shrubs instead of a flat band; a second, lower row
  // just outside it.
  const bushSwatches = look.bushes.length ? look.bushes : [1 as Swatch];
  for (let t = -60; t <= 60; t += 3.1) {
    for (const [x, z, dx, dz] of [
      [-60.3, t, -1, 0],
      [60.3, t, 1, 0],
      [t, 60.3, 0, 1],
      [t, -60.3, 0, -1],
    ] as const) {
      const along = (rnd() - 0.5) * 1.4;
      const bx = x + (dz !== 0 ? along : 0);
      const bz = z + (dx !== 0 ? along : 0);
      // The Iron Keep's cleared land keeps fewer.
      if (rnd() < 0.66 * Math.min(1, 0.4 + look.density * 0.6)) {
        out.push({ piece: 'f_bush', x: bx, z: bz, rot: rnd() * Math.PI * 2, size: 1.05 + rnd() * 0.55, swatch: pick(bushSwatches, rnd) });
      }
      if (rnd() < 0.35) {
        out.push({ piece: 'f_bushLow', x: bx + dx * 2.2, z: bz + dz * 2.2, rot: rnd() * Math.PI * 2, size: 0.9 + rnd() * 0.5, swatch: pick(bushSwatches, rnd) });
      }
    }
  }
  // A few boulders and stone clusters among the trees.
  for (let n = 0; n < 14; n++) {
    const [x0, x1, z0, z1] = WOOD_ZONES[n % 3]!;
    const x = x0 + rnd() * (x1 - x0);
    const z = z0 + rnd() * (z1 - z0);
    if (Math.max(Math.abs(x), Math.abs(z)) < 65) continue;
    if (z < -62 && z > -98 && Math.abs(x) < 88) continue;
    out.push({ piece: rnd() < 0.6 ? 'f_boulder' : 'f_rocks', x, z, rot: rnd() * Math.PI * 2, size: 0.8 + rnd() * 0.7, swatch: look.rocks });
  }
  return shuffle(out, rnd);
}

/**
 * The meadow's cover: grass tufts in loose patches across the field, some of them flowering, kept off the places
 * `clear` refuses (the flag, the shop, the track, water, landmarks).
 */
export function meadowPlacements(look: WoodsLook, seed: number, clear: (x: number, z: number) => boolean): Placement[] {
  const rnd = seeded(seed * 104729 + 5);
  const out: Placement[] = [];
  // Clumps of three to six tufts, not single ones: scattered singles read as litter at a distance.
  const step = 6.5;
  for (let gx = -56; gx <= 56; gx += step) {
    for (let gz = -56; gz <= 56; gz += step) {
      const x = gx + (rnd() - 0.5) * step;
      const z = gz + (rnd() - 0.5) * step;
      const patch = clumps(x, z, seed + 11, 16);
      if (rnd() > look.tufts * (0.2 + 0.75 * smoothstep(0.3, 0.7, patch))) continue;
      if (!clear(x, z)) continue;
      const flower = look.flowers.length > 0 && rnd() < look.bloom * 0.55;
      const swatch = flower ? pick(look.flowers, rnd) : look.grass;
      const n = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) {
        const a = rnd() * Math.PI * 2;
        const r = 0.25 + rnd() * 0.75;
        const tx = x + Math.cos(a) * r;
        const tz = z + Math.sin(a) * r;
        // A flowering clump keeps a little grass round it.
        out.push({ piece: 'f_tuft', x: tx, z: tz, rot: rnd() * Math.PI * 2, size: 0.75 + rnd() * 0.5, swatch: flower && k > 1 ? look.grass : swatch });
      }
    }
  }
  return shuffle(out, rnd);
}
