import { questGet } from '@lotr/content';
import type { IDialogGiveQuestAction, INPC, IPlayer } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import {
  questCanStart,
  questHas,
  questMessageFormat,
  questStart,
} from '@lotr/quests';
import { distanceFrom } from '@lotr/shared';
import type { IActionResult } from './result';

// GIVE the player a quest
export function dialogActionGiveQuestHandle(
  action: IDialogGiveQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quest } = action;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:GiveQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  if (!questCanStart(player, quest)) {
    return {
      messages: [
        questMessageFormat(
          player,
          quest,
          questRef.messages.permComplete || 'You already completed that quest!',
        ),
      ],
      shouldContinue: false,
    };
  }

  if (questHas(player, quest)) {
    return {
      messages: [
        questMessageFormat(
          player,
          quest,
          questRef.messages.alreadyHas || 'You are already on that quest!',
        ),
      ],
      shouldContinue: true,
    };
  }

  questStart(player, quest);

  return {
    messages: [`You've accepted the quest "${quest}".`],
    shouldContinue: true,
  };
}
