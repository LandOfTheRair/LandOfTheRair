import { itemCreate } from '@lotr/content';
import { equipmentSlotSet } from '@lotr/equipment';
import type {
  IDialogGiveItemAction,
  INPC,
  IPlayer,
  ItemSlot,
} from '@lotr/interfaces';
import { template } from 'lodash';
import type { IActionResult } from './result';

// GIVE an item to the player
export function dialogActionGiveItemHandle(
  action: IDialogGiveItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, item } = action;

  let didSucceed = false;

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    const slotItem = player.items.equipment[checkSlot];
    if (slotItem) return;

    const simpleItem = itemCreate(template(item.name)(player));
    equipmentSlotSet(player, checkSlot as ItemSlot, simpleItem);

    didSucceed = true;
  });

  return { messages: [], shouldContinue: didSucceed };
}
