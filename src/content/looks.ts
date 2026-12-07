/**
 * Each battle's look (1.3.0's look pass): its sky and light, its ground, and its woods. Region identity stays (the
 * Riverlands' streams, the Highland Pass's mountains, the Iron Keep on the skyline); inside a region every battle gets
 * its own time of day, weather and season, so no two fields look alike.
 *
 * Skies are Binbun's stylized sky shader (CC0, itch.io, ported in `render/stage.ts`): a gradient from the horizon to
 * the top, two layers of soft cartoon clouds drifting slowly, and the sun's disc. Woods come from KayKit's Forest
 * Nature pack (CC0): every piece in eight colourways ("swatches") of one palette, picked per tree.
 *
 * Everything stays calm (feedback-calm-visuals): clouds are few, large and slow; light is soft; the armies' blue and
 * red always read against the ground.
 */

/** A KayKit Forest Nature colourway: one column of the pack's palette (`swatch` on a placement). */
export const SWATCH = { green: 1, emerald: 2, lime: 3, teal: 4, gold: 5, orange: 6, red: 7, blossom: 8 } as const;
export type Swatch = (typeof SWATCH)[keyof typeof SWATCH];

export interface SkyLook {
  /** The sky straight up, and at the horizon. */
  top: number;
  horizon: number;
  /** How quickly the horizon colour gives way to the top (higher: a thinner pale band at the horizon). */
  band: number;
  /** The fog the far field fades into (near the horizon colour, so there's no seam). */
  fog: number;
  /** Where the fog starts and is complete, metres. */
  fogNear: number;
  fogFar: number;
  /** The clouds' colour, how much of the sky they cover (0–1) and their size (smaller: bigger clouds). */
  clouds: number;
  cover: number;
  size: number;
  /** The sun's disc and glow in the sky. */
  disc: number;
}

export interface LightLook {
  /** The sun's light: colour, strength, height above the horizon and turn from due south toward the east (degrees). */
  sun: number;
  strength: number;
  height: number;
  turn: number;
  /** The soft light from the sky and the ground (a hemisphere light), and its strength. */
  sky: number;
  ground: number;
  fill: number;
  exposure: number;
}

/** The meadow's colours: the open field, the banner's hill, and beyond the hedge. */
export interface GroundLook {
  meadow: number;
  hill: number;
  beyond: number;
  /** The far hills on the horizon (they fade into the fog). */
  hills: number;
}

/** A forest piece (`forest*` in the field kit). */
export type ForestTree = 'oak' | 'oakB' | 'umbrella' | 'cone' | 'fir' | 'firB' | 'tallPine' | 'bare' | 'bareB';

export interface WoodsLook {
  /** The woods round the field, beyond the hedge: each tree kind with its swatches and how often it comes. */
  trees: readonly (readonly [ForestTree, readonly Swatch[], number])[];
  /** Bushes along the hedge, and the swatches they come in. */
  bushes: readonly Swatch[];
  /** The rocks' swatch (grey, or warmer or darker). */
  rocks: Swatch;
  /** Grass tufts across the meadow: their swatch, and how many (0–1 of the most). */
  grass: Swatch;
  tufts: number;
  /** Flowering tufts among them, their swatches, and how many (0–1 of the most). */
  flowers: readonly Swatch[];
  bloom: number;
  /** How dense the woods are (0–1): the Iron Keep's cleared land is thin. */
  density: number;
}

export interface BattleLook {
  sky: SkyLook;
  light: LightLook;
  ground: GroundLook;
  woods: WoodsLook;
}

// Skies. Colours are sRGB.
const SKIES = {
  /** A fresh spring morning: clear blue, a few small white clouds. */
  spring: { top: 0x3b8de0, horizon: 0xc4e3f0, band: 5, fog: 0xc8e2ec, fogNear: 60, fogFar: 180, clouds: 0xffffff, cover: 0.42, size: 0.098, disc: 0xfff2c8 },
  /** High summer: deep blue, very few clouds. */
  summer: { top: 0x2b7ee0, horizon: 0xbfe0f2, band: 6, fog: 0xc3dfee, fogNear: 64, fogFar: 185, clouds: 0xffffff, cover: 0.34, size: 0.084, disc: 0xfff4d0 },
  /** Fair weather: big white cumulus. */
  cumulus: { top: 0x4a93e0, horizon: 0xcae5f0, band: 4, fog: 0xcde4ee, fogNear: 58, fogFar: 178, clouds: 0xfbfdff, cover: 0.56, size: 0.065, disc: 0xfff0d0 },
  /** Late afternoon: warm horizon, golden clouds. */
  golden: { top: 0x5490d6, horizon: 0xf0d8ae, band: 4, fog: 0xe8d9b8, fogNear: 58, fogFar: 175, clouds: 0xfff0d6, cover: 0.46, size: 0.078, disc: 0xffe3a6 },
  /** A soft grey day: the sky mostly covered, light without hard shadows. */
  overcast: { top: 0x8aa6c0, horizon: 0xd5dee3, band: 3, fog: 0xd2dbe0, fogNear: 52, fogFar: 165, clouds: 0xeef2f5, cover: 0.82, size: 0.058, disc: 0xf6f2e8 },
  /** River mist: pale, low haze, thin cloud. */
  misty: { top: 0x78acd6, horizon: 0xdcebea, band: 3, fog: 0xdae8e8, fogNear: 44, fogFar: 150, clouds: 0xffffff, cover: 0.4, size: 0.078, disc: 0xfff4dc },
  /** A crisp mountain day: deep blue, white clouds. */
  alpine: { top: 0x2a7fe6, horizon: 0xd0eaf6, band: 6, fog: 0xd0e6f0, fogNear: 66, fogFar: 190, clouds: 0xffffff, cover: 0.5, size: 0.072, disc: 0xfff6dc },
  /** Dusk over the Baron's land: blue-violet above, a warm horizon. */
  dusk: { top: 0x4c6090, horizon: 0xf0bc90, band: 4, fog: 0xe0bea0, fogNear: 54, fogFar: 165, clouds: 0xf4cdb4, cover: 0.5, size: 0.072, disc: 0xffcf96 },
  /** Storm clouds over the Keep: heavy grey cover, cool light. */
  storm: { top: 0x5d6b7c, horizon: 0xbfc7cc, band: 3, fog: 0xbdc5ca, fogNear: 50, fogFar: 160, clouds: 0xcbd1d6, cover: 0.86, size: 0.052, disc: 0xe6e6e0 },
  /** The last battle's sunset: red-gold horizon. */
  sunset: { top: 0x48548a, horizon: 0xf2a878, band: 4, fog: 0xe2b096, fogNear: 54, fogFar: 165, clouds: 0xf6c0a0, cover: 0.48, size: 0.072, disc: 0xffbe84 },
} satisfies Record<string, SkyLook>;
export type SkyName = keyof typeof SKIES;

// The light under each sky. The sun stays behind or beside a player looking north, so the armies are lit from the front.
const LIGHTS: Record<SkyName, LightLook> = {
  spring: { sun: 0xfff2dc, strength: 2.25, height: 52, turn: 55, sky: 0xdcecff, ground: 0x6f7a4a, fill: 1.3, exposure: 1.05 },
  summer: { sun: 0xfff4e0, strength: 2.35, height: 62, turn: 30, sky: 0xd8eaff, ground: 0x707a48, fill: 1.25, exposure: 1.04 },
  cumulus: { sun: 0xfff0d8, strength: 2.2, height: 55, turn: 62, sky: 0xdcecff, ground: 0x6f7a4a, fill: 1.32, exposure: 1.05 },
  golden: { sun: 0xffdcae, strength: 2.1, height: 30, turn: -55, sky: 0xffe8cc, ground: 0x766c46, fill: 1.22, exposure: 1.06 },
  overcast: { sun: 0xf2f0ea, strength: 1.35, height: 60, turn: 40, sky: 0xe4ecf2, ground: 0x6c7452, fill: 1.75, exposure: 1.08 },
  misty: { sun: 0xfff4e4, strength: 1.8, height: 40, turn: 70, sky: 0xe2eef0, ground: 0x6a7a52, fill: 1.55, exposure: 1.06 },
  alpine: { sun: 0xfff6e8, strength: 2.35, height: 50, turn: 45, sky: 0xd6e8ff, ground: 0x6a7048, fill: 1.25, exposure: 1.04 },
  dusk: { sun: 0xffc896, strength: 1.95, height: 24, turn: -60, sky: 0xd8cce8, ground: 0x6a5a48, fill: 1.3, exposure: 1.08 },
  storm: { sun: 0xe8ecf0, strength: 1.4, height: 58, turn: 35, sky: 0xd6dde4, ground: 0x5e6452, fill: 1.7, exposure: 1.1 },
  sunset: { sun: 0xffc290, strength: 2.0, height: 22, turn: -50, sky: 0xe0cce0, ground: 0x6c5846, fill: 1.3, exposure: 1.08 },
};

const GROUNDS = {
  /** Larkmoor's spring meadow (1.2.0's colours). */
  spring: { meadow: 0x8fbf62, hill: 0xa3c96e, beyond: 0x9cbf7a, hills: 0x86a874 },
  /** A summer field going yellow. */
  summer: { meadow: 0x9fc25c, hill: 0xb2cc68, beyond: 0xa9c47a, hills: 0x93ac72 },
  /** The lush river meadows. */
  river: { meadow: 0x83bb60, hill: 0x98c66c, beyond: 0x8cbc78, hills: 0x7aa47a },
  /** The highland's autumn grass. */
  highland: { meadow: 0x97b45c, hill: 0xaabd66, beyond: 0xa1b27a, hills: 0x8b9a80 },
  /** The Baron's trampled, dry land (1.2.0's Region 4 tint). */
  dry: { meadow: 0xa8a860, hill: 0xb8b46c, beyond: 0xaaa684, hills: 0x8e8c84 },
} satisfies Record<string, GroundLook>;

const { green, emerald, lime, teal, gold, orange, red, blossom } = SWATCH;

/** Each region's woods; battles pick one and may vary it. */
const WOODS = {
  /** Region 1: round oaks and firs in fresh green, a few blossoming trees, daisies in the grass. */
  meadow: {
    trees: [['oak', [green, green, emerald], 5], ['oakB', [green, emerald], 3], ['fir', [emerald], 2], ['oak', [blossom], 1]],
    bushes: [green, emerald],
    rocks: green,
    grass: lime,
    tufts: 0.55,
    flowers: [gold, blossom],
    bloom: 0.5,
    density: 1,
  },
  /** A summer farm: lime oaks and umbrella trees, golden flowers. */
  farm: {
    trees: [['oak', [lime, green], 5], ['oakB', [lime], 3], ['umbrella', [lime], 0.6], ['fir', [green], 1]],
    bushes: [lime, green],
    rocks: lime,
    grass: lime,
    tufts: 0.5,
    flowers: [gold],
    bloom: 0.6,
    density: 1,
  },
  /** The turn of summer: green oaks with the first gold ones. */
  turning: {
    trees: [['oak', [green, lime, gold], 5], ['oakB', [lime, gold], 3], ['fir', [emerald], 2]],
    bushes: [lime, green, green],
    rocks: lime,
    grass: lime,
    tufts: 0.55,
    flowers: [gold, red],
    bloom: 0.4,
    density: 1,
  },
  /** Grudge's Hill: dark firs and deep green oaks. */
  deep: {
    trees: [['firB', [emerald], 4], ['fir', [emerald, green], 3], ['oak', [emerald], 3]],
    bushes: [emerald],
    rocks: emerald,
    grass: green,
    tufts: 0.6,
    flowers: [],
    bloom: 0,
    density: 1,
  },
  /** The Riverlands: umbrella trees and tall pines, emerald and teal, by the water. */
  river: {
    trees: [['oak', [emerald], 4], ['tallPine', [emerald, teal], 3], ['umbrella', [emerald, teal], 1.5], ['oakB', [teal], 2]],
    bushes: [emerald, teal],
    rocks: teal,
    grass: green,
    tufts: 0.6,
    flowers: [blossom, gold],
    bloom: 0.35,
    density: 1,
  },
  /** River woods in late summer: lime and gold among the emerald. */
  riverLate: {
    trees: [['oak', [lime, gold], 4], ['tallPine', [emerald], 3], ['umbrella', [lime, emerald], 1.5], ['oakB', [emerald], 2]],
    bushes: [lime, emerald],
    rocks: teal,
    grass: lime,
    tufts: 0.7,
    flowers: [gold],
    bloom: 0.45,
    density: 1,
  },
  /** The Highland Pass in autumn: firs between gold, orange and red broadleaves. */
  autumn: {
    trees: [['fir', [emerald], 3], ['firB', [emerald], 2], ['oak', [gold, orange, red], 4], ['oakB', [orange, gold], 2], ['cone', [teal], 1]],
    bushes: [emerald, emerald, green, gold],
    rocks: green,
    grass: lime,
    tufts: 0.6,
    flowers: [red, gold],
    bloom: 0.3,
    density: 1,
  },
  /** Deep autumn high up: mostly firs, a few red trees, bare ones. */
  autumnLate: {
    trees: [['firB', [emerald], 4], ['fir', [teal, emerald], 3], ['oak', [red, orange], 2], ['bare', [green], 1]],
    bushes: [emerald, teal, red],
    rocks: teal,
    grass: gold,
    tufts: 0.5,
    flowers: [red],
    bloom: 0.25,
    density: 0.9,
  },
  /** The Iron Keep's cleared land: bare trees, a few dark firs, no flowers. */
  barren: {
    trees: [['bare', [green], 4], ['bareB', [green], 3], ['fir', [teal], 2]],
    bushes: [teal, emerald],
    rocks: orange,
    grass: gold,
    tufts: 0.35,
    flowers: [],
    bloom: 0,
    density: 0.55,
  },
} satisfies Record<string, WoodsLook>;

const look = (sky: SkyName, ground: keyof typeof GROUNDS, woods: keyof typeof WOODS): BattleLook => ({
  sky: SKIES[sky],
  light: LIGHTS[sky],
  ground: GROUNDS[ground],
  woods: WOODS[woods],
});

/** Every battle's look. Battles 1–5 Larkmoor, 6–10 the Riverlands, 11–15 the Highland Pass, 16–20 the Iron Keep. */
export const BATTLE_LOOKS: Record<number, BattleLook> = {
  1: look('spring', 'spring', 'meadow'),
  2: look('summer', 'summer', 'farm'),
  3: look('cumulus', 'spring', 'meadow'),
  4: look('golden', 'summer', 'turning'),
  5: look('overcast', 'spring', 'deep'),
  6: look('misty', 'river', 'river'),
  7: look('cumulus', 'river', 'river'),
  8: look('golden', 'river', 'riverLate'),
  9: look('summer', 'river', 'riverLate'),
  10: look('overcast', 'summer', 'riverLate'),
  11: look('alpine', 'highland', 'autumn'),
  12: look('cumulus', 'highland', 'autumn'),
  13: look('golden', 'highland', 'autumn'),
  14: look('overcast', 'highland', 'autumnLate'),
  15: look('storm', 'highland', 'autumnLate'),
  16: look('dusk', 'dry', 'barren'),
  17: look('overcast', 'dry', 'barren'),
  18: look('storm', 'dry', 'barren'),
  19: look('dusk', 'dry', 'barren'),
  20: look('sunset', 'dry', 'barren'),
};

/** A battle's look (battle 1's for the sandbox and anything unknown). */
export function lookFor(battleId: number | null | undefined): BattleLook {
  return BATTLE_LOOKS[battleId ?? 1] ?? BATTLE_LOOKS[1]!;
}

/**
 * The far hills (`world/woods.ts` `farHills`): the ground starts rising `start` metres from the field's middle (past
 * the Baron's marching reserves, about 122 m at most) and reaches its ridge `rise` metres further, where the fog
 * mostly hides it. Per region: the ridge's lowest and highest metres, its phase round the horizon, and how much lower
 * it stays in the north (0–1).
 */
export const HILLS = {
  start: 125,
  rise: 40,
  regions: {
    1: { low: 6, high: 16, phase: 0.4, north: 0.6 },
    2: { low: 4, high: 11, phase: 2.2, north: 0.6 },
    3: { low: 10, high: 26, phase: 4.1, north: 0.5 },
    4: { low: 6, high: 15, phase: 1.3, north: 0.85 },
  } as Record<number, { low: number; high: number; phase: number; north: number }>,
} as const;

/**
 * The forest pieces' usual scale (KayKit Forest Nature is about a third of the soldiers' scale): trees 6–10 m, bushes
 * about 1–1.6 m, a grass tuft knee-high.
 */
export const FOREST_SCALE = {
  oak: 1.75,
  oakB: 1.6,
  umbrella: 1.9,
  cone: 1.5,
  fir: 1.8,
  firB: 1.5,
  tallPine: 1.65,
  bare: 2,
  bareB: 1.9,
  bush: 1.9,
  bushLow: 2.2,
  boulder: 2.6,
  rocks: 3,
  tuft: 0.85,
} as const;
export type ForestPiece = keyof typeof FOREST_SCALE;
