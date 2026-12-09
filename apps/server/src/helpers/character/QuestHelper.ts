import { Injectable } from 'injection-js';

import {
  addStatistic,
  playerExpGain,
  playerReputationModify,
} from '@lotr/characters';
import {
  questHolidayTokensGrant,
  questRecalculateKillsAndStats,
} from '@lotr/quests';
import { dailyQuestFinish, questGet } from '@lotr/content';
import { gainCurrency } from '@lotr/currency';
import type { Allegiance, IPlayer } from '@lotr/interfaces';
import {
  Currency,
  QuestRequirementType,
  QuestRewardType,
  TrackedStatistic,
} from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { BaseService } from '../../models/BaseService';
import { messageSendSimple } from '@lotr/messages';
import {
  equipmentTakeFromEitherHand,
  characterRecalculateEverything,
} from '@lotr/equipment';

@Injectable()
export class QuestHelper extends BaseService {
  public init() {}

  // complete the quest, cleaning up old data & giving rewards
  public completeQuest(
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

    this.giveQuestRewards(player, quest);
    questRecalculateKillsAndStats(player);
    characterRecalculateEverything(player);
  }

  // give the quest rewards to the player
  public giveQuestRewards(player: IPlayer, quest: string): void {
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
        this.game.subscriptionHelper.gainSilver(player, reward.value);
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
}
