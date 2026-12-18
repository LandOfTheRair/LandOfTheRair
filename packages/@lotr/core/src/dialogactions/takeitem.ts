import { itemIsOwnedBy } from '@lotr/content';
import { equipmentSlotSet } from '@lotr/equipment';
import type {
  IDialogTakeItemAction,
  INPC,
  IPlayer,
  ItemSlot,
} from '@lotr/interfaces';
import { inventoryRemoveItemsFromSackByUUID } from '@lotr/inventory';
import { template } from 'lodash';
import type { IActionResult } from './result';

// TAKE an item from the player
export function dialogActionTakeItemHandle(
  action: IDialogTakeItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, item } = action;

  const messages: string[] = [];

  let didSucceed = false;
  const formattedName = template(item.name)(player);

  const matches = (itemName: string) =>
    item.exact ? itemName === formattedName : itemName.includes(formattedName);

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    // we do something different to take from sack
    if (checkSlot === 'sack') {
      const matchingItems = player.items.sack.items.filter(
        (x) => matches(x.name) && itemIsOwnedBy(player, x),
      );
      const itemUUIDS = matchingItems
        .slice(0, item.amount ?? 1)
        .map((x) => x.uuid);
      inventoryRemoveItemsFromSackByUUID(player, itemUUIDS);
      didSucceed = true;
      return;
    }

    const slotItem = player.items.equipment[checkSlot];
    if (!slotItem) return;

    if (!matches(slotItem.name)) return;
    if (!itemIsOwnedBy(player, slotItem)) {
      messages.push('Hey! You need to bring me an item owned by you.');
      return;
    }

    equipmentSlotSet(player, checkSlot as ItemSlot, undefined);

    didSucceed = true;
  });

  return { messages, shouldContinue: didSucceed };
}
