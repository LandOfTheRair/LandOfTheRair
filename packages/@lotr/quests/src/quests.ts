import { template } from 'lodash';

import { currentHoliday, isAnyHoliday, questGet } from '@lotr/content';
import { gainCurrency } from '@lotr/currency';
import type {
  IPlayer,
  IQuestRequirement,
  IQuestRequirementArray,
  IQuestRequirementCount,
  IQuestRequirementItem,
  IQuestRequirementKill,
  Stat,
} from '@lotr/interfaces';
import {
  Currency,
  MessageType,
  QuestRequirementType,
  QuestRewardType,
} from '@lotr/interfaces';
import { messageSendLogToPlayer, messageSendSimple } from '@lotr/messages';
import { premiumHolidayTokensGained } from '@lotr/premium';
import { hasHeldItemInEitherHand } from '@lotr/characters';

// used to calculate a hash of npcId:QuestName for when a player kills something, so it can easily be looked up
// should be recalculated only when accepting a new quest or completing an old one
// should not be persisted
export function questKillHashCalculate(
  player: IPlayer,
): Record<string, string[]> {
  const questKills: Record<string, string[]> = {};

  Object.keys(player.quests.activeQuestProgress).forEach((quest) => {
    const questRef = questGet(quest);
    if (!questRef) return;

    const req = questRef.requirements;
    if (!req.npcIds || !req.killsRequired) return;

    req.npcIds.forEach((npcId) => {
      questKills[npcId] = questKills[npcId] || [];
      questKills[npcId].push(quest);
    });
  });

  return questKills;
}

// used to calculate a hash of stat:value based on quest rewards, so players can get perm stats from quests
// should be recalculated only when a quest is completed and marked permanently complete
// should not be persisted
export function questStatHashCalculate(
  player: IPlayer,
): Partial<Record<Stat, number>> {
  const stats: Record<string, number> = {};

  Object.keys(player.quests.permanentQuestCompletion).forEach((quest) => {
    const questRef = questGet(quest);
    if (!questRef) return;

    questRef.rewards.forEach((reward) => {
      if (reward.type !== QuestRewardType.Stat) return;
      const statName = reward.statName as Stat;

      stats[statName] = stats[statName] || 0;
      stats[statName] += reward.value;
    });
  });

  return stats;
}

// called on login and when a quest is completed
export function questRecalculateKillsAndStats(player: IPlayer): void {
  player.quests.questKillWatches = questKillHashCalculate(player);
  player.quests.questStats = questStatHashCalculate(player);
}

// check if the player has the specified quest
export function questHas(player: IPlayer, quest: string): boolean {
  return !!player.quests.activeQuestProgress[quest];
}

// whether or not the player can start the quest
export function questCanStart(player: IPlayer, quest: string): boolean {
  return !player.quests.permanentQuestCompletion[quest];
}

// start the quest for the player - add a blank data & set up quest kills hash if needed
export function questStart(player: IPlayer, quest: string): void {
  player.quests.activeQuestProgress[quest] = {};
  questRecalculateKillsAndStats(player);
}

// check if the player has completed a particular requirement (item or kill)
export function questRequirementIsComplete(
  player: IPlayer,
  quest: string,
  requirement: IQuestRequirement,
): boolean {
  // quests with no requirements are instantly completable, but _must_ exist in permanentQuestCompletion
  if (requirement.type === QuestRequirementType.None) {
    return true;
  }

  // items only require being held
  if (requirement.type === QuestRequirementType.Item) {
    const req = requirement as IQuestRequirementItem;
    if (req.fromHands && hasHeldItemInEitherHand(player, req.item)) {
      return true;
    }

    return false;
  }

  // kills require a special data.kills to be set, and to exceed the right value
  if (requirement.type === QuestRequirementType.Kill) {
    const req = requirement as IQuestRequirementKill;
    const data = player.quests.activeQuestProgress[quest];
    if (!data) return false;
    if ((data.kills ?? 0) < req.killsRequired) return false;

    return true;
  }

  // count requires a data.count to be set, and for it to be at least the maximum to complete
  if (requirement.type === QuestRequirementType.Count) {
    const req = requirement as IQuestRequirementCount;
    const data = player.quests.activeQuestProgress[quest];
    if (!data) return false;
    if ((data.count ?? 0) < req.countRequired) return false;

    return true;
  }

  // count requires a data.count to be set, and for it to be at least the maximum to complete
  if (requirement.type === QuestRequirementType.Array) {
    const req = requirement as IQuestRequirementArray;
    const data = player.quests.activeQuestProgress[quest];
    if (!data) return false;
    if ((data.items ?? []).length < req.itemsRequired) return false;

    return true;
  }

  // default case is lol no
  return false;
}

// check if the quest is complete
export function questIsComplete(player: IPlayer, quest: string): boolean {
  const questRef = questGet(quest);
  if (!questRef) return false;

  return questRequirementIsComplete(player, quest, questRef.requirements);
}

export function questIsPermanentlyComplete(
  player: IPlayer,
  quest: string,
): boolean {
  return !!player.quests.permanentQuestCompletion[quest];
}

// add arbitrary data to the quest
export function questDataUpdate(
  player: IPlayer,
  quest: string,
  newData: any = {},
): void {
  player.quests.activeQuestProgress[quest] = Object.assign(
    {},
    player.quests.activeQuestProgress[quest],
    newData,
  );
}

export function questProgressGet(player: IPlayer, quest: string): any {
  return player.quests.activeQuestProgress[quest];
}

// format a quest message based on whatever variables it needs
export function questMessageFormat(
  player: IPlayer,
  quest: string,
  message: string,
): string {
  if (!message) return '';

  const scope: any = { player, current: 0, total: 0, remaining: 0 };

  const questRef = questGet(quest);
  if (!questRef) return message;

  if (questRef.requirements.type === QuestRequirementType.Kill) {
    const data = player.quests.activeQuestProgress[quest];
    scope.current = data.kills ?? 0;
    scope.total = questRef.requirements.killsRequired ?? 0;
    scope.remaining = scope.total - scope.current;
  }

  return template(message)(scope);
}

// increment kills for a particular quest
export function questProgressKillUpdate(player: IPlayer, quest: string): void {
  const questRef = questGet(quest);
  if (!questRef) return;

  const data = player.quests.activeQuestProgress[quest] || {};
  data.kills = data.kills || 0;
  data.kills++;

  data.percentComplete = data.kills / questRef.requirements.killsRequired;
  data.rawValue = data.kills;
  data.rawValueMax = questRef.requirements.killsRequired;

  questDataUpdate(player, quest, data);

  if (
    questRef.messages.kill &&
    data.kills <= questRef.requirements.killsRequired
  ) {
    messageSendLogToPlayer(
      player,
      {
        message: questMessageFormat(
          player,
          quest,
          `>>> ${questRef.messages.kill}`,
        ),
      },
      [MessageType.Quest],
    );
  }
}

// try to update quest based on an npc id that was just killed
export function questProgressKillTryUpdate(
  player: IPlayer,
  npcId: string,
): void {
  if (!player.quests?.questKillWatches) return;

  const updateQuests = player.quests.questKillWatches[npcId];
  if (!updateQuests || updateQuests.length === 0) return;

  updateQuests.forEach((quest) => {
    questProgressKillUpdate(player, quest);
  });
}

export function questHolidayTokensGrant(player: IPlayer, amt: number): void {
  if (!isAnyHoliday() || !Currency[currentHoliday()]) return;

  const tokensGained = premiumHolidayTokensGained(player, amt);

  gainCurrency(player, tokensGained, Currency[currentHoliday()]);
  messageSendSimple(
    player,
    `You also earned ${tokensGained} ${Currency[currentHoliday()]}!`,
  );
}
