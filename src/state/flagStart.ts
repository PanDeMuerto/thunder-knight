import { FLAG_PAD } from '@/content/tuning';

/**
 * Walking to the flag starts the next wave (1.1.0, replacing the Next wave button). A break's pad, as plain state:
 * it arms once the hero is clear of it, then standing on it for `hold` seconds starts the wave. Which way the game
 * leads the player: to Rosie's truck first, then to the flag once the shop has been visited, or after `guideAfter`
 * seconds without a visit.
 */
export interface FlagStart {
  /** The hero has been clear of the pad since the break began. */
  armed: boolean;
  /** Seconds the hero has stood on the armed pad. */
  held: number;
  /** Seconds since the break began. */
  time: number;
  /** Rosie's shop was opened in this break. */
  shopped: boolean;
}

export type FlagPad = { readonly x: number; readonly z: number; readonly radius: number; readonly armAt: number; readonly hold: number; readonly guideAfter: number };

/** A break begins with the hero at (x, z). */
export function newFlagStart(x: number, z: number, pad: FlagPad = FLAG_PAD): FlagStart {
  return { armed: distance(x, z, pad) > pad.radius + pad.armAt, held: 0, time: 0, shopped: false };
}

/** Whether the hero at (x, z) stands on the pad. */
export function onPad(x: number, z: number, pad: FlagPad = FLAG_PAD): boolean {
  return distance(x, z, pad) < pad.radius;
}

/**
 * One frame of a break with the hero at (x, z). `canStart`: nothing holds the wave back (no shop, offer or ad open,
 * and onboarding allows it). Returns true on the frame the wave should start.
 */
export function stepFlagStart(s: FlagStart, x: number, z: number, dt: number, canStart: boolean, pad: FlagPad = FLAG_PAD): boolean {
  s.time += dt;
  const d = distance(x, z, pad);
  if (!s.armed && d > pad.radius + pad.armAt) s.armed = true;
  if (!s.armed || d >= pad.radius || !canStart) {
    s.held = 0;
    return false;
  }
  s.held += dt;
  return s.held >= pad.hold;
}

/** Where the game leads the player in a break: the truck first, then the flag (see `FlagStart`). */
export function flagGuide(s: FlagStart, pad: FlagPad = FLAG_PAD): 'truck' | 'flag' {
  return s.armed && (s.shopped || s.time >= pad.guideAfter) ? 'flag' : 'truck';
}

function distance(x: number, z: number, pad: FlagPad): number {
  return Math.hypot(x - pad.x, z - pad.z);
}
