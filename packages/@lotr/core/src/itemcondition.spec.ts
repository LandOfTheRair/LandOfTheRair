import type { ICharacter, ISimpleItem } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { itemConditionGain, itemConditionLose } from './itemcondition';

const c = vi.hoisted(() => ({
  careful: 0,
  recalcs: 0,
}));

vi.mock('@lotr/content', () => ({
  itemIsBroken: (item: ISimpleItem) => (item.mods.condition ?? 0) <= 5000,
  traitLevelValue: (_: unknown, trait: string) =>
    trait === 'CarefulTouch' ? c.careful : 0,
}));
vi.mock('@lotr/equipment', () => ({
  characterRecalculateEverything: () => c.recalcs++,
}));

const char = {} as ICharacter;
const makeItem = (condition?: number) =>
  ({ mods: { condition } }) as unknown as ISimpleItem;

beforeEach(() => {
  c.careful = 0;
  c.recalcs = 0;
});

describe('itemConditionGain', () => {
  it('ignores a missing item', () => {
    expect(() =>
      itemConditionGain(undefined as unknown as ISimpleItem, 5, char),
    ).not.toThrow();
  });

  it('defaults condition to 20000 and adds gains in full', () => {
    c.careful = 50;
    const i = makeItem();
    itemConditionGain(i, 100, char);
    expect(i.mods.condition).toBe(20100);
  });

  it('reduces losses by careful touch and never goes below zero', () => {
    c.careful = 25;
    const i = makeItem(10000);
    itemConditionGain(i, -1000, char);
    expect(i.mods.condition).toBe(9250);
    itemConditionGain(i, -50000, char);
    expect(i.mods.condition).toBe(0);
  });

  it('recalculates the character when the item breaks', () => {
    const i = makeItem(6000);
    itemConditionGain(i, -500, char);
    expect(c.recalcs).toBe(0);
    itemConditionGain(i, -500, char);
    expect(c.recalcs).toBe(1);
  });
});

describe('itemConditionLose', () => {
  it('loses condition', () => {
    const i = makeItem(10000);
    itemConditionLose(i, 1000, char);
    expect(i.mods.condition).toBe(9000);
  });
});
