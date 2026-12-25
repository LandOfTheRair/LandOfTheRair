/* eslint-disable no-bitwise */

import type { IPosition } from '@lotr/interfaces';
import { Direction } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import * as PosFunc from './position';

describe('Position Functions', () => {
  it('should generate 25 positions with range 2', () => {
    const positions: Array<IPosition> = [];
    PosFunc.positionInRange({ x: 0, y: 0 }, 2, (pos) => positions.push(pos));
    expect(positions.length).toBe(25);
  });
});

describe('positionStepsTaken', () => {
  const east = { x: 1, y: 0 };
  const south = { x: 0, y: 1 };
  const start = { x: 5, y: 5 };

  it('counts the steps before the walk stopped', () => {
    const steps = [east, east, south];
    expect(PosFunc.positionStepsTaken(start, steps, { x: 5, y: 5 })).toBe(0);
    expect(PosFunc.positionStepsTaken(start, steps, { x: 6, y: 5 })).toBe(1);
    expect(PosFunc.positionStepsTaken(start, steps, { x: 7, y: 5 })).toBe(2);
  });

  it('counts every step for a finished walk or one that ended elsewhere', () => {
    const steps = [east, south];
    expect(PosFunc.positionStepsTaken(start, steps, { x: 6, y: 6 })).toBe(2);
    expect(PosFunc.positionStepsTaken(start, steps, { x: 40, y: 2 })).toBe(2);
  });
});

describe('positionSurroundingDirections', () => {
  it('combines the directions of the matching neighbors', () => {
    const tiles = new Set(['5,4', '6,5', '6,6', '9,9']);
    const directions = PosFunc.positionSurroundingDirections(
      { x: 5, y: 5 },
      (x, y) => tiles.has(`${x},${y}`),
    );

    expect(directions).toBe(
      Direction.North | Direction.East | Direction.Southeast,
    );
  });

  it('is Center when nothing matches', () => {
    expect(
      PosFunc.positionSurroundingDirections({ x: 0, y: 0 }, () => false),
    ).toBe(Direction.Center);
  });
});

describe('positionFromText', () => {
  it('reads what positionText writes', () => {
    const position = { x: -3, y: 2 };
    expect(PosFunc.positionFromText(PosFunc.positionText(position))).toEqual(
      position,
    );
    expect(PosFunc.positionFromText(' 0 0 ')).toEqual({ x: 0, y: 0 });
  });

  it('rejects anything that is not two integers', () => {
    for (const text of ['', 'w w', '1', '1 2 3', '1.5 2', 'a 1', '1  2']) {
      expect(PosFunc.positionFromText(text)).toBe(undefined);
    }
  });
});
