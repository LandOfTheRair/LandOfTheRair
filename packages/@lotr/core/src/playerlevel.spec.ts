import type { IPlayer } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  log: [] as string[],
  config: {} as Record<string, unknown>,
  stats: {} as Record<string, number>,
}));

vi.mock('lodash', () => ({
  random: (min: number, max: number) => {
    state.log.push(`random:${min}:${max}`);
    return max;
  },
}));
vi.mock('@lotr/characters', () => ({
  achievementsCheckAll: () => state.log.push('achievements'),
  characterPermanentStatGain: (_: IPlayer, stat: string, value: number) =>
    state.log.push(`gain:${stat}:${value}`),
  getStat: (_: IPlayer, stat: string) => state.stats[stat] ?? 0,
}));
vi.mock('@lotr/content', () => ({
  settingClassConfigGet: (baseClass: string, key: string) =>
    state.config[`${baseClass}:${key}`],
}));
vi.mock('@lotr/equipment', () => ({
  characterRecalculateEverything: () => state.log.push('recalc'),
}));
vi.mock('@lotr/exp', () => ({
  calculateSkillXPRequiredForLevel: (level: number) => level * 100,
  calculateXPRequiredForLevel: (level: number) => level * 1000,
}));
vi.mock('@lotr/guilds', () => ({
  guildPlayerSet: () => state.log.push('guildSet'),
  guildPlayerSync: () => state.log.push('guildSync'),
}));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: (_: IPlayer, message: string) =>
    state.log.push(`msg:${message}`),
}));
vi.mock('./traits', () => ({
  traitLearn: (_: IPlayer, trait: string, recalc: boolean) =>
    state.log.push(`learn:${trait}:${recalc}`),
}));

import {
  playerClassBecome,
  playerLevelStatsGain,
  playerLevelUpTry,
} from './playerlevel';

const makePlayer = (opts: Partial<Record<string, number>> = {}) =>
  ({
    baseClass: 'Mage',
    level: opts['level'] ?? 1,
    highestLevel: opts['highestLevel'] ?? 1,
    exp: opts['exp'] ?? 0,
    mp: { maximum: 5, current: 5 },
    stats: { mp: 5 },
    skills: {},
    traits: { tp: 0 },
  }) as unknown as IPlayer;

beforeEach(() => {
  state.log = [];
  state.stats = { [Stat.CON]: 10, INT: 20 };
  state.config = {
    'Mage:baseMP': 30,
    'Mage:levelup': {
      hp: {
        base: 1,
        randomConBonusMultiplier: 2,
        randomConDivisor: 4,
        bonusConDivisor: 5,
      },
      mp: {
        base: 2,
        statUsed: 'INT',
        randomMultiplier: 3,
        randomDivisor: 4,
      },
    },
  };
});

describe('playerClassBecome', () => {
  it('sets the class and mp, then resets guild props', () => {
    const p = makePlayer();
    playerClassBecome(p, 'Mage' as never);
    expect(p.baseClass).toBe('Mage');
    expect(p.mp).toEqual({ maximum: 30, current: 0 });
    expect(p.stats.mp).toBe(30);
    expect(p.skills).toEqual({});
    expect(state.log).toEqual(['guildSet', 'guildSync']);
  });

  it('learns the class trait, passing the recalculate flag', () => {
    state.config['Mage:learnedTrait'] = 'Focus';
    playerClassBecome(makePlayer(), 'Mage' as never);
    playerClassBecome(makePlayer(), 'Mage' as never, false);
    expect(state.log).toEqual([
      'learn:Focus:true',
      'guildSet',
      'guildSync',
      'learn:Focus:false',
      'guildSet',
      'guildSync',
    ]);
  });

  it('starts restoration casters at skill level one', () => {
    state.config['Mage:castSkill'] = 'restoration';
    const p = makePlayer();
    playerClassBecome(p, 'Mage' as never);
    expect(p.skills).toEqual({ restoration: 100 });
  });

  it('starts conjuration casters at skill level one', () => {
    state.config['Mage:castSkill'] = 'conjuration';
    const p = makePlayer();
    playerClassBecome(p, 'Mage' as never);
    expect(p.skills).toEqual({ conjuration: 100 });
  });

  it('reads the trait and cast skill from the new class', () => {
    state.config['Thief:baseMP'] = 0;
    state.config['Thief:learnedTrait'] = 'Sneak';
    const p = makePlayer();
    playerClassBecome(p, 'Thief' as never);
    expect(state.log[0]).toBe('learn:Sneak:true');
  });
});

describe('playerLevelStatsGain', () => {
  it('gains hp and mp from the class levelup config', () => {
    playerLevelStatsGain(makePlayer());
    expect(state.log).toEqual([
      'random:1:5',
      'gain:hp:7',
      'msg:You gained 7 max HP!',
      'random:2:60',
      'gain:mp:65',
      'msg:You gained 65 max MP!',
      'recalc',
    ]);
  });

  it('defaults the con bonus divisor to two', () => {
    const config = state.config['Mage:levelup'] as {
      hp: Record<string, number | undefined>;
    };
    config.hp['bonusConDivisor'] = undefined;
    playerLevelStatsGain(makePlayer());
    expect(state.log[1]).toBe('gain:hp:10');
  });

  it('skips gains that round to zero and mp for classes with no base mp', () => {
    state.stats = { [Stat.CON]: 0, INT: 0 };
    const config = state.config['Mage:levelup'] as {
      hp: Record<string, number>;
      mp: Record<string, number>;
    };
    config.hp['base'] = 0;
    config.mp['base'] = 0;
    playerLevelStatsGain(makePlayer());
    expect(state.log).toEqual(['random:0:0', 'random:0:0', 'recalc']);
  });

  it('skips mp that rounds to zero even with base mp', () => {
    state.stats = { [Stat.CON]: 10, INT: 0 };
    playerLevelStatsGain(makePlayer());
    expect(state.log.some((l) => l.startsWith('gain:mp'))).toBe(false);
  });

  it('skips mp when the class has no base mp even with a stat', () => {
    const config = state.config['Mage:levelup'] as {
      mp: Record<string, number>;
    };
    config.mp['base'] = 0;
    playerLevelStatsGain(makePlayer());
    expect(state.log.some((l) => l.startsWith('gain:mp'))).toBe(false);
  });
});

describe('playerLevelUpTry', () => {
  it('does not level past the trainer max', () => {
    const p = makePlayer({ level: 5, exp: 99999 });
    playerLevelUpTry(p, 5);
    expect(p.level).toBe(5);
    expect(state.log).toEqual(['achievements', 'guildSync']);
  });

  it('defaults the max level to zero', () => {
    const p = makePlayer({ level: 1, exp: 99999 });
    playerLevelUpTry(p);
    expect(p.level).toBe(1);
  });

  it('needs enough exp for the next level', () => {
    const p = makePlayer({ level: 1, exp: 1999 });
    playerLevelUpTry(p, 10);
    expect(p.level).toBe(1);
    expect(state.log).toEqual(['achievements', 'guildSync']);
  });

  it('gains one new level with a trait point and stats', () => {
    const p = makePlayer({ level: 1, highestLevel: 1, exp: 99999 });
    playerLevelUpTry(p, 10);
    expect(p.level).toBe(2);
    expect(p.highestLevel).toBe(2);
    expect(p.traits.tp).toBe(1);
    expect(state.log.includes('recalc')).toBe(true);
    expect(state.log.slice(-2)).toEqual(['achievements', 'guildSync']);
  });

  it('treats reaching the highest level as a regained level', () => {
    const p = makePlayer({ level: 1, highestLevel: 2, exp: 2000 });
    playerLevelUpTry(p, 10);
    expect(p.level).toBe(2);
    expect(p.traits.tp).toBe(0);
  });

  it('regains an old level without points or stats', () => {
    const p = makePlayer({ level: 1, highestLevel: 5, exp: 2000 });
    playerLevelUpTry(p, 10);
    expect(p.level).toBe(2);
    expect(p.highestLevel).toBe(5);
    expect(p.traits.tp).toBe(0);
    expect(state.log).toEqual(['achievements', 'guildSync']);
  });
});
