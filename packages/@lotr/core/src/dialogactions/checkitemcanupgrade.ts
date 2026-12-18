import { itemCanBeUpgraded, itemIsOwnedBy } from '@lotr/content';
import type {
  IDialogCheckItemCanUpgradeAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK if an item can be upgraded
export function dialogActionItemCanUpgradeHandle(
  action: IDialogCheckItemCanUpgradeAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, upgrade, checkPassActions, checkFailActions } = action;

  const checkItem = player.items.equipment[slot];
  let didSucceed =
    checkItem &&
    itemIsOwnedBy(player, checkItem) &&
    itemCanBeUpgraded(checkItem);
  if (upgrade && checkItem?.mods.upgrades?.includes(upgrade)) {
    didSucceed = false;
  }

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
