import type { IDialogHasQuestAction, INPC, IPlayer } from '@lotr/interfaces';
import { questHas } from '@lotr/quests';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK if a player has a quest
export function dialogActionHasQuestHandle(
  action: IDialogHasQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { quest, checkPassActions, checkFailActions } = action;

  const didSucceed = questHas(player, quest);

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
