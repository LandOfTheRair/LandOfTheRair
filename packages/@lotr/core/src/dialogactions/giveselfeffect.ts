import { effectAdd } from '@lotr/effects-engine';
import type {
  IDialogGiveSelfEffectAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import type { IActionResult } from './result';

// GIVE an effect to the NPC talking to the player
export function dialogActionGiveSelfEffectHandle(
  action: IDialogGiveSelfEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, duration, potency } = action;

  effectAdd(npc, player, effect, {
    effect: { duration, extra: { potency } },
  });

  return { messages: [], shouldContinue: true };
}
