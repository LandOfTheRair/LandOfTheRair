import type { Account, Player } from '@lotr/db';
import type { IStatusEffect } from '@lotr/interfaces';
import { BaseClass, GuildRole } from '@lotr/interfaces';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playerMigrate } from './playermigrate';

interface TestGuild {
  _id: { toHexString: () => string };
  tag: string;
  motd: string;
}

const t = vi.hoisted(() => ({
  log: [] as string[],
  guilds: [] as TestGuild[],
  items: {} as Record<string, unknown>,
}));

vi.mock('@lotr/content', () => ({
  effectExists: (name: string) => !name.startsWith('Removed'),
  traitGet: (name: string) => !name.startsWith('Removed'),
  itemGet: (name: string) => t.items[name],
}));
vi.mock('@lotr/characters', () => ({
  achievementsCheckAll: () => t.log.push('achievements'),
  traitRunesLearnedOnly: (p: Player, runes: string[]) =>
    runes.map((rune) => (p.learnedRunes.includes(rune) ? rune : null)),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: Player, __: string, name: string) =>
    t.log.push(`effect ${name}`),
}));
vi.mock('@lotr/guilds', () => ({
  guildByIdGet: (id: string) =>
    t.guilds.find((g) => g._id.toHexString() === id),
  guildByTagGet: (tag: string) => t.guilds.find((g) => g.tag === tag),
  guildMemberAdd: (g: TestGuild, _: Player, role: GuildRole) =>
    t.log.push(`join ${g.tag} ${role}`),
  guildPlayerSet: () => t.log.push('guild set'),
  guildPlayerSync: () => t.log.push('guild sync'),
  guildUpdateSendToPlayer: () => t.log.push('guild send'),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: Player, { message }: { message: string }) =>
    t.log.push(message),
}));
vi.mock('@lotr/premium', () => ({ getSubscriptionTier: () => 3 }));
vi.mock('@lotr/quests', () => ({
  questRecalculateKillsAndStats: () => t.log.push('quests'),
}));
vi.mock('@lotr/transmission', () => ({
  wsSendToSocket: (name: string) => t.log.push(`guild reset ${name}`),
}));
vi.mock('./traits', () => ({
  traitsReset: () => t.log.push('traits reset'),
}));

const NOW = 1_000_000;

const makeAccount = (props: Partial<Account> = {}) =>
  ({
    username: 'user',
    isGameMaster: false,
    isTester: false,
    ...props,
  }) as Account;

const makeGuild = (tag: string, motd = ''): TestGuild => ({
  _id: { toHexString: () => `${tag}-id` },
  tag,
  motd,
});

const makeEffect = (effectName: string, props = {}) =>
  ({ effectName, endsAt: 5, ...props }) as IStatusEffect;

const migrate = (props: object, account = makeAccount()): Player => {
  const player = { traits: { tp: 1, traitsLearned: {} }, ...props } as Player;
  playerMigrate(player, account);
  return player;
};

beforeEach(() => {
  t.log = [];
  t.guilds = [];
  t.items = { Sword: {}, Rune: {} };
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('old save formats', () => {
  it('fills in missing fields and keeps the ones that are set', () => {
    const player = migrate({ exp: 50, name: 'Old', stats: { mp: 70 } });

    expect(player).toMatchObject({ exp: 50, name: 'Old', level: 1 });
    expect(player.uuid).not.toBe('');
    expect(player.stats).toEqual({ mp: 70, mpregen: 1 });
  });

  it('keeps 0 max mp, but fills it in when missing', () => {
    expect(migrate({ stats: { mp: 0 } }).stats.mp).toBe(0);
    expect(migrate({ stats: {} }).stats.mp).toBe(100);
  });

  it('replaces other zeroes with the defaults too', () => {
    const player = migrate({ exp: 0, stats: { mp: 70, mpregen: 0 } });
    expect(player.exp).toBe(1000);
    expect(player.stats).toEqual({ mp: 70, mpregen: 1 });
  });

  it('adds missing effect lists and account storage', () => {
    const player = migrate({ effects: { _hash: {} }, accountLockers: {} });

    expect(player.effects).toEqual({
      _hash: {},
      buff: [],
      debuff: [],
      incoming: [],
      outgoing: [],
    });
    expect(player.accountLockers).toEqual({
      lockers: { Shared: { items: [] } },
      pouch: { items: [] },
      materials: {},
    });
  });

  it('reads hp and mp from __current', () => {
    const player = migrate({
      hp: { minimum: 0, maximum: 90, __current: 33 },
      mp: { minimum: 0, maximum: 50, current: 4 },
    });

    expect(player.hp).toEqual({ minimum: 0, maximum: 90, current: 33 });
    expect(player.mp).toEqual({ minimum: 0, maximum: 50, current: 4 });
  });
});

describe('traits and runes', () => {
  it('resets traits only with no points and nothing learned', () => {
    migrate({ traits: { tp: 0, traitsLearned: {} } });
    expect(t.log).toContain('traits reset');

    t.log = [];
    migrate({ traits: { tp: 0, traitsLearned: { Dodge: 1 } } });
    migrate({ traits: { tp: 1, traitsLearned: {} } });
    expect(t.log).not.toContain('traits reset');
  });

  it('removes traits that no longer exist', () => {
    const traitsLearned = { Dodge: 1, RemovedTrait: 2 };
    const player = migrate({ traits: { tp: 1, traitsLearned } });
    expect(player.traits.traitsLearned).toEqual({ Dodge: 1 });
  });

  it('drops runes that are gone, for another class, or above the level', () => {
    t.items = {
      Open: { trait: { restrict: [] } },
      Mine: { trait: { restrict: [BaseClass.Mage] } },
      Theirs: { trait: { restrict: [BaseClass.Thief] } },
      AtLevel: { requirements: { level: 10 } },
      TooHigh: { requirements: { level: 11 } },
    };
    const player = migrate({
      baseClass: BaseClass.Mage,
      level: 10,
      learnedRunes: ['Open', 'Gone', 'Mine', 'Theirs', 'AtLevel', 'TooHigh'],
      runes: ['Theirs', 'Open'],
    });

    expect(player.learnedRunes).toEqual(['Open', 'Mine', 'AtLevel']);
    expect(player.runes).toEqual([null, 'Open']);
  });
});

describe('effects', () => {
  it('removes effects that no longer exist', () => {
    const player = migrate({
      effects: {
        buff: [makeEffect('Haste'), makeEffect('RemovedBuff')],
        _hash: {
          Haste: makeEffect('Haste'),
          RemovedBuff: makeEffect('RemovedBuff'),
        },
      },
    });

    expect(player.effects.buff).toEqual([makeEffect('Haste')]);
    expect(Object.keys(player.effects._hash)).toEqual(['Haste']);
  });

  it('restarts timers from the time left and relinks the effect', () => {
    const player = migrate({
      effects: {
        buff: [makeEffect('Haste', { _ticksLeft: 30 }), makeEffect('Glow')],
        _hash: { Haste: makeEffect('Haste') },
      },
    });

    const [haste, glow] = player.effects.buff;
    expect(haste).toEqual(makeEffect('Haste', { endsAt: NOW + 30_000 }));
    expect(player.effects._hash).toEqual({ Haste: haste });
    expect(player.effects._hash.Haste).toBe(haste);
    expect(glow).toEqual(makeEffect('Glow'));
  });

  it.each(['Sated', 'Nourished', 'Malnourished'])(
    'adds Sated unless the player is already %s',
    (food) => {
      migrate({ effects: { _hash: { [food]: makeEffect(food) } } });
      expect(t.log).not.toContain('effect Sated');

      migrate({});
      expect(t.log).toContain('effect Sated');
    },
  );

  it('drops cooldowns that are over', () => {
    const spellCooldowns = { past: NOW - 1, now: NOW, later: NOW + 1 };
    expect(migrate({ spellCooldowns }).spellCooldowns).toEqual({
      later: NOW + 1,
    });
  });
});

it('removes items that no longer exist from every container', () => {
  const makeContainer = () => ({
    items: [
      { name: 'Sword', uuid: 'a' },
      { name: 'Gone', uuid: 'b' },
    ],
  });
  const kept = { items: [{ name: 'Sword', uuid: 'a' }] };
  const player = migrate({
    items: {
      equipment: { rightHand: { name: 'Sword' }, head: { name: 'Gone' } },
      sack: makeContainer(),
      belt: makeContainer(),
    },
    lockers: { lockers: { Rylt: makeContainer() } },
    accountLockers: {
      lockers: { Shared: makeContainer() },
      pouch: makeContainer(),
    },
  });

  expect(player.items).toEqual({
    equipment: { rightHand: { name: 'Sword' }, head: undefined },
    sack: kept,
    belt: kept,
  });
  expect(player.lockers.lockers).toEqual({ Rylt: kept });
  expect(player.accountLockers.lockers).toEqual({ Shared: kept });
  expect(player.accountLockers.pouch).toEqual(kept);
});

it('removes items by uuid, so valid items sharing one are removed too', () => {
  const player = migrate({
    items: {
      equipment: {},
      sack: {
        items: [
          { name: 'Gone' },
          { name: 'Sword' },
          { name: 'Sword', uuid: 'a' },
        ],
      },
      belt: { items: [] },
    },
  });

  expect(player.items.sack.items).toEqual([{ name: 'Sword', uuid: 'a' }]);
});

it('copies the account info and clears session state', () => {
  const player = migrate(
    { agro: { someone: 5 }, lastRegionDesc: 'a', lastTileDesc: 'b' },
    makeAccount({ isTester: true }),
  );

  expect(player).toMatchObject({
    agro: {},
    isGM: false,
    isTester: true,
    lastRegionDesc: '',
    lastTileDesc: '',
    subscriptionTier: 3,
    username: 'user',
  });
});

describe('guilds', () => {
  const guildLog = ['quests', 'achievements', 'guild set', 'guild sync'];

  it('resets the guild of a player without one', () => {
    migrate({});
    expect(t.log).toEqual(['effect Sated', ...guildLog, 'guild reset user']);
  });

  it('sends the guild, then its message of the day later', () => {
    t.guilds = [makeGuild('ABC', 'hello')];
    migrate({ guildId: 'ABC-id' });
    expect(t.log.slice(-2)).toEqual(['guild reset user', 'guild send']);

    vi.advanceTimersByTime(50);
    expect(t.log.at(-1)).toBe('Guild MOTD: hello');
  });

  it('puts staff in their guilds as owners, with the tester guild last', () => {
    t.guilds = [makeGuild('TEST'), makeGuild('GM')];
    const account = makeAccount({ isGameMaster: true, isTester: true });
    const player = migrate({}, account);

    expect(t.log.slice(-3)).toEqual([
      `join GM ${GuildRole.Owner}`,
      `join TEST ${GuildRole.Owner}`,
      'guild send',
    ]);
    expect(player.guildId).toBe('TEST-id');
  });

  it('skips staff guilds that do not exist', () => {
    migrate({}, makeAccount({ isGameMaster: true }));
    expect(t.log.at(-1)).toBe('guild reset user');
  });
});
