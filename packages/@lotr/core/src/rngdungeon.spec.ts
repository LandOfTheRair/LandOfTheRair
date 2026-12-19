import type { IRNGDungeonMetaConfig, IServerGame } from '@lotr/interfaces';
import type { LoggerTimer } from 'logger-timer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as RNGDungeonModule from './rngdungeon';

const t = vi.hoisted(() => ({
  log: [] as string[],
  errors: [] as string[],
  generated: [] as Array<{ name: string; seed: number; bases: string[] }>,
  maps: {} as Record<string, any>,
  scrolls: [] as any[],
  resetDay: 1,
  groundFails: false,
  writeFails: false,
  generateFails: false,
}));

const dungeon = (name: string) =>
  ({
    name,
    itemProps: {
      maxTraitLevel: 3,
      minTraitScrollLevel: 10,
      maxTraitScrollLevel: 20,
    },
  }) as IRNGDungeonMetaConfig;

vi.mock('fs', () => ({ mkdirSync: vi.fn() }));
vi.mock('fs/promises', () => ({
  writeFile: async (file: string, data: string) => {
    t.log.push(`write:${file}:${data}`);
    if (t.writeFails) throw new Error('disk full');
  },
}));
vi.mock('./teleport', () => ({
  teleport: (_: unknown, p: any, to: any) =>
    t.log.push(`kick:${p.name}:${to.map},${to.x},${to.y}`),
  teleportToRespawnPoint: (_: unknown, p: any) =>
    t.log.push(`respawn:${p.name}`),
}));
vi.mock('./worldmaps', () => ({
  worldMapCreateOrReplace: (_: unknown, name: string, json: unknown) =>
    t.log.push(`replace:${name}:${JSON.stringify(json)}`),
}));
vi.mock('@lotr/content', () => ({
  coreChallenge: () => ({}),
  coreSpriteInfo: () => ({}),
  coreRNGDungeonConfig: () => ({
    dungeonConfigs: [dungeon('Ab'), dungeon('Cd')],
  }),
  dailyResetTime: () => ({
    valueOf: () => t.resetDay * 1000,
    toFormat: () => `day-${t.resetDay}`,
  }),
  itemGetMatchingName: (name: string) =>
    name === 'Rune Scroll -' ? t.scrolls : [{ name: `${name} Sword` }],
  droptableCustomMapAdd: (name: string) => t.log.push(`drops:${name}`),
  rngDungeonSpoilerLogSet: (name: string) => t.log.push(`spoilers:${name}`),
  itemCustomClearMap: (name: string) => t.log.push(`clearItems:${name}`),
  itemCustomAdd: (name: string, item: any) =>
    t.log.push(`item:${name}:${item.name}`),
  npcCustomClearMap: (name: string) => t.log.push(`clearNPCs:${name}`),
  npcCustomAdd: (name: string, npc: any) =>
    t.log.push(`npc:${name}:${npc.npcId}`),
  spawnerCustomClearMap: (name: string) => t.log.push(`clearSpawners:${name}`),
  spawnerCustomAdd: (name: string, tag: string) =>
    t.log.push(`spawner:${name}:${tag}`),
}));
vi.mock('@lotr/ground', () => ({
  groundRemove: async () => {
    if (t.groundFails) throw new Error('ground down');
  },
}));
vi.mock('@lotr/logger', () => ({
  consoleLog: vi.fn(),
  consoleError: (_: string, e: Error) => t.errors.push(e.message),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (p: any) => t.log.push(`message:${p.name}`),
}));
vi.mock('@lotr/procgen', () => ({
  RNGDungeonMapGenerator: class {
    finalSpoilerLog = [];
    constructor(map: any, _: unknown, seed: number, ...rest: any[]) {
      t.log.push(`generate:${map.name}`);
      if (t.generateFails) throw new Error('bad map');
      t.generated.push({
        name: map.name,
        seed,
        bases: rest[3].map((i: any) => i.name),
      });
    }
    generateBaseMap = () => ({
      mapJSON: { width: 1 },
      creatures: [[{ npcId: 'a' }], [{ npcId: 'b' }]],
      spawners: [[{ tag: 'c' }], [{ tag: 'd' }]],
      items: [{ name: 'e' }],
      mapDroptable: [],
    });
  },
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (name: string) => t.maps[name] ?? {},
  worldPlayersInMap: (name: string) => [{ name: `${name}-player` }],
}));

const makeMap = (properties: Record<string, unknown>) => ({
  map: { properties },
  state: { removeAllNPCs: () => t.log.push('removeNPCs') },
});

const game = {} as IServerGame;
const timer = {
  startTimer: vi.fn(),
  stopTimer: vi.fn(),
} as unknown as LoggerTimer;

const settle = () => new Promise((resolve) => setTimeout(resolve));
const replaced = () => t.log.filter((x) => x.startsWith('replace:'));

let dungeons: typeof RNGDungeonModule;

beforeEach(async () => {
  Object.assign(t, {
    log: [],
    errors: [],
    generated: [],
    scrolls: [],
    resetDay: 1,
    groundFails: false,
    writeFails: false,
    generateFails: false,
    maps: {
      RNGTemplate100: { map: { tiledJSON: {} } },
      Ab: makeMap({ respawnKick: true, kickMap: 'Rylt', kickX: 5, kickY: 6 }),
      Cd: makeMap({}),
    },
  });

  vi.resetModules();
  dungeons = await import('./rngdungeon');
});

describe('rngDungeonsGenerate', () => {
  it('locks every map and kicks its players before generating', () => {
    dungeons.rngDungeonsGenerate(game);

    expect(t.log.slice(0, 7)).toEqual([
      'kick:Ab-player:Rylt,5,6',
      'message:Ab-player',
      'respawn:Cd-player',
      'message:Cd-player',
      'kick:Ab-player:Rylt,5,6',
      'message:Ab-player',
      'generate:Ab',
    ]);
    expect(t.maps.Ab.map.properties.blockEntry).toBe(true);
    expect(t.maps.Cd.map.properties.blockEntry).toBe(true);
  });
});

describe('rngDungeonTick', () => {
  it('resets once per reset day', () => {
    dungeons.rngDungeonTick(game, timer);
    dungeons.rngDungeonTick(game, timer);
    expect(t.generated.map((x) => x.name)).toEqual(['Ab', 'Cd']);

    t.resetDay = 2;
    dungeons.rngDungeonTick(game, timer);
    dungeons.rngDungeonTick(game, timer);
    expect(t.generated).toHaveLength(4);
  });

  it('does not retry on the next tick when generation throws', () => {
    t.generateFails = true;
    expect(() => dungeons.rngDungeonTick(game, timer)).toThrow('bad map');

    t.log = [];
    dungeons.rngDungeonTick(game, timer);
    expect(t.log).toEqual([]);
  });
});

describe('rngDungeonGenerate', () => {
  it('replaces the content and then the map', async () => {
    dungeons.rngDungeonGenerate(game, dungeon('Ab'), 1);
    await settle();

    expect(t.log.slice(2)).toEqual([
      'generate:Ab',
      'write:content/maps/generated/Ab.json:{"width":1}\n',
      'spoilers:Ab',
      'drops:Ab',
      'clearItems:Ab',
      'item:Ab:e',
      'clearNPCs:Ab',
      'npc:Ab:a',
      'npc:Ab:b',
      'clearSpawners:Ab',
      'spawner:Ab:c',
      'spawner:Ab:d',
      'removeNPCs',
      'replace:Ab:{"width":1}',
    ]);
  });

  it('builds the default seed from the map name and reset time', () => {
    dungeons.rngDungeonGenerate(game, dungeon('Ab'));
    expect(t.generated[0]!.seed).toBe(65 + 98 + 1000);
  });

  it.each([0, 42])('uses the given seed %s', (seed) => {
    dungeons.rngDungeonGenerate(game, dungeon('Ab'), seed);
    expect(t.generated[0]!.seed).toBe(seed);
  });

  it('only offers rune scrolls that fit the dungeon', () => {
    const scroll = (name: string, level: number, trait = 1, binds = false) => ({
      name,
      binds,
      trait: { level: trait },
      requirements: { level },
    });
    t.scrolls = [
      scroll('lowest', 10, 3),
      scroll('highest', 20),
      scroll('too low', 9),
      scroll('too high', 21),
      scroll('trait too high', 15, 4),
      scroll('holiday', 15, 1, true),
    ];

    dungeons.rngDungeonGenerate(game, dungeon('Ab'), 1);
    expect(t.generated[0]!.bases).toEqual(['Ab Sword', 'lowest', 'highest']);
  });

  it.each([
    ['the ground wipe fails', 'groundFails', 'ground down'],
    ["the debug file can't be written", 'writeFails', 'disk full'],
  ] as const)('still replaces the map when %s', async (_, flag, message) => {
    t[flag] = true;
    dungeons.rngDungeonGenerate(game, dungeon('Ab'), 1);
    await settle();

    expect(t.errors).toEqual([message]);
    expect(replaced()).toEqual(['replace:Ab:{"width":1}']);
  });

  it('leaves the map locked when the template is missing', async () => {
    delete t.maps.RNGTemplate100;
    dungeons.rngDungeonGenerate(game, dungeon('Ab'), 1);
    await settle();

    expect(t.errors).toEqual(['Could not find default dungeon template.']);
    expect(t.log).toEqual(['kick:Ab-player:Rylt,5,6', 'message:Ab-player']);
    expect(t.maps.Ab.map.properties.blockEntry).toBe(true);
  });
});
