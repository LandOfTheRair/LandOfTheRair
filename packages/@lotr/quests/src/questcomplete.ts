import {
  addStatistic,
  playerExpGain,
  playerReputationModify,
} from '@lotr/characters';
import { dailyQuestFinish, questGet } from '@lotr/content';
import { gainCurrency } from '@lotr/currency';
import {
  characterRecalculateEverything,
  equipmentTakeFromEitherHand,
} from '@lotr/equipment';
import type { Allegiance, IPlayer } from '@lotr/interfaces';
import {
  Currency,
  QuestRequirementType,
  QuestRewardType,
  TrackedStatistic,
} from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { messageSendSimple } from '@lotr/messages';
import { premiumSilverGain } from '@lotr/premium';
import {
  questHolidayTokensGrant,
  questRecalculateKillsAndStats,
} from './quests';

// give the quest rewards to the player
export function questRewardsGive(player: IPlayer, quest: string): void {
  const questRef = questGet(quest);
  if (!questRef) return;

  (questRef.rewards || []).forEach((reward) => {
    if (reward.type === QuestRewardType.XP) {
      playerExpGain(player, reward.value);
      messageSendSimple(
        player,
        `You gained ${reward.value.toLocaleString()} XP!`,
      );
    }

    if (reward.type === QuestRewardType.Gold) {
      gainCurrency(player, reward.value, Currency.Gold);
      messageSendSimple(
        player,
        `You gained ${reward.value.toLocaleString()} gold!`,
      );
    }

    if (reward.type === QuestRewardType.Silver) {
      premiumSilverGain(player, reward.value);
      messageSendSimple(
        player,
        `You gained ${reward.value.toLocaleString()} silver!`,
      );
    }

    if (reward.type === QuestRewardType.Reputation) {
      playerReputationModify(
        player,
        reward.statName as Allegiance,
        reward.value,
      );
      messageSendSimple(
        player,
        `You gained ${reward.value.toLocaleString()} ${reward.statName} reputation!`,
      );
    }

    if (reward.type === QuestRewardType.HolidayTokens) {
      questHolidayTokensGrant(player, reward.value);
    }
  });
}

// complete the quest, cleaning up old data & giving rewards
export function questComplete(
  player: IPlayer,
  quest: string,
  questGiver?: string,
): void {
  const questRef = questGet(quest);
  if (!questRef) return;

  // daily quests get a few things sorted - statistic & extra logic for finishing
  if (questRef.isDaily) {
    if (!questGiver) {
      consoleError(
        'Quest:Daily',
        new Error(`Quest ${quest} does not have a quest giver associated.`),
      );
      return;
    }

    addStatistic(player, TrackedStatistic.DailyQuests);
    dailyQuestFinish(player, questGiver);
  }

  // non-repeatable quests are marked off forever
  if (!questRef.isRepeatable) {
    player.quests.permanentQuestCompletion[quest] = true;
  }

  // repeatable non-daily quests get a statistic tracked
  if (questRef.isRepeatable && !questRef.isDaily) {
    addStatistic(player, TrackedStatistic.RepeatableQuests);
  }

  // if the quest required a held item, we take it
  if (questRef.requirements.type === QuestRequirementType.Item) {
    if (questRef.requirements.fromHands) {
      equipmentTakeFromEitherHand(player, questRef.requirements.item);
    }
  }

  // remove progress from complete quest
  delete player.quests.activeQuestProgress[quest];

  questRewardsGive(player, quest);
  questRecalculateKillsAndStats(player);
  characterRecalculateEverything(player);
}

