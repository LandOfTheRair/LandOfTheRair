import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  tables: [] as unknown[],
  calls: [] as [string, number][],
}));

vi.mock('lootastic', () => ({
  LootTable: class {
    constructor(table: unknown) {
      state.tables.push(table);
    }

    chooseWithReplacement(n: number) {
      state.calls.push(['with', n]);
      return ['with'];
    }

    chooseWithoutReplacement(n: number) {
      state.calls.push(['without', n]);
      return ['without'];
    }

    tryToDropEachItem(n: number) {
      state.calls.push(['each', n]);
      return ['each'];
    }
  },
}));

import {
  rngLootChooseWithoutReplacement,
  rngLootChooseWithReplacement,
  rngLootTryEachItem,
} from './loot';

describe('rng loot', () => {
  beforeEach(() => {
    state.tables = [];
    state.calls = [];
  });

  it('returns nothing for an empty table without building one', () => {
    expect(rngLootChooseWithReplacement([])).toEqual([]);
    expect(rngLootChooseWithoutReplacement([])).toEqual([]);
    expect(rngLootTryEachItem([])).toEqual([]);
    expect(state.tables).toEqual([]);
  });

  it('rolls with the right method and count', () => {
    expect(rngLootChooseWithReplacement(['a'])).toEqual(['with']);
    expect(rngLootChooseWithReplacement(['a'], 3)).toEqual(['with']);
    expect(rngLootChooseWithoutReplacement(['a'])).toEqual(['without']);
    expect(rngLootChooseWithoutReplacement(['a', 'b'], 2)).toEqual(['without']);
    expect(rngLootTryEachItem(['a'])).toEqual(['each']);
    expect(state.calls).toEqual([
      ['with', 1],
      ['with', 3],
      ['without', 1],
      ['without', 2],
      ['each', 0],
    ]);
  });

  it('never asks for more picks than the table can give', () => {
    rngLootChooseWithoutReplacement(['a'], 3);
    const table = [
      { result: 'a', chance: 1 },
      { result: 'b', chance: 1 },
      { result: 'c', chance: 10 },
    ];
    rngLootChooseWithoutReplacement(table, 3, -2);
    expect(state.calls).toEqual([
      ['without', 1],
      ['without', 1],
    ]);
  });

  it('applies the luck bonus to each table', () => {
    const table = [
      'plain',
      { result: 'a', chance: 5 },
      { result: 'b', chance: 5, noLuckBonus: true },
      { result: 'c', chance: 5, maxChance: 8 },
      { result: 'd', chance: 1, maxChance: 20 },
    ];
    const expected = [
      'plain',
      { result: 'a', chance: 10 },
      { result: 'b', chance: 5, noLuckBonus: true },
      { result: 'c', chance: 8, maxChance: 8 },
      { result: 'd', chance: 6, maxChance: 20 },
    ];

    rngLootChooseWithReplacement(table, 1, 5);
    rngLootChooseWithoutReplacement(table, 1, 5);
    rngLootTryEachItem(table, 5);
    rngLootTryEachItem(table);
    rngLootChooseWithReplacement(table);
    rngLootChooseWithoutReplacement(table);

    expect(state.tables).toEqual([
      expected,
      expected,
      expected,
      table,
      table,
      table,
    ]);
    expect(table[1]).toEqual({ result: 'a', chance: 5 });
  });
});
