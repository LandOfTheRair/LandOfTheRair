import { MapLayer } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';
import { WorldMap, worldMapIsDungeon } from './worldmap';

vi.mock('@lotr/content', () => ({
  coreSettings: () => ({ character: { maxSkill: 10 } }),
  droptableMapGet: () => [],
  droptableRegionGet: () => [],
}));

describe('worldMapIsDungeon', () => {
  it('matches maps with -Dungeon in the name', () => {
    expect(worldMapIsDungeon('Rylt-Dungeon')).toBe(true);
    expect(worldMapIsDungeon('Rylt-Dungeon2')).toBe(true);
    expect(worldMapIsDungeon('Rylt')).toBe(false);
    expect(worldMapIsDungeon('Dungeon')).toBe(false);
  });
});

describe('mapDataJSON', () => {
  const makeMap = () => {
    const layers = Array.from({ length: 16 }, () => ({
      data: new Array(16).fill(0),
      objects: [] as object[],
    }));
    layers[MapLayer.Interactables]!.objects = [
      { id: 1, type: 'Door', x: 64, y: 128 },
      { id: 2, name: 'Chest 1', type: 'TreasureChest', x: 128, y: 128 },
    ];

    return new WorldMap('Test', {
      width: 4,
      height: 4,
      properties: { maxLevel: 5 },
      tilesets: [{ name: 'Walls', terrains: [] }],
      layers,
    });
  };

  it('is the map data as text', () => {
    const map = makeMap();
    expect(map.mapDataJSON).toBe(JSON.stringify(map.mapData));
  });

  it('follows doors and chests as they change', () => {
    const map = makeMap();
    map.findDoorById(1).density = false;
    map.findInteractableByName('Chest 1').searchItems = [{ name: 'Gold' }];

    expect(map.mapDataJSON).toContain('"density":false');
    expect(map.mapDataJSON).toContain('"searchItems":[{"name":"Gold"}]');
    expect(map.mapDataJSON).toBe(JSON.stringify(map.mapData));
  });
});
