import { itemCanBeUpgraded, itemIsOwnedBy } from '@lotr/content';
import type {
  IDialogCheckItemCanUpgradeAction,
  INPC,
  IPlayer,
} from '@lotr/interfaces';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK if an item can be upgraded
export function dialogActionItemCanUpgradeHandle(
  action: IDialogCheckItemCanUpgradeAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, upgrade, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const checkItem = player.items.equipment[slot];
  let didSucceed =
    checkItem &&
    itemIsOwnedBy(player, checkItem) &&
    itemCanBeUpgraded(checkItem);
  if (upgrade && checkItem?.mods.upgrades?.includes(upgrade)) {
    didSucceed = false;
  }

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
