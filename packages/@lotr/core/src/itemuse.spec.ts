import type {
  IItemEffect,
  IPlayer,
  IServerGame,
  ISimpleItem,
  ItemSlot,
} from '@lotr/interfaces';
import { GameServerResponse, ItemClass, LearnedSpell } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  itemBookUse,
  itemBoxUse,
  itemBreakTry,
  itemLearnedSkillAbuse,
  itemUseInSlot,
  itemUseTry,
} from './itemuse';

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  coolingDown: [] as string[],
  defs: {} as Record<string, Record<string, any>>,
  map: undefined as Record<string, any> | undefined,
  benefits: true,
  canUse: true,
  effectExists: true,
  owned: true,
  skill: 0,
  recipes: {} as Record<string, any>,
  sack: [] as any[],
  loot: 'Prize',
  props: (target: any, list: string[]): Record<string, any> =>
    Object.fromEntries(
      list.map((p) => [p, target.mods?.[p] ?? t.defs[target.name]?.[p]]),
    ),
}));

vi.mock('@lotr/content', () => ({
  itemCanGetBenefitsFrom: () => t.benefits,
  itemGet: (name: string) => t.defs[name],
  itemIsOwnedBy: (_: unknown, owned: any) => t.owned && !owned.notMine,
  itemPropertiesGet: t.props,
  itemPropertyGet: (target: any, p: string) => t.props(target, [p])[p],
  recipeGet: (name: string) => t.recipes[name],
  itemCreate: (name: string) => ({ name, mods: {} }),
  effectGet: () => t.effectExists,
}));
vi.mock('@lotr/transmission', () => ({
  transmissionSendResponseToAccount: (u: string, type: string, data: any) =>
    t.log.push({ u, type, data }),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: () => ({ map: t.map }),
}));
vi.mock('./spellcast', () => ({
  spellCanCast: (_: unknown, name: string) => !t.coolingDown.includes(name),
  spellCast: (_: unknown, name: string, c: any, tg: any, opts: unknown) =>
    t.log.push({ cast: name, same: c === tg, opts }),
}));
vi.mock('./teleport', () => ({
  teleportSuccor: (_: unknown, __: unknown, info: unknown) =>
    t.log.push({ succor: info }),
}));
vi.mock('@lotr/exp', () => ({
  calcTradeskillLevelForCharacter: () => t.skill,
}));
vi.mock('@lotr/shared', () => ({
  canUseItem: (_: unknown, used: any, def: unknown) =>
    t.log.push({ canUse: used.name, def: !!def }) && t.canUse,
}));
vi.mock('@lotr/inventory', () => ({
  inventoryGetItemsFromSackByName: (_: unknown, filter: string) =>
    t.sack.filter((i) => i.name.includes(filter)),
  inventoryRemoveItemsFromSackByUUID: (_: unknown, uuids: string[]) =>
    t.log.push({ sackRemove: uuids }),
}));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: (_: unknown, msg: string) => t.log.push(msg),
}));
vi.mock('@lotr/rng', () => ({
  rngLootChooseWithReplacement: (list: unknown[], n: number) => {
    t.log.push({ loot: list, n });
    return [t.loot];
  },
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: unknown, src: string, name: string, opts: unknown) =>
    t.log.push({ add: name, src, opts }),
}));
vi.mock('@lotr/equipment', () => ({
  equipmentSlotSet: (c: any, at: string, placed: any) => {
    c.items.equipment[at] = placed;
    t.log.push({ slot: at, item: placed?.name ?? null });
  },
  characterRecalculateEverything: () => t.log.push('recalc'),
}));

const game = {} as IServerGame;
const slot = 'rightHand' as ItemSlot;

const makeItem = (name: string, mods: Record<string, unknown> = {}) =>
  ({ name, uuid: `${name}-id`, mods }) as unknown as ISimpleItem;

const makePlayer = (over: Record<string, unknown> = {}) =>
  ({
    username: 'bob',
    baseClass: 'Mage',
    learnedRunes: [],
    learnedRecipes: [],
    learnedSpells: {},
    items: { equipment: {} },
    ...over,
  }) as unknown as IPlayer;

const equip = (player: IPlayer, equipped: ISimpleItem, at = slot) => {
  player.items.equipment[at] = equipped;
  return equipped;
};

beforeEach(() => {
  Object.assign(t, {
    log: [],
    defs: {},
    map: { canSuccor: () => true },
    benefits: true,
    canUse: true,
    effectExists: true,
    owned: true,
    skill: 0,
    recipes: {},
    sack: [],
    loot: 'Prize',
  });
});

describe('itemBreakTry', () => {
  it('spends a use and keeps the item while uses remain', () => {
    const effect = { name: 'Heal', uses: 3, potency: 5 };
    t.defs.Ring = { itemClass: ItemClass.Ring, useEffect: effect };
    const player = makePlayer();
    const ring = equip(player, makeItem('Ring'));
    itemBreakTry(player, ring, slot);
    expect(ring.mods.useEffect).toEqual({ ...effect, uses: 2 });
    expect(ring.mods.useEffect).not.toBe(effect);
    expect(effect.uses).toBe(3);
    expect(t.log).toEqual([]);
  });

  it('turns the last use to dust', () => {
    t.defs.Scroll = {
      itemClass: ItemClass.Scroll,
      useEffect: { name: 'X', uses: 1 },
    };
    const player = makePlayer();
    itemBreakTry(player, equip(player, makeItem('Scroll')), slot);
    expect(t.log).toEqual([
      { slot, item: null },
      'Your scroll has fizzled and turned to dust.',
      'recalc',
    ]);
  });

  it('names an item without a class', () => {
    t.defs.Thing = { useEffect: { name: 'X', uses: 1 } };
    const player = makePlayer();
    itemBreakTry(player, equip(player, makeItem('Thing')), slot);
    expect(t.log).toContain('Your item has fizzled and turned to dust.');
  });

  it('leaves permanent and use-free items alone', () => {
    t.defs.Perm = { useEffect: { name: 'X', uses: -1 } };
    t.defs.Free = { useEffect: { name: 'X', uses: 0 } };
    t.defs.Plain = {};
    const player = makePlayer();
    for (const name of ['Perm', 'Free', 'Plain']) {
      const kept = equip(player, makeItem(name));
      itemBreakTry(player, kept, slot);
      expect(kept.mods).toEqual({});
    }
    expect(t.log).toEqual([]);
  });
});

describe('itemUseTry', () => {
  it('refuses items the player cannot use', () => {
    t.canUse = false;
    t.defs.Ring = { useEffect: { name: 'Heal', uses: 2 } };
    const player = makePlayer();
    expect(
      itemUseTry(game, player, equip(player, makeItem('Ring')), slot),
    ).toBe(false);
    expect(t.log).toEqual([{ canUse: 'Ring', def: true }]);
  });

  it('casts the effect of an item with uses', () => {
    t.defs.Ring = {
      useEffect: { name: 'Heal', uses: 2, potency: 7, extra: { a: 1 } },
    };
    const player = makePlayer();
    expect(
      itemUseTry(game, player, equip(player, makeItem('Ring')), slot),
    ).toBe(true);
    expect(t.log[1]).toEqual({
      cast: 'Heal',
      same: true,
      opts: { duration: 10, potency: 7, extra: { a: 1, potency: 7 } },
    });
    expect(t.defs.Ring.useEffect.extra).toEqual({ a: 1 });
  });

  it('applies the effect of a bottle directly', () => {
    t.defs.Bottle = {
      ounces: 2,
      useEffect: { name: 'Drink', potency: 3, duration: 4 },
    };
    const player = makePlayer();
    expect(
      itemUseTry(game, player, equip(player, makeItem('Bottle')), slot),
    ).toBe(true);
    expect(t.log.slice(1)).toEqual([
      {
        add: 'Drink',
        src: '',
        opts: { effect: { duration: 4, extra: { potency: 3 } } },
      },
    ]);
  });

  it('defaults a bottle effect duration to 10', () => {
    t.defs.Bottle = { ounces: 1, useEffect: { name: 'Drink' } };
    const player = makePlayer();
    itemUseTry(game, player, equip(player, makeItem('Bottle')), slot);
    expect(t.log[1]).toMatchObject({ opts: { effect: { duration: 10 } } });
  });

  it('skips effects for items without uses or ounces', () => {
    t.defs.Empty = { ounces: 0, useEffect: { name: 'Drink' } };
    const player = makePlayer();
    expect(
      itemUseTry(game, player, equip(player, makeItem('Empty')), slot),
    ).toBe(true);
    expect(t.log).toHaveLength(1);
  });

  it('fails when the effect does not exist', () => {
    t.effectExists = false;
    t.defs.Ring = { useEffect: { name: 'Gone', uses: 2 } };
    const player = makePlayer();
    const ring = equip(player, makeItem('Ring'));
    expect(itemUseTry(game, player, ring, slot)).toBe(false);
    expect(ring.mods).toEqual({});
  });

  it('breaks, then reads books and opens boxes', () => {
    t.defs.Book = { itemClass: ItemClass.Book };
    t.defs.Box = { itemClass: ItemClass.Box, containedItems: [] };
    const player = makePlayer();
    itemUseTry(game, player, equip(player, makeItem('Book')), slot);
    itemUseTry(game, player, equip(player, makeItem('Box')), slot);
    expect(t.log).toEqual([
      { canUse: 'Book', def: true },
      'This book has no pages to read!',
      { canUse: 'Box', def: true },
      { slot, item: null },
      'The box was empty!',
    ]);
  });
});

describe('itemBookUse', () => {
  const page = (name: string, bookPage?: number, desc?: string) => {
    t.defs[name] = { bookPage, extendedDesc: desc };
    return makeItem(name);
  };

  it('shows the current page with navigation', () => {
    t.defs.Book = { bookCurrentPage: 1 };
    const book = makeItem('Book', {
      bookPages: [
        { id: 'a', text: 'one' },
        { id: 'b', text: 'two' },
      ],
    });
    itemBookUse(makePlayer(), book, slot);
    expect(t.log).toEqual([
      {
        u: 'bob',
        type: GameServerResponse.DialogChat,
        data: {
          displayTitle: 'Book (page 2/2)',
          message: 'two',
          displayItemName: 'Book',
          options: [
            { text: 'Previous Page', action: `prevpage ${slot}` },
            { text: 'Next Page', action: `nextpage ${slot}` },
            { text: 'Close Book', action: 'noop' },
          ],
        },
      },
    ]);
  });

  it('starts at the first page and reports empty books', () => {
    t.defs.Book = {};
    itemBookUse(
      makePlayer(),
      makeItem('Book', { bookPages: [{ id: 'a', text: 'one' }] }),
      slot,
    );
    expect(t.log[0]).toMatchObject({
      data: { displayTitle: 'Book (page 1/1)', message: 'one' },
    });
    t.log = [];
    itemBookUse(makePlayer(), makeItem('Book'), slot);
    expect(t.log).toEqual(['This book has no pages to read!']);
  });

  it('files owned matching pages into their slots once', () => {
    t.defs.Book = { bookItemFilter: 'Page' };
    t.sack = [
      page('Page 2', 1, 'second'),
      page('Page X', 0),
      { ...page('Page 3', 2), notMine: true },
      page('Other', 0),
    ];
    const book = makeItem('Book', { bookPages: [] });
    itemBookUse(makePlayer(), book, slot);
    expect(book.mods.bookPages).toEqual([
      { id: 'Page X', text: 'no description' },
      { id: 'Page 2', text: 'second' },
    ]);
    expect(t.log).toEqual([
      { sackRemove: ['Page 2-id', 'Page X-id'] },
      "You've added 2 pages to the book.",
    ]);
  });

  it('appends unnumbered pages it does not have yet', () => {
    t.defs.Book = { bookItemFilter: 'Note' };
    t.sack = [page('Note A', undefined, 'a'), page('Note B')];
    const book = makeItem('Book');
    itemBookUse(makePlayer(), book, slot);
    expect(book.mods.bookPages).toEqual([
      { id: 'Note A', text: 'a' },
      { id: 'Note B', text: 'no description' },
    ]);
    t.log = [];
    itemBookUse(makePlayer(), book, slot);
    expect(t.log).toHaveLength(1);
    expect(t.log[0]).toMatchObject({ data: { message: 'a' } });
  });

  it('keeps pages already filed and reads instead', () => {
    t.defs.Book = { bookItemFilter: 'Page' };
    t.sack = [page('Page 1', 0)];
    const book = makeItem('Book', { bookPages: [{ id: 'old', text: 'kept' }] });
    itemBookUse(makePlayer(), book, slot);
    expect(book.mods.bookPages).toEqual([{ id: 'old', text: 'kept' }]);
    expect(t.log[0]).toMatchObject({ data: { message: 'kept' } });
  });
});

describe('itemBoxUse', () => {
  it('only opens owned boxes with contents', () => {
    t.owned = false;
    itemBoxUse(makePlayer(), makeItem('Box'), slot);
    t.owned = true;
    t.defs.Box = { containedItems: [] };
    itemBoxUse(makePlayer(), makeItem('Box'), slot);
    t.defs.Box = {};
    itemBoxUse(makePlayer(), makeItem('Box'), slot);
    expect(t.log).toEqual([
      "This box isn't yours to open!",
      { slot, item: null },
      'The box was empty!',
      { slot, item: null },
      'The box was empty!',
    ]);
  });

  it('replaces the box with one rolled item', () => {
    const contents = [{ result: 'Prize', chance: 1 }];
    t.defs.Box = { containedItems: contents };
    const player = makePlayer();
    itemBoxUse(player, equip(player, makeItem('Box')), slot);
    expect(t.log).toEqual([
      { loot: contents, n: 1 },
      { slot, item: 'Prize' },
      'You got something out of the box!',
    ]);
  });

  it('is used up when it rolls nothing', () => {
    t.loot = 'none';
    t.defs.Box = { containedItems: [{ result: 'none', chance: 1 }] };
    const player = makePlayer();
    const box = equip(player, makeItem('Box'));
    itemBoxUse(player, box, slot);
    expect(t.log.at(-1)).toBe('The box was empty! Better luck next time!');
    expect(player.items.equipment[slot]).toBeUndefined();
  });
});

describe('itemUseInSlot', () => {
  it('needs an item and a map', () => {
    itemUseInSlot(game, makePlayer(), slot);
    t.map = undefined;
    const player = makePlayer();
    equip(player, makeItem('Food'));
    itemUseInSlot(game, player, slot);
    expect(t.log).toEqual([]);
  });

  it('refuses succor items where succor is blocked', () => {
    t.map = { canSuccor: () => false };
    t.defs.Blob = { succorInfo: { map: 'Home', x: 1, y: 1 } };
    const player = makePlayer();
    equip(player, makeItem('Blob'));
    itemUseInSlot(game, player, slot);
    expect(t.log).toEqual([
      'You stop, unable to envision the place in your memory!',
    ]);
  });

  it('refuses items without benefits or that fail to use', () => {
    const player = makePlayer();
    equip(player, makeItem('Thing'));
    t.benefits = false;
    itemUseInSlot(game, player, slot);
    t.benefits = true;
    t.canUse = false;
    itemUseInSlot(game, player, slot);
    itemUseInSlot(game, player, slot, false);
    expect(t.log.filter((x) => typeof x === 'string')).toEqual([
      'You cannot use that item!',
      'You cannot use that item like that!',
    ]);
  });

  it('teaches a rune once and removes the scroll', () => {
    const name = 'Rune Scroll - Fire';
    t.defs[name] = {
      itemClass: ItemClass.Scroll,
      trait: { name: 'Fire', restrict: ['Mage'] },
    };
    const player = makePlayer();
    equip(player, makeItem(name));
    itemUseInSlot(game, player, slot, false);
    expect(player.learnedRunes).toEqual([name]);
    expect(t.log).toEqual([
      `You've learned the rune symbol to enhance "Fire"!`,
      { slot, item: null },
    ]);
    t.log = [];
    equip(player, makeItem(name));
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual(['You already know that rune!']);
  });

  it('refuses runes restricted to other classes', () => {
    const name = 'Rune Scroll - Ice';
    t.defs[name] = {
      itemClass: ItemClass.Scroll,
      trait: { name: 'Ice', restrict: ['Warrior'] },
    };
    const player = makePlayer();
    equip(player, makeItem(name));
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual(['You cannot learn that rune!']);
    t.defs[name].trait.restrict = [];
    t.log = [];
    itemUseInSlot(game, player, slot, false);
    expect(player.learnedRunes).toEqual([name]);
  });

  it('ignores traits on items that are not rune scrolls', () => {
    t.defs['Rune Scroll - Odd'] = { itemClass: ItemClass.Book, trait: {} };
    t.defs.Scroll = { itemClass: ItemClass.Scroll, trait: {} };
    const player = makePlayer();
    for (const name of ['Rune Scroll - Odd', 'Scroll']) {
      equip(player, makeItem(name));
      itemUseInSlot(game, player, slot, false);
    }
    expect(player.learnedRunes).toEqual([]);
  });

  it('teaches recipes to skilled enough players', () => {
    const name = 'Recipe Book - Stew';
    t.defs[name] = { itemClass: ItemClass.Scroll, recipe: 'Stew' };
    t.recipes.Stew = { recipeType: 'Cooking', requireSkill: 5 };
    const player = makePlayer();
    equip(player, makeItem(name));
    t.skill = 4;
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual([
      `You are not skilled enough for that!
          You must be at least skill 5 in Cooking to learn this!`,
    ]);
    t.log = [];
    t.skill = 5;
    itemUseInSlot(game, player, slot, false);
    expect(player.learnedRecipes).toEqual(['Stew']);
    expect(t.log).toEqual([
      `You've learned the recipe for "Stew"!`,
      { slot, item: null },
    ]);
    t.log = [];
    equip(player, makeItem(name));
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual(['You already know that recipe!']);
  });

  it('refuses unknown recipes and ignores recipes outside recipe books', () => {
    const name = 'Recipe Book - Nope';
    t.defs[name] = { itemClass: ItemClass.Scroll, recipe: 'Nope' };
    t.defs.Note = { itemClass: ItemClass.Scroll, recipe: 'Nope' };
    const player = makePlayer();
    equip(player, makeItem(name));
    itemUseInSlot(game, player, slot, false);
    equip(player, makeItem('Note'));
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual(['That recipe does not exist!']);
  });

  it('drinks an ounce and tosses the empty bottle', () => {
    t.defs.Bottle = { itemClass: ItemClass.Bottle, ounces: 2 };
    const player = makePlayer();
    const bottle = equip(player, makeItem('Bottle'));
    itemUseInSlot(game, player, slot, false);
    expect(bottle.mods.ounces).toBe(1);
    expect(t.log).toEqual([]);
    itemUseInSlot(game, player, slot, false);
    expect(bottle.mods.ounces).toBe(0);
    expect(t.log).toEqual([{ slot, item: null }]);
  });

  it('removes empty bottles and food', () => {
    t.defs.Bottle = { itemClass: ItemClass.Bottle };
    t.defs.Food = { itemClass: ItemClass.Food, ounces: 0 };
    t.defs.Rock = { itemClass: ItemClass.Rock };
    const player = makePlayer();
    for (const name of ['Bottle', 'Food', 'Rock']) {
      equip(player, makeItem(name));
      itemUseInSlot(game, player, slot, false);
    }
    expect(t.log).toEqual([
      'The bottle was empty.',
      { slot, item: null },
      { slot, item: null },
    ]);
  });

  it('never uses up a bottle with negative ounces', () => {
    t.defs.Bottle = { itemClass: ItemClass.Bottle, ounces: -1 };
    const player = makePlayer();
    const bottle = makeItem('Bottle');
    equip(player, bottle);
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual([]);
    expect(bottle.mods.ounces).toBeUndefined();
  });

  it('succors after using a succor item', () => {
    const info = { map: 'Home', x: 1, y: 1 };
    t.defs.Blob = { succorInfo: info, ounces: 1 };
    const player = makePlayer();
    equip(player, makeItem('Blob'));
    itemUseInSlot(game, player, slot, false);
    expect(t.log).toEqual([{ slot, item: null }, { succor: info }]);
  });

  it('uses the item effect by default', () => {
    t.defs.Ring = { useEffect: { name: 'Heal', uses: 2 } };
    const player = makePlayer();
    equip(player, makeItem('Ring'));
    itemUseInSlot(game, player, slot);
    expect(t.log[0]).toEqual({ canUse: 'Ring', def: true });
    expect(t.log[1]).toMatchObject({ cast: 'Heal' });
  });
});

describe('itemLearnedSkillAbuse', () => {
  const learn = (player: IPlayer, spell: string, how: number) =>
    ((player.learnedSpells as Record<string, number>)[spell] = how);

  it('only abuses spells learned from items', () => {
    const player = makePlayer();
    learn(player, 'heal', LearnedSpell.FromTraits);
    t.defs.Ring = { useEffect: { name: 'Heal', uses: 2 } };
    equip(player, makeItem('Ring'));
    expect(itemLearnedSkillAbuse(player, 'Heal')).toBeUndefined();
    expect(player.items.equipment[slot]!.mods).toEqual({});
  });

  it('spends a use of the first matching equipped item', () => {
    const player = makePlayer();
    learn(player, 'heal', LearnedSpell.FromItem);
    const effect: IItemEffect = { name: 'heal', uses: 3, potency: 1 };
    t.defs.Bottle = {
      itemClass: ItemClass.Bottle,
      useEffect: { name: 'Heal', uses: 5 },
    };
    t.defs.Ring = { useEffect: effect };
    t.defs.Other = { useEffect: { name: 'Other', uses: 2 } };
    equip(player, makeItem('Other'), 'leftHand' as ItemSlot);
    equip(player, makeItem('Bottle'), 'potion' as ItemSlot);
    const first = equip(player, makeItem('Ring'), 'ear' as ItemSlot);
    const second = equip(player, makeItem('Ring'), 'neck' as ItemSlot);
    expect(itemLearnedSkillAbuse(player, 'HEAL')).toBe(effect);
    expect(first.mods.useEffect?.uses).toBe(2);
    expect(second.mods).toEqual({});
    expect(player.items.equipment.potion!.mods).toEqual({});
  });

  it('keeps the use when the spell is cooling down', () => {
    const player = makePlayer();
    learn(player, 'heal', LearnedSpell.FromItem);
    const effect: IItemEffect = { name: 'Heal', uses: 1, potency: 1 };
    t.defs.Ring = { useEffect: effect };
    const ring = equip(player, makeItem('Ring'));
    t.coolingDown = ['Heal'];
    expect(itemLearnedSkillAbuse(player, 'heal')).toBe(effect);
    expect(ring.mods).toEqual({});
    t.coolingDown = [];
  });

  it('returns nothing when no item matches', () => {
    const player = makePlayer();
    learn(player, 'heal', LearnedSpell.FromItem);
    t.defs.Plain = {};
    player.items.equipment.leftHand = undefined;
    equip(player, makeItem('Plain'));
    expect(itemLearnedSkillAbuse(player, 'heal')).toBeUndefined();
  });
});
