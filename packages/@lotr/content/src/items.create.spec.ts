import type { ISimpleItem } from '@lotr/interfaces';
import { Currency, ItemClass, ItemQuality } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  defs: {} as Record<string, any>,
  rolls: [] as number[],
}));

vi.mock('./items', () => ({
  itemGet: (name: string) => state.defs[name],
}));

vi.mock('lodash', async (importOriginal) => ({
  ...(await importOriginal<{ default: object }>()).default,
  random: (_min: number, max: number) => state.rolls.shift() ?? max,
  sample: (arr: string[]) => arr[arr.length - 1],
}));

import {
  itemCreate,
  itemCreateGold,
  itemReroll,
  itemResetUUID,
} from './items.create';

beforeEach(() => {
  state.rolls = [];
  state.defs = {
    'Gold Coin': { itemClass: ItemClass.Coin },
    Bottle: { ounces: 3, shots: 0, trapUses: 2 },
    Base: { baseMods: { desc: 'odd', tier: 0 } },
    Sword: {
      randomStats: { str: { min: 1, max: 4 }, dex: { min: 1, max: 8 } },
    },
    Ring: { randomTrait: { name: ['A', 'B'], level: { min: 1, max: 4 } } },
    EmptyTrait: { randomTrait: { name: [], level: { min: 1, max: 4 } } },
  };
});

describe('itemCreate', () => {
  it('throws for unknown items and gives each item a fresh uuid', () => {
    expect(() => itemCreate('Nope')).toThrow('Nope does not exist');
    expect(itemCreate('Bottle').uuid).not.toBe(itemCreate('Bottle').uuid);
  });

  it('makes coins worth one gold', () => {
    expect(itemCreate('Gold Coin').mods).toEqual({
      value: 1,
      currency: Currency.Gold,
    });
  });

  it('copies set ounces, shots, trap uses and base mods', () => {
    expect(itemCreate('Bottle').mods).toEqual({ ounces: 3, trapUses: 2 });
    expect(itemCreate('Base').mods).toEqual({ desc: 'odd' });
  });

  it('rolls stats and floors their average quality', () => {
    state.rolls = [4, 4];
    const sword = itemCreate('Sword');
    expect(sword.mods.stats).toEqual({ str: 4, dex: 4 });
    expect(sword.mods.quality).toBe(3);
  });

  it('rolls a trait and marks a max roll perfect', () => {
    const ring = itemCreate('Ring');
    expect(ring.mods.trait).toEqual({ name: 'B', level: 4 });
    expect(ring.mods.quality).toBe(ItemQuality.PERFECT);

    state.rolls = [2];
    expect(itemCreate('Ring').mods.quality).toBe(2);
    expect(itemCreate('EmptyTrait').mods).toEqual({});
  });

  it('keeps the lowest quality at one', () => {
    state.rolls = [0, 0];
    expect(itemCreate('Sword').mods.quality).toBe(1);

    state.rolls = [0, 8];
    expect(itemCreate('Sword').mods.quality).toBe(3);
  });
});

it('itemCreateGold floors the value', () => {
  expect(itemCreateGold(12.9).mods.value).toBe(12);
});

describe('itemReroll', () => {
  it('clones with a new uuid and rerolls stats on top of the old ones', () => {
    state.rolls = [1, 1];
    const sword = itemCreate('Sword');
    state.rolls = [3, 3];
    const rerolled = itemReroll(sword);

    expect(rerolled.uuid).not.toBe(sword.uuid);
    expect(rerolled.mods.stats).toEqual({ str: 4, dex: 4 });
    expect(sword.mods.stats).toEqual({ str: 1, dex: 1 });
  });

  it('only clones when stats are not rerolled', () => {
    state.rolls = [1, 1];
    const sword = itemCreate('Sword');
    expect(itemReroll(sword, false).mods).toEqual(sword.mods);
  });
});

it('itemResetUUID replaces the uuid', () => {
  const item = { name: 'x', uuid: 'old', mods: {} } as ISimpleItem;
  itemResetUUID(item);
  expect(item.uuid).not.toBe('old');
  expect(item.uuid).toMatch(/^[0-9a-f-]{36}$/);
});
