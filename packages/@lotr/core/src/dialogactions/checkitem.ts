import { itemIsOwnedBy } from '@lotr/content';
import type {
  IDialogCheckItemAction,
  INPC,
  IPlayer,
  ISimpleItem,
  ItemSlot,
} from '@lotr/interfaces';
import { get, template } from 'lodash';
import { dialogActionHandle } from '../dialogaction';
import type { IActionResult } from './result';

// CHECK the item(s) the player is holding
export function dialogActionCheckItemHandle(
  action: IDialogCheckItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const {
    slot,
    item,
    fromHands,
    checkProperty,
    checkValue,
    checkPassActions,
    checkFailActions,
  } = action;

  const retMessages: string[] = [];

  let didSucceed = false;

  const { name } = item;
  const formattedName = template(name)(player);

  const matches = (itemName: string) =>
    item.exact ? itemName === formattedName : itemName.includes(formattedName);

  // check name, check property if set
  const meetsCheck = (checkItem: ISimpleItem) => {
    if (!matches(checkItem.name)) return false;
    if (checkProperty) {
      const value = get(checkItem, checkProperty);
      if (value !== checkValue) return false;
    }

    return true;
  };

  // if we check hands
  if (fromHands) {
    (slot || []).forEach((checkSlot) => {
      if (didSucceed) return;

      const slotItem = player.items.equipment[checkSlot as ItemSlot];
      if (!slotItem) return;

      if (!meetsCheck(slotItem)) return;
      if (!itemIsOwnedBy(player, slotItem)) {
        retMessages.push('Hey! You need to bring me an item owned by you.');
        return;
      }

      didSucceed = true;
    });
  }

  // we do something different to take from sack
  if ((slot || [])[0] === 'sack') {
    const matchingItems = player.items.sack.items.filter(
      (x) => meetsCheck(x) && itemIsOwnedBy(player, x),
    );
    if (matchingItems.length >= (item.amount ?? 1)) {
      didSucceed = true;
    }
  }

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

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
