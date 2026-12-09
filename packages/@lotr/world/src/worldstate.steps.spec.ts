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
  worldMapInstanceAdd,
  worldNumStepsTo,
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
