import type { IPlayer, IServerGame } from '@lotr/interfaces';
import { Direction, ItemClass, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { playerRestore } from './playerrestore';

const r = vi.hoisted(() => ({
  log: [] as unknown[],
  corpse: undefined as { uuid: string } | undefined,
  states: {} as Record<string, any>,
  props: undefined as Record<string, unknown> | undefined,
  settings: {} as Record<string, number>,
  traits: {} as Record<string, number>,
  roll: true,
}));

vi.mock('./teleport', () => ({
  teleport: (_: unknown, p: any, loc: unknown) => {
    r.log.push({ teleport: loc });
    r.log.push(p.hp.current > 0 ? 'alive' : 'dead');
  },
  teleportToRespawnPoint: () => r.log.push('respawn'),
}));
vi.mock('@lotr/characters', () => ({
  isDead: (p: any) => p.hp.current <= 0,
  statLosePermanent: (_: unknown, stat: Stat, n: number) =>
    r.log.push(`lose:${stat}:${n}`),
}));
vi.mock('@lotr/content', () => ({
  settingGameGet: (cat: string, key: string) => r.settings[`${cat}.${key}`],
  traitLevelValue: (_: unknown, trait: string) => r.traits[trait] ?? 0,
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: unknown, __: string, name: string, opts: unknown) =>
    r.log.push({ add: name, opts }),
  effectRemoveByName: (_: unknown, name: string) =>
    r.log.push(`remove:${name}`),
}));
vi.mock('@lotr/equipment', () => ({
  equipmentEffectsTryCast: () => r.log.push('equipCast'),
}));
vi.mock('@lotr/ground', () => ({
  corpseRefGet: () => r.corpse,
  corpseRemove: (c: { uuid: string }) => r.log.push(`corpseRemove:${c.uuid}`),
  corpsePlayerRemove: (u: string) => r.log.push(`corpsePlayerRemove:${u}`),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: unknown, m: { message: string }) =>
    r.log.push(`log:${m.message}`),
}));
vi.mock('@lotr/rng', () => ({
  oneInX: (n: number) => {
    r.log.push(`roll:${n}`);
    return r.roll;
  },
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    map: r.props ? { properties: r.props } : undefined,
    state: r.states[map],
  }),
}));

const game = {} as IServerGame;

const groundState = (name: string) => ({
  removeItemFromGround: (x: number, y: number, cls: ItemClass, uuid: string) =>
    r.log.push(`ground:${name}:${x},${y}:${cls}:${uuid}`),
});

const makePlayer = (over: Record<string, unknown> = {}) =>
  ({
    username: 'bob',
    map: 'Town',
    x: 3,
    y: 4,
    dir: Direction.North,
    hp: { current: 0, maximum: 100 },
    stats: { [Stat.STR]: 10, [Stat.AGI]: 10 },
    ...over,
  }) as unknown as IPlayer;

const tail = [
  'equipCast',
  { add: 'LimitedInvulnerability', opts: { effect: { duration: 3 } } },
];

beforeEach(() => {
  Object.assign(r, {
    log: [],
    corpse: undefined,
    states: { Town: groundState('Town'), Field: groundState('Field') },
    props: undefined,
    settings: {},
    traits: {},
    roll: true,
  });
});

describe('playerRestore', () => {
  it('only clears corpse tracking for a living player', () => {
    const bob = makePlayer({ hp: { current: 5, maximum: 100 } });
    playerRestore(game, bob);
    expect(r.log).toEqual(['corpsePlayerRemove:bob']);
    expect(bob.hp.current).toBe(5);
  });

  it('removes the corpse from the old and the new spot', () => {
    r.corpse = { uuid: 'c1' };
    playerRestore(game, makePlayer({ hp: { current: 5, maximum: 100 } }), {
      x: 7,
      y: 8,
      map: 'Field',
    });
    expect(r.log).toEqual([
      `ground:Town:3,4:${ItemClass.Corpse}:c1`,
      `ground:Field:7,8:${ItemClass.Corpse}:c1`,
      'corpseRemove:c1',
      'corpsePlayerRemove:bob',
    ]);

    r.log = [];
    playerRestore(game, makePlayer({ hp: { current: 5, maximum: 100 } }), {
      x: 7,
      y: 8,
    });
    expect(r.log).toEqual([
      `ground:Town:3,4:${ItemClass.Corpse}:c1`,
      'corpseRemove:c1',
      'corpsePlayerRemove:bob',
    ]);
  });

  it('revives in place with bonus hp and removes Dead before moving', () => {
    r.traits['EtherRecombobulation'] = 0.25;
    const bob = makePlayer();
    playerRestore(game, bob, { x: 7, y: 8, map: 'Field' });
    expect(bob.hp.current).toBe(26);
    expect(bob.dir).toBe(Direction.South);
    expect(r.log).toEqual([
      'corpsePlayerRemove:bob',
      'remove:Dead',
      { teleport: { x: 7, y: 8, map: 'Field' } },
      'alive',
      ...tail,
    ]);
  });

  it('caps bonus hp at maximum hp', () => {
    r.traits['EtherRecombobulation'] = 3;
    const bob = makePlayer();
    playerRestore(game, bob);
    expect(bob.hp.current).toBe(101);
  });

  it('sends the player to their respawn point', () => {
    playerRestore(game, makePlayer(), { x: 7, y: 8 });
    expect(r.log).toEqual([
      'corpsePlayerRemove:bob',
      'remove:Dead',
      'respawn',
      ...tail,
    ]);
  });

  it('kicks to the map kick point when fully set up', () => {
    r.props = { respawnKick: true, kickMap: 'Jail', kickX: 2, kickY: 3 };
    playerRestore(game, makePlayer());
    expect(r.log[2]).toEqual({ teleport: { x: 2, y: 3, map: 'Jail' } });

    const partial = [
      { respawnKick: false, kickMap: 'Jail', kickX: 2, kickY: 3 },
      { respawnKick: true, kickX: 2, kickY: 3 },
      { respawnKick: true, kickMap: 'Jail', kickY: 3 },
      { respawnKick: true, kickMap: 'Jail', kickX: 2 },
    ];
    partial.forEach((props) => {
      r.log = [];
      r.props = props;
      playerRestore(game, makePlayer());
      expect(r.log[2]).toBe('respawn');
    });
  });

  it('extends invulnerability by setting and trait', () => {
    r.settings['character.defaultInvulnDuration'] = 5;
    r.traits['RecombobulativeBarrier'] = 2;
    playerRestore(game, makePlayer());
    expect(r.log.at(-1)).toEqual({
      add: 'LimitedInvulnerability',
      opts: { effect: { duration: 7 } },
    });
  });

  it('rots strength and agility above the threshold', () => {
    playerRestore(game, makePlayer(), { shouldRot: true });
    expect(r.log.slice(-5)).toEqual([
      'log:You feel a churning sensation...',
      'roll:5',
      `lose:${Stat.STR}:1`,
      'roll:5',
      `lose:${Stat.AGI}:1`,
    ]);

    r.log = [];
    r.settings = {
      'corpse.rotStatThreshold': 10,
      'corpse.rotStrLossChance': 7,
      'corpse.rotAgiLossChance': 9,
    };
    playerRestore(
      game,
      makePlayer({ stats: { [Stat.STR]: 11, [Stat.AGI]: 10 } }),
      { shouldRot: true },
    );
    expect(r.log.slice(-3)).toEqual([
      'log:You feel a churning sensation...',
      'roll:7',
      `lose:${Stat.STR}:1`,
    ]);

    r.log = [];
    playerRestore(
      game,
      makePlayer({ stats: { [Stat.STR]: 10, [Stat.AGI]: 11 } }),
      { shouldRot: true },
    );
    expect(r.log.slice(-3)).toEqual([
      'log:You feel a churning sensation...',
      'roll:9',
      `lose:${Stat.AGI}:1`,
    ]);

    r.log = [];
    r.settings = {};
    r.roll = false;
    playerRestore(game, makePlayer({ stats: { [Stat.AGI]: 10 } }), {
      shouldRot: true,
    });
    expect(r.log.slice(-2)).toEqual([
      'log:You feel a churning sensation...',
      'roll:5',
    ]);

    r.log = [];
    playerRestore(game, makePlayer({ stats: undefined }), { shouldRot: true });
    expect(r.log.at(-1)).toBe('log:You feel a churning sensation...');
  });
});
