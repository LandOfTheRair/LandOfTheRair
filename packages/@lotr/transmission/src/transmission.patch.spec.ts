import { compare } from 'fast-json-patch';
import { describe, expect, it } from 'vitest';
import { playerPatchModify, playerPatchShouldSend } from './transmission.patch';

const corpse = () => ({
  item: {
    name: 'corpse',
    mods: {
      tansFor: 'x',
      corpseLevel: 1,
      playersHeardDeath: ['p'],
      searchItems: [{ name: 'a' }, { name: 'b' }],
    },
  },
});

const stripped = { item: { name: 'corpse', mods: { searchItems: [1] } } };

const valueOf = (path: string, value: unknown) => {
  const patch = playerPatchModify({ op: 'add', path, value });
  return patch.op === 'add' ? patch.value : undefined;
};

describe('playerPatchModify', () => {
  it.each([
    [
      'the whole ground',
      '/ground',
      { 5: { 6: { Corpse: [corpse()] } } },
      { 5: { 6: { Corpse: [stripped] } } },
    ],
    [
      'a column',
      '/ground/5',
      { 6: { Corpse: [corpse()] } },
      { 6: { Corpse: [stripped] } },
    ],
    ['a tile', '/ground/5/6', { Corpse: [corpse()] }, { Corpse: [stripped] }],
    ['a corpse list', '/ground/5/6/Corpse', [corpse()], [stripped]],
    ['a corpse', '/ground/5/6/Corpse/0', corpse(), stripped],
  ])(
    'strips a copy of %s and leaves the original alone',
    (_, path, value, expected) => {
      const original = JSON.parse(JSON.stringify(value));

      expect(valueOf(path, value)).toEqual(expected);
      expect(value).toEqual(original);
    },
  );

  it('keeps items that are not corpses', () => {
    const value = {
      Corpse: [corpse()],
      Weapon: [{ item: { name: 'w', mods: { tansFor: 'x' } } }],
    };

    expect(valueOf('/ground/5/6', value)).toEqual({
      Corpse: [stripped],
      Weapon: value.Weapon,
    });
  });

  it.each([
    [
      'a tile with no corpse',
      { op: 'add' as const, path: '/ground/5/6', value: { Weapon: [] } },
    ],
    [
      'an item of another class',
      { op: 'add' as const, path: '/ground/5/6/Weapon/0', value: corpse() },
    ],
    [
      'a field below a corpse',
      { op: 'add' as const, path: '/ground/5/6/Corpse/0/count', value: 1 },
    ],
    ['a removal', { op: 'remove' as const, path: '/ground/5' }],
  ])('returns %s as it is', (_, patch) => {
    expect(playerPatchModify(patch)).toBe(patch);
  });

  it.each([
    [
      'a search item',
      '/ground/5/6/Corpse/0/item/mods/searchItems/1',
      { name: 'g' },
      1,
    ],
    [
      'a full search item list',
      '/ground/5/6/Corpse/0/item/mods/searchItems',
      [{ name: 'g' }],
      [1],
    ],
    [
      'an empty search item list',
      '/ground/5/6/Corpse/0/item/mods/searchItems',
      [],
      [],
    ],
  ])('hides %s that a shifted corpse sends', (_, path, value, expected) => {
    expect(valueOf(path, value)).toEqual(expected);
  });
});

describe('playerPatchShouldSend', () => {
  it.each(['add', 'remove'] as const)(
    'drops %s ops inside a corpse search item',
    (op) => {
      const path = '/ground/5/6/Corpse/0/item/mods/searchItems/1/mods/x';

      expect(playerPatchShouldSend({ op, path, value: 1 } as never)).toBe(
        false,
      );
    },
  );

  it('keeps removing a search item', () => {
    const path = '/ground/5/6/Corpse/0/item/mods/searchItems/1';

    expect(playerPatchShouldSend({ op: 'remove', path })).toBe(true);
  });
});

describe('corpse shifting down a tile', () => {
  it('sends none of its loot', () => {
    const searched = {
      uuid: 'a',
      item: { name: 'corpse', mods: { searchItems: [] } },
    };
    const loot = {
      uuid: 'b',
      item: {
        name: 'corpse',
        mods: { searchItems: [{ name: 'g', mods: { x: 1 } }, { name: 'h' }] },
      },
    };
    const before = { ground: { 5: { 6: { Corpse: [searched, loot] } } } };
    const after = { ground: { 5: { 6: { Corpse: [loot] } } } };

    const sent = compare(before, after)
      .filter((p) => playerPatchShouldSend(p))
      .map((p) => playerPatchModify(p));

    expect(JSON.stringify(sent)).not.toMatch(/"name":"[gh]"/);
  });
});
