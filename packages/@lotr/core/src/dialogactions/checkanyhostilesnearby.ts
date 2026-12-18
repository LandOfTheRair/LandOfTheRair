import type {
  IDialogCheckNearbyHostilesAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { worldMapStateGetForCharacter } from '@lotr/world';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK if any hostiles are nearby
export function dialogActionCheckAnyHostilesNearbyHandle(
  action: IDialogCheckNearbyHostilesAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { range, checkPassActions, checkFailActions } = action;

  const didSucceed =
    worldMapStateGetForCharacter(npc)?.getAllHostilesInRange(npc, range ?? 4)
      .length === 0;

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
