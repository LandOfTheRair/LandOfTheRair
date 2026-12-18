import type { IMacroCommandArgs, IPlayer, IServerGame } from '@lotr/interfaces';
import { ItemClass, ItemSlot } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GMGearUp } from './gearup';

const t = vi.hoisted(() => ({
  items: {} as Record<string, unknown>,
  equipped: {} as Record<string, string | undefined>,
}));

vi.mock('@lotr/content', () => ({
  itemAllGet: () => t.items,
  itemCreate: (name: string) => ({ name, mods: {} }),
}));
vi.mock('@lotr/equipment', () => ({
  equipmentSlotSet: (_: IPlayer, slot: string, item?: { name: string }) => {
    t.equipped[slot] = item?.name;
  },
}));

const helm = (name: string, level: number, str?: number) => ({
  name,
  itemClass: ItemClass.Helm,
  requirements: { level },
  stats: str === undefined ? {} : { str },
});

const gearUp = (items: ReturnType<typeof helm>[]) => {
  t.items = Object.fromEntries(items.map((i) => [i.name, i]));
  new GMGearUp({} as IServerGame).execute(
    { username: 'gm' } as IPlayer,
    {
      arrayArgs: ['str', '50'],
    } as IMacroCommandArgs,
  );
  return t.equipped[ItemSlot.Head];
};

beforeEach(() => {
  t.equipped = {};
});

describe('GMGearUp', () => {
  it('picks the item with the most of the stat', () => {
    expect(
      gearUp([helm('Plain', 1), helm('Strong', 10, 5), helm('Weak', 1, 1)]),
    ).toBe('Strong');
  });

  it('picks the lowest level item when none have the stat', () => {
    expect(gearUp([helm('High', 20), helm('Low', 2), helm('Mid', 9)])).toBe(
      'Low',
    );
  });

  it('prefers an item with the stat over a lower level one without it', () => {
    expect(gearUp([helm('Plain', 1), helm('Weak', 30, 1)])).toBe('Weak');
  });
});
