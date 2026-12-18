import { getStat } from '@lotr/characters';
import { isHoliday } from '@lotr/content';
import type {
  IDialogChatAction,
  IDialogChatActionOption,
  IDialogChatRequirement,
  INPC,
  IPlayer,
  Stat,
} from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { transmissionSendResponseToAccount } from '@lotr/transmission';
import { template } from 'lodash';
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

  const formattedChat: IDialogChatAction = {
    message: template(action.message)(player),
    displayTitle: npc.name,
    displayNPCName: npc.name,
    displayNPCSprite: npc.sprite,
    displayNPCUUID: npc.uuid,
    options: (action.options || [])
      .map((x) => {
        if (
          x.requirement &&
          !dialogActionRequirementMeets(player, x.requirement)
        ) {
          return null;
        }

        return {
          text: template(x.text)(player),
          action: x.action,
        };
      })
      .filter(Boolean) as IDialogChatActionOption[],
  };

  transmissionSendResponseToAccount(
    player.username,
    GameServerResponse.DialogChat,
    formattedChat,
  );

  return { messages: [formattedChat.message], shouldContinue: true };
}
