import { getStat } from '@lotr/characters';
import { isHoliday } from '@lotr/content';
import type {
  IDialogChatAction,
  IDialogChatRequirement,
  INPC,
  IPlayer,
  Stat,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { template } from 'lodash';
import { dialogSendNPCMessageToPlayer } from '../dialog';
import type { IActionResult } from './result';

// check if the player meets the requirement for the dialog option
function dialogActionRequirementMeets(
  player: IPlayer,
  requirement: IDialogChatRequirement,
): boolean {
  if (requirement.stat && requirement.statValue) {
    const stat = getStat(player, requirement.stat as Stat);
    if (stat < requirement.statValue) return false;
  }

  if (requirement.holiday) {
    return isHoliday(requirement.holiday);
  }

  return true;
}

// DO a generic chat w/ modal
export function dialogActionChatHandle(
  action: IDialogChatAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const message = template(action.message)(player);
  const options = (action.options || [])
    .filter(
      (x) =>
        !x.requirement || dialogActionRequirementMeets(player, x.requirement),
    )
    .map((x) => ({ text: template(x.text)(player), action: x.action }));

  dialogSendNPCMessageToPlayer(player, npc, message, options);

  return { messages: [message], shouldContinue: true };
}
