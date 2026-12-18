import type { IDialogHasQuestAction, INPC, IPlayer } from '@lotr/interfaces';
import { questHas } from '@lotr/quests';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK if a player has a quest
export function dialogActionHasQuestHandle(
  action: IDialogHasQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { quest, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = questHas(player, quest);

  const actions = (didSucceed ? checkPassActions : checkFailActions) || [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}
