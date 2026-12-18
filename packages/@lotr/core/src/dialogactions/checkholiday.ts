import { isHoliday } from '@lotr/content';
import type {
  IDialogCheckHolidayAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK the current holiday
export function dialogActionCheckHolidayHandle(
  action: IDialogCheckHolidayAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { holiday, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = isHoliday(holiday);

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
