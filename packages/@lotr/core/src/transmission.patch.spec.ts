import { describe, expect, it } from 'vitest';
import { playerPatchModify } from './transmission.patch';

describe('playerPatchModify', () => {
  it('strips a copy of a corpse column add and leaves the original alone', () => {
    const mods = {
      tansFor: 'x',
      corpseLevel: 1,
      playersHeardDeath: ['p'],
      searchItems: [{ name: 'a' }, { name: 'b' }],
    };
    const value = { 6: { Corpse: [{ item: { name: 'corpse', mods } }] } };
    const original = JSON.parse(JSON.stringify(value));

    const patch = playerPatchModify({ op: 'add', path: '/ground/5', value });

    expect(patch.op === 'add' ? patch.value : undefined).toEqual({
      6: { Corpse: [{ item: { name: 'corpse', mods: { searchItems: [1] } } }] },
    });
    expect(value).toEqual(original);
  });

  it('returns other patches as they are', () => {
    const patch = { op: 'add' as const, path: '/ground/5', value: { 6: {} } };

    expect(playerPatchModify(patch)).toBe(patch);
  });
});
