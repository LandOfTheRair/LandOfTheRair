import type { ICharacter, ISimpleItem } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  itemConditionACModifierGet,
  itemConditionGain,
  itemConditionLose,
  itemConditionSettingsLoad,
} from './itemcondition';

const c = vi.hoisted(() => ({
  careful: 0,
  recalcs: 0,
  settings: {} as Record<string, unknown>,
}));

vi.mock('@lotr/content', () => ({
  itemIsBroken: (item: ISimpleItem) => (item.mods.condition ?? 0) <= 5000,
  settingGameGet: (cat: string, key: string) => c.settings[`${cat}.${key}`],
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

describe('itemConditionACModifierGet', () => {
  const ac = (condition?: number) =>
    itemConditionACModifierGet(makeItem(condition));

  beforeEach(() => {
    c.settings = {};
    itemConditionSettingsLoad();
  });

  it('defaults condition to 20000', () => {
    const i = makeItem();
    expect(itemConditionACModifierGet(i)).toBe(0);
    expect(i.mods.condition).toBe(20000);
    expect(ac(0)).toBe(0);
  });

  it('uses the default thresholds', () => {
    const cases: Array<[number, number]> = [
      [-5, -4],
      [1, -3],
      [2500, -3],
      [2501, -2],
      [5000, -2],
      [5001, -1],
      [10000, -1],
      [10001, 0],
      [20000, 0],
      [20001, 1],
      [30000, 1],
      [30001, 2],
      [40000, 2],
      [40001, 3],
      [50000, 3],
      [50001, 4],
      [99999, 4],
      [100000, 5],
    ];
    cases.forEach(([cond, mod]) => expect(ac(cond)).toBe(mod));
  });

  it('reads settings', () => {
    const keys = [
      'broken',
      'rough',
      'tattered',
      'belowAverage',
      'average',
      'aboveAverage',
      'mint',
      'aboveMint',
      'perfect',
      'heavenly',
    ];
    c.settings['item.conditionThresholds'] = Object.fromEntries(
      keys.map((k, i) => [k, (i + 1) * 10]),
    );
    c.settings['item.conditionACMods'] = Object.fromEntries(
      keys.map((k, i) => [k, i * 100]),
    );
    itemConditionSettingsLoad();
    keys.forEach((_, i) => {
      expect(ac((i + 1) * 10)).toBe(Math.min(i, 9) * 100);
      expect(ac((i + 1) * 10 + 1)).toBe(Math.min(i + 1, 9) * 100);
    });
  });
});
