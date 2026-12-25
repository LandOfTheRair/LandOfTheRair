/* eslint-disable no-bitwise */

import { Direction, VisualEffect } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import { spriteTerrainForVFX } from './sprite';

describe('spriteTerrainForVFX', () => {
  it('uses the lone sprite of the set for a tile with no neighbors', () => {
    expect(spriteTerrainForVFX(VisualEffect.IceMist, Direction.Center)).toBe(
      288,
    );
    expect(spriteTerrainForVFX(VisualEffect.FireMist, Direction.Center)).toBe(
      480,
    );
  });

  it('uses the filled sprite of the set for a surrounded tile', () => {
    expect(spriteTerrainForVFX(VisualEffect.FireMist, Direction.All)).toBe(526);
    expect(spriteTerrainForVFX(VisualEffect.IceMist, Direction.All)).toBe(334);
  });

  it('picks an edge sprite from the neighbors', () => {
    expect(spriteTerrainForVFX(VisualEffect.FireMist, Direction.East)).toBe(
      521,
    );
  });

  it('uses the same frame of each set for the same neighbors', () => {
    const corner = Direction.Cardinals | Direction.Northwest;
    expect(spriteTerrainForVFX(VisualEffect.IceMist, Direction.East)).toBe(329);
    expect(spriteTerrainForVFX(VisualEffect.IceMist, corner)).toBe(299);
    expect(spriteTerrainForVFX(VisualEffect.FireMist, corner)).toBe(491);
  });

  it('has no terrain sprite for an effect without a tiling set', () => {
    expect(
      spriteTerrainForVFX(VisualEffect.HolyMistFull, Direction.All),
    ).toBeUndefined();
  });
});
