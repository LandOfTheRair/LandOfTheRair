import type { IPlayer } from '@lotr/interfaces';
import {
  Currency,
  MessageType,
  QuestRequirementType,
  QuestRewardType,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  quests: {} as Record<string, any>,
  holding: false,
  logs: [] as { message: string; types: unknown }[],
  anyHoliday: false,
  holiday: undefined as string | undefined,
  simple: [] as string[],
  gained: [] as { amount: number; currency: Currency }[],
}));

vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (
    _: unknown,
    { message }: { message: string },
    types: unknown,
  ) => state.logs.push({ message, types }),
  messageSendSimple: (_: unknown, message: string) =>
    state.simple.push(message),
}));

vi.mock('@lotr/currency', () => ({
  gainCurrency: (_: unknown, amount: number, currency: Currency) =>
    state.gained.push({ amount, currency }),
}));

vi.mock('@lotr/premium', () => ({
  premiumHolidayTokensGained: (_: unknown, amt: number) => amt * 2,
}));

vi.mock('@lotr/content', () => ({
  questGet: (name: string) => state.quests[name],
  isAnyHoliday: () => state.anyHoliday,
  currentHoliday: () => state.holiday,
}));

vi.mock('@lotr/characters', () => ({
  hasHeldItemInEitherHand: () => state.holding,
}));

import {
  questCanStart,
  questDataUpdate,
  questHolidayTokensGrant,
  questHas,
  questIsComplete,
  questIsPermanentlyComplete,
  questKillHashCalculate,
  questMessageFormat,
  questProgressGet,
  questProgressKillTryUpdate,
  questProgressKillUpdate,
  questRecalculateKillsAndStats,
  questRequirementIsComplete,
  questStart,
  questStatHashCalculate,
} from './quests';

const player = () =>
  ({
    name: 'Me',
    quests: {
      activeQuestProgress: {},
      permanentQuestCompletion: {},
      questKillWatches: {},
      questStats: {},
    },
  }) as unknown as IPlayer;

beforeEach(() => {
  state.holding = false;
  state.logs = [];
  state.quests = {
    Rats: {
      requirements: {
        type: QuestRequirementType.Kill,
        npcIds: ['rat', 'bigrat'],
        killsRequired: 3,
      },
      messages: { kill: 'killed <%= current %>/<%= total %>' },
      rewards: [
        { type: QuestRewardType.Stat, statName: 'str', value: 2 },
        { type: QuestRewardType.XP, value: 100 },
      ],
    },
    Bats: {
      requirements: {
        type: QuestRequirementType.Kill,
        npcIds: ['rat'],
        killsRequired: 1,
      },
      rewards: [{ type: QuestRewardType.Stat, statName: 'str', value: 1 }],
      messages: {},
    },
    NoCount: {
      requirements: { type: QuestRequirementType.Kill, npcIds: ['rat'] },
      rewards: [],
    },
    Fetch: {
      requirements: {
        type: QuestRequirementType.Item,
        item: 'Gem',
        fromHands: true,
      },
      rewards: [],
    },
  };
});

describe('quest state', () => {
  it('starts, tracks and updates quests', () => {
    const me = player();
    expect(questHas(me, 'Rats')).toBe(false);
    expect(questCanStart(me, 'Rats')).toBe(true);

    questStart(me, 'Rats');
    expect(questHas(me, 'Rats')).toBe(true);
    expect(questProgressGet(me, 'Rats')).toEqual({});
    expect(me.quests.questKillWatches).toEqual({
      rat: ['Rats'],
      bigrat: ['Rats'],
    });

    questDataUpdate(me, 'Rats', { kills: 2 });
    questDataUpdate(me, 'Rats', { count: 1 });
    expect(questProgressGet(me, 'Rats')).toEqual({ kills: 2, count: 1 });
    questDataUpdate(me, 'Rats');
    expect(questProgressGet(me, 'Rats')).toEqual({ kills: 2, count: 1 });

    me.quests.permanentQuestCompletion.Rats = true;
    expect(questCanStart(me, 'Rats')).toBe(false);
    expect(questIsPermanentlyComplete(me, 'Rats')).toBe(true);
    expect(questIsPermanentlyComplete(me, 'Bats')).toBe(false);
  });

  it('builds kill watches from active quests and stats from finished ones', () => {
    const me = player();
    me.quests.activeQuestProgress = {
      Rats: {},
      Bats: {},
      Gone: {},
      Fetch: {},
      NoCount: {},
    };
    expect(questKillHashCalculate(me)).toEqual({
      rat: ['Rats', 'Bats'],
      bigrat: ['Rats'],
    });

    me.quests.permanentQuestCompletion = { Rats: true, Bats: true, Gone: true };
    expect(questStatHashCalculate(me)).toEqual({ str: 3 });

    questRecalculateKillsAndStats(me);
    expect(me.quests.questStats).toEqual({ str: 3 });
    expect(me.quests.questKillWatches.bigrat).toEqual(['Rats']);
  });
});

describe('quest requirements', () => {
  const check = (me: IPlayer, type: QuestRequirementType, req = {}) =>
    questRequirementIsComplete(me, 'Q', { type, ...req } as any);

  it('handles every requirement type', () => {
    const me = player();
    expect(check(me, QuestRequirementType.None)).toBe(true);
    expect(check(me, 'other' as QuestRequirementType)).toBe(false);

    expect(check(me, QuestRequirementType.Item, { fromHands: true })).toBe(
      false,
    );
    state.holding = true;
    expect(check(me, QuestRequirementType.Item, { fromHands: true })).toBe(
      true,
    );
    expect(check(me, QuestRequirementType.Item)).toBe(false);

    const kill = { killsRequired: 2 };
    const count = { countRequired: 2 };
    const array = { itemsRequired: 2 };
    expect(check(me, QuestRequirementType.Kill, kill)).toBe(false);
    expect(check(me, QuestRequirementType.Count, count)).toBe(false);
    expect(check(me, QuestRequirementType.Array, array)).toBe(false);

    me.quests.activeQuestProgress.Q = {};
    expect(check(me, QuestRequirementType.Kill, kill)).toBe(false);
    expect(check(me, QuestRequirementType.Count, count)).toBe(false);
    expect(check(me, QuestRequirementType.Array, array)).toBe(false);

    me.quests.activeQuestProgress.Q = { kills: 1, count: 1, items: ['a'] };
    expect(check(me, QuestRequirementType.Kill, kill)).toBe(false);
    expect(check(me, QuestRequirementType.Count, count)).toBe(false);
    expect(check(me, QuestRequirementType.Array, array)).toBe(false);

    me.quests.activeQuestProgress.Q = { kills: 2, count: 2, items: ['a', 'b'] };
    expect(check(me, QuestRequirementType.Kill, kill)).toBe(true);
    expect(check(me, QuestRequirementType.Count, count)).toBe(true);
    expect(check(me, QuestRequirementType.Array, array)).toBe(true);
  });

  it('checks a whole quest', () => {
    const me = player();
    expect(questIsComplete(me, 'Nope')).toBe(false);
    expect(questIsComplete(me, 'Fetch')).toBe(false);
    state.holding = true;
    expect(questIsComplete(me, 'Fetch')).toBe(true);
  });
});

describe('questMessageFormat', () => {
  it('fills kill counts and player fields', () => {
    const me = player();
    me.quests.activeQuestProgress.Rats = { kills: 1 };
    expect(
      questMessageFormat(
        me,
        'Rats',
        '<%= player.name %> <%= current %>/<%= total %> <%= remaining %>',
      ),
    ).toBe('Me 1/3 2');

    me.quests.activeQuestProgress.Rats = {};
    expect(questMessageFormat(me, 'Rats', '<%= current %>')).toBe('0');
  });

  it('leaves other messages alone', () => {
    const me = player();
    expect(questMessageFormat(me, 'Rats', '')).toBe('');
    expect(questMessageFormat(me, 'Nope', 'hi <%= x %>')).toBe('hi <%= x %>');
    expect(questMessageFormat(me, 'Fetch', '<%= total %>')).toBe('0');
  });
});

describe('quest kill progress', () => {
  it('counts kills, tracks percent and announces until done', () => {
    const me = player();
    questStart(me, 'Rats');
    questStart(me, 'Bats');

    questProgressKillTryUpdate(me, 'rat');
    expect(questProgressGet(me, 'Rats')).toEqual({
      kills: 1,
      percentComplete: 1 / 3,
      rawValue: 1,
      rawValueMax: 3,
    });
    expect(questProgressGet(me, 'Bats').kills).toBe(1);
    expect(state.logs).toEqual([
      { message: '>>> killed 1/3', types: [MessageType.Quest] },
    ]);

    questProgressKillUpdate(me, 'Rats');
    questProgressKillUpdate(me, 'Rats');
    questProgressKillUpdate(me, 'Rats');
    expect(questProgressGet(me, 'Rats').kills).toBe(4);
    expect(state.logs.map((l) => l.message)).toEqual([
      '>>> killed 1/3',
      '>>> killed 2/3',
      '>>> killed 3/3',
    ]);
  });

  it('ignores unknown quests and unwatched kills', () => {
    const me = player();
    questProgressKillUpdate(me, 'Nope');
    questProgressKillTryUpdate(me, 'rat');
    questProgressKillTryUpdate({ quests: {} } as IPlayer, 'rat');
    me.quests.questKillWatches = { rat: [] };
    questProgressKillTryUpdate(me, 'rat');
    expect(me.quests.activeQuestProgress).toEqual({});
    expect(state.logs).toEqual([]);
  });
});

describe('questHolidayTokensGrant', () => {
  beforeEach(() => {
    state.anyHoliday = true;
    state.holiday = undefined;
    state.simple = [];
    state.gained = [];
  });

  it('grants nothing outside a holiday', () => {
    state.anyHoliday = false;
    state.holiday = 'Halloween';

    questHolidayTokensGrant({} as IPlayer, 5);

    expect(state.gained).toEqual([]);
    expect(state.simple).toEqual([]);
  });

  it('grants nothing for a holiday without its own currency', () => {
    state.holiday = 'Easter';

    questHolidayTokensGrant({} as IPlayer, 5);

    expect(state.gained).toEqual([]);
    expect(state.simple).toEqual([]);
  });

  it('grants the premium-adjusted tokens in the holiday currency', () => {
    state.holiday = 'Halloween';

    questHolidayTokensGrant({} as IPlayer, 5);

    expect(state.gained).toEqual([
      { amount: 10, currency: Currency.Halloween },
    ]);
    expect(state.simple).toEqual(['You also earned 10 pumpkin coins!']);
  });
});
