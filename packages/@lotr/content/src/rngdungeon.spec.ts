import type { IItemDefinition, ISpoilerLog } from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { sample } from 'lodash';
import { describe, expect, it, vi } from 'vitest';
import {
  rngDungeonRandomItemGet,
  rngDungeonSpoilerLogGet,
  rngDungeonSpoilerLogSet,
} from './rngdungeon';

const makeMapItem = (
  name: string,
  itemClass: string,
  sprite = 1,
): IItemDefinition => ({ name, itemClass, sprite }) as IItemDefinition;

const mapItems = vi.hoisted(() => [] as IItemDefinition[]);

vi.mock('./items', () => ({
  itemGetMatchingName: (mapName: string) =>
    mapItems.filter((x) => x.name.includes(mapName)),
}));

vi.mock('lodash', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  sample: vi.fn((arr: unknown[]) => arr[0]),
}));

mapItems.push(
  makeMapItem('Dungeon Powerful Sword', ItemClass.Sword),
  makeMapItem('Dungeon Legendary Shield', ItemClass.Shield),
  makeMapItem('Dungeon Plain Ring', ItemClass.Ring),
  makeMapItem('Dungeon Powerful Amulet', ItemClass.Amulet),
  makeMapItem('Dungeon Ruby', ItemClass.Gem),
  makeMapItem('Dungeon Hidden Axe', ItemClass.Axe, -1),
  makeMapItem('Elsewhere Axe', ItemClass.Axe),
);

describe('rngDungeonRandomItemGet', () => {
  const candidates = (
    type: 'weapon' | 'armor' | 'jewelry' | 'gem',
    keywords?: string[],
  ) => {
    vi.mocked(sample).mockClear();
    rngDungeonRandomItemGet('Dungeon', type, keywords);
    return (vi.mocked(sample).mock.calls[0]![0] as IItemDefinition[]).map(
      (x) => x.name,
    );
  };

  it('picks weapons and shields on the map with a sprite', () => {
    expect(candidates('weapon')).toEqual([
      'Dungeon Powerful Sword',
      'Dungeon Legendary Shield',
    ]);
  });

  it('picks armor, including shields and amulets', () => {
    expect(candidates('armor')).toEqual([
      'Dungeon Legendary Shield',
      'Dungeon Powerful Amulet',
    ]);
  });

  it('picks jewelry and gems', () => {
    expect(candidates('jewelry')).toEqual([
      'Dungeon Plain Ring',
      'Dungeon Powerful Amulet',
    ]);
    expect(candidates('gem')).toEqual(['Dungeon Ruby']);
  });

  it('keeps only items matching any keyword', () => {
    expect(candidates('armor', ['Powerful'])).toEqual([
      'Dungeon Powerful Amulet',
    ]);
    expect(candidates('weapon', ['Powerful', 'Legendary'])).toEqual([
      'Dungeon Powerful Sword',
      'Dungeon Legendary Shield',
    ]);
  });

  it('returns the sampled item', () => {
    expect(rngDungeonRandomItemGet('Dungeon', 'gem')?.name).toBe(
      'Dungeon Ruby',
    );
  });

  it('finds nothing for an unknown type', () => {
    expect(candidates('other' as 'gem')).toEqual([]);
  });
});

describe('rngDungeonSpoilerLog', () => {
  it('stores logs per map and replaces them', () => {
    const first = [{ message: 'a', isGM: false }] as ISpoilerLog[];
    const second = [{ message: 'b', isGM: true }] as ISpoilerLog[];
    rngDungeonSpoilerLogSet('Dungeon1', first);
    rngDungeonSpoilerLogSet('Dungeon2', second);
    expect(rngDungeonSpoilerLogGet('Dungeon1')).toBe(first);
    rngDungeonSpoilerLogSet('Dungeon1', second);
    expect(rngDungeonSpoilerLogGet('Dungeon1')).toBe(second);
    expect(rngDungeonSpoilerLogGet('Missing')).toBeUndefined();
  });
});
