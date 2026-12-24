import type { IServerGame, ISpawner } from '@lotr/interfaces';
import { ObjectType } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as WorldMapsModule from './worldmaps';

const w = vi.hoisted(() => ({
  log: [] as unknown[],
  maps: {} as Record<string, any>,
  instances: {} as Record<string, any>,
  states: {} as Record<string, any>,
  playerMaps: {} as Record<string, string>,
  scripts: {} as Record<string, any>,
  dead: new Set<string>(),
  effects: new Set<string>(),
  groundSpawners: {} as Record<string, any[]>,
  failCreate: false,
  restoreGame: undefined as unknown,
}));

const restore = vi.hoisted(() => vi.fn());

const makeState = (name: string) => ({
  name,
  allSpawners: [] as unknown[],
  init: () => w.log.push(`init:${name}`),
  addPlayer: (p: { name: string }) => w.log.push(`add:${p.name}@${name}`),
  removePlayer: (p: { name: string }) => w.log.push(`remove:${p.name}@${name}`),
  isDoorOpen: (id: number) => id === 1,
  steadyTick: () => w.log.push(`steady:${name}`),
  npcTick: () => w.log.push(`npc:${name}`),
});

vi.mock('./mapstate', () => ({
  MapState: class {
    constructor(_: unknown, map: { name: string }) {
      return makeState(map.name);
    }
  },
}));
vi.mock('./playerrestore', () => ({
  playerRestore: (g: unknown, p: unknown) => {
    w.restoreGame = g;
    restore(p as never);
  },
}));
vi.mock('./playerstatus', () => ({
  playerRespawnPointReset: (p: any) => {
    w.log.push('respawnReset');
    p.respawnPoint = { map: 'Rylt', x: 68, y: 13 };
  },
}));
vi.mock('@lotr/characters', () => ({
  isDead: (p: { name: string }) => w.dead.has(p.name),
}));
vi.mock('@lotr/content', () => ({
  coreRNGDungeonConfig: () => ({ dungeonConfigs: [{ name: 'Ether' }] }),
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (_: unknown, name: string) => w.effects.has(name),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectRemoveByName: (_: unknown, name: string) =>
    w.log.push(`effectRemove:${name}`),
}));
vi.mock('@lotr/ground', () => ({
  groundMapInit: (map: string, party?: string) =>
    w.log.push(`groundInit:${map}:${party}`),
  groundMapSpawnersGet: (map: string) => w.groundSpawners[map] ?? [],
  groundSingleSave: (map: string) => w.log.push(`groundSave:${map}`),
  groundSpawnersBoost: (map: string, since: number) =>
    w.log.push(`boost:${map}:${since}`),
}));
vi.mock('@lotr/logger', () => ({
  consoleDebug: (tag: string) => {
    if (tag === 'WorldManager:SpawnerInit') w.log.push('debug:spawnerInit');
  },
  consoleLog: () => {},
  consoleError: (tag: string, e: Error) =>
    w.log.push(`error:${tag}:${e.message}`),
  logCrashContextEntry: () => {},
}));
vi.mock('@lotr/world', () => ({
  worldCharacterAdd: (p: { name: string }) => w.log.push(`charAdd:${p.name}`),
  worldCharacterRemove: (p: { name: string }) =>
    w.log.push(`charRemove:${p.name}`),
  worldGetMapAndState: (map: string) => ({
    map: w.maps[map] ?? w.instances[map],
    state: w.states[map],
  }),
  worldMapAdd: (name: string, json: any) => {
    if (w.failCreate) throw new Error('bad map');
    w.maps[name] = { name, ...json };
  },
  worldMapGet: (name: string) => w.maps[name],
  worldMapInstanceAdd: (name: string, json: any) => {
    w.instances[name] = { name, ...json };
  },
  worldMapInstanceGet: (name: string) => w.instances[name],
  worldMapInstancePrototypeAdd: (inst: string, base: string) =>
    w.log.push(`protoAdd:${inst}:${base}`),
  worldMapInstancePrototypeRemove: (name: string) =>
    w.log.push(`protoRemove:${name}`),
  worldMapInstanceRemove: (name: string) => {
    delete w.instances[name];
  },
  worldMapIsDungeon: (name: string) => name.startsWith('Dungeon'),
  worldMapRemove: (name: string) => {
    delete w.maps[name];
  },
  worldMapScriptGet: (name: string) => w.scripts[name],
  worldMapStateAll: () => Object.values(w.states),
  worldMapStateGet: (name: string) => w.states[name],
  worldMapStateRemove: (name: string) => {
    delete w.states[name];
  },
  worldMapStateSet: (name: string, state: any) => {
    w.states[name] = state;
  },
  worldPartyNameOf: (p: { party?: string }) => p.party ?? '',
  worldPlayerMapGet: (u: string) => w.playerMaps[u],
  worldPlayerMapRemove: (u: string) => {
    delete w.playerMaps[u];
  },
  worldPlayerMapSet: (u: string, map: string) => {
    w.playerMaps[u] = map;
  },
}));

let m: typeof WorldMapsModule;

const timer = {
  startTimer: () => {},
  stopTimer: () => {},
} as never;

restore.mockImplementation((p: { name: string }) => {
  w.log.push(`restore:${p.name}`);
  w.dead.delete(p.name);
});
const game = {} as IServerGame;

const mapJson = (props: Record<string, unknown> = {}) => ({
  properties: { ...props },
});

const makePlayer = (over: Record<string, unknown> = {}) =>
  ({
    name: 'Bob',
    username: 'bob',
    map: 'Town',
    x: 10,
    y: 11,
    respawnPoint: { map: 'Home', x: 1, y: 2 },
    ...over,
  }) as any;

const spawner = (name: string, over: Record<string, unknown> = {}) =>
  ({
    spawnerName: name,
    mapName: 'Town',
    pos: { x: 1, y: 1 },
    areCreaturesDangerous: false,
    setTick: (t: number) => w.log.push(`setTick:${name}:${t}`),
    tryInitialSpawn: () => w.log.push(`spawn:${name}`),
    desyncRespawnTimer: () => w.log.push(`desync:${name}`),
    ...over,
  }) as unknown as ISpawner;

beforeEach(async () => {
  vi.resetModules();
  Object.assign(w, {
    log: [],
    maps: {},
    instances: {},
    states: {},
    playerMaps: {},
    scripts: {},
    dead: new Set(),
    effects: new Set(),
    groundSpawners: {},
    failCreate: false,
  });
  vi.spyOn(Date, 'now').mockReturnValue(5000);
  m = await import('./worldmaps');
});

describe('worldMapsLoad', () => {
  it('creates normal maps, keeps dungeons as prototypes and runs scripts', () => {
    const setup = vi.fn();
    const events = vi.fn();
    w.scripts['Script'] = { setup, events };
    m.worldMapsLoad(
      game,
      [
        { name: 'Town', map: mapJson({ script: 'Script' }) },
        { name: 'Dungeon1', map: mapJson() },
        { name: 'Field', map: mapJson({ script: 'Missing' }) },
      ],
      timer,
    );
    expect(m.worldMapNamesGet()).toEqual(['Town', 'Field']);
    expect(Object.keys(w.states)).toEqual(['Town', 'Field']);
    expect(setup).toHaveBeenCalledWith(game, w.maps['Town'], w.states['Town']);
    expect(events).toHaveBeenCalledWith(game, w.maps['Town'], w.states['Town']);
    expect(w.log).toEqual([
      'groundInit:Town:undefined',
      'groundInit:Field:undefined',
      "error:WorldManager:CreateMap:Cannot read properties of undefined (reading 'setup')",
      'error:MapLoading:Map Field references script Missing which does not exist!',
    ]);
  });

  it('logs maps that fail to build', () => {
    w.failCreate = true;
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    expect(w.log).toEqual([
      'groundInit:Town:undefined',
      'error:WorldManager:CreateMap:bad map',
    ]);
    expect(m.worldMapNamesGet()).toEqual(['Town']);
  });
});

describe('spawner queue', () => {
  it('reports load progress and gates dungeons on the queue size', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    w.states['Town'].allSpawners = Array.from({ length: 60 }, (_, i) =>
      spawner(`s${i}`),
    );
    m.worldMapsInitAll();
    expect(w.log).toContain('init:Town');
    expect(m.worldMapsLoadPercentageGet()).toBe('0.0%');
    expect(m.worldMapsCanInitDungeonSpawners()).toBe(false);

    m.worldMapSpawnerTick(timer);
    expect(m.worldMapsLoadPercentageGet()).toBe('41.7%');
    expect(m.worldMapsCanInitDungeonSpawners()).toBe(true);
  });

  it('opens dungeons once fewer than 50 spawners remain', () => {
    const queue = (count: number) => {
      m.worldMapCreateOrReplace(game, `Map${count}`, mapJson());
      w.states[`Map${count}`].allSpawners = Array.from(
        { length: count },
        (_, i) => spawner(`s${i}`),
      );
    };
    queue(75);
    m.worldMapsInitAll();
    m.worldMapSpawnerTick(timer);
    expect(m.worldMapsCanInitDungeonSpawners()).toBe(false);
    m.worldMapSpawnerTick(timer);
    expect(m.worldMapsCanInitDungeonSpawners()).toBe(true);
  });

  it('initializes each spawner once across ticks', () => {
    m.worldMapCreateOrReplace(game, 'Map', mapJson());
    w.states['Map'].allSpawners = Array.from({ length: 26 }, (_, i) =>
      spawner(`s${i}`),
    );
    m.worldMapsInitAll();
    w.log = [];
    m.worldMapSpawnerTick(timer);
    m.worldMapSpawnerTick(timer);
    expect(w.log.filter((x) => x === 'spawn:s25')).toHaveLength(1);
  });

  it('opens dungeons at 49 remaining spawners', () => {
    m.worldMapCreateOrReplace(game, 'Map', mapJson());
    w.states['Map'].allSpawners = Array.from({ length: 74 }, (_, i) =>
      spawner(`s${i}`),
    );
    m.worldMapsInitAll();
    expect(m.worldMapsCanInitDungeonSpawners()).toBe(false);
    m.worldMapSpawnerTick(timer);
    expect(m.worldMapsCanInitDungeonSpawners()).toBe(true);
  });

  it('queues important spawners of a new map ahead of waiting ones', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    w.states['Town'].allSpawners = [spawner('a')];
    m.worldMapsInitAll();
    w.log = [];
    m.worldMapCreateOrReplace(game, 'Town', mapJson());
    w.log = [];
    w.states['Town'].allSpawners = [];
    const next = makeState('Next');
    next.allSpawners = [spawner('b', { areCreaturesDangerous: true })];
    w.states['Next'] = next;
    m.worldMapsInitAll();
    w.log = [];
    m.worldMapSpawnerTick(timer);
    expect(w.log.filter((x) => String(x).startsWith('spawn:'))).toEqual([
      'spawn:b',
      'spawn:a',
    ]);
  });

  it('skips queueing a replaced map that failed to build', () => {
    w.failCreate = true;
    expect(() =>
      m.worldMapCreateOrReplace(game, 'Town', mapJson()),
    ).not.toThrow();
  });

  it('puts important spawners first and resumes saved ticks', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    w.groundSpawners['Town'] = [{ x: 1, y: 1, name: 'b', currentTick: 7 }];
    w.states['Town'].allSpawners = [
      spawner('a'),
      spawner('b'),
      spawner('c', { areCreaturesDangerous: true }),
      spawner('Green NPC d'),
      spawner('e', {
        tryInitialSpawn: () => {
          throw new Error('broken');
        },
      }),
    ];
    m.worldMapsInitAll();
    w.log = [];
    m.worldMapSpawnerTick(timer);
    expect(w.log).toEqual([
      'debug:spawnerInit',
      'setTick:c:0',
      'spawn:c',
      'desync:c',
      'setTick:Green NPC d:0',
      'spawn:Green NPC d',
      'desync:Green NPC d',
      'setTick:a:0',
      'spawn:a',
      'desync:a',
      'setTick:b:7',
      'spawn:b',
      'setTick:e:0',
      'error:WorldManager:SpawnerInit:broken',
    ]);
    w.log = [];
    m.worldMapSpawnerTick(timer);
    expect(w.log).toEqual([]);
  });

  it('keeps the saved tick it had when queued', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    w.groundSpawners['Town'] = [{ x: 1, y: 1, name: 'a', currentTick: 0 }];
    w.states['Town'].allSpawners = [spawner('a')];
    m.worldMapsInitAll();
    w.groundSpawners['Town'] = [{ x: 1, y: 1, name: 'a', currentTick: 9 }];
    w.log = [];
    m.worldMapSpawnerTick(timer);
    expect(w.log.slice(1)).toEqual(['setTick:a:0', 'spawn:a']);
  });

  it('matches saved spawners on position and name', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    w.groundSpawners['Town'] = [
      { x: 2, y: 1, name: 'a', currentTick: 1 },
      { x: 1, y: 2, name: 'a', currentTick: 2 },
      { x: 1, y: 1, name: 'z', currentTick: 3 },
    ];
    w.states['Town'].allSpawners = [spawner('a')];
    m.worldMapsInitAll();
    w.log = [];
    m.worldMapSpawnerTick(timer);
    expect(w.log[1]).toBe('setTick:a:0');
  });

  it('replaces a map and queues its spawners', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    const old = w.states['Town'];
    m.worldMapCreateOrReplace(game, 'Town', mapJson({ a: 1 }));
    m.worldMapCreateOrReplace(game, 'New', mapJson());
    expect(w.states['Town']).not.toBe(old);
    expect(w.maps['Town'].properties).toEqual({ a: 1 });
    expect(m.worldMapNamesGet()).toEqual(['Town', 'New']);
    expect(w.log).toContain('init:New');
  });
});

describe('join and leave', () => {
  beforeEach(() => {
    m.worldMapsLoad(
      game,
      [
        { name: 'Town', map: mapJson() },
        { name: 'Kick', map: mapJson() },
        { name: 'Dungeon1', map: mapJson() },
      ],
      timer,
    );
    w.maps['Kick'].properties = {
      respawnKick: true,
      respawnMap: 'Town',
      respawnX: 3,
      respawnY: 4,
    };
    w.log = [];
  });

  it('activates a map on first join and boosts its spawners once', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    m.worldMapJoin(game, makePlayer({ name: 'Al', username: 'al' }));
    expect(w.log).toEqual([
      'boost:Town:5000',
      'charAdd:Bob',
      'add:Bob@Town',
      'charAdd:Al',
      'add:Al@Town',
    ]);
    expect(m.worldMapsActiveGet()).toEqual(['Town']);
    expect(m.worldMapsActiveHashGet()).toEqual({ Town: true });
    expect(w.playerMaps['bob']).toBe('Town');
  });

  it('deactivates and saves a map when the last player leaves', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toEqual([
      'charRemove:Bob',
      'remove:Bob@Town',
      'groundSave:Town',
    ]);
    expect(m.worldMapsActiveGet()).toEqual([]);
    expect(w.playerMaps['bob']).toBeUndefined();

    w.log = [];
    m.worldMapJoin(game, bob);
    expect(w.log[0]).toBe('boost:Town:5000');
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toContain('charRemove:Bob');
  });

  it('does nothing for a player who is not on a map', () => {
    w.dead.add('Bob');
    m.worldMapLeave(game, makePlayer({ map: 'Tutorial' }));
    expect(w.log).toEqual([]);
  });

  it('blocks a nested leave while one is running', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    w.states['Town'].removePlayer = (p: any) => {
      w.log.push('remove');
      m.worldMapLeave(game, p);
    };
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toEqual(['charRemove:Bob', 'remove', 'groundSave:Town']);
  });

  it('keeps a map active while players remain', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    m.worldMapJoin(game, makePlayer({ name: 'Al', username: 'al' }));
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toEqual(['charRemove:Bob', 'remove:Bob@Town']);
    expect(m.worldMapsActiveGet()).toEqual(['Town']);
  });

  it('leaves the old map when joining a new one', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    bob.map = 'Field';
    w.log = [];
    m.worldMapJoin(game, bob);
    expect(w.log).toEqual([
      'charRemove:Bob',
      'remove:Bob@Town',
      'groundSave:Town',
      'boost:Field:0',
      'charAdd:Bob',
    ]);
  });

  it('respawns the dead and resets tutorial respawn points', () => {
    const bob = makePlayer({ map: 'Tutorial' });
    m.worldMapJoin(game, bob);
    w.dead.add('Bob');
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log.slice(0, 2)).toEqual(['respawnReset', 'restore:Bob']);
    expect(w.restoreGame).toBe(game);
    expect(bob.isBeingForciblyRespawned).toBe(false);
    expect(bob.respawnPoint).toEqual({ map: 'Rylt', x: 68, y: 13 });
  });

  it('stops if the respawn already moved the player off the map', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    w.dead.add('Bob');
    restore.mockImplementationOnce((p: any) => {
      expect(p.isBeingForciblyRespawned).toBe(true);
      delete w.playerMaps[p.username];
    });
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toEqual([]);
  });

  it('ignores a leave that is already in progress', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    w.dead.add('Bob');
    restore.mockImplementationOnce((p: any) => {
      w.dead.delete('Bob');
      w.log.push('restore');
      m.worldMapLeave(game, p);
    });
    w.effects.add('FindFamiliar');
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log.filter((x) => x === 'charRemove:Bob')).toHaveLength(1);
  });

  it('can leave again after a leave that threw', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    const effects = w.effects;
    w.effects = {
      has: () => {
        throw new Error('boom');
      },
    } as unknown as typeof w.effects;
    expect(() => m.worldMapLeave(game, bob)).toThrow('boom');

    w.effects = effects;
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toContain('charRemove:Bob');
  });

  it('empties the player agro when leaving', () => {
    const bob = makePlayer({ agro: { rat: 3 } });
    m.worldMapJoin(game, bob);
    bob.agro = { rat: 3 };
    m.worldMapLeave(game, bob);
    expect(bob.agro).toEqual({});
  });

  it('removes familiars when leaving', () => {
    const bob = makePlayer();
    m.worldMapJoin(game, bob);
    w.effects.add('FindFamiliar');
    w.log = [];
    m.worldMapLeave(game, bob);
    expect(w.log).toContain('effectRemove:FindFamiliar');
  });

  it('kicks players on respawn-kick maps unless they already moved', () => {
    const bob = makePlayer({ map: 'Kick' });
    m.worldMapJoin(game, bob);
    m.worldMapLeave(game, bob);
    expect(bob).toMatchObject({ map: 'Town', x: 3, y: 4 });

    const al = makePlayer({ name: 'Al', username: 'al', map: 'Kick' });
    m.worldMapJoin(game, al);
    al.map = 'Field';
    m.worldMapLeave(game, al);
    expect(al).toMatchObject({ map: 'Field', x: 10, y: 11 });
  });

  it('only kicks to the respawn point from dungeons when asked', () => {
    const bob = makePlayer({ map: 'Town' });
    m.worldMapJoin(game, bob);
    m.worldMapLeave(game, bob, true);
    expect(bob.map).toBe('Town');
  });
});

describe('dungeon instances', () => {
  beforeEach(() => {
    m.worldMapsLoad(
      game,
      [
        { name: 'Town', map: mapJson() },
        { name: 'Dungeon1', map: mapJson({ proto: true }) },
      ],
      timer,
    );
    w.log = [];
  });

  it('names instances after the party', () => {
    const bob = makePlayer({ party: 'P' });
    expect(m.worldMapDestinationNameGet(bob, 'Dungeon1')).toBe('Dungeon1 (P)');
    expect(m.worldMapDestinationNameGet(bob, 'Town')).toBe('Town');
  });

  it('creates an instance once from the prototype', () => {
    m.worldMapEnsureExists(game, 'Town', '', 'Town');
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    expect(w.instances['Dungeon1 (P)'].properties).toEqual({ proto: true });
    expect(w.log).toEqual([
      'groundInit:Dungeon1 (P):P',
      'init:Dungeon1 (P)',
      'protoAdd:Dungeon1 (P):Dungeon1',
    ]);
  });

  it('recycles an instance and kicks players to respawn when emptied', () => {
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    const bob = makePlayer({ map: 'Dungeon1 (P)', party: 'P' });
    m.worldMapJoin(game, bob);
    expect(m.worldMapPartyHasPlayers('P')).toBe(true);
    expect(m.worldMapPartyHasPlayers('Q')).toBe(false);
    w.log = [];
    m.worldMapLeave(game, bob, true);
    expect(bob).toMatchObject({ map: 'Home', x: 1, y: 2 });
    expect(w.log.slice(-2)).toEqual([
      'groundSave:Dungeon1 (P)',
      'protoRemove:Dungeon1 (P)',
    ]);
    expect(w.instances['Dungeon1 (P)']).toBeUndefined();
    expect(w.states['Dungeon1 (P)']).toBeUndefined();
    expect(m.worldMapPartyHasPlayers('P')).toBe(false);
  });

  it('keeps players who walk out of a dungeon where they are going', () => {
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    const bob = makePlayer({ map: 'Dungeon1 (P)', party: 'P' });
    m.worldMapJoin(game, bob);
    m.worldMapLeave(game, bob);
    expect(bob.map).toBe('Dungeon1 (P)');
  });

  it('does not mark emptied dungeons as inactive', () => {
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    const bob = makePlayer({ map: 'Dungeon1 (P)', party: 'P' });
    m.worldMapJoin(game, bob);
    m.worldMapLeave(game, bob);
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    bob.map = 'Dungeon1 (P)';
    w.log = [];
    m.worldMapJoin(game, bob);
    expect(w.log[0]).toBe('boost:Dungeon1 (P):0');
  });

  it('gives each instance its own copy of the prototype', () => {
    m.worldMapEnsureExists(game, 'Dungeon1', 'P', 'Dungeon1 (P)');
    w.instances['Dungeon1 (P)'].properties.proto = false;
    m.worldMapEnsureExists(game, 'Dungeon1', 'Q', 'Dungeon1 (Q)');
    expect(w.instances['Dungeon1 (Q)'].properties).toEqual({ proto: true });
  });
});

describe('ticks and lookups', () => {
  it('ticks active maps and reports missing state', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    m.worldMapJoin(game, makePlayer());
    m.worldMapJoin(game, makePlayer({ name: 'Al', username: 'al', map: 'X' }));
    w.states['Town'].npcTick = () => {
      throw new Error('npc boom');
    };
    w.log = [];
    m.worldMapSteadyTick(timer);
    m.worldMapNPCTick(timer);
    expect(w.log).toEqual([
      'steady:Town',
      'error:WorldManager:MapTick:Map X does not have state.',
      'error:WorldManager:NPCTick:npc boom',
      'error:WorldManager:MapTick:Map X does not have state.',
    ]);

    w.states['Town'].steadyTick = () => {
      throw new Error('steady boom');
    };
    w.log = [];
    m.worldMapSteadyTick(timer);
    expect(w.log[0]).toBe('error:WorldManager:SteadyTick:steady boom');
  });

  it('knows ether force maps', () => {
    expect(m.worldMapIsEtherForce('Ether')).toBe(true);
    expect(m.worldMapIsEtherForce('Town')).toBe(false);
  });

  it('sends players who log in behind a closed door to respawn', () => {
    m.worldMapsLoad(game, [{ name: 'Town', map: mapJson() }], timer);
    w.maps['Town'].respawnPoint = { map: 'Home', x: 5, y: 6 };
    w.maps['Town'].getInteractableOfTypeAt = (
      x: number,
      _: number,
      type: ObjectType,
    ) => (type === ObjectType.Door && x > 1 ? { id: x } : undefined);

    const open = makePlayer({ x: 1 });
    m.worldMapDoorCheckOnLogin(open);
    expect(open.map).toBe('Town');

    const openDoor = makePlayer({ x: 1 });
    w.maps['Town'].getInteractableOfTypeAt = () => ({ id: 1 });
    m.worldMapDoorCheckOnLogin(openDoor);
    expect(openDoor.map).toBe('Town');

    const closed = makePlayer({ x: 2 });
    w.maps['Town'].getInteractableOfTypeAt = () => ({ id: 2 });
    m.worldMapDoorCheckOnLogin(closed);
    expect(closed).toMatchObject({ map: 'Home', x: 5, y: 6 });

    delete w.states['Town'];
    const stateless = makePlayer({ x: 2 });
    m.worldMapDoorCheckOnLogin(stateless);
    expect(stateless.map).toBe('Town');

    const nowhere = makePlayer({ map: 'Nowhere' });
    m.worldMapDoorCheckOnLogin(nowhere);
    expect(nowhere.map).toBe('Nowhere');
  });
});
