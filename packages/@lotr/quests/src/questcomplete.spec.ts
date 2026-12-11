import type { IPlayer } from '@lotr/interfaces';
import {
  Currency,
  QuestRequirementType,
  QuestRewardType,
  TrackedStatistic,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { state, record } = vi.hoisted(() => {
  const hoistedState = {
    quests: {} as Record<string, any>,
    calls: [] as unknown[][],
  };
  return {
    state: hoistedState,
    record:
      (name: string) =>
      (...args: unknown[]) =>
        hoistedState.calls.push([name, ...args.slice(1)]),
  };
});

vi.mock('@lotr/content', () => ({
  questGet: (name: string) => state.quests[name],
  dailyQuestFinish: record('dailyQuestFinish'),
}));
vi.mock('@lotr/characters', () => ({
  addStatistic: record('addStatistic'),
  playerExpGain: record('playerExpGain'),
  playerReputationModify: record('playerReputationModify'),
}));
vi.mock('@lotr/currency', () => ({ gainCurrency: record('gainCurrency') }));
vi.mock('@lotr/equipment', () => ({
  equipmentTakeFromEitherHand: record('equipmentTakeFromEitherHand'),
  characterRecalculateEverything: record('characterRecalculateEverything'),
}));
vi.mock('@lotr/logger', () => ({ consoleError: record('consoleError') }));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: record('messageSendSimple'),
}));
vi.mock('@lotr/premium', () => ({
  premiumSilverGain: record('premiumSilverGain'),
}));
vi.mock('./quests', () => ({
  questHolidayTokensGrant: record('questHolidayTokensGrant'),
  questRecalculateKillsAndStats: record('questRecalculateKillsAndStats'),
}));

import { questComplete, questRewardsGive } from './questcomplete';

const makePlayer = () =>
  ({
    quests: {
      permanentQuestCompletion: {},
      activeQuestProgress: { Q: { kills: 1 } },
    },
  }) as unknown as IPlayer;

const quest = (extra: Record<string, unknown> = {}) => ({
  requirements: { type: QuestRequirementType.Kill },
  rewards: [],
  ...extra,
});

const names = () => state.calls.map((c) => c[0]);

describe('questComplete', () => {
  beforeEach(() => {
    state.quests = {};
    state.calls = [];
  });

  it('does nothing for an unknown quest', () => {
    const player = makePlayer();
    questComplete(player, 'Q');
    expect(state.calls).toEqual([]);
    expect(player.quests.activeQuestProgress.Q).toBeDefined();
  });

  it('marks a non-repeatable quest complete and recalculates', () => {
    state.quests.Q = quest();
    const player = makePlayer();
    questComplete(player, 'Q');
    expect(player.quests.permanentQuestCompletion.Q).toBe(true);
    expect(player.quests.activeQuestProgress.Q).toBeUndefined();
    expect(names()).toEqual([
      'questRecalculateKillsAndStats',
      'characterRecalculateEverything',
    ]);
  });

  it('tracks a repeatable quest without marking it permanent', () => {
    state.quests.Q = quest({ isRepeatable: true });
    const player = makePlayer();
    questComplete(player, 'Q');
    expect(player.quests.permanentQuestCompletion.Q).toBeUndefined();
    expect(state.calls[0]).toEqual([
      'addStatistic',
      TrackedStatistic.RepeatableQuests,
    ]);
  });

  it('finishes a daily quest with its giver', () => {
    state.quests.Q = quest({ isDaily: true, isRepeatable: true });
    const player = makePlayer();
    questComplete(player, 'Q', 'Giver');
    expect(state.calls.slice(0, 2)).toEqual([
      ['addStatistic', TrackedStatistic.DailyQuests],
      ['dailyQuestFinish', 'Giver'],
    ]);
    expect(names().filter((n) => n === 'addStatistic')).toHaveLength(1);
  });

  it('stops a daily quest with no giver', () => {
    state.quests.Q = quest({ isDaily: true });
    const player = makePlayer();
    questComplete(player, 'Q');
    expect(names()).toEqual(['consoleError']);
    expect(player.quests.activeQuestProgress.Q).toBeDefined();
  });

  it('takes a held item only when the quest asks for it from hands', () => {
    state.quests.Q = quest({
      requirements: {
        type: QuestRequirementType.Item,
        item: 'Gift',
        fromHands: true,
      },
    });
    questComplete(makePlayer(), 'Q');
    expect(state.calls[0]).toEqual(['equipmentTakeFromEitherHand', 'Gift']);

    state.calls = [];
    state.quests.Q.requirements.fromHands = false;
    questComplete(makePlayer(), 'Q');
    expect(names()).not.toContain('equipmentTakeFromEitherHand');

    state.quests.Q.requirements = {
      type: QuestRequirementType.Kill,
      fromHands: true,
    };
    questComplete(makePlayer(), 'Q');
    expect(names()).not.toContain('equipmentTakeFromEitherHand');
  });

  it('gives rewards before recalculating', () => {
    state.quests.Q = quest({
      rewards: [{ type: QuestRewardType.XP, value: 5 }],
    });
    questComplete(makePlayer(), 'Q');
    expect(names()).toEqual([
      'playerExpGain',
      'messageSendSimple',
      'questRecalculateKillsAndStats',
      'characterRecalculateEverything',
    ]);
  });
});

describe('questRewardsGive', () => {
  beforeEach(() => {
    state.quests = {};
    state.calls = [];
  });

  it('does nothing for an unknown quest or no rewards', () => {
    questRewardsGive(makePlayer(), 'Q');
    state.quests.Q = quest({ rewards: undefined });
    questRewardsGive(makePlayer(), 'Q');
    expect(state.calls).toEqual([]);
  });

  it('gives each reward type with its message', () => {
    state.quests.Q = quest({
      rewards: [
        { type: QuestRewardType.XP, value: 1000 },
        { type: QuestRewardType.Gold, value: 2000 },
        { type: QuestRewardType.Silver, value: 3 },
        { type: QuestRewardType.Reputation, value: 4, statName: 'Pirates' },
        { type: QuestRewardType.HolidayTokens, value: 5 },
      ],
    });
    questRewardsGive(makePlayer(), 'Q');
    expect(state.calls).toEqual([
      ['playerExpGain', 1000],
      ['messageSendSimple', 'You gained 1,000 XP!'],
      ['gainCurrency', 2000, Currency.Gold],
      ['messageSendSimple', 'You gained 2,000 gold!'],
      ['premiumSilverGain', 3],
      ['messageSendSimple', 'You gained 3 silver!'],
      ['playerReputationModify', 'Pirates', 4],
      ['messageSendSimple', 'You gained 4 Pirates reputation!'],
      ['questHolidayTokensGrant', 5],
    ]);
  });
});
