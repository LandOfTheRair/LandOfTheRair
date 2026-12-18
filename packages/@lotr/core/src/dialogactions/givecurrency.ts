import { gainCurrency } from '@lotr/currency';
import type {
  IDialogGiveCurrencyAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import type { IActionResult } from './result';

// GIVE currency to the player
export function dialogActionGiveCurrencyHandle(
  action: IDialogGiveCurrencyAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { currency, amount } = action;

  gainCurrency(player, amount, currency);

  messageSendLogToPlayer(player, {
    message: `${npc.name} hands you ${amount} ${currency}!`,
  });

  return { messages: [], shouldContinue: true };
}
