import type { IDialogModifyItemAction, INPC, IPlayer } from '@lotr/interfaces';
import type { IActionResult } from './result';

// MODIFY an item held by the player
export function dialogActionModifyItemHandle(
  action: IDialogModifyItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, mods } = action;

  let didSucceed = false;

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    const slotItem = player.items.equipment[checkSlot];
    if (!slotItem) return;

    Object.assign(slotItem.mods, mods);

    didSucceed = true;
  });

  return { messages: [], shouldContinue: didSucceed };
}
