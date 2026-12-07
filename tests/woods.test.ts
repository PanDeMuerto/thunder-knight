import { describe, expect, it } from 'vitest';
import { BATTLES } from '@/content/battles';
import { BATTLE_LOOKS, HILLS, lookFor } from '@/content/looks';
import { farHills, meadowPlacements, woodsPlacements } from '@/world/woods';

describe("each battle's look (1.3.0)", () => {
  it('gives every battle a look', () => {
    for (const b of BATTLES) expect(BATTLE_LOOKS[b.id], `Battle ${b.id}`).toBeDefined();
  });

  it('places the same woods every time, and different woods in different battles', () => {
    const a = woodsPlacements(lookFor(3).woods, 3);
    const again = woodsPlacements(lookFor(3).woods, 3);
    const other = woodsPlacements(lookFor(3).woods, 4);
    expect(again).toEqual(a);
    expect(other).not.toEqual(a);
    expect(a.length).toBeGreaterThan(150);
  });

  it('grows nothing inside the field: the woods and bushes stand on or beyond the hedge', () => {
    for (const b of BATTLES) {
      for (const p of woodsPlacements(lookFor(b.id).woods, b.id, b.region === 4 ? 45 : 0)) {
        expect(Math.max(Math.abs(p.x), Math.abs(p.z)), `Battle ${b.id}: ${p.piece} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeGreaterThan(58.5);
        expect(p.swatch).toBeGreaterThanOrEqual(1);
        expect(p.swatch).toBeLessThanOrEqual(8);
      }
    }
  });

  it('keeps the north open for the reserves, and in the Iron Keep for the Keep', () => {
    for (const b of BATTLES) {
      for (const p of woodsPlacements(lookFor(b.id).woods, b.id, b.region === 4 ? 45 : 0)) {
        // The reserves' road (x −80 to 70, z −78 to −92) has no trees or rocks on it.
        const onRoad = p.z < -64 && p.z > -96 && Math.abs(p.x) < 86;
        if (!p.piece.startsWith('f_bush')) expect(onRoad, `Battle ${b.id}: ${p.piece} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false);
        if (b.region === 4 && p.z < -96) expect(Math.abs(p.x)).toBeGreaterThanOrEqual(45);
      }
    }
  });

  it("puts the meadow's tufts only where the field says there's room", () => {
    const tufts = meadowPlacements(lookFor(1).woods, 1, (x) => x > 0);
    expect(tufts.length).toBeGreaterThan(20);
    // A clump spreads up to a metre round its middle, which the check saw.
    for (const p of tufts) expect(p.x).toBeGreaterThan(-1);
    expect(meadowPlacements(lookFor(1).woods, 1, () => false)).toEqual([]);
  });

  it('flowers only where a battle has them', () => {
    const deep = lookFor(5).woods;
    expect(deep.flowers).toEqual([]);
    for (const p of meadowPlacements(deep, 5, () => true)) expect(p.swatch).toBe(deep.grass);
  });

  it('raises the far hills only beyond the reserves', () => {
    for (const region of [1, 2, 3, 4]) {
      for (let a = 0; a < Math.PI * 2; a += 0.3) {
        expect(farHills(Math.sin(a) * (HILLS.start - 1), -Math.cos(a) * (HILLS.start - 1), region)).toBe(0);
        expect(farHills(Math.sin(a) * (HILLS.start + HILLS.rise), -Math.cos(a) * (HILLS.start + HILLS.rise), region)).toBeGreaterThan(0);
      }
    }
  });
});
