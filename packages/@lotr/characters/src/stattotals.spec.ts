import type { ICharacter } from '@lotr/interfaces';
import { Allegiance, ItemClass, ItemSlot, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const world = vi.hoisted(() => ({
  state: undefined as any,
  traitStats: {} as Record<string, number>,
  effectStats: {} as Record<string, number>,
  stealthPenalty: 0,
  itemDefs: {} as Record<string, any>,
}));

vi.mock('@lotr/content', () => ({
  coreAllegianceStats: () => ({
    [Allegiance.Pirates]: [{ stat: Stat.STR, value: 2 }],
  }),
  itemCanGetBenefitsFrom: (_char: unknown, item: any) => !item.unusable,
  itemGet: (name: string) => world.itemDefs[name],
  itemGetStats: (item: any) => item.stats ?? {},
  itemPropertyGet: (item: any, prop: string) => item[prop],
  settingGameGet: (_name: string, key: string) =>
    ({ defaultMove: 3, maxMove: 4 })[key],
  traitLevel: (char: ICharacter, trait: string) => char.allTraits[trait] ?? 0,
}));

vi.mock('@lotr/effects', () => ({
  effectStatBonuses: () => world.effectStats,
}));

const worldGetMapAndState = vi.hoisted(() =>
  vi.fn(() => ({ state: world.state })),
);

vi.mock('@lotr/world', () => ({ worldGetMapAndState }));

vi.mock('./player', () => ({
  isPlayer: (char: any) => !!char.quests,
}));

vi.mock('./stats', () => ({
  characterStatValueFromTraits: () => world.traitStats,
}));

vi.mock('./stealth', () => ({
  stealthPenaltyGet: () => world.stealthPenalty,
}));

import { characterStatTotalsCalculate } from './stattotals';

const makeChar = (overrides: Record<string, unknown> = {}) =>
  ({
    map: 'map',
    x: 1,
    y: 2,
    stats: { [Stat.STR]: 10 },
    totalStats: {},
    allTraits: {},
    allegiance: Allegiance.None,
    hp: { current: 50, maximum: 50 },
    mp: { current: 20, maximum: 20 },
    items: { equipment: {} },
    ...overrides,
  }) as unknown as ICharacter;

beforeEach(() => {
  world.state = {
    triggerFullUpdateForPlayer: vi.fn(),
    triggerPlayerUpdateInRadius: vi.fn(),
  };
  world.traitStats = {};
  world.effectStats = {};
  world.stealthPenalty = 0;
  world.itemDefs = {};
});

describe('characterStatTotalsCalculate', () => {
  it('starts from base stats with the default move', () => {
    const char = makeChar();
    characterStatTotalsCalculate(char);

    expect(char.totalStats).toEqual({ [Stat.STR]: 10, [Stat.Move]: 3 });
  });

  it('adds quest, allegiance, trait and effect stats', () => {
    world.traitStats = { [Stat.DEX]: 3 };
    world.effectStats = { [Stat.DEX]: -1, [Stat.AGI]: 4 };
    const char = makeChar({
      allegiance: Allegiance.Pirates,
      quests: { questStats: { [Stat.INT]: 5 } },
    });
    characterStatTotalsCalculate(char);

    expect(char.totalStats[Stat.STR]).toBe(12);
    expect(char.totalStats[Stat.INT]).toBe(5);
    expect(char.totalStats[Stat.DEX]).toBe(2);
    expect(char.totalStats[Stat.AGI]).toBe(4);
  });

  it('floors gear stats at zero but lets traits and effects go negative', () => {
    world.effectStats = { [Stat.WIS]: -2 };
    const char = makeChar({
      items: {
        equipment: { [ItemSlot.Armor]: { stats: { [Stat.STR]: -20 } } },
      },
    });
    characterStatTotalsCalculate(char);

    expect(char.totalStats[Stat.STR]).toBe(0);
    expect(char.totalStats[Stat.WIS]).toBe(-2);
  });

  it('totals gear the same way whatever order it is worn in', () => {
    const total = (slots: ItemSlot[]) => {
      const stats = [{ [Stat.STR]: -20 }, { [Stat.STR]: 15 }];
      const equipment = Object.fromEntries(
        slots.map((slot, i) => [slot, { stats: stats[i] }]),
      );
      const char = makeChar({ items: { equipment } });
      characterStatTotalsCalculate(char);
      return char.totalStats[Stat.STR];
    };

    expect(total([ItemSlot.Armor, ItemSlot.Head])).toBe(
      total([ItemSlot.Head, ItemSlot.Armor]),
    );
  });

  it('only counts gear the character can use and that works in that slot', () => {
    const stats = { [Stat.CHA]: 1 };
    const char = makeChar({
      quests: { questStats: {} },
      items: {
        equipment: {
          [ItemSlot.Armor]: { stats, unusable: true },
          [ItemSlot.LeftHand]: { stats, itemClass: ItemClass.Bottle },
          [ItemSlot.RightHand]: { stats, itemClass: ItemClass.Shield },
          [ItemSlot.Ring1]: { stats },
        },
      },
    });
    characterStatTotalsCalculate(char);
    expect(char.totalStats[Stat.CHA]).toBe(1);

    char.allTraits = { Shieldbearer: 1 };
    characterStatTotalsCalculate(char);
    expect(char.totalStats[Stat.CHA]).toBe(2);
  });

  it('adds levelup stats per level, rounded down', () => {
    world.itemDefs = {
      Sword: { levelup: { statsPerLevel: { [Stat.Offense]: 1.5 } } },
    };
    const char = makeChar({
      items: {
        equipment: {
          [ItemSlot.Armor]: {
            name: 'Sword',
            levelupCurrent: { currentLevel: 3 },
          },
        },
      },
    });
    characterStatTotalsCalculate(char);

    expect(char.totalStats[Stat.Offense]).toBe(4);
  });

  it('caps hp and mp to the new maximums and clamps move', () => {
    world.effectStats = { [Stat.HP]: 30, [Stat.MP]: 10, [Stat.Move]: 9 };
    const char = makeChar();
    characterStatTotalsCalculate(char);

    expect(char.hp).toEqual({ current: 30, maximum: 30 });
    expect(char.mp).toEqual({ current: 10, maximum: 10 });
    expect(char.totalStats[Stat.Move]).toBe(4);
  });

  it('updates players when perception changes', () => {
    const char = makeChar({ quests: { questStats: {} } });
    characterStatTotalsCalculate(char);
    expect(world.state.triggerFullUpdateForPlayer).not.toHaveBeenCalled();

    world.effectStats = { [Stat.Perception]: 5 };
    characterStatTotalsCalculate(char);
    expect(worldGetMapAndState).toHaveBeenCalledWith('map');
    expect(world.state.triggerFullUpdateForPlayer).toHaveBeenCalledWith(char);
  });

  it('applies the stealth penalty and updates nearby players when it changes', () => {
    world.effectStats = { [Stat.Stealth]: 10 };
    world.stealthPenalty = 4;
    const char = makeChar();
    characterStatTotalsCalculate(char);

    expect(char.totalStats[Stat.Stealth]).toBe(6);
    expect(world.state.triggerPlayerUpdateInRadius).toHaveBeenCalledWith(1, 2);

    world.state.triggerPlayerUpdateInRadius.mockClear();
    characterStatTotalsCalculate(char);
    expect(world.state.triggerPlayerUpdateInRadius).not.toHaveBeenCalled();
  });

  it('skips the stealth penalty when the map has no state', () => {
    world.state = undefined;
    world.effectStats = { [Stat.Stealth]: 10 };
    world.stealthPenalty = 4;
    const char = makeChar();
    characterStatTotalsCalculate(char);

    expect(char.totalStats[Stat.Stealth]).toBe(10);
  });
});
