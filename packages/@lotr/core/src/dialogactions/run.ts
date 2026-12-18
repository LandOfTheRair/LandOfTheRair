import type { IDialogAction, INPC, IPlayer } from '@lotr/interfaces';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// run actions in order, stopping at the first one that ends the dialog
export function dialogActionsRun(
  actions: IDialogAction[] | undefined,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const retMessages: string[] = [];

  for (const action of actions ?? []) {
    const { messages, shouldContinue } = dialogActionHandle(
      action,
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
