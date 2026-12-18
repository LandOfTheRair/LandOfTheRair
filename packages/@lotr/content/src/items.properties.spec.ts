import type { ISimpleItem } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';
import { itemPropertyGet } from './items.properties';

vi.mock('./items', () => ({
  itemGet: () => ({ useEffect: { name: 'Ether', potency: 10 } }),
}));

const bottle = (mods: ISimpleItem['mods']) =>
  ({ name: 'Ether Bottle', uuid: 'b', mods }) as ISimpleItem;

describe('itemPropertyGet', () => {
  it('falls back to the item definition for a missing mod', () => {
    expect(itemPropertyGet(bottle({}), 'useEffect')).toEqual({
      name: 'Ether',
      potency: 10,
    });
  });

  it('keeps a null mod so an emptied bottle loses its effect', () => {
    expect(itemPropertyGet(bottle({ useEffect: null }), 'useEffect')).toBe(
      null,
    );
  });
});
