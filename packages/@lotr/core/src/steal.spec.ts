import type { ICharacter } from '@lotr/interfaces';
import { Skill, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { stealTry } from './steal';

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  settings: {} as Record<string, number>,
  rolls: [] as number[],
  stats: {} as Record<string, number>,
  skills: {} as Record<string, number>,
  bonus: [] as string[],
  traits: {} as Record<string, number>,
  hand: 'rightHand' as string | undefined,
}));

vi.mock('lodash', async (orig) => ({
  ...(await orig<{ default: object }>()).default,
  random: (lo: number, hi: number) => {
    t.log.push({ random: [lo, hi] });
    return t.rolls.shift() ?? lo;
  },
  sample: (list: unknown[]) => list[list.length - 1],
}));
vi.mock('@lotr/characters', () => ({
  getEmptyHand: () => t.hand,
  getSkillLevel: (c: ICharacter, skill: Skill) => {
    expect(skill).toBe(Skill.Thievery);
    return t.skills[c.name] ?? 0;
  },
  getStat: (c: ICharacter, stat: Stat) => t.stats[`${c.name}:${stat}`] ?? 0,
  isPlayer: (c: ICharacter) => !!(c as { username?: string }).username,
}));
vi.mock('@lotr/content', () => ({
  itemGet: (name: string) => ({ itemClass: name }),
  settingClassConfigGet: (cls: string, key: string) => {
    expect(key).toBe('hasStealBonus');
    return t.bonus.includes(cls);
  },
  settingGameGet: (cat: string, key: string) => {
    expect(cat).toBe('character');
    return t.settings[key];
  },
  traitLevelValue: (_: ICharacter, trait: string) => t.traits[trait] ?? 0,
  itemCreateGold: (value: number) => ({ name: 'Gold Coin', value }),
}));
vi.mock('@lotr/currency', () => ({
  getCurrency: (c: { gold: number }) => c.gold,
  loseCurrency: (c: { gold: number }, value: number) => {
    c.gold -= value;
  },
}));
vi.mock('@lotr/inventory', () => ({
  inventoryRemoveItemsFromSackByUUID: (c: ICharacter, uuids: string[]) =>
    t.log.push({ removed: uuids, from: c.name }),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (to: ICharacter, msg: object) =>
    t.log.push({ to: to.name, ...msg }),
  messageSendLogToRadius: (from: ICharacter, radius: number, msg: object) =>
    t.log.push({ radius, from: from.name, ...msg }),
}));
vi.mock('@lotr/equipment', () => ({
  equipmentSlotSet: (_: ICharacter, slot: string, item: unknown) =>
    t.log.push({ slot, item }),
}));
vi.mock('./agro', () => ({
  agroAdd: (a: ICharacter, b: ICharacter, amount: number) =>
    t.log.push({ agro: [a.name, b.name, amount] }),
}));
vi.mock('./playerskill', () => ({
  playerSkillTryGain: (c: ICharacter, skill: Skill, amount: number) =>
    t.log.push({ gain: [c.name, skill, amount] }),
}));

const makeChar = (
  name: string,
  over: Record<string, unknown> = {},
  sack: { name: string; uuid: string }[] = [],
) =>
  ({
    name,
    uuid: `${name}-id`,
    baseClass: 'Warrior',
    level: 10,
    gold: 0,
    items: { sack: { items: sack } },
    ...over,
  }) as unknown as ICharacter;

const thief = (over: Record<string, unknown> = {}) =>
  makeChar('Thief', { username: 'th', ...over });
const thwarted = (thiefName: string) => [
  { gain: ['Thief', Skill.Thievery, 1] },
  { agro: ['Thief', 'Mark', 1] },
  {
    to: 'Thief',
    message: 'Your stealing attempt was thwarted!',
    setTarget: 'Mark-id',
  },
  {
    to: 'Mark',
    message: `${thiefName} just tried to steal from you!`,
    setTarget: 'Thief-id',
  },
];

beforeEach(() => {
  Object.assign(t, {
    log: [],
    settings: {},
    rolls: [],
    stats: {},
    skills: { Thief: 10, Mark: 2 },
    bonus: [],
    traits: {},
    hand: 'rightHand',
  });
});

describe('stealTry', () => {
  it('finds nothing on targets without gold or items', async () => {
    await stealTry(thief(), makeChar('Mark'));
    expect(t.log).toEqual([
      { agro: ['Thief', 'Mark', 1] },
      {
        to: 'Thief',
        message: "You can't seem to find anything to take!",
        setTarget: 'Mark-id',
      },
    ]);
  });

  it('rolls between the skills, boosted for classes with a steal bonus', async () => {
    t.bonus = ['Thief'];
    t.rolls = [-100];
    await stealTry(
      thief({ baseClass: 'Thief' }),
      makeChar('Mark', { baseClass: 'Thief', gold: 10 }),
    );
    expect(t.log[0]).toEqual({ random: [-3, 15] });
    t.log = [];
    t.settings = { thiefBonusMultiplier: 2 };
    t.rolls = [-100];
    await stealTry(
      thief({ baseClass: 'Thief' }),
      makeChar('Mark', { gold: 10 }),
    );
    expect(t.log[0]).toEqual({ random: [-2, 20] });
  });

  it('is thwarted below the gold difficulty, naming a perceptive target', async () => {
    t.rolls = [1];
    t.stats = { [`Mark:${Stat.Perception}`]: 5, [`Thief:${Stat.Stealth}`]: 4 };
    await stealTry(thief(), makeChar('Mark', { gold: 10 }));
    expect(t.log.slice(1)).toEqual(thwarted('Thief'));
  });

  it('hides the thief from targets that do not out-perceive them', async () => {
    t.rolls = [1];
    t.stats = { [`Mark:${Stat.Perception}`]: 4, [`Thief:${Stat.Stealth}`]: 4 };
    await stealTry(thief(), makeChar('Mark', { gold: 10 }));
    expect(t.log.slice(1)).toEqual(thwarted('somebody'));
  });

  it('steals gold into an empty hand at the difficulty boundary', async () => {
    t.rolls = [2, 50];
    const mark = makeChar('Mark', { gold: 1000, level: 20 });
    await stealTry(thief(), mark);
    expect(t.log).toEqual([
      { random: [-2, 10] },
      { random: [7, 15] },
      { slot: 'rightHand', item: { name: 'Gold Coin', value: 500 } },
      {
        to: 'Thief',
        message: 'You stole 500 gold from Mark!',
        setTarget: 'Mark-id',
      },
      { gain: ['Thief', Skill.Thievery, 3] },
    ]);
    expect((mark as unknown as { gold: number }).gold).toBe(500);
  });

  it('uses the gold settings and caps the take', async () => {
    t.settings = {
      goldStealDifficulty: 5,
      stealSkillLower: 20,
      stealSkillUpper: 1,
    };
    t.traits = { ImprovedSteal: 1, NimbleFingers: 1 };
    t.rolls = [2, 1];
    await stealTry(thief(), makeChar('Mark', { gold: 30 }));
    expect(t.log[1]).toEqual({ random: [1, 11] });
    expect(t.log[2]).toEqual({
      slot: 'rightHand',
      item: { name: 'Gold Coin', value: 5 },
    });
    t.log = [];
    t.rolls = [1];
    t.traits = {};
    await stealTry(thief(), makeChar('Mark', { gold: 30 }));
    expect(t.log.slice(1)).toEqual(thwarted('somebody'));
  });

  it('never takes more gold than the target has, nor less than 1', async () => {
    t.rolls = [2, 100];
    await stealTry(thief(), makeChar('Mark', { gold: 3 }));
    expect(t.log[2]).toMatchObject({ item: { value: 3 } });
    t.log = [];
    t.skills = { Thief: 0, Mark: 0 };
    t.traits = { ImprovedSteal: 5 };
    t.rolls = [0, 1];
    await stealTry(thief(), makeChar('Mark', { gold: 50 }));
    expect(t.log[2]).toMatchObject({ item: { value: 1 } });
  });

  it('limits gold by skill, steal mod and nimble fingers', async () => {
    t.skills = { Thief: 1, Mark: 0 };
    t.rolls = [2, 100];
    await stealTry(thief(), makeChar('Mark', { gold: 100000 }));
    expect(t.log[2]).toMatchObject({ item: { value: 100 } });
    t.log = [];
    t.traits = { NimbleFingers: 2 };
    t.rolls = [2, 100];
    await stealTry(thief(), makeChar('Mark', { gold: 100000 }));
    expect(t.log[2]).toMatchObject({ item: { value: 600 } });
  });

  it('takes at least 5 gold from a skilled roll on a poor target', async () => {
    t.rolls = [2, 1];
    await stealTry(thief(), makeChar('Mark', { gold: 60 }));
    expect(t.log[2]).toMatchObject({ item: { value: 5 } });
  });

  it('needs an empty hand', async () => {
    t.hand = undefined;
    t.rolls = [50, 50];
    const mark = makeChar('Mark', { gold: 100 }, [{ name: 'Ring', uuid: 'r' }]);
    await stealTry(thief(), mark);
    expect(t.log).toHaveLength(2);
    expect((mark as unknown as { gold: number }).gold).toBe(100);
    t.log = [];
    t.rolls = [50];
    await stealTry(
      thief(),
      makeChar('Mark', {}, [{ name: 'Ring', uuid: 'r' }]),
    );
    expect(t.log).toHaveLength(1);
  });

  it('steals the sampled sack item when the target has no gold', async () => {
    t.rolls = [9];
    const sack = [
      { name: 'Ring', uuid: 'r' },
      { name: 'Bottle', uuid: 'b' },
    ];
    await stealTry(thief(), makeChar('Mark', {}, sack));
    expect(t.log).toEqual([
      { random: [-2, 10] },
      { removed: ['b'], from: 'Mark' },
      { slot: 'rightHand', item: sack[1] },
      {
        to: 'Thief',
        message: 'You stole a bottle from Mark!',
        setTarget: 'Mark-id',
      },
      { gain: ['Thief', Skill.Thievery, 3] },
    ]);
  });

  it('is thwarted below the item difficulty', async () => {
    t.rolls = [8];
    await stealTry(
      thief(),
      makeChar('Mark', {}, [{ name: 'Ring', uuid: 'r' }]),
    );
    expect(t.log.slice(1)).toEqual(thwarted('somebody'));
    t.log = [];
    t.settings = { itemStealDifficulty: 3 };
    t.rolls = [2];
    await stealTry(
      thief(),
      makeChar('Mark', {}, [{ name: 'Ring', uuid: 'r' }]),
    );
    expect(t.log).toContainEqual({ removed: ['r'], from: 'Mark' });
  });

  it('has npc thieves taunt nearby without gaining skill', async () => {
    t.rolls = [9];
    await stealTry(
      makeChar('Thief', { level: 1 }),
      makeChar('Mark', {}, [{ name: 'Ring', uuid: 'r' }]),
    );
    expect(t.log.at(-1)).toEqual({
      radius: 4,
      from: 'Thief',
      message: 'Thanks for the ring, Mark!',
    });
    expect(t.log.some((x) => 'gain' in (x as object))).toBe(false);
  });

  it('only gains skill from targets within the level range', async () => {
    const steal = async (level: number, markLevel: number) => {
      t.log = [];
      t.rolls = [9];
      await stealTry(
        thief({ level }),
        makeChar('Mark', { level: markLevel }, [{ name: 'Ring', uuid: 'r' }]),
      );
      return t.log.some((x) => 'gain' in (x as object));
    };
    expect(await steal(12, 10)).toBe(true);
    expect(await steal(13, 10)).toBe(false);
    t.settings = { stealLevelRangeForSkillGain: 5 };
    expect(await steal(14, 10)).toBe(true);
    expect(await steal(15, 10)).toBe(false);
  });
});
