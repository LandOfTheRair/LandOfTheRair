import type { IDialogCheckNoItemAction, INPC, IPlayer } from '@lotr/interfaces';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK for no item in player hand
export function dialogActionCheckNoItemHandle(
  action: IDialogCheckNoItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, fromHands, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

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

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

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
