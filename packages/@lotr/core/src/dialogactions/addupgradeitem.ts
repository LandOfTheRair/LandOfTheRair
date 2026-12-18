import { itemUpgrade } from '@lotr/content';
import type {
  IDialogAddItemUpgradeAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { template } from 'lodash';
import type { IActionResult } from './result';

// GIVE an upgrade to a particular item
export function dialogActionAddItemUpgradeHandle(
  action: IDialogAddItemUpgradeAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, upgrade } = action;
  const checkItem = player.items.equipment[slot];
  if (!checkItem) {
    return { messages: ['Nothing to upgrade?'], shouldContinue: false };
  }

  itemUpgrade(checkItem, template(upgrade)(player));

  return { messages: [], shouldContinue: true };
}
