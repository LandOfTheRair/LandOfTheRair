import type { IMapState, IPlayer } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./worldmap', () => ({
  WorldMap: class {},
  InstancedWorldMap: class {},
}));

import { worldMapStateSet, worldPlayerMapStateRefresh } from './worldstate';

describe('worldPlayerMapStateRefresh', () => {
  it('fully updates the player on their own map only', () => {
    const updated: IPlayer[] = [];
    worldMapStateSet('m', {
      triggerFullUpdateForPlayer: (p: IPlayer) => updated.push(p),
    } as unknown as IMapState);
    const player = { map: 'm' } as IPlayer;
    worldPlayerMapStateRefresh(player);
    worldPlayerMapStateRefresh({ map: 'missing' } as IPlayer);
    expect(updated).toEqual([player]);
  });
});
