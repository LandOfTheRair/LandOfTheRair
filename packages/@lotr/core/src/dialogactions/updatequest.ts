import { questGet } from '@lotr/content';
import type { IDialogUpdateQuestAction, INPC, IPlayer } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { questHas, questProgressGet } from '@lotr/quests';
import { distanceFrom } from '@lotr/shared';
import { uniq } from 'lodash';
import type { IActionResult } from './result';

// UPDATE the quest for the player
export function dialogActionUpdateQuestHandle(
  action: IDialogUpdateQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quest, arrayItem } = action;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:CheckQuest',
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

  if (arrayItem) {
    const questData = questProgressGet(player, quest);
    questData.items ??= [];

    questData.items.push(arrayItem);
    questData.items = uniq(questData.items);
  }

  return { messages: [], shouldContinue: true };
}
