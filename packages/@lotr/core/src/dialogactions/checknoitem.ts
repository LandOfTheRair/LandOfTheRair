import type { IDialogCheckNoItemAction, INPC, IPlayer } from '@lotr/interfaces';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK for no item in player hand
export function dialogActionCheckNoItemHandle(
  action: IDialogCheckNoItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, fromHands, checkPassActions, checkFailActions } = action;

  let didSucceed = false;

  // if we check hands
  if (fromHands) {
    (slot || []).forEach((checkSlot) => {
      if (didSucceed) return;

      const slotItem = player.items.equipment[checkSlot];
      if (slotItem) return;

      didSucceed = true;
    });
  }

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
