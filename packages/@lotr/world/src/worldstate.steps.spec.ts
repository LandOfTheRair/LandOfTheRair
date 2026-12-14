import type { IPlayer } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./worldmap', () => {
  class FakeMap {
    constructor(_: string, json: object) {
      Object.assign(this, json);
    }
  }
  return { WorldMap: FakeMap, InstancedWorldMap: FakeMap };
});

import {
  worldMapAdd,
  worldMapExpCanGain,
  worldMapInstanceAdd,
  worldNumStepsTo,
  worldVFXTilesGet,
} from './worldstate';

describe('worldNumStepsTo', () => {
  it('counts the steps of the wall-free path between two points', () => {
    const calls: number[][] = [];
    worldMapAdd('m', {
      findPathExcludingWalls: (...args: number[]) => {
        calls.push(args);
        return [
          [0, 0],
          [1, 1],
          [2, 1],
        ];
      },
    });

    expect(worldNumStepsTo({ x: 3, y: 4, map: 'm' }, { x: 5, y: 2 })).toBe(3);
    expect(calls).toEqual([[3, 4, 5, 2]]);
  });

  it('prefers instances and treats no path or no map as zero', () => {
    worldMapAdd('i', { findPathExcludingWalls: () => [[0, 0]] });
    worldMapInstanceAdd('i', { findPathExcludingWalls: () => undefined });

    expect(worldNumStepsTo({ x: 0, y: 0, map: 'i' }, { x: 1, y: 1 })).toBe(0);
    expect(worldNumStepsTo({ x: 0, y: 0, map: 'none' }, { x: 1, y: 1 })).toBe(
      0,
    );
  });
});

describe('worldMapExpCanGain', () => {
  const gainer = (map: string, exp: number) =>
    ({ map, exp }) as unknown as IPlayer;

  it('allows exp only below the map cap', () => {
    worldMapAdd('capped', { maxLevelExp: 100 });
    expect(worldMapExpCanGain(gainer('capped', 99))).toBe(true);
    expect(worldMapExpCanGain(gainer('capped', 100))).toBe(false);
  });

  it('refuses on a missing map', () => {
    expect(worldMapExpCanGain(gainer('nowhere', 0))).toBe(false);
  });
});

describe('worldVFXTilesGet', () => {
  it('keeps tiles whose walking path is as short as their distance', () => {
    worldMapAdd('vfx', {
      findPathExcludingWalls: (
        sx: number,
        sy: number,
        tx: number,
        ty: number,
      ) => {
        if (tx === 6 && ty === 5) return undefined;
        const len = Math.max(Math.abs(tx - sx), Math.abs(ty - sy));
        return Array.from({ length: tx === 4 && ty === 4 ? len + 1 : len });
      },
    });

    const tiles = worldVFXTilesGet({ x: 5, y: 5, map: 'vfx' }, 1);
    expect(tiles).toEqual([
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 4 },
      { x: 5, y: 5 },
      { x: 5, y: 6 },
      { x: 6, y: 4 },
      { x: 6, y: 6 },
    ]);
  });

  it('covers only the center at radius 0 and grows with the radius', () => {
    worldMapAdd('open', {
      findPathExcludingWalls: (
        sx: number,
        sy: number,
        tx: number,
        ty: number,
      ) =>
        Array.from({ length: Math.max(Math.abs(tx - sx), Math.abs(ty - sy)) }),
    });
    expect(worldVFXTilesGet({ x: 2, y: 2, map: 'open' }, 0)).toEqual([
      { x: 2, y: 2 },
    ]);
    expect(worldVFXTilesGet({ x: 2, y: 2, map: 'open' }, 2)).toHaveLength(25);
  });

  it('keeps only the center on a missing map', () => {
    expect(worldVFXTilesGet({ x: 1, y: 1, map: 'gone' }, 1)).toEqual([
      { x: 1, y: 1 },
    ]);
  });
});
