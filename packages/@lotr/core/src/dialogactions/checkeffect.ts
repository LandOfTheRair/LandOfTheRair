import { hasEffect } from '@lotr/effects';
import type { IDialogCheckEffectAction, INPC, IPlayer } from '@lotr/interfaces';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK if a player has an effect
export function dialogActionCheckEffectHandle(
  action: IDialogCheckEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = hasEffect(player, effect);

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
