import { itemPropertyGet } from '@lotr/content';
import { MacroCommand, itemUseInSlot } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { inventoryRemoveItemFromSack } from '@lotr/inventory';
import { equipmentSlotSet } from '@lotr/equipment';

export class DrinkCommand extends MacroCommand {
  override aliases = ['drink'];
  override canBeFast = true;
  override canBeInstant = true;

  override execute(player: IPlayer) {
    const allHealingEffects = ['ExactHeal', 'ExactHealRegen'];

    // try to use from potion first
    if (player.items.equipment[ItemSlot.Potion]) {
      itemUseInSlot(this.game, player, ItemSlot.Potion);
      return;
    }

    // then right hand
    if (player.items.equipment[ItemSlot.RightHand]) {
      const useEffect = itemPropertyGet(
        player.items.equipment[ItemSlot.RightHand],
        'useEffect',
      );
      if (useEffect && allHealingEffects.includes(useEffect.name)) {
        itemUseInSlot(this.game, player, ItemSlot.RightHand);
        return;
      }
    }

    // then left hand
    if (player.items.equipment[ItemSlot.LeftHand]) {
      const useEffect = itemPropertyGet(
        player.items.equipment[ItemSlot.LeftHand],
        'useEffect',
      );
      if (useEffect && allHealingEffects.includes(useEffect.name)) {
        itemUseInSlot(this.game, player, ItemSlot.LeftHand);
        return;
      }
    }

    // as a last resort, we traverse the sack, then slot the first item we find in potion, then use it
    const firstHealIndex = player.items.sack.items.findIndex((i) => {
      const useEffect = itemPropertyGet(i, 'useEffect');
      if (!useEffect) return false;
      return allHealingEffects.includes(useEffect.name);
    });

    if (firstHealIndex === -1) {
      this.sendMessage(player, "You've got no potions to drink!");
      return;
    }

    // we equip the potion we found
    const item = player.items.sack.items[firstHealIndex];
    inventoryRemoveItemFromSack(player, firstHealIndex);
    equipmentSlotSet(player, ItemSlot.Potion, item);
    itemUseInSlot(this.game, player, ItemSlot.Potion);
  }
}
