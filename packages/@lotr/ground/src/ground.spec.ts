import type { IGroundItem, ISimpleItem } from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import type { LoggerTimer } from 'logger-timer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as GroundModule from './ground';

interface TestSpawner {
  name: string;
  currentTick?: number;
  areAnyNPCsAlive?: boolean;
  areCreaturesDangerous?: boolean;
  increaseTick?: (ticks: number) => void;
}

interface TestGround {
  _id?: unknown;
  map: string;
  partyName?: string;
  savedAt?: number;
  treasureChests?: Record<string, boolean>;
  ground?: Record<string, unknown>;
  spawners?: TestSpawner[];
}

const state = vi.hoisted(() => ({
  log: [] as string[],
  saves: [] as TestGround[][],
  savedKeys: [] as string[][],
  stored: [] as TestGround[],
  settings: {} as Record<string, number | undefined>,
  maps: {} as Record<string, Record<string, unknown>>,
  nextId: 0,
}));

vi.mock('@lotr/content', () => ({
  itemPropertiesGet: (item: { itemClass?: string; sprite?: number }) => ({
    itemClass: item.itemClass,
    sprite: item.sprite,
  }),
  settingGameGet: () => state.settings,
}));
vi.mock('@lotr/db', () => {
  class ObjectId {
    id = `id${state.nextId++}`;
  }
  class Ground {}
  return {
    Ground,
    ObjectId,
    dbFindMany: async () => state.stored,
    dbGroundRemove: async (map: string) => state.log.push(`dbRemove:${map}`),
    dbGroundsRemoveByParty: async (party: string) =>
      state.log.push(`dbRemoveParty:${party}`),
    dbGroundsSave: async (grounds: TestGround[]) => {
      state.saves.push(JSON.parse(JSON.stringify(grounds)));
      state.savedKeys.push(...grounds.map((ground) => Object.keys(ground)));
    },
  };
});
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({ state: state.maps[map] }),
  worldMapIsDungeon: (map: string) => map.startsWith('dungeon'),
}));
vi.mock('./corpse', () => ({
  corpseAdd: (map: string, item: ISimpleItem, x: number, y: number) =>
    state.log.push(`corpseAdd:${map}:${item.uuid}:${x}:${y}`),
  corpseRemove: (item: ISimpleItem) =>
    state.log.push(`corpseRemove:${item.uuid}`),
  corpsesMapRemove: (map: string) => state.log.push(`corpsesMapRemove:${map}`),
}));

let g: typeof GroundModule;

const HOUR = 3600 * 1000;
const NOW = 10 * 24 * HOUR;

const timer = {
  startTimer: (id: string) => state.log.push(`start:${id}`),
  stopTimer: (id: string) => state.log.push(`stop:${id}`),
} as unknown as LoggerTimer;

const makeItem = (
  uuid: string,
  opts: {
    name?: string;
    itemClass?: ItemClass;
    sprite?: number;
    mods?: Record<string, unknown>;
  } = {},
) =>
  ({
    uuid,
    name: opts.name ?? uuid,
    itemClass: opts.itemClass ?? ItemClass.Rock,
    sprite: opts.sprite ?? 1,
    mods: opts.mods ?? {},
  }) as unknown as ISimpleItem;

const tile = (map: string, x: number, y: number) =>
  g.groundEntireGet(map, x, y) as Record<string, IGroundItem[]>;

const mapState = (map: string, extra: Record<string, unknown> = {}) => {
  state.maps[map] = {
    allPlayers: [`${map}-players`],
    allSpawners: [],
    getSerializableSpawners: () => [],
    triggerGroundUpdateAt: (where: unknown) =>
      state.log.push(`update:${map}:${JSON.stringify(where)}`),
    ...extra,
  };
};

const lastSave = () => state.saves.at(-1) ?? [];

beforeEach(async () => {
  vi.resetModules();
  vi.spyOn(Date, 'now').mockReturnValue(NOW);
  state.log = [];
  state.saves = [];
  state.savedKeys = [];
  state.stored = [];
  state.settings = {};
  state.maps = {};
  state.nextId = 0;
  g = await import('./ground');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('groundItemAdd', () => {
  it('ignores missing items and bad sprites', () => {
    g.groundItemAdd('town', 1, 1, undefined as unknown as ISimpleItem);
    g.groundItemAdd('town', 1, 1, makeItem('a', { sprite: -1 }));
    expect(g.groundItemsAllGet('town')).toEqual([]);
  });

  it('stores a copy of the item in its class with a 3 hour expiry', () => {
    const rock = makeItem('a');
    g.groundItemAdd('town', 1, 2, rock);
    const [stack] = tile('town', 1, 2)[ItemClass.Rock];
    expect(stack).toEqual({ item: rock, count: 1, expiresAt: NOW + 10800_000 });
    expect(stack.item).not.toBe(rock);
  });

  it('defaults a missing item class to box', () => {
    g.groundItemAdd('town', 1, 2, {
      ...makeItem('a'),
      itemClass: undefined,
    } as unknown as ISimpleItem);
    expect(Object.keys(tile('town', 1, 2))).toEqual([ItemClass.Box]);
  });

  it('gives owned or force saved items a 24 hour expiry', () => {
    g.groundItemAdd('town', 1, 1, makeItem('a', { mods: { owner: 'bob' } }));
    g.groundItemAdd('town', 2, 2, makeItem('b'), true);
    expect(tile('town', 1, 1)[ItemClass.Rock][0].expiresAt).toBe(
      NOW + 86400_000,
    );
    expect(tile('town', 2, 2)[ItemClass.Rock][0].expiresAt).toBe(
      NOW + 86400_000,
    );
  });

  it('stacks identical items and keeps the later expiry', () => {
    g.groundItemAdd('town', 1, 1, makeItem('a', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('b', { name: 'rock' }), true);
    vi.spyOn(Date, 'now').mockReturnValue(NOW + 1);
    g.groundItemAdd('town', 1, 1, makeItem('c', { name: 'rock' }));
    const stacks = tile('town', 1, 1)[ItemClass.Rock];
    expect(stacks.length).toBe(1);
    expect(stacks[0].count).toBe(3);
    expect(stacks[0].item.uuid).toBe('a');
    expect(stacks[0].expiresAt).toBe(NOW + 86400_000);
  });

  it('keeps items with different names or mods apart', () => {
    g.groundItemAdd('town', 1, 1, makeItem('a', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('b', { name: 'stone' }));
    g.groundItemAdd(
      'town',
      1,
      1,
      makeItem('c', { name: 'rock', mods: { x: 1 } }),
    );
    expect(tile('town', 1, 1)[ItemClass.Rock].length).toBe(3);
  });

  it('adds coin values together whatever their mods', () => {
    const coin = (uuid: string, mods: Record<string, unknown>) =>
      makeItem(uuid, { name: 'gold', itemClass: ItemClass.Coin, mods });
    g.groundItemAdd('town', 1, 1, coin('a', { value: 5 }));
    g.groundItemAdd('town', 1, 1, coin('b', { value: 7, extra: true }));
    g.groundItemAdd('town', 1, 1, coin('c', {}));
    g.groundItemAdd('town', 2, 2, coin('d', {}));
    g.groundItemAdd('town', 2, 2, coin('e', { value: 3 }));
    const [pile] = tile('town', 1, 1)[ItemClass.Coin];
    expect(pile.count).toBe(1);
    expect(pile.item.mods.value).toBe(12);
    expect(tile('town', 2, 2)[ItemClass.Coin][0].item.mods.value).toBe(3);
  });

  it('hands corpses to the corpse tracker but never saves them', async () => {
    mapState('town');
    g.groundMapInit('town');
    g.groundItemAdd(
      'town',
      3,
      4,
      makeItem('c', { itemClass: ItemClass.Corpse, mods: { owner: 'bob' } }),
    );
    expect(state.log).toEqual(['corpseAdd:town:c:3:4']);
    await g.groundSingleSave('town');
    expect(lastSave()[0].ground).toEqual({});
  });

  it('saves only owned or forced items, once per stack', async () => {
    mapState('town');
    g.groundMapInit('town');
    g.groundItemAdd('town', 1, 1, makeItem('a'));
    g.groundItemAdd('town', 2, 2, makeItem('b', { mods: { owner: 'bob' } }));
    g.groundItemAdd('town', 2, 2, makeItem('b2', { mods: { owner: 'bob' } }));
    g.groundItemAdd('town', 3, 3, makeItem('c'), true);
    await g.groundSingleSave('town');
    const saved = lastSave()[0].ground as Record<
      string,
      Record<string, Record<string, IGroundItem[]>>
    >;
    expect(Object.keys(saved)).toEqual(['2', '3']);
    expect(saved['2']['2'][ItemClass.Rock].length).toBe(2);
    expect(saved['3']['3'][ItemClass.Rock][0].item.uuid).toBe('c');
  });

  it('saves an unsaved stack once a saved item merges into it', async () => {
    mapState('town');
    g.groundMapInit('town');
    g.groundItemAdd('town', 1, 1, makeItem('a', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('b', { name: 'rock' }), true);
    g.groundItemAdd('town', 1, 1, makeItem('c', { name: 'rock' }), true);
    await g.groundSingleSave('town');
    const saved = lastSave()[0].ground as Record<
      string,
      Record<string, Record<string, IGroundItem[]>>
    >;
    expect(saved['1']['1'][ItemClass.Rock]).toEqual([
      {
        item: makeItem('a', { name: 'rock' }),
        count: 3,
        expiresAt: NOW + 86400_000,
      },
    ]);
  });
});

describe('ground reads', () => {
  beforeEach(() => {
    g.groundItemAdd('town', 1, 1, makeItem('a'));
    g.groundItemAdd('town', 1, 1, makeItem('b', { itemClass: ItemClass.Coin }));
    g.groundItemAdd(
      'town',
      1,
      1,
      makeItem('t', { itemClass: ItemClass.TrapSet }),
    );
    g.groundItemAdd('town', 5, 6, makeItem('c'));
    g.groundItemAdd('town', 9, 9, makeItem('far'));
  });

  it('gets a whole tile, or nothing', () => {
    expect(Object.keys(tile('town', 1, 1))).toEqual([
      ItemClass.Rock,
      ItemClass.Coin,
      ItemClass.TrapSet,
    ]);
    expect(g.groundEntireGet('town', 0, 0)).toEqual({});
    expect(g.groundEntireGet('nowhere', 1, 1)).toEqual({});
  });

  it('gets items of a class, hiding traps unless asked', () => {
    const uuids = (stacks: IGroundItem[]) => stacks.map((s) => s.item.uuid);
    expect(uuids(g.groundItemsGet('town', 1, 1, ItemClass.Rock))).toEqual([
      'a',
    ]);
    expect(g.groundItemsGet('town', 1, 1, ItemClass.TrapSet)).toEqual([]);
    expect(
      uuids(g.groundItemsGet('town', 1, 1, ItemClass.TrapSet, '', true)),
    ).toEqual(['t']);
    expect(uuids(g.groundItemsGet('town', 1, 1, '' as ItemClass))).toEqual([
      'a',
      'b',
    ]);
    expect(
      uuids(g.groundItemsGet('town', 1, 1, '' as ItemClass, '', true)),
    ).toEqual(['a', 'b', 't']);
    expect(g.groundItemsGet('town', 1, 1, ItemClass.Box)).toEqual([]);
    expect(g.groundItemsGet('town', 1, 1, 'constructor' as ItemClass)).toEqual(
      [],
    );
    expect(g.groundItemsGet('nowhere', 1, 1, ItemClass.Rock)).toEqual([]);
  });

  it('narrows to one stack by uuid', () => {
    expect(
      g.groundItemsGet('town', 1, 1, '' as ItemClass, 'b')[0].item.uuid,
    ).toBe('b');
    expect(g.groundItemsGet('town', 1, 1, ItemClass.Rock, 'b')).toEqual([]);
  });

  it('gets traps', () => {
    expect(g.groundTrapsGet('town', 1, 1)[0].item.uuid).toBe('t');
    expect(g.groundTrapsGet('town', 1, 1, 'nope')).toEqual([]);
  });

  it('gets every item at a spot or on a map', () => {
    expect(
      g.groundItemsAtPositionGet('town', 1, 1).map((s) => s.item.uuid),
    ).toEqual(['a', 'b', 't']);
    expect(g.groundItemsAtPositionGet('town', 2, 2)).toEqual([]);
    expect(g.groundItemsAtPositionGet('nowhere', 1, 1)).toEqual([]);
    expect(g.groundItemsAllGet('town').map((s) => s.item.uuid)).toEqual([
      'a',
      'b',
      't',
      'c',
      'far',
    ]);
    expect(g.groundItemsAllGet('nowhere')).toEqual([]);
  });

  it('gets the non-empty tiles within a radius', () => {
    expect(Object.keys(g.groundAroundGet('town', 5, 5))).toEqual([
      '1',
      '5',
      '9',
    ]);
    expect(Object.keys(g.groundAroundGet('town', 5, 5, 3))).toEqual(['5']);
    expect(Object.keys(g.groundAroundGet('town', 5, 5, 4)['5'])).toEqual(['6']);
    expect(g.groundAroundGet('town', 5, 5, 0)).toEqual({});
  });
});

describe('groundItemRemove', () => {
  it('takes part of a stack', () => {
    g.groundItemAdd('town', 1, 1, makeItem('a', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('b', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('c', { name: 'rock' }));
    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'a');
    expect(tile('town', 1, 1)[ItemClass.Rock][0].count).toBe(2);
    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'a', 99);
    expect(g.groundEntireGet('town', 1, 1)).toEqual({});
  });

  it('cleans up only empty classes, tiles and columns', () => {
    g.groundItemAdd('town', 1, 1, makeItem('a'));
    g.groundItemAdd('town', 1, 1, makeItem('b'));
    g.groundItemAdd('town', 1, 1, makeItem('c', { itemClass: ItemClass.Coin }));
    g.groundItemAdd('town', 1, 2, makeItem('d'));
    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'a');
    expect(tile('town', 1, 1)[ItemClass.Rock].length).toBe(1);
    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'b');
    expect(Object.keys(tile('town', 1, 1))).toEqual([ItemClass.Coin]);
    g.groundItemRemove('town', 1, 1, ItemClass.Coin, 'c');
    expect(Object.keys(g.groundAroundGet('town', 1, 1)['1'])).toEqual(['2']);
    g.groundItemRemove('town', 1, 2, ItemClass.Rock, 'd');
    expect(g.groundAroundGet('town', 1, 1)).toEqual({});
  });

  it('ignores unknown stacks', () => {
    g.groundItemAdd('town', 1, 1, makeItem('a'));
    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'zzz');
    g.groundItemRemove('nowhere', 1, 1, ItemClass.Rock, 'a');
    expect(tile('town', 1, 1)[ItemClass.Rock][0].count).toBe(1);
  });

  it('tells the corpse tracker when a corpse goes', () => {
    g.groundItemAdd(
      'town',
      1,
      1,
      makeItem('c', { itemClass: ItemClass.Corpse }),
    );
    state.log = [];
    g.groundItemRemove('town', 1, 1, ItemClass.Corpse, 'c');
    expect(state.log).toEqual(['corpseRemove:c']);
  });

  it('drops a saved stack from the save only once it is empty', async () => {
    mapState('town');
    g.groundMapInit('town');
    g.groundItemAdd('town', 1, 1, makeItem('a', { name: 'rock' }), true);
    g.groundItemAdd('town', 1, 1, makeItem('b', { name: 'rock' }), true);
    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'a');
    await g.groundSingleSave('town');
    const saved = lastSave()[0].ground as Record<
      string,
      Record<string, Record<string, IGroundItem[]>>
    >;
    expect(saved['1']['1'][ItemClass.Rock][0].count).toBe(1);

    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'a');
    await g.groundSingleSave('town');
    expect(lastSave()[0].ground).toEqual({});
  });
});

describe('map entities', () => {
  it('creates an entity once, with an optional party', async () => {
    mapState('dungeon-1');
    g.groundMapInit('dungeon-1', 'party');
    g.groundChestLoot('dungeon-1', 'Chest 1');
    g.groundMapInit('dungeon-1');
    expect(g.groundChestIsLooted('dungeon-1', 'Chest 1')).toBe(true);
    expect(g.groundChestIsLooted('dungeon-1', 'Chest 2')).toBeUndefined();

    await g.groundSingleSave('dungeon-1');
    expect(lastSave()[0]).toMatchObject({
      _id: { id: 'id0' },
      map: 'dungeon-1',
      partyName: 'party',
      treasureChests: { 'Chest 1': true },
    });
  });

  it('leaves party unset without one', async () => {
    mapState('town');
    g.groundMapInit('town');
    await g.groundSingleSave('town');
    expect(state.savedKeys[0]).not.toContain('partyName');
  });

  it('removes a map ground and starts it fresh', async () => {
    mapState('town');
    g.groundMapInit('town');
    g.groundChestLoot('town', 'Chest 1');
    g.groundItemAdd('town', 1, 1, makeItem('a'), true);
    await g.groundRemove('town');
    expect(state.log).toEqual(['dbRemove:town', 'corpsesMapRemove:town']);
    expect(g.groundItemsAllGet('town')).toEqual([]);
    expect(g.groundMapSpawnersGet('town')).toEqual([]);
    expect(g.groundChestIsLooted('town', 'Chest 1')).toBeUndefined();

    await g.groundSingleSave('town');
    expect(lastSave()[0]).toMatchObject({ _id: { id: 'id1' }, ground: {} });
  });

  it('removes every ground for a party and refreshes its players', async () => {
    mapState('dungeon-1');
    mapState('dungeon-3');
    g.groundMapInit('dungeon-1', 'p1');
    g.groundMapInit('dungeon-2', 'p1');
    g.groundMapInit('dungeon-3', 'p2');
    g.groundItemAdd('dungeon-1', 1, 1, makeItem('a'), true);

    await g.groundsPartyRemove('p1');
    expect(state.log).toEqual([
      'dbRemoveParty:p1',
      'update:dungeon-1:["dungeon-1-players"]',
    ]);
    expect(g.groundItemsAllGet('dungeon-1')).toEqual([]);

    await g.groundAllSave();
    expect(lastSave().map((s) => s.map)).toEqual(['dungeon-3']);
  });
});

describe('saving', () => {
  it('saves nothing without entities', async () => {
    await g.groundAllSave();
    await g.groundSingleSave('town');
    expect(state.saves).toEqual([]);
  });

  it('skips unclaimed dungeon instances', async () => {
    mapState('town');
    mapState('dungeon-1');
    mapState('dungeon-2');
    g.groundMapInit('town');
    g.groundMapInit('dungeon-1');
    g.groundMapInit('dungeon-2', 'party');
    await g.groundAllSave();
    expect(lastSave().map((s) => s.map)).toEqual(['town', 'dungeon-2']);
  });

  it('saves running maps, with dangerous spawners first', async () => {
    mapState('town', {
      getSerializableSpawners: () => [
        { name: 'a', areCreaturesDangerous: false },
        { name: 'b', areCreaturesDangerous: true },
        { name: 'c' },
        { name: 'd', areCreaturesDangerous: true },
      ],
    });
    mapState('cave', { getSerializableSpawners: () => undefined });
    g.groundMapInit('town');
    g.groundMapInit('cave');
    g.groundMapInit('empty');
    await g.groundAllSave();
    expect(lastSave()[0].spawners?.map((s) => s.name)).toEqual([
      'b',
      'd',
      'a',
      'c',
    ]);
    expect(lastSave()[1].spawners).toEqual([]);
    expect(lastSave().map((s) => s.map)).toEqual(['town', 'cave']);
  });
});

describe('groundLoad', () => {
  const stored = (extra: Partial<TestGround>): TestGround => ({
    _id: 'stored-id',
    map: 'town',
    ground: {},
    spawners: [],
    ...extra,
  });

  it('restores entities, ground and spawners', async () => {
    mapState('town');
    const spawners = [{ name: 's1' }];
    state.stored = [
      stored({
        partyName: 'p',
        treasureChests: { 'Chest 1': true },
        ground: {
          1: { 1: { [ItemClass.Rock]: [{ item: makeItem('a'), count: 2 }] } },
        },
        spawners,
      }),
    ];
    await g.groundLoad();
    expect(tile('town', 1, 1)[ItemClass.Rock][0].count).toBe(2);
    expect(g.groundChestIsLooted('town', 'Chest 1')).toBe(true);
    expect(g.groundMapSpawnersGet('town')).toEqual(spawners);
    expect(g.groundMapSpawnersGet('town')).not.toBe(spawners);

    g.groundItemRemove('town', 1, 1, ItemClass.Rock, 'a');
    await g.groundSingleSave('town');
    expect(lastSave()[0]).toMatchObject({
      _id: 'stored-id',
      partyName: 'p',
      ground: { 1: { 1: { [ItemClass.Rock]: [{ count: 1 }] } } },
    });
  });

  it('fills in a missing party and chests', async () => {
    mapState('town');
    state.stored = [stored({})];
    await g.groundLoad();
    await g.groundSingleSave('town');
    expect(lastSave()[0]).toMatchObject({ partyName: '', treasureChests: {} });
  });

  it('drops dungeon grounds saved over a day ago', async () => {
    mapState('dungeon-old');
    mapState('dungeon-new');
    mapState('old-town');
    state.stored = [
      stored({
        map: 'dungeon-old',
        partyName: 'p',
        savedAt: NOW - 24 * HOUR - 1,
      }),
      stored({ map: 'dungeon-new', partyName: 'p', savedAt: NOW - 24 * HOUR }),
      stored({ map: 'old-town', savedAt: NOW - 48 * HOUR }),
    ];
    await g.groundLoad();
    await g.groundAllSave();
    expect(lastSave().map((s) => s.map)).toEqual(['dungeon-new', 'old-town']);
  });

  it('boosts saved spawners by the time they were away', async () => {
    const spawners: TestSpawner[] = [
      { name: 'a', currentTick: 5 },
      { name: 'b', currentTick: 0 },
      { name: 'c' },
    ];
    state.stored = [stored({ savedAt: NOW - 10_500, spawners })];
    await g.groundLoad();
    expect(g.groundMapSpawnersGet('town')).toEqual([
      { name: 'a', currentTick: 15 },
      { name: 'b', currentTick: 0 },
      { name: 'c', currentTick: 0 },
    ]);
  });

  it('leaves spawners alone without a save time', async () => {
    state.stored = [stored({ spawners: [{ name: 'a', currentTick: 5 }] })];
    await g.groundLoad();
    expect(g.groundMapSpawnersGet('town')[0].currentTick).toBe(5);
  });
});

describe('groundSpawnersBoost', () => {
  it('advances idle dangerous spawners on a loaded map', () => {
    const ticks: string[] = [];
    const spawner = (name: string, alive: boolean, dangerous: boolean) => ({
      areAnyNPCsAlive: alive,
      areCreaturesDangerous: dangerous,
      increaseTick: (n: number) => ticks.push(`${name}:${n}`),
    });
    mapState('town', {
      allSpawners: [
        spawner('idle', false, true),
        spawner('alive', true, true),
        spawner('safe', false, false),
      ],
    });
    g.groundSpawnersBoost('town', NOW - 3_999);
    g.groundSpawnersBoost('town', 0);
    g.groundSpawnersBoost('nowhere', NOW - 1000);
    expect(ticks).toEqual(['idle:3']);
  });
});

describe('groundMapSpawnersGet', () => {
  it('follows the running map once it saves', async () => {
    state.stored = [{ map: 'town', spawners: [{ name: 'boot' }] }];
    await g.groundLoad();
    mapState('town', { getSerializableSpawners: () => [{ name: 'live' }] });
    await g.groundSingleSave('town');
    expect(g.groundMapSpawnersGet('town')).toEqual([{ name: 'live' }]);
  });

  it('does not save a loaded map that is not running', async () => {
    state.stored = [{ map: 'town', spawners: [{ name: 'boot' }] }];
    await g.groundLoad();
    await g.groundAllSave();
    expect(lastSave()).toEqual([]);
    expect(g.groundMapSpawnersGet('town')).toEqual([{ name: 'boot' }]);
  });

  it('falls back to the entity spawners, then nothing', async () => {
    mapState('town', { getSerializableSpawners: () => [{ name: 'live' }] });
    expect(g.groundMapSpawnersGet('town')).toEqual([]);
    g.groundMapInit('town');
    await g.groundSingleSave('town');
    expect(g.groundMapSpawnersGet('town')).toEqual([{ name: 'live' }]);
  });
});

describe('groundTick', () => {
  it('saves active maps on save ticks and expires on expire ticks', async () => {
    state.settings = { saveTicks: 2, expireTicks: 3 };
    g.groundSettingsLoad();
    mapState('town');
    g.groundMapInit('town');
    g.groundMapInit('cave');
    g.groundItemAdd('town', 1, 1, makeItem('old'));
    g.groundItemAdd('town', 2, 2, makeItem('new'), true);
    vi.spyOn(Date, 'now').mockReturnValue(NOW + 10800_000);

    g.groundTick(timer, ['town']);
    expect(state.saves).toEqual([]);
    expect(state.log).toEqual([
      `start:ground-${NOW + 10800_000}`,
      `stop:ground-${NOW + 10800_000}`,
    ]);

    g.groundTick(timer, ['town']);
    await Promise.resolve();
    expect(lastSave().map((s) => s.map)).toEqual(['town']);

    state.log = [];
    g.groundTick(timer, ['town']);
    const t = NOW + 10800_000;
    expect(state.log).toEqual([
      `start:ground-${t}`,
      `start:groundexpire-${t}`,
      'update:town:[{"x":1,"y":1}]',
      `stop:groundexpire-${t}`,
      `stop:ground-${t}`,
    ]);
    expect(g.groundItemsAllGet('town').map((s) => s.item.uuid)).toEqual([
      'new',
    ]);
  });

  it('uses default tick counts without settings', async () => {
    g.groundSettingsLoad();
    g.groundMapInit('town');
    for (let i = 0; i < 149; i++) g.groundTick(timer, ['town']);
    expect(state.saves).toEqual([]);
    g.groundTick(timer, ['town']);
    await Promise.resolve();
    expect(state.saves.length).toBe(1);
    for (let i = 0; i < 1649; i++) g.groundTick(timer, []);
    expect(state.log.some((l) => l.startsWith('start:groundexpire'))).toBe(
      false,
    );
    g.groundTick(timer, []);
    expect(state.log.some((l) => l.startsWith('start:groundexpire'))).toBe(
      true,
    );
  });

  it('expires whole stacks, skips fresh items and quiet maps', () => {
    state.settings = { saveTicks: 1000, expireTicks: 1 };
    g.groundSettingsLoad();
    mapState('town');
    g.groundItemAdd('town', 1, 1, makeItem('a', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('b', { name: 'rock' }));
    g.groundItemAdd('town', 1, 1, makeItem('keep', { mods: { owner: 'bob' } }));
    g.groundItemAdd('cave', 1, 1, makeItem('c'));
    vi.spyOn(Date, 'now').mockReturnValue(NOW + 10800_000 - 1);
    g.groundTick(timer, ['town', 'cave']);
    expect(g.groundItemsAllGet('town').length).toBe(2);

    vi.spyOn(Date, 'now').mockReturnValue(NOW + 10800_000);
    state.log = [];
    g.groundTick(timer, ['town', 'cave']);
    expect(g.groundItemsAllGet('town').map((s) => s.item.uuid)).toEqual([
      'keep',
    ]);
    expect(g.groundItemsAllGet('cave')).toEqual([]);
    expect(state.log.filter((l) => l.startsWith('update'))).toEqual([
      'update:town:[{"x":1,"y":1}]',
    ]);
  });
});
