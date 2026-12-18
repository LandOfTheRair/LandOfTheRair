import { hasEffect } from '@lotr/effects';
import type { IDialogCheckEffectAction, INPC, IPlayer } from '@lotr/interfaces';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK if a player has an effect
export function dialogActionCheckEffectHandle(
  action: IDialogCheckEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, checkPassActions, checkFailActions } = action;

  const didSucceed = hasEffect(player, effect);

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
