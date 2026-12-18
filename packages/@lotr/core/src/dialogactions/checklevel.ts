import type { IDialogCheckLevelAction, INPC, IPlayer } from '@lotr/interfaces';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK the player level
export function dialogActionCheckLevelHandle(
  action: IDialogCheckLevelAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { level, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = player.level >= level;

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
