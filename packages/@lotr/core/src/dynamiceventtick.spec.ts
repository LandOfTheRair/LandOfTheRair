import type {
  IDynamicEvent,
  IDynamicEventMeta,
  IServerGame,
} from '@lotr/interfaces';
import { DynamicEventSuccessType, GameAction } from '@lotr/interfaces';
import type { LoggerTimer } from 'logger-timer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dynamicEventRefStart,
  dynamicEventStop,
  dynamicEventTick,
  dynamicEventsForPlayerGet,
  dynamicEventsLoad,
} from './dynamiceventtick';

interface FakeNPC {
  uuid: string;
  map: string;
  npcId: string;
  name: string;
  dangerous?: boolean;
}
interface FakeSpawner {
  spawnerName: string;
  areAnyNPCsAlive: boolean;
  allNPCS: FakeNPC[];
  forceSpawnNPC: () => void;
}

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  events: [] as IDynamicEvent[],
  dbEvents: [] as IDynamicEvent[],
  metas: {} as Record<string, IDynamicEventMeta>,
  rare: {} as Record<string, { spawns: string[] }>,
  maps: {} as Record<string, unknown>,
  active: {} as Record<string, boolean>,
  players: 1,
  roll: true,
}));

vi.mock('@lotr/db', () => ({
  DynamicEvent: class {},
  dbFindMany: async () => t.dbEvents,
  dbDelete: (e: IDynamicEvent) => t.log.push({ dbDelete: e.name }),
  dbPrepareForTransmission: (e: IDynamicEvent) => ({ prepped: e.name }),
}));
vi.mock('@lotr/content', () => ({
  eventGet: (r: string) => t.metas[r],
  coreEvents: () => t.metas,
  coreSettings: () => ({ event: { common: 5 } }),
  coreRareSpawns: () => t.rare,
  npcGet: (id: string) => ({ name: `Def ${id}` }),
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (npc: FakeNPC, e: string) => e === 'Dangerous' && !!npc.dangerous,
}));
vi.mock('@lotr/logger', () => ({
  consoleError: (tag: string, e: Error) =>
    t.log.push({ error: tag, msg: e.message }),
}));
vi.mock('@lotr/messages', () => ({
  messageSystemBroadcast: (m: string) => t.log.push({ broadcast: m }),
}));
vi.mock('@lotr/rng', () => ({
  oneInX: (x: number) => {
    t.log.push({ oneInX: x });
    return t.roll;
  },
}));
vi.mock('@lotr/transmission', () => ({
  wsBroadcast: (d: unknown) => t.log.push({ ws: d }),
}));
vi.mock('@lotr/world', () => ({
  worldEventIsActive: (name: string) => t.events.some((e) => e.name === name),
  worldEventsGet: () => t.events,
  worldEventsSet: (e: IDynamicEvent[]) => {
    t.events = e;
  },
  worldEventsRecalculateStatTotals: () => t.log.push('recalc'),
  worldGetMapAndState: (m: string) => t.maps[m] ?? {},
  worldPlayerCount: () => t.players,
}));
vi.mock('./worldmaps', () => ({
  worldMapNamesGet: () => Object.keys(t.maps),
  worldMapsActiveHashGet: () => t.active,
}));
vi.mock('./npcdeath', () => ({
  npcDieFake: (npc: FakeNPC) => t.log.push({ npcDieFake: npc.uuid }),
}));
vi.mock('./dynamicevents', () => ({
  dynamicEventStart: (e: IDynamicEvent) => {
    t.log.push({ start: e });
    t.events.push(e);
  },
}));
vi.mock('./spawner', () => ({
  Spawner: class {
    constructor(
      _game: unknown,
      _map: unknown,
      _state: unknown,
      public opts: Record<string, unknown>,
    ) {
      t.log.push({ spawner: opts });
    }

    tryInitialSpawn() {
      t.log.push('tryInitialSpawn');
    }
  },
}));

const game = {} as IServerGame;

const ofType = (key: string) =>
  t.log.filter((x) => typeof x === 'object' && key in (x as object));

const makeMeta = (over: Partial<IDynamicEventMeta>) =>
  ({
    name: 'Hunt',
    description: 'desc',
    duration: 10,
    rarity: 'common',
    successMetrics: { type: 'other', count: 0 },
    ...over,
  }) as IDynamicEventMeta;

const addMap = (name: string, spawners: FakeSpawner[], holiday = false) => {
  t.maps[name] = {
    map: {
      name,
      holiday,
      width: 20,
      height: 20,
      getWallAt: () => false,
      getDenseDecorAt: () => false,
    },
    state: {
      allNPCS: spawners.flatMap((s) => s.allNPCS),
      getNPCSpawner: (uuid: string) =>
        spawners.find((s) => s.allNPCS.some((x) => x.uuid === uuid)),
      getNPCSpawnersByName: (n: string) =>
        spawners.filter((s) => s.spawnerName === n),
      getNPCSpawnerByName: (n: string) =>
        spawners.find((s) => s.spawnerName === n),
      addSpawner: () => t.log.push({ addSpawner: name }),
    },
  };
};

const makeSpawner = (
  spawnerName: string,
  npcs: Partial<FakeNPC>[],
  map = 'm',
): FakeSpawner => {
  const spawner: FakeSpawner = {
    spawnerName,
    areAnyNPCsAlive: true,
    allNPCS: npcs.map((x, i) => ({
      uuid: `${spawnerName}-${i}`,
      map,
      npcId: 'rat',
      name: `npc ${i}`,
      ...x,
    })),
    forceSpawnNPC: () => {
      t.log.push({ forceSpawn: spawnerName });
      spawner.allNPCS.push({ ...spawner.allNPCS[0]!, uuid: 'clone' });
    },
  };
  return spawner;
};

beforeEach(() => {
  Object.assign(t, {
    log: [],
    events: [],
    dbEvents: [],
    metas: {},
    rare: {},
    maps: {},
    active: {},
    players: 1,
    roll: true,
  });
  vi.spyOn(Date, 'now').mockReturnValue(1000);
});

describe('dynamicEventsLoad and dynamicEventsForPlayerGet', () => {
  it('loads saved events without Double Trouble and prepares them', async () => {
    t.dbEvents = [{ name: 'Hunt' }, { name: 'Double Trouble' }] as never;
    await dynamicEventsLoad();
    expect(t.events.map((x) => x.name)).toEqual(['Hunt']);
    expect(t.log).toEqual(['recalc']);
    expect(dynamicEventsForPlayerGet()).toEqual([{ prepped: 'Hunt' }]);
  });
});

describe('dynamicEventRefStart', () => {
  it('starts a copy of the definition', () => {
    const meta = makeMeta({ extraData: { a: 1 } });
    dynamicEventRefStart(game, meta);
    expect(t.log).toEqual([
      {
        start: {
          description: 'desc',
          endsAt: 11000,
          name: 'Hunt',
          eventRef: 'Hunt',
          eventData: meta,
          extraData: { a: 1 },
        },
      },
    ]);
    expect((t.events[0]!.eventData as unknown) === meta).toBe(false);
  });

  it('defaults extra data and needs a name and a player', () => {
    dynamicEventRefStart(game, makeMeta({}));
    expect(
      (ofType('start')[0] as { start: IDynamicEvent }).start.extraData,
    ).toEqual({});
    t.log = [];
    t.players = 0;
    dynamicEventRefStart(game, makeMeta({}));
    expect(t.log).toEqual([]);
    dynamicEventRefStart(game, makeMeta({ name: '' }));
    expect(t.log).toEqual([
      {
        error: 'DynamicEventHelper',
        msg: expect.stringContaining('does not have a name'),
      },
    ]);
  });

  it('clones a lone dangerous npc for Double Trouble', () => {
    addMap('m', [
      makeSpawner('Calm', [{ dangerous: false }]),
      makeSpawner('Pair', [{ dangerous: true }, { dangerous: true }]),
      makeSpawner('Dup', [{ dangerous: true }]),
      makeSpawner('Dup', [{}]),
      makeSpawner('Lone', [{ dangerous: true, npcId: 'drake' }]),
    ]);
    addMap('h', [makeSpawner('Hol', [{ dangerous: true }], 'h')], true);
    const meta = makeMeta({ name: 'Double Trouble' });
    dynamicEventRefStart(game, meta);
    const started = (ofType('start')[0] as { start: IDynamicEvent }).start;
    expect(started.extraData).toEqual({
      map: 'm',
      spawner: 'Lone',
      name: 'npc 0',
    });
    expect(started.eventData?.startMessage).toBe(
      'The ether is blurring around "Def drake", temporarily bringing a clone into the world!',
    );
    expect(started.description).toBe('There are two "Def drake" in the world!');
    expect(ofType('forceSpawn')).toEqual([{ forceSpawn: 'Lone' }]);
    expect(meta.extraData).toBeUndefined();
  });

  it('skips Double Trouble without a target', () => {
    addMap('m', [makeSpawner('Calm', [{}])]);
    addMap('h', [makeSpawner('Hol', [{ dangerous: true }], 'h')], true);
    dynamicEventRefStart(game, makeMeta({ name: 'Double Trouble' }));
    expect(t.log).toEqual([]);
  });

  it('places an Avatar Spawn on a free monster', () => {
    addMap('m', [makeSpawner('Rat Spawner', [{}])]);
    t.rare = { m: { spawns: ['Rat', 'Lich'] } };
    dynamicEventRefStart(game, makeMeta({ name: 'Avatar Spawn' }));
    const opts = (ofType('spawner')[0] as { spawner: Record<string, unknown> })
      .spawner;
    expect(opts).toMatchObject({
      name: 'Lich Spawner',
      npcIds: ['Lich'],
      maxCreatures: 1,
      removeWhenNoNPCs: true,
      doInitialSpawnImmediately: true,
    });
    expect(opts.x).toBeGreaterThanOrEqual(4);
    expect(opts.x).toBeLessThanOrEqual(16);
    expect(t.log).toContainEqual({ addSpawner: 'm' });
    expect(t.log).toContain('tryInitialSpawn');
    expect(ofType('start')).toHaveLength(1);

    const ai: { death?: (killer?: { name: string }) => void } = {};
    (opts.npcCreateCallback as (n: unknown, s: unknown) => void)(
      { name: 'Lich', uuid: 'l' },
      { getNPCAI: () => ai },
    );
    ai.death!();
    ai.death!({ name: 'Hero' });
    expect(ofType('broadcast')).toEqual([
      { broadcast: 'Lich is descending upon m!' },
      { broadcast: 'Lich has been slain by worldly forces!' },
      { broadcast: 'Lich has been slain by Hero!' },
    ]);
  });

  it('gives up on Avatar Spawn when the forced map is full or unknown', () => {
    addMap('m', [makeSpawner('Rat Spawner', [{}])]);
    addMap('o', []);
    t.rare = { m: { spawns: ['Rat'] }, o: { spawns: ['Lich'] } };
    dynamicEventRefStart(
      game,
      makeMeta({ name: 'Avatar Spawn', extraData: { map: 'm' } }),
    );
    dynamicEventRefStart(
      game,
      makeMeta({ name: 'Avatar Spawn', extraData: { map: 'nowhere' } }),
    );
    expect(ofType('spawner')).toEqual([]);
    expect(ofType('start')).toEqual([]);
  });

  it('gives up on Avatar Spawn when no tile is open', () => {
    addMap('m', []);
    const map = (
      t.maps.m as { map: { getWallAt: (x: number, y: number) => boolean } }
    ).map;
    map.getWallAt = () => true;
    t.rare = { m: { spawns: ['Lich'] } };
    dynamicEventRefStart(game, makeMeta({ name: 'Avatar Spawn' }));
    expect(ofType('spawner')).toEqual([]);
    expect(ofType('start')).toEqual([]);

    map.getWallAt = (x, y) => x !== y;
    dynamicEventRefStart(game, makeMeta({ name: 'Avatar Spawn' }));
    expect(ofType('spawner')).toEqual([]);
  });

  it('checks dense decor only at the chosen tile', () => {
    addMap('m', []);
    const map = (
      t.maps.m as {
        map: { getDenseDecorAt: (x: number, y: number) => boolean };
      }
    ).map;
    map.getDenseDecorAt = (x, y) => x !== y;
    t.rare = { m: { spawns: ['Lich'] } };
    dynamicEventRefStart(game, makeMeta({ name: 'Avatar Spawn' }));
    const opts = (ofType('spawner')[0] as { spawner: { x: number; y: number } })
      .spawner;
    expect(opts.x).toBe(opts.y);
  });

  it('skips Avatar Spawn when every rare monster is out', () => {
    addMap('m', [makeSpawner('Rat Spawner', [{}])]);
    t.rare = { m: { spawns: ['Rat'] } };
    dynamicEventRefStart(game, makeMeta({ name: 'Avatar Spawn' }));
    expect(t.log).toEqual([]);
  });
});

describe('dynamicEventStop', () => {
  const kills = { type: DynamicEventSuccessType.Kills, count: 3 };

  it('removes the event and broadcasts the end', () => {
    t.metas.Hunt = makeMeta({ endMessage: 'ref end' });
    const event = {
      name: 'Hunt',
      eventRef: 'Hunt',
      eventData: makeMeta({ endMessage: 'own end' }),
    } as IDynamicEvent;
    t.events = [event, { name: 'Other' } as IDynamicEvent];
    dynamicEventStop(game, event);
    expect(t.events.map((x) => x.name)).toEqual(['Other']);
    expect(t.log).toEqual([
      'recalc',
      { dbDelete: 'Hunt' },
      { ws: { action: GameAction.EventDelete, event: { prepped: 'Hunt' } } },
      { broadcast: 'own end' },
    ]);
  });

  it('falls back to the definition message and needs a ref', () => {
    t.metas.Hunt = makeMeta({ endMessage: 'ref end' });
    dynamicEventStop(game, { name: 'Hunt', eventRef: 'Hunt' } as IDynamicEvent);
    expect(ofType('broadcast')).toEqual([{ broadcast: 'ref end' }]);
    t.log = [];
    dynamicEventStop(game, { name: 'Fest' } as IDynamicEvent);
    expect(ofType('broadcast')).toEqual([]);
    expect(ofType('dbDelete')).toEqual([{ dbDelete: 'Fest' }]);
  });

  it('removes the Double Trouble clone', () => {
    const spawner = makeSpawner('Lone', [{}, {}]);
    addMap('m', [spawner]);
    t.metas['Double Trouble'] = makeMeta({ name: 'Double Trouble' });
    const event = {
      name: 'Double Trouble',
      eventRef: 'Double Trouble',
      extraData: { map: 'm', spawner: 'Lone' },
    } as IDynamicEvent;
    dynamicEventStop(game, event);
    expect(ofType('npcDieFake')).toEqual([{ npcDieFake: 'Lone-1' }]);
    t.log = [];
    spawner.allNPCS.pop();
    dynamicEventStop(game, event);
    expect(ofType('npcDieFake')).toEqual([]);
  });

  it('starts the success or failure follow-up', () => {
    t.metas = {
      Hunt: makeMeta({}),
      Win: makeMeta({ name: 'Win' }),
      Lose: makeMeta({ name: 'Lose' }),
    };
    const eventData = makeMeta({
      successMetrics: kills,
      spawnEventOnSuccess: 'Win',
      spawnEventOnFailure: 'Lose',
    });
    const stopWith = (totalKills?: number) => {
      t.log = [];
      dynamicEventStop(game, {
        name: 'Hunt',
        eventRef: 'Hunt',
        eventData,
        extraData: totalKills === undefined ? undefined : { totalKills },
      } as IDynamicEvent);
      return ofType('start').map(
        (x) => (x as { start: IDynamicEvent }).start.name,
      );
    };
    expect(stopWith(3)).toEqual(['Win']);
    expect(stopWith(2)).toEqual(['Lose']);
    expect(stopWith()).toEqual(['Lose']);
  });
});

describe('dynamicEventTick', () => {
  const timer = {
    startTimer: (k: string) => t.log.push({ startTimer: k }),
    stopTimer: (k: string) => t.log.push({ stopTimer: k }),
  } as unknown as LoggerTimer;

  it('stops expired events inside the timer', () => {
    t.events = [
      { name: 'Old', endsAt: 1000 },
      { name: 'New', endsAt: 1001 },
    ] as IDynamicEvent[];
    dynamicEventTick(game, timer);
    expect(t.events.map((x) => x.name)).toEqual(['New']);
    expect(t.log[0]).toEqual({ startTimer: 'dynamicevent-1000' });
    expect(t.log.at(-1)).toEqual({ stopTimer: 'dynamicevent-1000' });
  });

  it('rolls each event and starts the ones that pass', () => {
    addMap('m', [makeSpawner('S', [{ npcId: 'rat' }])]);
    t.active = { m: true };
    t.events = [{ name: 'Busy', endsAt: 5000 }] as IDynamicEvent[];
    t.metas = {
      Plain: makeMeta({ name: 'Plain', rarity: 'unknown' }),
      Chained: makeMeta({ name: 'Chained', requiresPreviousEvent: true }),
      Away: makeMeta({ name: 'Away', map: 'gone' }),
      Here: makeMeta({ name: 'Here', map: 'm', npc: 'rat' }),
      NoNPC: makeMeta({ name: 'NoNPC', npc: 'dragon' }),
      Clash: makeMeta({ name: 'Clash', conflicts: ['Busy'] }),
    };
    dynamicEventTick(game, timer);
    expect(ofType('oneInX')).toEqual([
      { oneInX: 1000 },
      ...Array(5).fill({ oneInX: 5 }),
    ]);
    expect(
      ofType('start').map((x) => (x as { start: IDynamicEvent }).start.name),
    ).toEqual(['Plain', 'Here']);
  });

  it('does not roll an event that ended until its cooldown is over', () => {
    t.metas = { Rested: makeMeta({ name: 'Rested', cooldown: 60 }) };
    dynamicEventStop(game, {
      name: 'Rested',
      eventRef: 'Rested',
    } as IDynamicEvent);
    t.log = [];

    vi.spyOn(Date, 'now').mockReturnValue(60_999);
    dynamicEventTick(game, timer);
    expect(ofType('oneInX')).toEqual([]);
    expect(ofType('start')).toEqual([]);

    vi.spyOn(Date, 'now').mockReturnValue(61_000);
    dynamicEventTick(game, timer);
    expect(
      ofType('start').map((x) => (x as { start: IDynamicEvent }).start.name),
    ).toEqual(['Rested']);
  });

  it('lets a gm start an event that is on cooldown', () => {
    t.metas = { Forced: makeMeta({ name: 'Forced', cooldown: 60 }) };
    dynamicEventStop(game, {
      name: 'Forced',
      eventRef: 'Forced',
    } as IDynamicEvent);
    t.log = [];

    dynamicEventRefStart(game, t.metas.Forced!);
    expect(ofType('start')).toHaveLength(1);
  });

  it('starts nothing when the roll fails', () => {
    t.metas = { Plain: makeMeta({ name: 'Plain' }) };
    t.roll = false;
    dynamicEventTick(game, timer);
    expect(ofType('start')).toEqual([]);
  });
});
