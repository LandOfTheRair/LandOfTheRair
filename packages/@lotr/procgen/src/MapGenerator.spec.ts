import type {
  IChallenge,
  IItemDefinition,
  IRNGDungeonConfig,
  IRNGDungeonMetaConfig,
} from '@lotr/interfaces';
import { MapLayer } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';
import { RNGDungeonMapGenerator } from './MapGenerator';

vi.mock('./ItemGenerator', () => ({
  RNGDungeonItemGenerator: class {
    getItems = () => [];
    getMapDroptable = () => [];
  },
}));
vi.mock('./NPCGenerator', () => ({
  RNGDungeonNPCGenerator: class {
    getCreatures = () => [[{ npcId: 'Testmap Creature' }]];
  },
}));
vi.mock('./SpawnerGenerator', () => ({
  RNGDungeonSpawnerGenerator: class {
    getSpawners = () => [
      {
        legendary: { npcId: 'Testmap Legend' },
        spawners: [{ tag: 'Testmap Spawner' }],
      },
    ];
  },
}));

const size = 110;
const layerNames = [
  'Terrain',
  'Floors',
  'Fluids',
  'Foliage',
  'Walls',
  'Decor',
  'DenseDecor',
  'OpaqueDecor',
  'Interactables',
  'NPCs',
  'Spawners',
  'RegionDescriptions',
  'BackgroundMusic',
  'Succorport',
  'SpawnerZones',
  'ZLevel',
];

const template = () => ({
  width: size,
  height: size,
  nextobjectid: 1,
  properties: {},
  tilesets: [{ firstgid: 1 }, { firstgid: 961 }, { firstgid: 1329 }],
  layers: layerNames.map((name, i) =>
    i <= MapLayer.Walls
      ? { name, data: Array(size * size).fill(0) }
      : { name, objects: [] },
  ),
});

const config = {
  configs: {
    mapGen: [
      {
        name: 'Digger',
        algo: 'Digger',
        algoArgs: [100, 100, { dugPercentage: 0.35 }],
        doors: true,
      },
    ],
    fluidGen: [
      {
        name: 'Wet',
        algo: 'Cellular',
        algoArgs: [
          size,
          size,
          { born: [5, 6, 7, 8], survive: [4, 5, 6, 7, 8] },
        ],
        randomize: 0.5,
      },
    ],
    roomDecor: [
      {
        name: 'Room',
        decors: [{ quantity: [1, 2], decor: [1700] }],
        allowCustomFloor: false,
        customFloors: [],
      },
    ],
    themes: {
      test: {
        floor: {
          spriteStart: 0,
          allowFluids: true,
          fluids: [{ spriteStart: 384 }],
          decor: [1701, 1702],
          allowTrees: true,
          trees: [[1998, 1999]],
        },
        wall: { spriteStart: 288, allowDoors: true },
      },
    },
  },
} as unknown as IRNGDungeonConfig;

const mapMeta = {
  name: 'Testmap',
  mapProps: {
    map: 'Town',
    x: 1,
    y: 1,
    blockEntryMessage: 'Closed',
    maxLevel: 30,
    maxSkill: 20,
  },
  objProps: {
    entry: { teleportTagRef: 'TestEntry-' },
    exit: { teleportTagMap: 'Town', teleportTag: 'TestExit-' },
    stairs: {
      teleportTagMap: 'Town',
      teleportTag: 'TestStairs',
      teleportTagRef: 'TestInsideStairs',
    },
  },
  npcProps: {
    npcCounts: [1],
    validNPCs: [{ name: '', gid: 3154, props: { tag: 'Identifier' } }],
  },
  resourceProps: { numResources: 2, validOre: [], validTrees: [] },
  droptableProps: { alwaysDrop: [] },
} as unknown as IRNGDungeonMetaConfig;

const generate = (seed: number) =>
  new RNGDungeonMapGenerator(
    mapMeta,
    template(),
    seed,
    config,
    {} as IChallenge,
    { doorStates: [{ tiledId: 387 }, { tiledId: 385 }] },
    [] as IItemDefinition[],
  ).generateBaseMap().mapJSON;

const objectTiles = (map: ReturnType<typeof template>, layer: MapLayer) =>
  (
    map.layers[layer] as { objects: Array<{ x: number; y: number }> }
  ).objects.map((o) => o.x / 64 + size * (o.y / 64 - 1));

describe('RNGDungeonMapGenerator', () => {
  it('gives the same map for the same seed', () => {
    expect(generate(42)).toEqual(generate(42));
    expect(generate(42)).not.toEqual(generate(43));
  });

  it('keeps the template size and layers', () => {
    const map = generate(7);
    expect(map.width).toBe(size);
    expect(map.height).toBe(size);
    expect(map.layers.map((l: { name: string }) => l.name)).toEqual(layerNames);
    expect(map.layers[MapLayer.Walls].data).toHaveLength(size * size);
  });

  it('blocks succorport and sets the map properties', () => {
    const map = generate(7);
    expect(map.layers[MapLayer.Succorport].objects).toHaveLength(1);
    expect(map.properties).toMatchObject({ respawnMap: 'Town', maxLevel: 30 });
  });

  it('places spawners off walls', () => {
    for (const seed of [1, 2, 3]) {
      const map = generate(seed);
      const tiles = objectTiles(map, MapLayer.Spawners);
      expect(tiles.length).toBeGreaterThan(0);
      tiles.forEach((idx) =>
        expect(map.layers[MapLayer.Walls].data[idx]).toBe(0),
      );
    }
  });
});
