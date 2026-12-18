import { effectAdd } from '@lotr/effects-engine';
import type { IDialogGiveEffectAction, INPC, IPlayer } from '@lotr/interfaces';
import type { IActionResult } from './result';

// GIVE an effect to the player
export function dialogActionGiveEffectHandle(
  action: IDialogGiveEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, duration, potency } = action;

  effectAdd(player, npc, effect, {
    effect: { duration, extra: { potency } },
  });

  return { messages: [], shouldContinue: true };
}
