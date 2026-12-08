import * as Pathfinder from 'pathfinding';
import { describe, expect, it } from 'vitest';
import { ReusablePathGrid } from './pathgrid';

const SEARCH_FIELDS = ['opened', 'closed', 'parent', 'g', 'h', 'f'];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function buildGrids(
  width: number,
  height: number,
  wallChance: number,
  seed: number,
) {
  const random = seededRandom(seed);
  const reusable = new ReusablePathGrid(width, height);
  const plain = new Pathfinder.Grid(width, height);

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      const walkable = random() >= wallChance;
      reusable.setWalkableAt(x, y, walkable);
      plain.setWalkableAt(x, y, walkable);
    }
  }

  return { reusable, plain, random };
}

// the previous implementation: clone the whole grid for every search
function clonedSearch(
  finder: Pathfinder.Finder,
  plain: Pathfinder.Grid,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  forceEndWalkable: boolean,
) {
  const grid = plain.clone();
  if (forceEndWalkable) grid.setWalkableAt(ex, ey, true);
  return finder.findPath(sx, sy, ex, ey, grid);
}

function makeFinder() {
  return new Pathfinder.AStarFinder({
    diagonalMovement: Pathfinder.DiagonalMovement.Always,
  });
}

function expectPristine(grid: ReusablePathGrid, plain: Pathfinder.Grid) {
  for (let x = 0; x < grid.width; x++) {
    for (let y = 0; y < grid.height; y++) {
      const node = grid.getNodeAt(x, y) as unknown as Record<string, unknown>;
      for (const field of SEARCH_FIELDS) {
        expect(node[field]).toBeUndefined();
      }
      expect(grid.isWalkableAt(x, y)).toBe(plain.isWalkableAt(x, y));
    }
  }
}

describe('ReusablePathGrid', () => {
  it('matches a fresh clone across many sequential searches', () => {
    const finder = makeFinder();
    const { reusable, plain, random } = buildGrids(40, 30, 0.3, 42);

    for (let i = 0; i < 500; i++) {
      const sx = Math.floor(random() * 40);
      const sy = Math.floor(random() * 30);
      const ex = Math.floor(random() * 40);
      const ey = Math.floor(random() * 30);
      const force = random() < 0.5;

      const expected = clonedSearch(finder, plain, sx, sy, ex, ey, force);
      const actual = reusable.findPath(finder, sx, sy, ex, ey, force);

      expect(actual).toEqual(expected);
    }

    expectPristine(reusable, plain);
  });

  it('matches a fresh clone for short moves on an open map', () => {
    const finder = makeFinder();
    const { reusable, plain, random } = buildGrids(100, 100, 0.1, 7);

    for (let i = 0; i < 300; i++) {
      const sx = 5 + Math.floor(random() * 90);
      const sy = 5 + Math.floor(random() * 90);
      const ex = sx + Math.floor(random() * 9) - 4;
      const ey = sy + Math.floor(random() * 9) - 4;

      expect(reusable.findPath(finder, sx, sy, ex, ey, true)).toEqual(
        clonedSearch(finder, plain, sx, sy, ex, ey, true),
      );
    }
  });

  it('walks onto a wall target only when forced, and restores the wall', () => {
    const finder = makeFinder();
    const grid = new ReusablePathGrid(5, 5);
    grid.setWalkableAt(3, 1, false);

    expect(grid.findPath(finder, 1, 1, 3, 1, false)).toEqual([]);
    expect(grid.findPath(finder, 1, 1, 3, 1, true)).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
    ]);
    expect(grid.isWalkableAt(3, 1)).toBe(false);
  });

  it('returns no path to an unreachable target and stays reusable', () => {
    const finder = makeFinder();
    const grid = new ReusablePathGrid(6, 6);
    for (let i = 0; i < 6; i++) grid.setWalkableAt(3, i, false);

    expect(grid.findPath(finder, 1, 1, 5, 5)).toEqual([]);
    expect(grid.findPath(finder, 1, 1, 2, 2)).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it('matches a fresh clone with walled pockets, starts in walls and unforced ends', () => {
    const finder = makeFinder();
    const { reusable, plain, random } = buildGrids(60, 60, 0.45, 99);

    for (let i = 0; i < 1500; i++) {
      const sx = Math.floor(random() * 60);
      const sy = Math.floor(random() * 60);
      const ex = Math.floor(random() * 60);
      const ey = Math.floor(random() * 60);
      const force = random() < 0.5;

      expect(reusable.findPath(finder, sx, sy, ex, ey, force)).toEqual(
        clonedSearch(finder, plain, sx, sy, ex, ey, force),
      );
    }

    expectPristine(reusable, plain);
  });

  it('matches a fresh clone for every end within one tile, walls included', () => {
    const finder = makeFinder();
    const { reusable, plain } = buildGrids(20, 20, 0.4, 5);

    for (let sx = 0; sx < 20; sx++) {
      for (let sy = 0; sy < 20; sy++) {
        for (let ex = Math.max(sx - 1, 0); ex <= Math.min(sx + 1, 19); ex++) {
          for (let ey = Math.max(sy - 1, 0); ey <= Math.min(sy + 1, 19); ey++) {
            for (const force of [false, true]) {
              expect(reusable.findPath(finder, sx, sy, ex, ey, force)).toEqual(
                clonedSearch(finder, plain, sx, sy, ex, ey, force),
              );
            }
          }
        }
      }
    }

    expectPristine(reusable, plain);
  });

  it('skips the search when start and end can never connect', () => {
    const grid = new ReusablePathGrid(9, 9);
    for (let i = 0; i < 9; i++) grid.setWalkableAt(4, i, false);

    let searches = 0;
    const counting: Pathfinder.Finder = {
      findPath: (sx, sy, ex, ey, g) => {
        searches++;
        return makeFinder().findPath(sx, sy, ex, ey, g);
      },
    };

    expect(grid.findPath(counting, 1, 1, 7, 7, true)).toEqual([]);
    expect(grid.findPath(counting, 1, 1, 4, 4, false)).toEqual([]);
    expect(grid.findPath(counting, 3, 3, 4, 4, false)).toEqual([]);
    expect(searches).toBe(0);

    expect(grid.findPath(counting, 1, 1, 3, 4, true).length).toBeGreaterThan(0);
    expect(searches).toBe(1);
  });

  it('still throws on coordinates outside the grid', () => {
    const finder = makeFinder();
    const grid = new ReusablePathGrid(9, 9);
    const cases: [number, number, number, number, boolean][] = [
      [1, 1, 20, 1, false],
      [1, 1, 1, 20, true],
      [20, 1, 5, 5, false],
      [-1, 1, 5, 5, false],
      [Number.NaN, 1, 5, 5, false],
      [1, 1, Number.NaN, 5, true],
      [1.5, 1, 5, 5, false],
    ];

    for (const [sx, sy, ex, ey, force] of cases) {
      expect(() => grid.findPath(finder, sx, sy, ex, ey, force)).toThrow(
        TypeError,
      );
    }
  });

  it('relabels areas after walkability changes', () => {
    const finder = makeFinder();
    const grid = new ReusablePathGrid(9, 9);
    for (let i = 0; i < 9; i++) grid.setWalkableAt(4, i, false);

    expect(grid.findPath(finder, 1, 1, 7, 7)).toEqual([]);

    grid.setWalkableAt(4, 8, true);
    expect(grid.findPath(finder, 1, 1, 7, 7).length).toBeGreaterThan(0);
  });

  it('resets state even when the finder throws', () => {
    const grid = new ReusablePathGrid(5, 5);
    grid.setWalkableAt(2, 2, false);
    const plain = new Pathfinder.Grid(5, 5);
    plain.setWalkableAt(2, 2, false);

    const throwing: Pathfinder.Finder = {
      findPath: (sx, sy, _ex, _ey, g) => {
        const start = g.getNodeAt(sx, sy) as Pathfinder.Node & { g?: number };
        start.g = 0;
        g.getNeighbors(start, Pathfinder.DiagonalMovement.Always).forEach(
          (n) => ((n as Pathfinder.Node & { closed?: boolean }).closed = true),
        );
        throw new Error('boom');
      },
    };

    expect(() => grid.findPath(throwing, 1, 1, 2, 2, true)).toThrow('boom');
    expectPristine(grid, plain);
  });
});
