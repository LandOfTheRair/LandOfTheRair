import type { ICharacter, IPlayer, ISimpleItem } from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const world = vi.hoisted(() => ({
  settings: {} as Record<string, any>,
  hasPouch: true,
  bigBelt: false,
  cha: 10,
  bartering: 0,
  itemDefs: {} as Record<string, any>,
  errors: [] as unknown[],
}));

vi.mock('@lotr/content', () => ({
  settingGameGet: (name: string, key?: string) =>
    key ? world.settings[name]?.[key] : world.settings[name],
  itemPropertiesGet: (target: any, props: string[]) =>
    Object.fromEntries(props.map((p) => [p, target[p]])),
  itemPropertyGet: (target: any, prop: string) => target[prop],
  itemGet: (name: string) => world.itemDefs[name] ?? {},
  traitHasLearned: () => world.bigBelt,
  traitLevelValue: () => world.bartering,
  coreMaterialStorage: () => ({
    slots: { Wood: { items: ['Log', 'Plank'] } },
  }),
}));

vi.mock('@lotr/premium', () => ({
  premiumHasPouch: () => world.hasPouch,
  premiumMaxMaterialStorageSpace: (_p: unknown, base: number) => base * 2,
}));

vi.mock('@lotr/characters', () => ({ getStat: () => world.cha }));

vi.mock('@lotr/logger', () => ({
  consoleError: (_tag: string, err: unknown) => world.errors.push(err),
}));

import {
  inventoryAddItemToBuyback,
  inventoryAddMaterial,
  inventoryBeltSpaceLeft,
  inventoryCanAddItemToBelt,
  inventoryCanAddItemToLocker,
  inventoryCanAddItemToPouch,
  inventoryCanAddItemToSack,
  inventoryCanAddMaterial,
  inventoryCanSellItem,
  inventoryGetLockerFromString,
  inventoryGetMaterialRef,
  inventoryHasLockerFromString,
  inventoryItemValue,
  inventoryMaterialSpaceLeft,
  inventoryRemoveItemFromSack,
  inventoryRemoveItemsFromSackByUUID,
  inventoryRemoveMaterial,
  inventorySackSpaceLeft,
} from './index';

const item = (props: Record<string, unknown> = {}) =>
  ({ name: 'Thing', uuid: 'u', mods: {}, ...props }) as unknown as ISimpleItem;

const filled = (count: number) =>
  Array.from({ length: count }, (_, i) => item({ uuid: `u${i}` }));

const makePlayer = () =>
  ({
    name: 'Me',
    username: 'me',
    items: { sack: { items: [] }, belt: { items: [] }, buyback: [] },
    lockers: { lockers: { Town: { items: [] } } },
    accountLockers: {
      pouch: { items: [] },
      materials: {},
      lockers: { SharedA: { items: [] } },
    },
  }) as unknown as IPlayer;

beforeEach(() => {
  world.settings = { character: {} };
  world.hasPouch = true;
  world.bigBelt = false;
  world.cha = 10;
  world.bartering = 0;
  world.itemDefs = {};
  world.errors = [];
});

describe('containers', () => {
  it('reads sizes from settings on every call, with defaults', () => {
    const player = makePlayer();
    expect(inventorySackSpaceLeft(player)).toBe(25);
    expect(inventoryBeltSpaceLeft(player)).toBe(5);

    world.settings.inventory = { sackSize: 3 };
    expect(inventorySackSpaceLeft(player)).toBe(3);
  });

  it('lets coins into a full sack but nothing unsackable', () => {
    const player = makePlayer();
    player.items.sack.items = filled(25);

    expect(
      inventoryCanAddItemToSack(player, item({ itemClass: ItemClass.Coin })),
    ).toBe(true);
    expect(inventoryCanAddItemToSack(player, item({ isSackable: true }))).toBe(
      false,
    );

    player.items.sack.items = filled(24);
    expect(inventoryCanAddItemToSack(player, item({ isSackable: true }))).toBe(
      true,
    );
    expect(inventoryCanAddItemToSack(player, item())).toBe(false);
  });

  it('lets halberds onto the belt with BigBelt', () => {
    const player = makePlayer();
    const halberd = item({ itemClass: ItemClass.Halberd });

    expect(inventoryCanAddItemToBelt(player, halberd)).toBe(false);
    world.bigBelt = true;
    expect(inventoryCanAddItemToBelt(player, halberd)).toBe(true);

    player.items.belt.items = filled(5);
    expect(inventoryCanAddItemToBelt(player, halberd)).toBe(false);
  });

  it('keeps account-reaching items out of the pouch and lockers', () => {
    const player = makePlayer();
    const locker = { items: [] };
    const blocked = [
      item({ itemClass: ItemClass.Corpse }),
      item({ itemClass: ItemClass.Coin }),
      item({ name: 'Conjured Apple' }),
      item({ succorInfo: { map: 'x' } }),
    ];

    blocked.forEach((i) => {
      expect(inventoryCanAddItemToPouch(player, i)).toBe(false);
      expect(inventoryCanAddItemToLocker(player, i, locker)).toBe(false);
    });
    expect(inventoryCanAddItemToPouch(player, item())).toBe(true);
    expect(inventoryCanAddItemToLocker(player, item(), locker)).toBe(true);

    world.hasPouch = false;
    expect(inventoryCanAddItemToPouch(player, item())).toBe(false);
  });

  it('removes by slot or uuid and compacts', () => {
    const player = makePlayer();
    player.items.sack.items = filled(4);

    inventoryRemoveItemFromSack(player, 1);
    expect(player.items.sack.items.map((i) => i.uuid)).toEqual([
      'u0',
      'u2',
      'u3',
    ]);

    inventoryRemoveItemsFromSackByUUID(player, ['u0', 'u3']);
    expect(player.items.sack.items.map((i) => i.uuid)).toEqual(['u2']);
  });

  it('keeps the last five buyback items', () => {
    const player = makePlayer();
    filled(7).forEach((i) => inventoryAddItemToBuyback(player, i));

    expect(player.items.buyback.map((i) => i.uuid)).toEqual([
      'u2',
      'u3',
      'u4',
      'u5',
      'u6',
    ]);
  });
});

describe('materials', () => {
  it('adds, floors at zero and ignores NaN', () => {
    const player = makePlayer();
    inventoryAddMaterial(player, 'Wood', 5);
    inventoryRemoveMaterial(player, 'Wood', 6);
    expect(player.accountLockers.materials.Wood).toBe(0);

    inventoryAddMaterial(player, 'Wood', NaN);
    expect(player.accountLockers.materials.Wood).toBe(0);
    expect(world.errors).toHaveLength(1);
  });

  it('knows space and which items are materials', () => {
    const player = makePlayer();
    inventoryAddMaterial(player, 'Wood', 50);

    expect(inventoryMaterialSpaceLeft(player, 'Wood')).toBe(350);
    expect(inventoryCanAddMaterial(player, 'Wood')).toBe(true);
    expect(inventoryCanAddMaterial(player, 'Stone')).toBe(false);
    expect(inventoryCanAddMaterial(player, 'constructor')).toBe(false);
    expect(inventoryGetMaterialRef('Plank')).toBe('Wood');
    expect(inventoryGetMaterialRef('Rock')).toBeUndefined();
  });
});

describe('lockers', () => {
  it('finds own and shared lockers by string', () => {
    const player = makePlayer();

    expect(inventoryHasLockerFromString(player, 'L:Town')).toBe(true);
    expect(inventoryHasLockerFromString(player, 'L:SharedA')).toBe(true);
    expect(inventoryHasLockerFromString(player, 'L:Nowhere')).toBe(false);
    expect(inventoryHasLockerFromString(player, 'L:__proto__')).toBe(false);
    expect(inventoryGetLockerFromString(player, 'L:SharedA')).toBe(
      player.accountLockers.lockers.SharedA,
    );
  });
});

describe('value', () => {
  it('prices empty bottles at 100', () => {
    expect(
      inventoryItemValue(
        undefined,
        item({ itemClass: ItemClass.Bottle, ounces: 0 }),
      ),
    ).toBe(100);
  });

  it('sells at 25% by default, or full price with a base sell value', () => {
    expect(inventoryItemValue(undefined, item({ value: 1000 }))).toBe(250);

    world.itemDefs = { Gem: { sellValue: 400 } };
    expect(
      inventoryItemValue(undefined, item({ name: 'Gem', sellValue: 400 })),
    ).toBe(400);
  });

  it('applies CHA, bartering and ounce scaling for a seller', () => {
    const seller = {} as ICharacter;
    world.cha = 20;
    expect(inventoryItemValue(seller, item({ value: 1000 }))).toBe(270);

    world.bartering = 1;
    expect(inventoryItemValue(seller, item({ value: 1000 }))).toBe(540);

    world.itemDefs = { Thing: { ounces: 10 } };
    expect(inventoryItemValue(seller, item({ value: 1000, ounces: 5 }))).toBe(
      270,
    );
  });

  it('only sells items worth more than 10', () => {
    const player = makePlayer();
    expect(inventoryCanSellItem(player, item({ value: 40 }))).toBe(false);
    expect(inventoryCanSellItem(player, item({ value: 48 }))).toBe(true);
  });
});
