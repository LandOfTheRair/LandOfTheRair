import type { ICharacter, ISimpleItem } from '@lotr/interfaces';
import { ItemClass, ItemSlot } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  log: [] as string[],
  effects: {} as Record<string, { endsAt: number }>,
  equipCounts: {} as Record<string, number>,
  unique: {} as Record<string, unknown>,
  similar: false,
  benefits: true,
  isPlayer: true,
  encumberable: true,
  lighten: 0,
}));

vi.mock('@lotr/content', () => {
  const prop = (item: ISimpleItem | undefined, key: string) =>
    (item?.mods as Record<string, unknown> | undefined)?.[key] ??
    (item as Record<string, unknown> | undefined)?.[key];
  return {
    itemPropertiesGet: (item: ISimpleItem, keys: string[]) =>
      Object.fromEntries(keys.map((k) => [k, prop(item, k)])),
    itemPropertyGet: prop,
    itemCanGetBenefitsFrom: () => state.benefits,
    effectGet: (name: string) => ({
      effect: { extra: { unique: state.unique[name] } },
    }),
    settingClassConfigGet: () => state.encumberable,
    traitLevelValue: () => state.lighten,
  };
});
vi.mock('@lotr/characters', () => ({
  hasHeldItem: (char: ICharacter, item: string, hand: 'left' | 'right') =>
    char.items.equipment[`${hand}Hand`]?.name === item,
  isPlayer: () => state.isPlayer,
  recalculateTraits: () => state.log.push('traits'),
  recalculateLearnedSpells: () => state.log.push('spells'),
  characterStatTotalsCalculate: () => state.log.push('stats'),
}));
vi.mock('@lotr/effects', () => ({
  effectCountEquipment: (_: ICharacter, name: string) =>
    state.equipCounts[name] ?? 0,
  getEffect: (_: ICharacter, name: string) => state.effects[name],
  hasEffect: (_: ICharacter, name: string) => !!state.effects[name],
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: ICharacter, source: string, name: string, mods?: object) =>
    state.log.push(`add:${name}:${source}:${JSON.stringify(mods ?? null)}`),
  effectRemoveByName: (_: ICharacter, name: string) =>
    state.log.push(`remove:${name}`),
  effectHasSimilar: (_: ICharacter, query: string) => {
    state.log.push(`similar:${query}`);
    return state.similar;
  },
}));
vi.mock('@lotr/world', () => ({
  worldItemDropLocationGet: (char: ICharacter, x: number, y: number) => ({
    state: {
      addItemToGround: (dx: number, dy: number, item: ISimpleItem) =>
        state.log.push(`ground:${dx}:${dy}:${item.name}`),
    },
    x: x + 100,
    y: y + 200,
  }),
}));
vi.mock('@lotr/inventory', () => ({
  inventoryTryToBindItem: (_: ICharacter, item: ISimpleItem) =>
    state.log.push(`bind:${item.name}`),
}));

import {
  corpseMarkHeld,
  corpseMoveOntoMap,
  corpsePlayerRefGet,
  corpsePlayerRefRemove,
  corpsePlayerRefSet,
} from './corpses';
import {
  equipmentEffectsTryCast,
  equipmentHandDrop,
  equipmentSlotSet,
  equipmentTakeFromEitherHand,
} from './equipment';
import {
  characterEncumberanceCheck,
  characterRecalculateEverything,
} from './recalculate';

const makeItem = (name: string, props: object = {}) =>
  ({ name, uuid: `${name}-uuid`, mods: {}, ...props }) as ISimpleItem;

const corpse = (username = 'dead') =>
  makeItem('Corpse', {
    itemClass: ItemClass.Corpse,
    corpseUsername: username,
    mods: { corpseUsername: username, lastX: 1, lastY: 2, lastMap: 'm' },
  });

const character = (equipment: object = {}) =>
  ({
    username: 'holder',
    x: 5,
    y: 6,
    map: 'Town',
    items: { equipment: { ...equipment } },
  }) as unknown as ICharacter;

const potion = (
  name: string,
  potency?: number,
  itemClass: ItemClass = ItemClass.Amulet,
) => ({
  itemClass,
  equipEffect: potency === undefined ? { name } : { name, potency },
});

beforeEach(() => {
  state.log = [];
  state.effects = {};
  state.equipCounts = {};
  state.unique = {};
  state.similar = false;
  state.benefits = true;
  state.isPlayer = true;
  state.encumberable = true;
  state.lighten = 0;
  ['dead', 'other'].forEach((u) => corpsePlayerRefRemove(u));
});

describe('corpses', () => {
  it('stores, reads and removes player corpse refs', () => {
    const c = corpse();
    expect(corpsePlayerRefGet('dead')).toBeUndefined();
    corpsePlayerRefSet('dead', c);
    expect(corpsePlayerRefGet('dead')).toBe(c);
    corpsePlayerRefRemove('dead');
    expect(corpsePlayerRefGet('dead')).toBeUndefined();
  });

  it('marks a corpse held by a character', () => {
    const c = corpse();
    corpseMarkHeld(c, character());
    expect(corpsePlayerRefGet('dead')).toBe(c);
    expect(c.mods).toEqual({ corpseUsername: 'dead', lastHeldBy: 'holder' });
  });

  it('moves a corpse onto the map where it was held', () => {
    const c = corpse();
    c.mods.lastHeldBy = 'holder';
    corpseMoveOntoMap(c, character());
    expect(corpsePlayerRefGet('dead')).toBe(c);
    expect(c.mods).toEqual({
      corpseUsername: 'dead',
      lastHeldBy: undefined,
      lastX: 5,
      lastY: 6,
      lastMap: 'Town',
    });
  });

  it('ignores corpses that are not from players', () => {
    const c = makeItem('Corpse', { mods: { lastX: 1 } });
    corpseMarkHeld(c, character());
    corpseMoveOntoMap(c, character());
    expect(c.mods).toEqual({ lastX: 1 });
  });
});

describe('characterRecalculateEverything', () => {
  it('recalculates in order, then checks encumbrance', () => {
    characterRecalculateEverything(
      character({ [ItemSlot.Armor]: makeItem('Plate', { isHeavy: true }) }),
    );
    expect(state.log).toEqual([
      'traits',
      'spells',
      'stats',
      'add:Encumbered::null',
    ]);
  });
});

describe('characterEncumberanceCheck', () => {
  const heavy = () =>
    character({
      [ItemSlot.Armor]: makeItem('Plate', { isHeavy: true }),
      [ItemSlot.Ring1]: undefined,
    });

  it('encumbers players wearing heavy items', () => {
    characterEncumberanceCheck(heavy());
    expect(state.log).toEqual(['add:Encumbered::null']);
  });

  it('skips non-players and classes that cannot be encumbered', () => {
    state.isPlayer = false;
    characterEncumberanceCheck(heavy());
    state.isPlayer = true;
    state.encumberable = false;
    characterEncumberanceCheck(heavy());
    expect(state.log).toEqual([]);
  });

  it('clears encumbrance with lighten armor', () => {
    state.lighten = 1;
    characterEncumberanceCheck(heavy());
    expect(state.log).toEqual(['remove:Encumbered']);
  });

  it('removes encumbrance only when it is there and nothing is heavy', () => {
    const light = character({ [ItemSlot.Armor]: makeItem('Cloth') });
    characterEncumberanceCheck(light);
    expect(state.log).toEqual([]);
    state.effects.Encumbered = { endsAt: -1 };
    characterEncumberanceCheck(light);
    expect(state.log).toEqual(['remove:Encumbered']);
  });
});

describe('equipmentEffectsTryCast', () => {
  it('casts permanent equipment effects with their potency', () => {
    equipmentEffectsTryCast(
      character({
        [ItemSlot.Neck]: makeItem('A', potion('Glow', 3)),
        [ItemSlot.Waist]: makeItem(
          'B',
          potion('Shine', undefined, ItemClass.Sash),
        ),
        [ItemSlot.Ear]: undefined,
        [ItemSlot.Wrists]: makeItem('Bracers'),
      }),
    );
    const extra = (p: number) =>
      JSON.stringify({
        effect: {
          duration: -1,
          extra: { potency: p, persistThroughDeath: true },
        },
      });
    expect(state.log).toEqual([
      `add:Glow::${extra(3)}`,
      `add:Shine::${extra(1)}`,
    ]);
  });

  it('skips items in the wrong slot', () => {
    equipmentEffectsTryCast(
      character({
        [ItemSlot.Armor]: makeItem('Amulet', potion('Glow')),
        [ItemSlot.Neck]: makeItem('Ring', potion('Ring', 1, ItemClass.Ring)),
        [ItemSlot.Ring1]: makeItem('Robe', potion('Robe', 1, ItemClass.Robe)),
        [ItemSlot.RightHand]: makeItem('Hand', {
          equipEffect: { name: 'Shine' },
        }),
      }),
    );
    expect(state.log.map((l) => l.split(':')[1])).toEqual(['Shine']);
  });

  it('casts from rings and robes in their numbered slots and robes as armor', () => {
    equipmentEffectsTryCast(
      character({
        [ItemSlot.Ring1]: makeItem('R1', potion('R1', 1, ItemClass.Ring)),
        [ItemSlot.Ring2]: makeItem('R2', potion('R2', 1, ItemClass.Ring)),
        [ItemSlot.Robe1]: makeItem('C1', potion('C1', 1, ItemClass.Cloak)),
        [ItemSlot.Robe2]: makeItem('C2', potion('C2', 1, ItemClass.Robe)),
        [ItemSlot.Armor]: makeItem('C3', potion('C3', 1, ItemClass.Robe)),
      }),
    );
    expect(state.log.map((l) => l.split(':')[1])).toEqual([
      'R1',
      'R2',
      'C1',
      'C2',
      'C3',
    ]);
  });

  it('skips items without benefits and effects already permanent', () => {
    const me = character({ [ItemSlot.Neck]: makeItem('A', potion('Glow')) });
    state.benefits = false;
    equipmentEffectsTryCast(me);
    state.benefits = true;
    state.effects.Glow = { endsAt: -1 };
    equipmentEffectsTryCast(me);
    expect(state.log).toEqual([]);
    state.effects.Glow = { endsAt: 5 };
    equipmentEffectsTryCast(me);
    expect(state.log).toHaveLength(1);
  });

  it('checks for similar effects when unique', () => {
    const me = character({
      [ItemSlot.Neck]: makeItem('A', potion('Glow')),
      [ItemSlot.Waist]: makeItem(
        'B',
        potion('Shine', undefined, ItemClass.Sash),
      ),
    });
    state.unique = { Glow: true, Shine: 'Light' };
    state.similar = true;
    equipmentEffectsTryCast(me);
    expect(state.log).toEqual(['similar:Glow', 'similar:Light']);
    state.similar = false;
    state.log = [];
    equipmentEffectsTryCast(me);
    expect(state.log.map((l) => l.split(':').slice(0, 2).join(':'))).toEqual([
      'similar:Glow',
      'add:Glow',
      'similar:Light',
      'add:Shine',
    ]);
  });
});

describe('equipmentSlotSet', () => {
  it('equips an item, binds it and recalculates', () => {
    const me = character();
    const sword = makeItem('Sword');
    equipmentSlotSet(me, ItemSlot.RightHand, sword);
    expect(me.items.equipment[ItemSlot.RightHand]).toBe(sword);
    expect(state.log).toEqual(['bind:Sword', 'traits', 'spells', 'stats']);
  });

  it('casts equipment effects when the new item has one', () => {
    const me = character();
    equipmentSlotSet(me, ItemSlot.Neck, makeItem('Amulet', potion('Glow')));
    expect(state.log[0]).toMatch(/^add:Glow:/);
    expect(state.log[1]).toBe('bind:Amulet');
  });

  it('removes the old equip effect when it was the last one', () => {
    const me = character({
      [ItemSlot.Ring1]: makeItem('Ring', potion('Glow')),
    });
    state.equipCounts.Glow = 2;
    equipmentSlotSet(me, ItemSlot.Ring1, undefined);
    expect(state.log).toEqual(['traits', 'spells', 'stats']);
    expect(me.items.equipment[ItemSlot.Ring1]).toBeUndefined();

    me.items.equipment[ItemSlot.Ring1] = makeItem('Ring', potion('Glow'));
    state.equipCounts.Glow = 1;
    state.log = [];
    equipmentSlotSet(me, ItemSlot.Ring1, undefined);
    expect(state.log[0]).toBe('remove:Glow');
  });

  it('drops a held player corpse onto the map', () => {
    const c = corpse();
    const me = character({ [ItemSlot.LeftHand]: c });
    equipmentSlotSet(me, ItemSlot.LeftHand, undefined);
    expect(corpsePlayerRefGet('dead')).toBe(c);
    expect(c.mods.lastMap).toBe('Town');
    expect(state.log).toEqual(['traits', 'spells', 'stats']);
  });

  it('leaves npc corpses and non-corpses with a username alone', () => {
    const npcCorpse = makeItem('Corpse', {
      itemClass: ItemClass.Corpse,
      mods: {},
    });
    const named = makeItem('Statue', { mods: { corpseUsername: 'dead' } });
    const me = character({
      [ItemSlot.LeftHand]: npcCorpse,
      [ItemSlot.RightHand]: named,
    });
    equipmentSlotSet(me, ItemSlot.LeftHand, undefined);
    equipmentSlotSet(me, ItemSlot.RightHand, undefined);
    expect(corpsePlayerRefGet('dead')).toBeUndefined();
    expect(named.mods).toEqual({ corpseUsername: 'dead' });
  });

  it('only casts equipment effects when the new item has one', () => {
    const me = character({
      [ItemSlot.Neck]: makeItem('Amulet', potion('Glow')),
    });
    equipmentSlotSet(me, ItemSlot.RightHand, makeItem('Sword'));
    expect(state.log).toEqual(['bind:Sword', 'traits', 'spells', 'stats']);
  });

  it('picks up corpses without binding or recalculating', () => {
    const me = character();
    const c = corpse();
    equipmentSlotSet(me, ItemSlot.RightHand, c);
    expect(me.items.equipment[ItemSlot.RightHand]).toBe(c);
    expect(corpsePlayerRefGet('dead')).toBe(c);
    expect(c.mods.lastHeldBy).toBe('holder');

    const npcCorpse = makeItem('Corpse', { itemClass: ItemClass.Corpse });
    equipmentSlotSet(me, ItemSlot.LeftHand, npcCorpse);
    expect(me.items.equipment[ItemSlot.LeftHand]).toBe(npcCorpse);
    expect(state.log).toEqual([]);
  });
});

describe('equipmentTakeFromEitherHand', () => {
  it('takes from the left hand first, then the right', () => {
    const me = character({
      [ItemSlot.LeftHand]: makeItem('Gem'),
      [ItemSlot.RightHand]: makeItem('Gem'),
    });
    equipmentTakeFromEitherHand(me, 'Gem');
    expect(me.items.equipment[ItemSlot.LeftHand]).toBeUndefined();
    expect(me.items.equipment[ItemSlot.RightHand]).toBeDefined();
    equipmentTakeFromEitherHand(me, 'Gem');
    expect(me.items.equipment[ItemSlot.RightHand]).toBeUndefined();
    expect(state.log).toEqual([
      'traits',
      'spells',
      'stats',
      'traits',
      'spells',
      'stats',
    ]);
  });

  it('does nothing when neither hand holds the item', () => {
    const me = character({ [ItemSlot.RightHand]: makeItem('Rock') });
    equipmentTakeFromEitherHand(me, 'Gem');
    expect(me.items.equipment[ItemSlot.RightHand]).toBeDefined();
    expect(state.log).toEqual([]);
  });
});

describe('equipmentHandDrop', () => {
  it('drops each hand where the map sends gear and empties it', () => {
    const char = character({
      [ItemSlot.LeftHand]: makeItem('Shield'),
      [ItemSlot.RightHand]: makeItem('Sword'),
    });
    equipmentHandDrop(char, 'left');
    expect(state.log[0]).toBe('ground:105:206:Shield');
    expect(char.items.equipment[ItemSlot.LeftHand]).toBeUndefined();
    expect(char.items.equipment[ItemSlot.RightHand]?.name).toBe('Sword');

    equipmentHandDrop(char, 'right');
    expect(state.log).toContain('ground:105:206:Sword');
    expect(char.items.equipment[ItemSlot.RightHand]).toBeUndefined();
  });

  it('does nothing with an empty hand', () => {
    equipmentHandDrop(character(), 'left');
    expect(state.log).toEqual([]);
  });
});
