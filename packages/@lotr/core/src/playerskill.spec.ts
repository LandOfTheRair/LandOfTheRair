import type { IPlayer } from '@lotr/interfaces';
import { Skill, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  playerSkillCanGainOnMap,
  playerSkillFlag,
  playerSkillGainCurrent,
  playerSkillGain,
  playerSkillLose,
  playerSkillTryGain,
} from './playerskill';

const k = vi.hoisted(() => ({
  log: [] as string[],
  dead: false,
  player: true,
  statBonus: 0,
  eventBonus: 0,
  premium: (n: number) => n,
  maxSkill: 1000,
  maxMapSkill: 100 as number | undefined,
  levelOf: (n: number) => Math.floor(n / 10),
  settings: {} as Record<string, any>,
}));

vi.mock('@lotr/characters', () => ({
  achievementsCheckAll: () => k.log.push('achievements'),
  getStat: (_: unknown, stat: Stat) =>
    stat === Stat.SkillBonusPercent ? k.statBonus : 0,
  isDead: () => k.dead,
  isPlayer: () => k.player,
}));
vi.mock('@lotr/content', () => ({
  settingGameGet: (cat: string, key: string) => k.settings[`${cat}.${key}`],
  settingGetMaxSkillExp: () => k.maxSkill,
}));
vi.mock('@lotr/exp', () => ({
  calcSkillLevelForCharacter: (p: IPlayer, skill: Skill) =>
    k.levelOf(p.skills[skill.toLowerCase() as Skill] ?? 0),
}));
vi.mock('@lotr/premium', () => ({
  premiumSkillGained: (_: unknown, n: number) => k.premium(n),
}));
vi.mock('@lotr/world', () => ({
  worldEventStatGet: (stat: Stat) =>
    stat === Stat.SkillBonusPercent ? k.eventBonus : 0,
  worldGetMapAndState: () => ({
    map:
      k.maxMapSkill === undefined ? undefined : { maxSkillExp: k.maxMapSkill },
  }),
}));

const makePlayer = (skills: Record<string, number> = {}, paid = {}) =>
  ({ map: 'Town', skills, paidSkills: paid }) as unknown as IPlayer;

beforeEach(() => {
  Object.assign(k, {
    log: [],
    dead: false,
    player: true,
    statBonus: 0,
    eventBonus: 0,
    premium: (n: number) => n,
    maxSkill: 1000,
    maxMapSkill: 100,
    levelOf: (n: number) => Math.floor(n / 10),
    settings: {},
  });
});

describe('playerSkillCanGainOnMap', () => {
  it('compares the skill to the map cap', () => {
    expect(playerSkillCanGainOnMap(makePlayer(), Skill.Sword)).toBe(true);
    expect(
      playerSkillCanGainOnMap(makePlayer({ sword: 99 }), Skill.Sword),
    ).toBe(true);
    expect(
      playerSkillCanGainOnMap(makePlayer({ sword: 100 }), Skill.Sword),
    ).toBe(false);
    k.maxMapSkill = undefined;
    expect(playerSkillCanGainOnMap(makePlayer(), Skill.Sword)).toBe(false);
  });
});

describe('playerSkillGain', () => {
  it('adds skill, defaulting to martial', () => {
    const p = makePlayer({ sword: 5 });
    playerSkillGain(p, Skill.Sword, 3);
    expect(p.skills[Skill.Sword.toLowerCase() as Skill]).toBe(8);
    playerSkillGain(p, undefined as unknown as Skill, 4);
    expect(p.skills[Skill.Martial.toLowerCase() as Skill]).toBe(4);
  });

  it('blocks gains but not losses for the dead', () => {
    k.dead = true;
    const p = makePlayer({ sword: 5 });
    playerSkillGain(p, Skill.Sword, 3);
    expect(p.skills).toEqual({ sword: 5 });
    playerSkillGain(p, Skill.Sword, 1);
    expect(p.skills).toEqual({ sword: 5 });
    playerSkillLose(p, Skill.Sword, 2);
    expect(p.skills).toEqual({ sword: 3 });
  });

  it('applies stat and event bonus percents, also to small gains', () => {
    k.statBonus = 30;
    k.eventBonus = 25;
    const p = makePlayer();
    playerSkillGain(p, Skill.Sword, 10);
    expect(p.skills['sword' as Skill]).toBe(15.5);

    const q = makePlayer();
    playerSkillGain(q, Skill.Sword, 1);
    expect(q.skills['sword' as Skill]).toBe(1.55);
  });

  it('doubles skill while paid skill remains, then premium and cleaning', () => {
    const p = makePlayer({}, { [Skill.Sword]: 5 });
    playerSkillGain(p, Skill.Sword, 4);
    expect(p.paidSkills[Skill.Sword]).toBe(1);
    expect(p.skills['sword' as Skill]).toBe(8);

    k.premium = (n) => n + 0.4;
    const q = makePlayer({}, { [Skill.Sword]: 0 });
    playerSkillGain(q, Skill.Sword, 4);
    expect(q.paidSkills[Skill.Sword]).toBe(0);
    expect(q.skills['sword' as Skill]).toBe(4.4);

    k.premium = () => NaN;
    const r = makePlayer({ sword: 3 });
    playerSkillGain(r, Skill.Sword, 4);
    expect(r.skills['sword' as Skill]).toBe(3);
  });

  it('clamps between zero and the max skill', () => {
    k.maxSkill = 50;
    const p = makePlayer({ sword: 45 });
    playerSkillGain(p, Skill.Sword, 10);
    expect(p.skills['sword' as Skill]).toBe(50);
    playerSkillGain(p, Skill.Sword, -80);
    expect(p.skills['sword' as Skill]).toBe(0);
  });

  it('checks achievements when a player reaches a multiple of five', () => {
    playerSkillGain(makePlayer({ sword: 45 }), Skill.Sword, 5);
    expect(k.log).toEqual(['achievements']);

    k.log = [];
    playerSkillGain(makePlayer({ sword: 35 }), Skill.Sword, 10);
    playerSkillGain(makePlayer({ sword: 51 }), Skill.Sword, 1);
    expect(k.log).toEqual([]);

    k.player = false;
    playerSkillGain(makePlayer({ sword: 45 }), Skill.Sword, 5);
    expect(k.log).toEqual([]);
  });
});

describe('playerSkillLose', () => {
  it('removes skill', () => {
    const p = makePlayer({ sword: 10 });
    playerSkillLose(p, Skill.Sword, 3);
    expect(p.skills['sword' as Skill]).toBe(7);
  });
});

describe('playerSkillTryGain', () => {
  it('gains fully below the map cap and only one point at it', () => {
    const p = makePlayer({ sword: 10 });
    playerSkillTryGain(p, Skill.Sword, 20);
    expect(p.skills['sword' as Skill]).toBe(30);

    const q = makePlayer({ sword: 100 });
    playerSkillTryGain(q, Skill.Sword, 20);
    expect(q.skills['sword' as Skill]).toBe(101);
  });
});

describe('playerSkillFlag', () => {
  it('flags one or many skills and sets skill ticks', () => {
    const p = makePlayer() as IPlayer & { flaggedSkills: Skill[] };
    playerSkillFlag(p, Skill.Sword);
    expect(p.flaggedSkills).toEqual([Skill.Sword]);
    expect(p.skillTicks).toBe(30);

    k.settings['character.skillActiveTicks'] = 12;
    playerSkillFlag(p, [Skill.Sword, Skill.Mace]);
    expect(p.flaggedSkills).toEqual([Skill.Sword, Skill.Mace]);
    expect(p.skillTicks).toBe(12);

    p.skillTicks = 0;
    playerSkillFlag(p, []);
    expect(p.flaggedSkills).toEqual([]);
    expect(p.skillTicks).toBe(0);
  });

  it('ignores non-players', () => {
    k.player = false;
    const p = makePlayer();
    playerSkillFlag(p, Skill.Sword);
    expect(p.flaggedSkills).toBeUndefined();
  });
});

describe('playerSkillGainCurrent', () => {
  const gains = (flagged: Skill[] | undefined, n: number) => {
    const p = makePlayer();
    p.flaggedSkills = flagged as Skill[];
    playerSkillGainCurrent(p, n);
    return p.skills;
  };

  it('splits gains across one to four flagged skills', () => {
    expect(gains(undefined, 100)).toEqual({});
    expect(gains([], 100)).toEqual({});
    expect(gains([Skill.Sword], 100)).toEqual({ sword: expect.closeTo(100) });
    expect(gains([Skill.Sword, Skill.Mace], 100)).toEqual({
      sword: expect.closeTo(75),
      mace: expect.closeTo(25),
    });
    expect(gains([Skill.Sword, Skill.Mace, Skill.Dagger], 100)).toEqual({
      sword: expect.closeTo(55),
      mace: expect.closeTo(25),
      dagger: expect.closeTo(20),
    });
    expect(
      gains([Skill.Sword, Skill.Mace, Skill.Dagger, Skill.Axe], 100),
    ).toEqual({
      sword: expect.closeTo(45),
      mace: expect.closeTo(25),
      dagger: expect.closeTo(15),
      axe: expect.closeTo(15),
    });
  });

  it('uses the skill gain settings', () => {
    k.settings = {
      'skillgain.one': [2],
      'skillgain.two': [3, 4],
      'skillgain.three': [5, 6, 7],
      'skillgain.four': [8, 9, 10, 11],
    };
    k.maxMapSkill = 100000;
    k.maxSkill = 100000;
    expect(gains([Skill.Sword], 10)).toEqual({ sword: 20 });
    expect(gains([Skill.Sword, Skill.Mace], 10)).toEqual({
      sword: 30,
      mace: 40,
    });
    expect(gains([Skill.Sword, Skill.Mace, Skill.Dagger], 10)).toEqual({
      sword: 50,
      mace: 60,
      dagger: 70,
    });
    expect(
      gains([Skill.Sword, Skill.Mace, Skill.Dagger, Skill.Axe], 10),
    ).toEqual({ sword: 80, mace: 90, dagger: 100, axe: 110 });
  });
});
