import { describe, expect, it, vi } from 'vitest';

vi.mock('@lotr/content', () => ({
  itemCreate: (name: string) => ({ name, uuid: 'u', mods: {} }),
}));

vi.mock('./worldstate', () => ({
  worldGetMapAndState: () => ({ map: { getRegionNameAt: () => 'Hills' } }),
}));

import { worldItemCreateSuccor } from './items';

describe('worldItemCreateSuccor', () => {
  it('remembers where it was made', () => {
    expect(worldItemCreateSuccor('Town', 4, 5, 2)).toEqual({
      name: 'Succor Blob',
      uuid: 'u',
      mods: {
        destroyOnDrop: true,
        ounces: 2,
        succorInfo: { map: 'Town', x: 4, y: 5 },
        desc: 'a blob of spatial memories from Town (Hills)',
      },
    });
    expect(worldItemCreateSuccor('Town', 4, 5).mods.ounces).toBe(1);
  });
});
