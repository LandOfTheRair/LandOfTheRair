import type { ICharacter, IServerGame } from '@lotr/interfaces';
import {
  DamageClass,
  Direction,
  ObjectType,
  SoundEffect,
  Stat,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  movementDance,
  movementFaceTowards,
  movementMoveRandomly,
  movementMoveTowards,
  movementPathfind,
  movementSettingsLoad,
  movementStepsTake,
  movementTeleportInteractableCanUse,
  movementTeleportInteractableDestinationGet,
} from './movement';

interface Obj {
  type?: string;
  name?: string;
  density?: boolean;
  properties?: any;
}

const m = vi.hoisted(() => ({
  log: [] as unknown[],
  walls: new Set<string>(),
  fluids: new Set<string>(),
  dense: {} as Record<string, Obj>,
  opaque: {} as Record<string, Obj>,
  interactables: {} as Record<string, Obj>,
  events: {} as Record<string, Obj>,
  tags: {} as Record<string, { x: number; y: number }>,
  path: [] as Array<{ x: number; y: number }>,
  noMap: false,
  noState: false,
  effects: new Set<string>(),
  traits: {} as Record<string, number>,
  settings: {} as Record<string, number>,
  move: 4,
  doorOpens: true,
  trap: undefined as unknown,
  flags: {} as Record<string, boolean>,
  quests: {} as Record<string, any>,
  teleportOk: true,
  random: [] as number[],
}));

const k = (x: number, y: number) => `${x},${y}`;

vi.mock('lodash', async (orig) => {
  const lodash = (await orig<{ default: object }>()).default;
  return {
    ...lodash,
    random: (lo: number, hi: number) => {
      m.log.push(`random:${lo},${hi}`);
      return m.random.shift() ?? 0;
    },
  };
});
vi.mock('@lotr/characters', () => ({
  achievementEarn: (_: unknown, a: string) => m.log.push(`achieve:${a}`),
  addStatistic: (_: unknown, __: string, n: number) => m.log.push(`steps:${n}`),
  getStat: (_: unknown, stat: Stat) => (stat === Stat.Move ? m.move : 0),
  hasHeldItem: (_: unknown, item: string, hand: string) =>
    !!m.flags[`held:${item}:${hand}`],
  isPlayer: (c: { isPlayer?: boolean }) => !!c.isPlayer,
}));
vi.mock('@lotr/content', () => ({
  isHoliday: (h: string) => !!m.flags[`holiday:${h}`],
  settingGameGet: (cat: string, key: string) => m.settings[`${cat}.${key}`],
  traitLevel: (_: unknown, t: string) => m.traits[t] ?? 0,
  traitLevelValue: (_: unknown, t: string) => m.traits[t] ?? 0,
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (_: unknown, e: string) => m.effects.has(e),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: unknown, __: string, e: string) => m.log.push(`effect:${e}`),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: unknown, msg: { message: string }) =>
    m.log.push(`msg:${msg.message}`),
}));
vi.mock('@lotr/premium', () => ({
  isAtLeastTester: () => !!m.flags.tester,
  isPlayerSubscribed: () => !!m.flags.subscribed,
}));
vi.mock('@lotr/quests', () => ({
  questHas: (_: unknown, q: string) => !!m.quests[`has:${q}`],
  questIsPermanentlyComplete: (_: unknown, q: string) =>
    !!m.quests[`perm:${q}`],
  questProgressGet: (_: unknown, q: string) => m.quests[`progress:${q}`],
}));
vi.mock('@lotr/transmission', () => ({
  transmissionMovementPatchSend: () => m.log.push('patch'),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    map: m.noMap
      ? undefined
      : {
          width: 20,
          height: 20,
          name: map,
          findPath: (x: number, y: number, tx: number, ty: number) => {
            m.log.push(`path:${x},${y}->${tx},${ty}`);
            return m.path.length > 0 ? [...m.path] : undefined;
          },
          getWallAt: (x: number, y: number) => m.walls.has(k(x, y)),
          getFluidAt: (x: number, y: number) => m.fluids.has(k(x, y)),
          getInteractableOrDenseObject: (x: number, y: number) =>
            m.dense[k(x, y)],
          getOpaqueDecorAt: (x: number, y: number) => m.opaque[k(x, y)],
          getInteractableAt: (x: number, y: number) => m.interactables[k(x, y)],
          getInteractableOfTypeAt: (x: number, y: number) => m.events[k(x, y)],
          getTeleportTagRef: (t: string) => m.tags[`${map}:${t}`],
        },
    state: m.noState
      ? undefined
      : {
          moveNPCOrPlayer: (c: ICharacter, o: { oldX: number; oldY: number }) =>
            m.log.push(`moved:${o.oldX},${o.oldY}->${c.x},${c.y}`),
        },
  }),
  worldMapStateGetForCharacter: () => ({
    handleEvent: (e: string) => m.log.push(`event:${e}`),
  }),
  worldPartyIsInParty: () => !!m.flags.party,
}));
vi.mock('./interaction', () => ({
  interactionDoorTryOpen: (_: unknown, d: Obj) => {
    m.log.push(`door:${d.name}`);
    return m.doorOpens;
  },
}));
vi.mock('./locker', () => ({
  lockerOpen: (_: unknown, n: string) => m.log.push(`locker:${n}`),
}));
vi.mock('./playerstatus', () => ({
  playerStatusReset: (_: unknown, o: unknown) => m.log.push({ status: o }),
}));
vi.mock('./teleport', () => ({
  teleport: (_: unknown, __: unknown, loc: unknown) => {
    m.log.push({ teleport: loc });
    return m.teleportOk;
  },
  teleportCanEnterMap: (_: unknown, map: string) => !m.flags[`noenter:${map}`],
}));
vi.mock('./worldmaps', () => ({
  worldMapsCanInitDungeonSpawners: () => !m.flags.notReady,
  worldMapsLoadPercentageGet: () => '42%',
}));

vi.mock('./trap', () => ({
  trapGet: (map: string, x: number, y: number) => {
    m.log.push(`trapAt:${map}:${x},${y}`);
    return m.trap;
  },
  trapTrigger: () => m.log.push('trap'),
}));

vi.mock('./combat', () => ({
  combatOnesidedDamageDeal: (_: unknown, __: unknown, o: unknown) =>
    m.log.push({ damage: o }),
}));

const game = {} as unknown as IServerGame;

const char = (over: Record<string, unknown> = {}) =>
  ({
    map: 'Town',
    x: 5,
    y: 5,
    dir: Direction.North,
    hp: { current: 50, maximum: 100 },
    ...over,
  }) as unknown as ICharacter & { isPlayer?: boolean; baseClass?: string };

beforeEach(() => {
  Object.assign(m, {
    log: [],
    walls: new Set(),
    fluids: new Set(),
    dense: {},
    opaque: {},
    interactables: {},
    events: {},
    tags: {},
    path: [],
    noMap: false,
    noState: false,
    effects: new Set(),
    traits: {},
    settings: {},
    move: 4,
    doorOpens: true,
    trap: undefined,
    flags: {},
    quests: {},
    teleportOk: true,
    random: [],
  });
  movementSettingsLoad();
});

describe('movementFaceTowards', () => {
  it('turns toward the target and maps diagonals to west or east', () => {
    const c = char();
    movementFaceTowards(c, { x: 5, y: 5 });
    expect(c.dir).toBe(Direction.North);
    movementFaceTowards(c, { x: 5, y: 7 });
    expect(c.dir).toBe(Direction.South);
    movementFaceTowards(c, { x: 7, y: 7 });
    expect(c.dir).toBe(Direction.East);
    movementFaceTowards(c, { x: 3, y: 3 });
    expect(c.dir).toBe(Direction.West);
  });
});

describe('movementStepsTake', () => {
  it('fails without a map or state', () => {
    m.noMap = true;
    expect(movementStepsTake(game, char(), [{ x: 1, y: 0 }])).toBe(false);
    m.noMap = false;
    m.noState = true;
    expect(movementStepsTake(game, char(), [{ x: 1, y: 0 }])).toBe(false);
    expect(m.log).toEqual([]);
  });

  it('walks steps, faces each one and updates the map', () => {
    const c = char();
    expect(
      movementStepsTake(game, c, [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ]),
    ).toBe(true);
    expect([c.x, c.y, c.dir]).toEqual([6, 6, Direction.South]);
    expect(m.log).toEqual(['trapAt:Town:6,6', 'moved:5,5->6,6']);
  });

  it('clamps steps to the map edge and stops when it cannot move', () => {
    const c = char({ x: 20, y: 0 });
    expect(
      movementStepsTake(game, c, [
        { x: 1, y: -1 },
        { x: -1, y: 0 },
      ]),
    ).toBe(false);
    expect([c.x, c.y]).toEqual([20, 0]);

    const d = char({ x: 19, y: 1 });
    movementStepsTake(game, d, [{ x: 5, y: -5 }]);
    expect([d.x, d.y]).toEqual([20, 0]);
  });

  it('stops at walls unless wall walking or passing a passable wall', () => {
    m.walls.add(k(6, 5));
    const c = char();
    expect(movementStepsTake(game, c, [{ x: 1, y: 0 }])).toBe(false);
    expect(c.x).toBe(5);

    m.effects.add('Passwall');
    m.opaque[k(6, 5)] = { type: 'Wall' };
    expect(movementStepsTake(game, c, [{ x: 1, y: 0 }])).toBe(false);
    m.opaque[k(6, 5)] = { type: ObjectType.PassableWall };
    expect(movementStepsTake(game, c, [{ x: 1, y: 0 }])).toBe(true);
    expect(c.x).toBe(6);

    m.effects = new Set(['WallWalk']);
    m.walls.add(k(7, 5));
    expect(movementStepsTake(game, c, [{ x: 1, y: 0 }])).toBe(true);
    expect(c.x).toBe(7);
  });

  it('wall walkers still bump into dense objects', () => {
    m.effects.add('WallWalk');
    m.walls.add(k(6, 5));
    m.dense[k(6, 5)] = { density: true, type: 'Tree' };
    const c = char();
    expect(movementStepsTake(game, c, [{ x: 1, y: 0 }])).toBe(false);
    expect(c.x).toBe(5);
  });

  it('opens doors and stops at closed ones and dense objects', () => {
    m.dense[k(6, 5)] = { density: true, type: ObjectType.Door, name: 'd1' };
    m.dense[k(7, 5)] = { density: false, type: 'Tree' };
    m.dense[k(8, 5)] = { density: true, type: 'Tree' };
    const c = char();
    const steps = [
      { x: 1, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 0 },
    ];
    expect(movementStepsTake(game, c, steps)).toBe(false);
    expect(c.x).toBe(7);
    expect(m.log[0]).toBe('door:d1');

    m.doorOpens = false;
    const d = char();
    expect(movementStepsTake(game, d, steps)).toBe(false);
    expect(d.x).toBe(5);
  });

  it('keeps aquatic npcs in water but not players', () => {
    m.fluids.add(k(5, 6));
    const fish = char({ aquaticOnly: true });
    expect(movementStepsTake(game, fish, [{ x: 0, y: 1 }])).toBe(true);
    expect(movementStepsTake(game, fish, [{ x: 0, y: 1 }])).toBe(false);
    expect(fish.y).toBe(6);

    const p = char({ aquaticOnly: true, isPlayer: true });
    expect(movementStepsTake(game, p, [{ x: 1, y: 0 }])).toBe(true);
  });

  it('fires off and on events between tiles', () => {
    m.events[k(5, 5)] = { properties: { offEvent: 'leave' } };
    m.events[k(6, 5)] = { properties: { onEvent: 'enter', offEvent: 'x' } };
    m.events[k(7, 5)] = { properties: {} };
    const c = char();
    movementStepsTake(game, c, [
      { x: 1, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 0 },
    ]);
    expect(m.log.filter((l) => `${l}`.startsWith('event'))).toEqual([
      'event:leave',
      'event:enter',
      'event:x',
    ]);
  });

  it('resets player status, sends a patch and handles interactables', () => {
    m.interactables[k(6, 5)] = { type: 'Locker', name: 'L1' };
    const p = char({ isPlayer: true });
    movementStepsTake(game, p, [{ x: 1, y: 0 }]);
    expect(m.log).toEqual([
      { status: { sendFOV: false } },
      'patch',
      'locker:L1',
      'trapAt:Town:6,5',
      'moved:5,5->6,5',
    ]);

    m.log = [];
    movementStepsTake(game, char(), [{ x: 1, y: 0 }]);
    expect(m.log).toEqual(['trapAt:Town:6,5', 'moved:5,5->6,5']);
  });

  it('triggers traps unless the walker has gentle step', () => {
    m.trap = { uuid: 't' };
    movementStepsTake(game, char(), [{ x: 1, y: 0 }]);
    expect(m.log).toContain('trap');

    m.log = [];
    m.traits.GentleStep = 1;
    movementStepsTake(game, char(), [{ x: 1, y: 0 }]);
    expect(m.log).not.toContain('trap');
  });
});

describe('teleport interactables', () => {
  const tele = (properties: any, type = 'Teleport') => ({ type, properties });

  it('teleports with effect, achievement and message', () => {
    m.interactables[k(6, 5)] = tele({
      teleportX: 1,
      teleportY: 2,
      teleportMap: 'Field',
      applyEffect: 'Daze',
      giveAchievement: 'Explorer',
      teleportMessage: 'Whoosh',
    });
    movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
    expect(m.log.slice(2, 6)).toEqual([
      { teleport: { x: 1, y: 2, map: 'Field' } },
      'effect:Daze',
      'achieve:Explorer',
      'msg:Whoosh',
    ]);
  });

  it('does nothing more when the teleport fails or has no properties', () => {
    m.teleportOk = false;
    m.interactables[k(6, 5)] = tele({
      teleportX: 1,
      teleportY: 2,
      teleportMessage: 'W',
    });
    movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
    expect(m.log[3]).toBe('trapAt:Town:6,5');

    m.log = [];
    m.interactables[k(6, 5)] = { type: 'Teleport' };
    movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
    expect(m.log[2]).toBe('trapAt:Town:6,5');
  });

  it('skips optional extras and blocked portals', () => {
    m.interactables[k(6, 5)] = tele({ teleportX: 1, teleportY: 2 });
    movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
    expect(m.log.slice(2, 4)).toEqual([
      { teleport: { x: 1, y: 2, map: 'Town' } },
      'trapAt:Town:6,5',
    ]);

    m.log = [];
    m.interactables[k(6, 5)] = tele({
      teleportX: 1,
      teleportY: 2,
      requireClass: 'Warrior',
    });
    movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
    expect(m.log.slice(2, 4)).toEqual([
      "msg:You can't quite figure out how to navigate this.",
      'trapAt:Town:6,5',
    ]);
  });

  it('reports a severed portal', () => {
    m.interactables[k(6, 5)] = tele({ teleportX: 1 });
    movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
    expect(m.log[2]).toBe(
      'msg:It seems this portal is active, but the connection is severed.',
    );
  });

  it('deals fall damage by percent, setting or fleet of foot', () => {
    const fall = (props: any) => {
      m.log = [];
      m.interactables[k(6, 5)] = tele(
        { teleportX: 1, teleportY: 2, ...props },
        'Fall',
      );
      movementStepsTake(game, char({ isPlayer: true }), [{ x: 1, y: 0 }]);
      return m.log.find((l: any) => l.damage) as any;
    };
    const opts = (damage: number) => ({
      damage: {
        damage,
        damageClass: DamageClass.Physical,
        damageMessage: "You've fallen!",
        suppressIfNegative: true,
        overrideSfx: SoundEffect.CombatHitMelee,
      },
    });
    expect(fall({})).toEqual(opts(15));
    expect(fall({ damagePercent: 33 })).toEqual(opts(33));
    m.settings['character.fallDamagePercent'] = 7;
    expect(fall({})).toEqual(opts(7));
    m.effects.add('FleetOfFoot');
    expect(fall({ damagePercent: 50 })).toEqual(opts(1));
  });

  it('checks each requirement with its message', () => {
    const p = char({ isPlayer: true, baseClass: 'Mage' }) as any;
    const can = (props: any) => {
      m.log = [];
      return movementTeleportInteractableCanUse(p, { properties: props });
    };
    expect(can({})).toBe(true);

    expect(can({ requireTester: true })).toBe(false);
    expect(m.log).toEqual(['msg:This area is under construction!']);
    m.flags.tester = true;
    expect(can({ requireTester: true })).toBe(true);

    expect(can({ subscriberOnly: true })).toBe(false);
    expect(m.log).toEqual([
      "msg:You found an easter egg! Sadly, it's spoiled.",
    ]);
    m.flags.subscribed = true;
    expect(can({ subscriberOnly: true })).toBe(true);

    expect(can({ requireParty: true })).toBe(false);
    expect(m.log).toEqual([
      'msg:You must gather your party before venturing forth.',
    ]);
    m.flags.party = true;
    expect(can({ requireParty: true })).toBe(true);

    m.flags.notReady = true;
    expect(can({ requireWorldInit: true })).toBe(false);
    expect(m.log).toEqual([
      'msg:The ether is not yet ready to receive you! (42%)',
    ]);
    m.flags.notReady = false;
    expect(can({ requireWorldInit: true })).toBe(true);

    expect(can({ requireHoliday: 'Xmas' })).toBe(false);
    expect(m.log).toEqual([
      'msg:That location is only seasonally open during "Xmas"!',
    ]);
    m.flags['holiday:Xmas'] = true;
    expect(can({ requireHoliday: 'Xmas' })).toBe(true);

    m.flags['noenter:Hell'] = true;
    expect(can({ teleportMap: 'Hell' })).toBe(false);
    expect(m.log).toEqual(['msg:You cannot enter this area!']);
    expect(can({ teleportMap: 'Field' })).toBe(true);

    expect(can({ requireHeld: 'Key' })).toBe(false);
    m.flags['held:Key:left'] = true;
    expect(can({ requireHeld: 'Key' })).toBe(true);
    m.flags = { 'held:Key:right': true };
    expect(can({ requireHeld: 'Key' })).toBe(true);

    expect(can({ requireClass: 'Warrior' })).toBe(false);
    expect(m.log).toEqual([
      "msg:You can't quite figure out how to navigate this.",
    ]);
    expect(can({ requireClass: 'Mage' })).toBe(true);
  });

  it('checks quest requirements', () => {
    const p = char({ isPlayer: true }) as any;
    const can = (props: any) =>
      movementTeleportInteractableCanUse(p, { properties: props });

    expect(can({ requireQuest: 'Q' })).toBe(false);
    m.quests['has:Q'] = true;
    expect(can({ requireQuest: 'Q' })).toBe(true);
    expect(can({ requireQuest: 'Q', requireQuestProgress: 'step' })).toBe(
      false,
    );
    m.quests['progress:Q'] = { step: false };
    expect(can({ requireQuest: 'Q', requireQuestProgress: 'step' })).toBe(
      false,
    );
    m.quests['progress:Q'] = { step: true };
    expect(can({ requireQuest: 'Q', requireQuestProgress: 'step' })).toBe(true);
    m.quests = { 'perm:Q': true };
    expect(can({ requireQuest: 'Q', requireQuestProgress: 'step' })).toBe(true);

    expect(can({ requireQuestComplete: 'R' })).toBe(false);
    m.quests['perm:R'] = true;
    expect(can({ requireQuestComplete: 'R' })).toBe(true);
  });

  it('finds the destination by tag or coordinates', () => {
    const p = char() as any;
    const dest = (props: any) =>
      movementTeleportInteractableDestinationGet(p, { properties: props });
    m.tags['Field:gate'] = { x: 9, y: 8 };
    expect(dest({ teleportTag: 'gate', teleportTagMap: 'Field' })).toEqual({
      x: 9,
      y: 8,
      map: 'Field',
    });
    expect(
      dest({ teleportTag: 'nope', teleportTagMap: 'Field' }),
    ).toBeUndefined();
    expect(dest({ teleportTag: 'gate', teleportX: 1, teleportY: 2 })).toEqual({
      x: 1,
      y: 2,
      map: 'Town',
    });
    expect(dest({ teleportX: 1, teleportY: 2, teleportMap: 'Field' })).toEqual({
      x: 1,
      y: 2,
      map: 'Field',
    });
    expect(dest({ teleportX: 1, teleportMap: 'Field' })).toBeUndefined();
    expect(dest({ teleportY: 2 })).toBeUndefined();
  });
});

describe('movementPathfind', () => {
  it('rejects missing or invalid offsets and zero move', () => {
    expect(movementPathfind(game, char(), { xDiff: NaN, yDiff: 1 })).toBe(
      false,
    );
    expect(movementPathfind(game, char(), { xDiff: 1, yDiff: NaN })).toBe(
      false,
    );
    expect(
      movementPathfind(game, char(), { xDiff: undefined, yDiff: 1 } as any),
    ).toBe(false);
    expect(
      movementPathfind(game, char(), { xDiff: 1, yDiff: undefined } as any),
    ).toBe(false);
    m.move = 0;
    expect(movementPathfind(game, char(), { xDiff: 1, yDiff: 1 })).toBe(false);
    m.move = 4;
    m.noMap = true;
    expect(movementPathfind(game, char(), { xDiff: 1, yDiff: 1 })).toBe(false);
    expect(m.log).toEqual([]);
  });

  it('clamps the target, caps steps by move and counts player steps', () => {
    m.path = [
      { x: 1, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 0 },
    ];
    m.move = 2;
    const p = char({ isPlayer: true });
    expect(movementPathfind(game, p, { xDiff: 10, yDiff: -10 })).toBe(true);
    expect(m.log[0]).toBe('path:5,5->9,1');
    expect(p.x).toBe(7);
    expect(m.log.at(-1)).toBe('steps:2');

    m.log = [];
    m.settings['character.maxMove'] = 2;
    movementSettingsLoad();
    movementPathfind(game, char(), { xDiff: -10, yDiff: 10 });
    expect(m.log[0]).toBe('path:5,5->3,7');
    expect(m.log).not.toContain('steps:2');
  });

  it('treats no path as no steps', () => {
    const p = char({ isPlayer: true });
    expect(movementPathfind(game, p, { xDiff: 1, yDiff: 0 })).toBe(true);
    expect(m.log.at(-1)).toBe('steps:0');
  });

  it('moves towards a target by offset', () => {
    m.path = [{ x: -1, y: 0 }];
    movementMoveTowards(game, char(), { x: 2, y: 7 });
    expect(m.log[0]).toBe('path:5,5->2,7');
  });
});

describe('movementMoveRandomly', () => {
  it('takes random steps and skips none', () => {
    m.random = [1, 0, 0, 1];
    const c = char();
    movementMoveRandomly(game, c, 2);
    expect([c.x, c.y]).toEqual([6, 6]);

    m.log = [];
    movementMoveRandomly(game, char(), 0);
    expect(m.log).toEqual([]);
  });
});

describe('movementDance', () => {
  it('only dances with divine dancing, by a random offset in range', () => {
    movementDance(game, char());
    expect(m.log).toEqual([]);

    m.traits.DivineDancing = 2;
    m.random = [2, -1];
    m.path = [{ x: 1, y: 0 }];
    const c = char();
    movementDance(game, c);
    expect(m.log.slice(0, 3)).toEqual([
      'random:-2,2',
      'random:-2,2',
      'path:5,5->7,4',
    ]);
    expect(c.x).toBe(6);
  });
});
