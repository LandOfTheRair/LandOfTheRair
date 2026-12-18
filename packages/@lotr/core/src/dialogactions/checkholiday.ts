import { isHoliday } from '@lotr/content';
import type {
  IDialogCheckHolidayAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK the current holiday
export function dialogActionCheckHolidayHandle(
  action: IDialogCheckHolidayAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { holiday, checkPassActions, checkFailActions } = action;

  const didSucceed = isHoliday(holiday);

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
