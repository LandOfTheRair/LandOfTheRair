import type { ICharacter, IPlayer, ISimpleItem } from '@lotr/interfaces';
import { Currency, ItemClass } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  canAdd: true,
  isPlayer: true,
  related: undefined as { name: string } | undefined,
  gained: [] as [number, string | undefined][],
  logs: [] as string[],
  radius: [] as string[],
  simple: [] as string[],
  earned: [] as string[],
}));

vi.mock('@lotr/content', () => ({
  settingGameGet: () => ({}),
  itemGet: () => ({}),
  traitLevelValue: () => 0,
  itemPropertiesGet: (target: any, props: string[]) =>
    Object.fromEntries(props.map((p) => [p, target[p] ?? target.mods?.[p]])),
  itemPropertySet: (target: any, prop: string, value: unknown) => {
    target.mods[prop] = value;
  },
  achievementGetRelatedItem: () => state.related,
}));

vi.mock('@lotr/characters', () => ({
  getStat: () => 10,
  isPlayer: () => state.isPlayer,
  achievementEarn: (_: IPlayer, name: string) => state.earned.push(name),
}));

vi.mock('@lotr/currency', () => ({
  gainCurrency: (_: ICharacter, value: number, currency?: string) =>
    state.gained.push([value, currency]),
}));

vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: ICharacter, { message }: { message: string }) =>
    state.logs.push(message),
  messageSendLogToRadius: (
    _: ICharacter,
    __: number,
    { message }: { message: string },
  ) => state.radius.push(message),
  messageSendSimple: (_: ICharacter, message: string) =>
    state.simple.push(message),
}));

vi.mock('./containers', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  inventoryCanAddItemToSack: () => state.canAdd,
  inventoryCanAddItemToBelt: () => state.canAdd,
  inventoryCanAddItemToPouch: () => state.canAdd,
}));

import {
  inventoryAddItemToBelt,
  inventoryAddItemToLocker,
  inventoryAddItemToPouch,
  inventoryAddItemToSack,
  inventorySellItem,
  inventoryTryToBindItem,
} from './index';

const player = () =>
  ({
    name: 'Me',
    username: 'me',
    items: { sack: { items: [] }, belt: { items: [] }, buyback: [] },
    accountLockers: { pouch: { items: [] } },
  }) as unknown as IPlayer;

const item = (props: Record<string, unknown> = {}) =>
  ({ name: 'Thing', uuid: 'u', mods: {}, ...props }) as unknown as ISimpleItem;

beforeEach(() => {
  state.canAdd = true;
  state.isPlayer = true;
  state.related = undefined;
  state.gained = [];
  state.logs = [];
  state.radius = [];
  state.simple = [];
  state.earned = [];
});

describe('inventoryTryToBindItem', () => {
  it('binds unowned binding items, announces and earns related achievements', () => {
    const me = player();
    const thing = item({ binds: true, tellsBind: true, desc: 'a thing' });
    state.related = { name: 'Thingfinder' };

    inventoryTryToBindItem(me, thing);
    expect(thing.mods.owner).toBe('me');
    expect(state.logs).toHaveLength(1);
    expect(state.radius).toEqual(['*** Me has looted a thing.']);
    expect(state.earned).toEqual(['Thingfinder']);
  });

  it('skips owned, non-binding or ownerless characters', () => {
    const owned = item({ binds: true, mods: { owner: 'you' } });
    inventoryTryToBindItem(player(), owned);
    inventoryTryToBindItem(player(), item());
    inventoryTryToBindItem(
      { name: 'Npc' } as ICharacter,
      item({ binds: true }),
    );

    expect(owned.mods.owner).toBe('you');
    expect(state.logs).toHaveLength(0);
  });

  it('does not earn achievements for non-players', () => {
    state.isPlayer = false;
    state.related = { name: 'Thingfinder' };
    inventoryTryToBindItem(player(), item({ binds: true }));
    expect(state.earned).toEqual([]);
    expect(state.radius).toEqual([]);
  });
});

describe('inventoryAddItemTo*', () => {
  it('adds and binds items to each container', () => {
    const me = player();
    const locker = { items: [] as ISimpleItem[] };
    const items = [1, 2, 3, 4].map(() => item({ binds: true }));

    expect(inventoryAddItemToSack(me, items[0])).toBe(true);
    expect(inventoryAddItemToBelt(me, items[1])).toBe(true);
    expect(inventoryAddItemToPouch(me, items[2])).toBe(true);
    expect(inventoryAddItemToLocker(me, items[3], locker as any)).toBe(true);

    expect(me.items.sack.items).toEqual([items[0]]);
    expect(me.items.belt.items).toEqual([items[1]]);
    expect(me.accountLockers.pouch.items).toEqual([items[2]]);
    expect(locker.items).toEqual([items[3]]);
    expect(items.every((i) => i.mods.owner === 'me')).toBe(true);
  });

  it('refuses when there is no room', () => {
    state.canAdd = false;
    const me = player();
    expect(inventoryAddItemToSack(me, item())).toBe(false);
    expect(inventoryAddItemToBelt(me, item())).toBe(false);
    expect(inventoryAddItemToPouch(me, item())).toBe(false);
    expect(me.items.sack.items).toHaveLength(0);
  });

  it('turns coins into currency instead of a sack item', () => {
    const me = player();
    inventoryAddItemToSack(
      me,
      item({ itemClass: ItemClass.Coin, value: 50, currency: Currency.Gold }),
    );
    expect(state.gained).toEqual([[50, Currency.Gold]]);
    expect(me.items.sack.items).toHaveLength(0);
  });
});

describe('inventorySellItem', () => {
  it('pays gold, records buyback value and tells the player', () => {
    const me = player();
    const gem = item({ itemClass: ItemClass.Gem, value: 100 });

    inventorySellItem(me, gem);
    expect(gem.mods.buybackValue).toBe(25);
    expect(me.items.buyback).toEqual([gem]);
    expect(state.gained).toEqual([[25, Currency.Gold]]);
    expect(state.simple).toEqual(['You sold the gem for 25 gold.']);
  });
});
