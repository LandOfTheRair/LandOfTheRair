import type { Player } from '@lotr/db';
import type { IServerGame } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { playerTick } from './playertick';

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  canAct: true,
  speed: 0,
  learned: [] as string[],
  fromItem: false,
  effects: [] as string[],
  dead: false,
  map: undefined as Record<string, any> | undefined,
  holiday: false,
}));

vi.mock('@lotr/characters', () => ({
  canAct: () => t.canAct,
  getStat: (_: unknown, stat: string) => {
    t.log.push({ stat });
    return t.speed;
  },
  hasLearned: (_: unknown, name: string) => t.learned.includes(name),
  hasLearnedFromItem: (_: unknown, name: string) => {
    t.log.push({ fromItem: name });
    return t.fromItem;
  },
  isDead: () => t.dead,
  characterTick: (_: unknown, tick: number) => t.log.push({ charTick: tick }),
}));
vi.mock('@lotr/content', () => ({
  isHoliday: (name: string) => {
    t.log.push({ holiday: name });
    return t.holiday;
  },
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (_: unknown, name: string) => t.effects.includes(name),
}));
vi.mock('@lotr/logger', () => ({
  logCrashContextEntry: (_: unknown, msg: string) => t.log.push({ crash: msg }),
}));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: (_: unknown, msg: string) => t.log.push(msg),
}));
vi.mock('@lotr/transmission', () => ({
  transmissionPlayerPatchMarkDirty: () => t.log.push('dirty'),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (name: string) => {
    t.log.push({ map: name });
    return { map: t.map };
  },
}));
vi.mock('./itemuse', () => ({
  itemLearnedSkillAbuse: (_: unknown, name: string) => `effect:${name}`,
}));
vi.mock('./movement', () => ({
  movementDance: () => t.log.push('dance'),
}));
vi.mock('./playerskill', () => ({
  playerSkillFlag: (_: unknown, skills: string[]) =>
    t.log.push({ flag: skills }),
}));
vi.mock('./playerstatus', () => ({
  playerRespawnPointReset: () => t.log.push('respawnReset'),
}));
vi.mock('./teleport', () => ({
  teleportToRespawnPoint: () => t.log.push('toRespawn'),
}));

const game = {} as IServerGame;
const open = { getWallAt: () => false, getDenseDecorAt: () => false };

type Cmd = (() => void) & { args: Record<string, unknown> };
const cmd = (name: string, spell?: string): Cmd =>
  Object.assign(() => t.log.push(`run:${name}`), {
    args: { calledAlias: name, stringArgs: 'x y', spell },
  });

const makePlayer = (over: Record<string, unknown> = {}) =>
  ({
    username: 'bob',
    name: 'Bob',
    map: 'Town',
    x: 4,
    y: 5,
    skillTicks: 0,
    flaggedSkills: [],
    subscriptionTier: 0,
    isGM: false,
    actionQueue: { fast: [], slow: [] },
    ...over,
  }) as unknown as Player;

const quiet = (log: unknown[]) =>
  log.filter((x) => !(x as { map?: string })?.map);

beforeEach(() => {
  Object.assign(t, {
    log: [],
    canAct: true,
    speed: 0,
    learned: [],
    fromItem: false,
    effects: [],
    dead: false,
    map: undefined,
    holiday: false,
  });
});

describe('playerTick', () => {
  it('ticks the character and skill flags on slow ticks only', () => {
    const player = makePlayer({ skillTicks: 2, flaggedSkills: ['Sword'] });
    playerTick(game, player, 'slow', 9);
    expect(player.skillTicks).toBe(1);
    expect(quiet(t.log)).toEqual([
      { charTick: 9 },
      'dirty',
      { stat: Stat.ActionSpeed },
    ]);
    t.log = [];
    playerTick(game, player, 'slow', 10);
    expect(player.skillTicks).toBe(0);
    expect(quiet(t.log)).toContainEqual({ flag: [] });
    t.log = [];
    playerTick(game, player, 'fast', 11);
    expect(quiet(t.log)).toEqual([]);
  });

  it('keeps flags while none are set or ticks remain at zero', () => {
    const player = makePlayer({ skillTicks: 1 });
    playerTick(game, player, 'slow', 1);
    expect(player.skillTicks).toBe(0);
    playerTick(game, makePlayer({ flaggedSkills: ['Sword'] }), 'slow', 1);
    expect(t.log).not.toContainEqual({ flag: [] });
  });

  it('dances instead of acting when unable to act on slow ticks', () => {
    t.canAct = false;
    const player = makePlayer({ actionQueue: { slow: [cmd('a')] } });
    playerTick(game, player, 'slow', 1);
    expect(t.log).toEqual([{ charTick: 1 }, 'dirty', 'dance']);
    t.log = [];
    playerTick(game, player, 'fast', 2);
    expect(t.log).toEqual([{ map: 'Town' }]);
  });

  it('runs five fast commands per tick', () => {
    const queue = [1, 2, 3, 4, 5, 6].map((i) => cmd(`c${i}`));
    playerTick(game, makePlayer({ actionQueue: { fast: queue } }), 'fast', 1);
    expect(t.log.filter((x) => typeof x === 'string')).toEqual([
      'run:c1',
      'run:c2',
      'run:c3',
      'run:c4',
      'run:c5',
    ]);
    expect(t.log).toContainEqual({ crash: 'bob#Bob: c1 x y' });
    expect(queue).toHaveLength(1);
  });

  it('runs action speed slow commands, at least one', () => {
    const run = (speed: number) => {
      t.log = [];
      t.speed = speed;
      const queue = [1, 2, 3].map((i) => cmd(`c${i}`));
      playerTick(game, makePlayer({ actionQueue: { slow: queue } }), 'slow', 1);
      return queue.length;
    };
    expect(run(2)).toBe(1);
    expect(run(0)).toBe(2);
  });

  it('tolerates missing queues', () => {
    playerTick(game, makePlayer({ actionQueue: undefined }), 'fast', 1);
    playerTick(game, makePlayer({ actionQueue: {} }), 'fast', 1);
    expect(t.log).toEqual([{ map: 'Town' }, { map: 'Town' }]);
  });

  it('refuses unknown abilities', () => {
    const queue = [cmd('cast', 'fireball')];
    playerTick(game, makePlayer({ actionQueue: { fast: queue } }), 'fast', 1);
    expect(quiet(t.log).slice(1)).toEqual(['You do not know that ability!']);
  });

  it('runs known abilities and abuses items they came from', () => {
    t.learned = ['fireball'];
    const plain = cmd('cast', 'fireball');
    playerTick(game, makePlayer({ actionQueue: { fast: [plain] } }), 'fast', 1);
    expect(plain.args.overrideEffect).toBeUndefined();
    expect(t.log).toContainEqual({ fromItem: 'fireball' });
    t.fromItem = true;
    const item = cmd('cast', 'fireball');
    playerTick(game, makePlayer({ actionQueue: { fast: [item] } }), 'fast', 1);
    expect(item.args.overrideEffect).toBe('effect:fireball');
    expect(t.log).toContain('run:cast');
  });

  it('looks up prefixed abilities by their joined name', () => {
    t.fromItem = true;
    for (const prefix of ['stance', 'powerword', 'findfamiliar', 'song']) {
      t.learned = [`${prefix}x`];
      const c = cmd('cast', `${prefix} x`);
      playerTick(game, makePlayer({ actionQueue: { fast: [c] } }), 'fast', 1);
      expect(c.args.overrideEffect).toBe(`effect:${prefix}x`);
    }
    t.learned = ['otherx'];
    playerTick(
      game,
      makePlayer({ actionQueue: { fast: [cmd('cast', 'other x')] } }),
      'fast',
      1,
    );
    expect(t.log.at(-2)).toBe('You do not know that ability!');
  });

  it('prefers the second word when that ability is known', () => {
    t.fromItem = true;
    t.learned = ['x', 'stancex'];
    const c = cmd('cast', 'stance x');
    playerTick(game, makePlayer({ actionQueue: { fast: [c] } }), 'fast', 1);
    expect(c.args.overrideEffect).toBe('effect:x');
  });

  it('respawns players stuck in walls or dense decor', () => {
    t.map = { getWallAt: () => true, getDenseDecorAt: () => false };
    playerTick(game, makePlayer(), 'fast', 1);
    expect(quiet(t.log)).toEqual([
      'Whoops. Tell a GM "invalid loc" happened at 4, 5 on Town.',
      'toRespawn',
    ]);
    t.log = [];
    t.map = { getWallAt: () => false, getDenseDecorAt: () => true };
    playerTick(game, makePlayer(), 'fast', 1);
    expect(t.log).toContain('toRespawn');
  });

  it('leaves wall walkers, passwallers and the dead in walls', () => {
    t.map = { getWallAt: () => true, getDenseDecorAt: () => true };
    for (const effect of ['WallWalk', 'Passwall']) {
      t.effects = [effect];
      playerTick(game, makePlayer(), 'fast', 1);
    }
    t.effects = [];
    t.dead = true;
    playerTick(game, makePlayer(), 'fast', 1);
    expect(quiet(t.log)).toEqual([]);
  });

  it('removes non-subscribers from subscriber maps', () => {
    t.map = { ...open, subscriberOnly: true };
    playerTick(game, makePlayer({ subscriptionTier: 1 }), 'fast', 1);
    expect(quiet(t.log)).toEqual([]);
    playerTick(game, makePlayer(), 'fast', 1);
    expect(quiet(t.log)).toEqual([
      "This location is subscriber only, you'll have to come back later!",
      'respawnReset',
      'toRespawn',
    ]);
  });

  it('removes non-GMs from inactive holiday maps', () => {
    t.map = { ...open, holiday: 'Halloween' };
    playerTick(game, makePlayer({ isGM: true }), 'fast', 1);
    t.holiday = true;
    playerTick(game, makePlayer(), 'fast', 1);
    expect(quiet(t.log)).toEqual([
      { holiday: 'Halloween' },
      { holiday: 'Halloween' },
    ]);
    t.log = [];
    t.holiday = false;
    playerTick(game, makePlayer(), 'fast', 1);
    expect(quiet(t.log)).toEqual([
      { holiday: 'Halloween' },
      'This location is not active during this time of year!',
      'toRespawn',
    ]);
  });
});
