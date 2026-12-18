import type { IDialogCheckLevelAction, INPC, IPlayer } from '@lotr/interfaces';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK the player level
export function dialogActionCheckLevelHandle(
  action: IDialogCheckLevelAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { level, checkPassActions, checkFailActions } = action;

  const didSucceed = player.level >= level;

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
