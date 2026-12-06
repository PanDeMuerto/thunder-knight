import { describe, expect, it } from 'vitest';
import { flagGuide, newFlagStart, onPad, stepFlagStart } from '@/state/flagStart';

const PAD = { x: 0, z: 0, radius: 2, armAt: 1, hold: 0.5, guideAfter: 8 };
const FAR = { x: 10, z: 0 };

function run(s: ReturnType<typeof newFlagStart>, x: number, z: number, seconds: number, canStart = true): boolean {
  let started = false;
  for (let t = 0; t < seconds; t += 0.1) started = stepFlagStart(s, x, z, 0.1, canStart, PAD) || started;
  return started;
}

describe('the flag starts the next wave (1.1.0)', () => {
  it('arms at once when the break begins away from the flag', () => {
    expect(newFlagStart(FAR.x, FAR.z, PAD).armed).toBe(true);
    expect(newFlagStart(0.5, 0, PAD).armed).toBe(false);
  });

  it('starts the wave after standing on the pad for its hold time', () => {
    const s = newFlagStart(FAR.x, FAR.z, PAD);
    expect(run(s, 0, 0, 0.3)).toBe(false);
    expect(run(s, 0, 0, 0.4)).toBe(true);
  });

  it('never starts under a hero who was already on the flag: he must step clear first', () => {
    const s = newFlagStart(0, 0, PAD);
    expect(run(s, 0, 0, 5)).toBe(false);
    // Stepping just off the ring isn't clear enough to arm.
    expect(run(s, 2.5, 0, 0.5)).toBe(false);
    expect(s.armed).toBe(false);
    run(s, 3.5, 0, 0.2);
    expect(s.armed).toBe(true);
    expect(run(s, 0.5, 0, 0.7)).toBe(true);
  });

  it('waits while something holds the wave back (shop, offer, ad, onboarding), and the hold restarts', () => {
    const s = newFlagStart(FAR.x, FAR.z, PAD);
    expect(run(s, 0, 0, 3, false)).toBe(false);
    expect(s.held).toBe(0);
    expect(run(s, 0, 0, 0.7)).toBe(true);
  });

  it('leaving the pad resets the hold', () => {
    const s = newFlagStart(FAR.x, FAR.z, PAD);
    run(s, 0, 0, 0.3);
    run(s, 5, 0, 0.1);
    expect(s.held).toBe(0);
    expect(onPad(1.9, 0, PAD)).toBe(true);
    expect(onPad(2.1, 0, PAD)).toBe(false);
  });

  it('leads to the truck first, then to the flag after a shop visit or a while without one', () => {
    const s = newFlagStart(FAR.x, FAR.z, PAD);
    expect(flagGuide(s, PAD)).toBe('truck');
    s.shopped = true;
    expect(flagGuide(s, PAD)).toBe('flag');
    const t = newFlagStart(FAR.x, FAR.z, PAD);
    run(t, FAR.x, FAR.z, 8.2);
    expect(flagGuide(t, PAD)).toBe('flag');
    // Still standing on the flag: the way to go is the truck (stepping off arms it).
    const u = newFlagStart(0, 0, PAD);
    u.shopped = true;
    expect(flagGuide(u, PAD)).toBe('truck');
  });
});
