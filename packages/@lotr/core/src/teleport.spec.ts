import type { IPlayer, IServerGame } from '@lotr/interfaces';
import { GameAction, GameServerResponse } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  teleport,
  teleportCanEnterMap,
  teleportCharacterXYSet,
  teleportLocationForget,
  teleportLocationMemorize,
  teleportLocationsMax,
  teleportLocationsShow,
  teleportSuccor,
  teleportToRespawnPoint,
} from './teleport';

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  maps: {} as Record<string, any>,
  states: {} as Record<string, any>,
  inParty: false,
  bonusXP: false,
  trait: 0,
  dead: false,
}));

const makeState = (name: string) => ({
  moveNPCOrPlayer: (c: any, old: any) =>
    t.log.push(`move@${name}:${old.oldX},${old.oldY}->${c.x},${c.y}`),
  removePlayer: (p: any) => t.log.push(`stateRemove:${p.name}@${name}`),
});

vi.mock('./worldmaps', () => ({
  worldMapDestinationNameGet: (p: any, map: string) =>
    map.startsWith('Dungeon') ? `${map} (${p.party})` : map,
  worldMapEnsureExists: (
    _: unknown,
    map: string,
    party: string,
    dest: string,
  ) => t.log.push(`ensure:${map}:${party}:${dest}`),
  worldMapLeave: (_: unknown, p: any) => t.log.push(`leave:${p.map}`),
  worldMapJoin: (_: unknown, p: any) => t.log.push(`join:${p.map}`),
}));
vi.mock('./playerstatus', () => ({
  playerStatusReset: (p: any, opts: unknown) =>
    t.log.push({ reset: `${p.map}:${p.x},${p.y}`, opts }),
}));
vi.mock('./playerfov', () => ({
  playerFOVCalculate: (p: any) => t.log.push(`fov:${p.name}`),
}));
vi.mock('@lotr/characters', () => ({
  isDead: () => t.dead,
  isPlayer: (c: any) => !!c.username,
}));
vi.mock('@lotr/content', () => ({
  traitLevelValue: () => t.trait,
}));
vi.mock('@lotr/db', () => ({
  dbWorldMapBonusXPGet: () => t.bonusXP,
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: unknown, __: string, name: string) =>
    t.log.push(`effect:${name}`),
}));
vi.mock('@lotr/logger', () => ({
  consoleLog: (tag: string, msg: string) => t.log.push(`console:${tag}:${msg}`),
  logCrashContextEntry: () => {},
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: unknown, msg: { message: string }) =>
    t.log.push(`log:${msg.message}`),
  messageSendSimple: (_: unknown, msg: string) => t.log.push(`simple:${msg}`),
}));
vi.mock('@lotr/transmission', () => ({
  transmissionMovementPatchSend: (_: unknown, blank?: boolean) =>
    t.log.push(`patch:${!!blank}`),
  transmissionDataSendPlayer: (_: unknown, action: GameAction, data: any) =>
    t.log.push({ action, ...data }),
  transmissionSendResponseToAccount: (
    username: string,
    type: GameServerResponse,
    data: any,
  ) => t.log.push({ username, type, data }),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (name: string) => ({
    map: t.maps[name],
    state: t.states[name],
  }),
  worldMapIsDungeon: (name: string) => name.startsWith('Dungeon'),
  worldMapStateGetForCharacter: (c: any) => t.states[c.map],
  worldPartyIsInParty: () => t.inParty,
  worldPartyNameOf: (p: any) => p.party ?? '',
}));

const game = {} as IServerGame;

const makeMap = (name: string, over: Record<string, unknown> = {}) => ({
  name,
  width: 100,
  height: 100,
  respawnPoint: { map: name, x: 50, y: 51 },
  properties: {},
  mapDataJSON: `${name}-data`,
  canMemorize: true,
  canTeleport: () => true,
  ...over,
});

const makePlayer = (over: Record<string, unknown> = {}) =>
  ({
    name: 'Bob',
    username: 'bob',
    map: 'Town',
    x: 10,
    y: 11,
    party: 'P',
    respawnPoint: { map: 'Home', x: 7, y: 8 },
    ...over,
  }) as unknown as IPlayer;

beforeEach(() => {
  Object.assign(t, {
    log: [],
    maps: {
      Town: makeMap('Town'),
      Home: makeMap('Home'),
      'Dungeon1 (P)': makeMap('Dungeon1 (P)'),
    },
    states: {
      Town: makeState('Town'),
      Home: makeState('Home'),
      'Dungeon1 (P)': makeState('Dungeon1 (P)'),
    },
    inParty: false,
    bonusXP: false,
    trait: 0,
    dead: false,
  });
});

describe('teleportCharacterXYSet', () => {
  it('moves a character within the map and recalculates player fov', () => {
    const bob = makePlayer();
    teleportCharacterXYSet(bob, 20, 21);
    expect(bob).toMatchObject({ x: 20, y: 21 });
    expect(t.log).toEqual(['move@Town:10,11->20,21', 'fov:Bob']);

    t.log = [];
    const npc = { name: 'Orc', map: 'Town', x: 5, y: 5 } as never;
    teleportCharacterXYSet(npc, 6, 6);
    expect(t.log).toEqual(['move@Town:5,5->6,6']);
  });

  it('sends out of bounds teleports to the respawn point', () => {
    const edges: [number, number][] = [
      [97, 50],
      [3, 50],
      [50, 97],
      [50, 3],
    ];
    edges.forEach(([x, y]) => {
      t.log = [];
      const edger = makePlayer();
      teleportCharacterXYSet(edger, x, y);
      expect(edger).toMatchObject({ x: 50, y: 51 });
      expect(t.log[0]).toBe(
        `simple:This teleport has gone out of bounds to ${x}, ${y} - please report this to a GM.`,
      );
    });

    const bob = makePlayer();
    teleportCharacterXYSet(bob, 96, 96);
    teleportCharacterXYSet(bob, 4, 4);
    expect(bob).toMatchObject({ x: 4, y: 4 });
  });

  it('only sets coordinates without a map or state', () => {
    const lost = makePlayer({ map: 'Nowhere' });
    teleportCharacterXYSet(lost, 1, 2);
    expect(lost).toMatchObject({ x: 1, y: 2 });

    delete t.states['Town'];
    const bob = makePlayer();
    teleportCharacterXYSet(bob, 1, 2);
    expect(bob).toMatchObject({ x: 1, y: 2 });
    expect(t.log).toEqual([]);
  });
});

describe('teleport', () => {
  it('moves within the current map', () => {
    const bob = makePlayer();
    expect(teleport(game, bob, { x: 20, y: 21 })).toBe(true);
    expect(teleport(game, bob, { x: 22, y: 23, map: 'Town' })).toBe(true);
    expect(t.log).toEqual([
      'move@Town:10,11->20,21',
      'fov:Bob',
      { reset: 'Town:20,21', opts: { sendFOV: false } },
      'patch:false',
      'move@Town:20,21->22,23',
      'fov:Bob',
      { reset: 'Town:22,23', opts: { sendFOV: false } },
      'patch:false',
    ]);
  });

  it('changes maps in order', () => {
    const bob = makePlayer();
    expect(teleport(game, bob, { x: 30, y: 31, map: 'Home' })).toBe(true);
    expect(bob).toMatchObject({ map: 'Home', x: 30, y: 31 });
    expect(t.log).toEqual([
      'ensure:Home:P:Home',
      'leave:Town',
      'join:Home',
      'patch:true',
      'move@Home:10,11->30,31',
      { action: GameAction.GameSetMap, rawJSON: { map: 'Home-data' } },
      { reset: 'Home:30,31', opts: { sendFOV: false } },
      'patch:false',
    ]);
  });

  it('enters dungeon instances and adds map effects', () => {
    t.bonusXP = true;
    const bob = makePlayer();
    teleport(game, bob, { x: 30, y: 31, map: 'Dungeon1' });
    expect(bob.map).toBe('Dungeon1 (P)');
    expect(t.log[0]).toBe('ensure:Dungeon1:P:Dungeon1 (P)');
    expect(t.log.slice(-2)).toEqual([
      'effect:EtherManipulation',
      'effect:BonusGains',
    ]);
  });

  it('refuses missing or blocked maps', () => {
    const bob = makePlayer();
    expect(teleport(game, bob, { x: 1, y: 1, map: 'Nowhere' })).toBe(false);
    expect(t.log.at(-1)).toBe('log:Warning: map Nowhere does not exist.');

    delete t.states['Home'];
    expect(teleport(game, bob, { x: 1, y: 1, map: 'Home' })).toBe(false);
    t.states['Home'] = makeState('Home');

    t.maps['Home'].properties = { blockEntry: true };
    expect(teleport(game, bob, { x: 1, y: 1, map: 'Home' })).toBe(false);
    expect(t.log.at(-1)).toBe('log:That area is closed temporarily.');

    t.maps['Home'].properties = {
      blockEntry: true,
      blockEntryMessage: 'Go away.',
    };
    expect(teleport(game, bob, { x: 1, y: 1, map: 'Home' })).toBe(false);
    expect(t.log.at(-1)).toBe('log:Go away.');
    expect(bob.map).toBe('Town');
    expect(t.log.filter((x) => String(x).startsWith('leave'))).toEqual([]);
  });

  it('only removes a forcibly respawned player from the old state', () => {
    const bob = makePlayer({ isBeingForciblyRespawned: true });
    teleport(game, bob, { x: 30, y: 31, map: 'Home' });
    expect(t.log.slice(1, 3)).toEqual(['stateRemove:Bob@Town', 'join:Home']);
  });
});

describe('teleportToRespawnPoint', () => {
  it('sends the player to their respawn point', () => {
    const bob = makePlayer();
    teleportToRespawnPoint(game, bob);
    expect(bob).toMatchObject({ map: 'Home', x: 7, y: 8 });
  });
});

describe('teleportCanEnterMap', () => {
  it('needs a party for dungeons', () => {
    const bob = makePlayer();
    expect(teleportCanEnterMap(bob, 'Town')).toBe(true);
    expect(teleportCanEnterMap(bob, 'Dungeon1')).toBe(false);
    t.inParty = true;
    expect(teleportCanEnterMap(bob, 'Dungeon1')).toBe(true);
  });
});

describe('teleport locations', () => {
  it('allows 20 plus trait locations', () => {
    expect(teleportLocationsMax(makePlayer())).toBe(20);
    t.trait = 3;
    expect(teleportLocationsMax(makePlayer())).toBe(23);
  });

  it('memorizes a trimmed name once', () => {
    const bob = makePlayer();
    expect(teleportLocationMemorize(bob, ' A very long location name')).toBe(
      true,
    );
    expect(bob.teleportLocations).toEqual({
      'A very long lo': { x: 10, y: 11, map: 'Town' },
    });
    expect(teleportLocationMemorize(bob, ' A very long location')).toBe(false);
    expect(t.log).toEqual(['log:You already know a place by that name!']);
    expect(teleportLocationMemorize(bob, 'b')).toBe(true);
    expect(Object.keys(bob.teleportLocations)).toEqual(['A very long lo', 'b']);
  });

  it('refuses maps that block memorizing and full memories', () => {
    const bob = makePlayer();
    expect(teleportLocationMemorize(makePlayer({ map: 'Nowhere' }), 'a')).toBe(
      false,
    );

    t.maps['Town'].canMemorize = false;
    expect(teleportLocationMemorize(bob, 'a')).toBe(false);
    t.maps['Town'].canMemorize = true;
    t.maps['Town'].canTeleport = () => false;
    expect(teleportLocationMemorize(bob, 'a')).toBe(false);
    t.maps['Town'].canTeleport = () => true;
    expect(t.log).toEqual([
      'log:The surroundings swirl together in your head, making it hard to concentrate.',
      'log:The surroundings swirl together in your head, making it hard to concentrate.',
    ]);

    t.log = [];
    t.trait = -19;
    expect(teleportLocationMemorize(bob, 'a')).toBe(true);
    expect(teleportLocationMemorize(bob, 'b')).toBe(false);
    expect(t.log).toEqual([
      'log:You find it difficult to remember any more locations.',
    ]);
  });

  it('forgets known locations', () => {
    const bob = makePlayer({ teleportLocations: { a: {} } });
    expect(teleportLocationForget(bob, 'b')).toBe(false);
    expect(teleportLocationForget(bob, 'a')).toBe(true);
    expect(bob.teleportLocations).toEqual({});
    expect(teleportLocationForget(makePlayer(), 'a')).toBe(false);
  });

  it('offers to memorize when nothing is known', () => {
    teleportLocationsShow(makePlayer());
    expect(t.log).toEqual([
      'log:You have not memorized any locations to teleport to.',
      {
        username: 'bob',
        type: GameServerResponse.DialogChat,
        data: {
          message: 'You need to memorize a new location first.',
          displayTitle: 'No Teleports',
          options: [
            { text: 'Cancel', action: 'noop' },
            { text: 'Memorize New (0/20)', action: 'memorize' },
          ],
        },
      },
    ]);
  });

  it('lists known locations for the spell', () => {
    const bob = makePlayer({
      teleportLocations: { a: { map: 'Town' }, b: { map: 'Home' } },
    });
    teleportLocationsShow(bob, 'massteleport');
    teleportLocationsShow(bob);
    expect(t.log[0]).toBe(
      'log:Your teleports (2/20):<br>1: a - Town<br>2: b - Home',
    );
    expect(t.log[1]).toEqual({
      username: 'bob',
      type: GameServerResponse.DialogChat,
      data: {
        message: 'Teleport to where?',
        displayTitle: 'Teleport',
        width: '600px',
        options: [
          { text: 'Nowhere', action: 'noop' },
          { text: 'Forget Location', action: 'forget' },
          { text: 'Memorize New (2/20)', action: 'memorize' },
          { text: '"a" (Town)', action: 'cast massteleport a' },
          { text: '"b" (Home)', action: 'cast massteleport b' },
        ],
      },
    });
    expect((t.log[3] as any).data.options[3].action).toBe('cast teleport a');
  });
});

describe('teleportSuccor', () => {
  const succor = { map: 'Home', x: 3, y: 4 };

  it('whisks the player to the stored location', () => {
    const player = makePlayer();
    t.maps.Town.canSuccor = () => true;
    teleportSuccor(game, player, succor);
    expect(t.log[0]).toBe(
      'simple:You are whisked back to the place in your stored memories!',
    );
    expect(t.log.at(-1)).toBe('patch:false');
    expect([player.map, player.x, player.y]).toEqual(['Home', 3, 4]);
  });

  it('does nothing for the dead or on a missing map', () => {
    t.dead = true;
    teleportSuccor(game, makePlayer(), succor);
    t.dead = false;
    teleportSuccor(game, makePlayer({ map: 'Nowhere' }), succor);
    expect(t.log).toEqual([]);
  });

  it('turns to ash where succor is blocked', () => {
    t.maps.Town.canSuccor = () => false;
    const player = makePlayer();
    teleportSuccor(game, player, succor);
    expect(t.log).toEqual(['simple:The blob turns to ash in your hand!']);
    expect(player.map).toBe('Town');
  });

  it('refuses a succor missing any coordinate', () => {
    t.maps.Town.canSuccor = () => true;
    for (const bad of [
      { ...succor, map: '' },
      { ...succor, x: 0 },
      { ...succor, y: 0 },
    ]) {
      t.log = [];
      teleportSuccor(game, makePlayer(), bad);
      expect(t.log).toEqual([
        'simple:Your succor is not valid.',
        `console:PlayerHelper:DoSuccor:Bad Succor: ${JSON.stringify(bad)}`,
      ]);
    }
  });
});
