import type { ICharacter, IMapState } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./worldmap', () => {
  class FakeMap {
    constructor(_: string, json: object) {
      Object.assign(this, json);
    }
  }
  return {
    WorldMap: FakeMap,
    InstancedWorldMap: FakeMap,
    worldMapIsDungeon: (map: string) => map.startsWith('dungeon'),
  };
});

import {
  worldItemDropLocationGet,
  worldMapAdd,
  worldMapInstanceAdd,
  worldMapStateSet,
} from './worldstate';

const states: Record<string, IMapState> = {};
const mapState = (name: string) => {
  states[name] = { name } as unknown as IMapState;
  worldMapStateSet(name, states[name]);
};

[
  'town',
  'graveyard',
  'dungeon-a',
  'dungeon-b',
  'dungeon-c',
  'volatile',
].forEach(mapState);

worldMapAdd('town', { properties: {}, respawnPoint: { x: 1, y: 1 } });
worldMapAdd('graveyard', { properties: {}, respawnPoint: { x: 7, y: 8 } });
worldMapAdd('volatile', {
  properties: { gearDropMap: 'graveyard' },
  respawnPoint: { x: 3, y: 4 },
});
worldMapAdd('volatile-fixed', {
  properties: { gearDropMap: 'graveyard', gearDropX: 11, gearDropY: 12 },
  respawnPoint: { x: 3, y: 4 },
});
worldMapAdd('volatile-lost', {
  properties: { gearDropMap: 'nowhere' },
  respawnPoint: { x: 3, y: 4 },
});
worldMapInstanceAdd('dungeon-a', {
  properties: { gearDropMap: 'town', gearDropX: 20, gearDropY: 21 },
  respawnPoint: { x: 2, y: 2 },
});
worldMapInstanceAdd('dungeon-b', {
  properties: { gearDropMap: 'dungeon-c' },
  respawnPoint: { x: 2, y: 2 },
});
worldMapInstanceAdd('dungeon-c', {
  properties: {},
  respawnPoint: { x: 30, y: 31 },
});
worldMapInstanceAdd('dungeon-e', {
  properties: { gearDropMap: 'dungeon-unloaded' },
  respawnPoint: { x: 2, y: 2 },
});
worldMapInstanceAdd('dungeon-unloaded', {
  properties: {},
  respawnPoint: { x: 30, y: 31 },
});
worldMapInstanceAdd('dungeon-f', {
  properties: { gearDropMap: 'nowhere' },
  respawnPoint: { x: 2, y: 2 },
});
worldMapInstanceAdd('dungeon-g', {
  properties: { gearDropMap: 'nowhere', gearDropX: 40, gearDropY: 41 },
  respawnPoint: { x: 2, y: 2 },
});
worldMapInstanceAdd('arena', {
  properties: { gearDropMap: 'nowhere', gearDropX: 40, gearDropY: 41 },
  respawnPoint: { x: 2, y: 2 },
});
worldMapInstanceAdd('dungeon-d', {
  properties: { gearDropMap: 'town' },
  respawnPoint: { x: 2, y: 2 },
});

const drop = (map: string) =>
  worldItemDropLocationGet({ map } as ICharacter, 5, 6);

describe('worldItemDropLocationGet', () => {
  it('drops in place on a normal map', () => {
    expect(drop('town')).toEqual({ state: states['town'], x: 5, y: 6 });
  });

  it('sends dungeon gear to the gear drop spot', () => {
    expect(drop('dungeon-a')).toEqual({ state: states['town'], x: 20, y: 21 });
  });

  it('uses the dungeon respawn when the gear drop map is loaded', () => {
    expect(drop('dungeon-b')).toEqual({
      state: states['dungeon-c'],
      x: 2,
      y: 2,
    });
    expect(drop('dungeon-d')).toEqual({ state: states['town'], x: 2, y: 2 });
  });

  it('falls back to the target instance respawn, then 10, when it is not', () => {
    expect(drop('dungeon-e')).toEqual({ state: undefined, x: 30, y: 31 });
    expect(drop('dungeon-f')).toEqual({ state: undefined, x: 10, y: 10 });
    expect(drop('dungeon-g')).toEqual({ state: undefined, x: 40, y: 41 });
  });

  it('keeps dungeon gear in place without a gear drop map', () => {
    expect(drop('dungeon-c')).toEqual({
      state: states['dungeon-c'],
      x: 5,
      y: 6,
    });
  });

  it('sends volatile map gear to its gear drop map', () => {
    expect(drop('volatile')).toEqual({
      state: states['graveyard'],
      x: 3,
      y: 4,
    });
    expect(drop('volatile-fixed')).toEqual({
      state: states['graveyard'],
      x: 11,
      y: 12,
    });
  });

  it('keeps the position when the gear drop map is not loaded', () => {
    expect(drop('volatile-lost')).toEqual({ state: undefined, x: 5, y: 6 });
    expect(drop('arena')).toEqual({ state: undefined, x: 5, y: 6 });
  });
});
