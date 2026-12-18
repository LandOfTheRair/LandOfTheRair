import { playerGetCurrentDaily } from '@lotr/characters';
import { dailyQuestCanDo, questGet } from '@lotr/content';
import type {
  IDialogCheckDailyQuestAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import {
  questComplete,
  questHas,
  questIsComplete,
  questMessageFormat,
} from '@lotr/quests';
import { distanceFrom } from '@lotr/shared';
import type { IActionResult } from './result';

// CHECK if the player has a quest complete (and complete it if they do)
export function dialogActionCheckDailyQuestHandle(
  action: IDialogCheckDailyQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quests, npc: npcName } = action;

  if (!dailyQuestCanDo(player, npcName)) {
    return {
      messages: [
        "Thanks, but you've done all you can today. Come back tomorrow - I'm sure there'll be work for you.",
      ],
      shouldContinue: false,
    };
  }

  const questTodayIndex = playerGetCurrentDaily(player) % quests.length;
  const quest = quests[questTodayIndex]!;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:CheckDailyQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  // if we don't have the quest, we skip - dialog continues
  if (!questHas(player, quest)) {
    return { messages: [], shouldContinue: true };
  }

  // if we have the quest and it's complete, we send completion, and give rewards
  if (questIsComplete(player, quest)) {
    const compMsg = questMessageFormat(
      player,
      quest,
      questRef.messages.complete || `You've completed the quest "${quest}".`,
    );
    questComplete(player, quest, npcName);

    return { messages: [compMsg], shouldContinue: false };
  }

  // should continue is false if we have the quest and it's incomplete
  // check if quest not complete, if not, send incomplete message
  // if complete, do complete

  return {
    messages: [
      questMessageFormat(
        player,
        quest,
        questRef.messages.incomplete || "You're not done with this quest yet.",
      ),
    ],
    shouldContinue: false,
  };
}
