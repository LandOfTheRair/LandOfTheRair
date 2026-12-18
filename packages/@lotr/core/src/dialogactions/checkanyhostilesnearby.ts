import type {
  IDialogCheckNearbyHostilesAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { worldMapStateGetForCharacter } from '@lotr/world';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK if any hostiles are nearby
export function dialogActionCheckAnyHostilesNearbyHandle(
  action: IDialogCheckNearbyHostilesAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { range, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed =
    worldMapStateGetForCharacter(npc)?.getAllHostilesInRange(npc, range ?? 4)
      .length === 0;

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
