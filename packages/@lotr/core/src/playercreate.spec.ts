import type { Account } from '@lotr/db';
import { ObjectId, Player, PlayerLockers } from '@lotr/db';
import { Allegiance, BaseClass } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { playerCreate } from './playercreate';

const t = vi.hoisted(() => ({
  log: [] as string[],
  settings: {} as Record<string, number | undefined>,
}));

vi.mock('@lotr/content', () => ({
  itemCreate: (name: string) => ({ name }),
  settingGameGet: (_: string, key: string) => t.settings[key],
}));
vi.mock('@lotr/characters', () => ({
  characterRoll: () => ({
    gold: 500,
    stats: { str: 14 },
    skills: { staff: 200 },
    items: { rightHand: { name: 'Staff' } },
  }),
  healToFull: () => t.log.push('heal'),
}));
vi.mock('./playerlevel', () => ({
  playerClassBecome: (_: unknown, baseClass: string) =>
    t.log.push(`class ${baseClass}`),
}));
vi.mock('./playersave', () => ({
  playerSave: async (p: Player) => {
    t.log.push(`save ${p.name}`);
  },
}));
vi.mock('@lotr/db', () => {
  class Entity {}
  let id = 0;
  return {
    Player: class {
      allegianceReputation = {};
    },
    PlayerLockers: Entity,
    ObjectId: class {
      id = ++id;
    },
    dbPlayerDelete: async (p: Player) => {
      t.log.push(`delete ${p.name}`);
    },
    dbPlayerPopulate: async (p: Player) => {
      Object.assign(p, {
        items: { equipment: {}, sack: { items: [] } },
        traits: {},
        lockers: { populated: true },
      });
    },
  };
});

const options = {
  slot: 1,
  name: 'Newbie',
  allegiance: Allegiance.Pirates,
  baseclass: BaseClass.Mage,
  gender: 'female' as const,
  weapons: 'Staves',
};

const makeOldPlayer = (charSlot: number, exp: number) => {
  const lockers = new PlayerLockers();
  lockers._id = new ObjectId();
  return Object.assign(new Player(), {
    charSlot,
    exp,
    lockers,
    name: `Old${charSlot}`,
    skills: { mace: 5000 },
  });
};

const makeAccount = (players: unknown[]) =>
  ({ _id: new ObjectId(), players }) as Account;

beforeEach(() => {
  t.log = [];
  t.settings = { baseXP: 1000, baseRep: 400 };
});

describe('playerCreate in an empty slot', () => {
  it('gives the rolled character its starting values', async () => {
    const account = makeAccount([null, makeOldPlayer(0, 99999)]);
    const player = await playerCreate(account, options);

    expect(player).toMatchObject({
      _account: account._id,
      charSlot: 1,
      name: 'Newbie',
      allegiance: Allegiance.Pirates,
      baseClass: BaseClass.Mage,
      gender: 'female',
      currency: { gold: 500 },
      stats: { str: 14 },
      skills: { staff: 200 },
      paidSkills: {},
      exp: 1000,
      traits: { tp: 2 },
    });
    expect(player.allegianceReputation[Allegiance.Pirates]).toBe(400);
    expect(player.items).toEqual({
      equipment: { rightHand: { name: 'Staff' } },
      sack: { items: [{ name: 'Newbie Book' }] },
    });
    expect(player.lockers).toBeInstanceOf(PlayerLockers);
    expect(player._lockers).toBe((player.lockers as PlayerLockers)._id);
  });

  it('deletes nobody, and saves the character last', async () => {
    const other = makeOldPlayer(0, 99999);
    const account = makeAccount([null, other]);
    const player = await playerCreate(account, options);

    expect(t.log).toEqual(['class Mage', 'heal', 'save Newbie']);
    expect(account.players).toEqual([null, other, player]);
  });

  it('falls back to 1000 xp and 500 reputation without settings', async () => {
    t.settings = {};
    const player = await playerCreate(makeAccount([]), options);

    expect(player.exp).toBe(1000);
    expect(player.allegianceReputation[Allegiance.Pirates]).toBe(500);
  });
});

describe('playerCreate over an old character', () => {
  it('keeps half the xp, the skills and the locker', async () => {
    const old = makeOldPlayer(1, 5001);
    const player = await playerCreate(makeAccount([old]), options);

    expect(player.exp).toBe(2500);
    expect(player.paidSkills).toBe(old.skills);
    expect(player.skills).toEqual({ staff: 200 });
    expect(player.lockers).toBe(old.lockers);
    expect(player._lockers).toBe(old.lockers._id);
  });

  it('never starts below the base xp', async () => {
    const account = makeAccount([makeOldPlayer(1, 1500)]);
    expect((await playerCreate(account, options)).exp).toBe(1000);
  });

  it('deletes the old character first and takes it off the account', async () => {
    const other = makeOldPlayer(0, 0);
    const account = makeAccount([makeOldPlayer(1, 0), other]);
    const player = await playerCreate(account, options);

    expect(t.log[0]).toBe('delete Old1');
    expect(account.players).toEqual([other, player]);
  });
});
