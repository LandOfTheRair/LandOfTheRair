import { itemPropertyGet, traitHasLearned } from '@lotr/content';
import type { IPlayer, ISimpleItem } from '@lotr/interfaces';
import { EquipHash, ItemClass, ItemSlot } from '@lotr/interfaces';

export function equipSlotGet(
  player: IPlayer,
  item: ISimpleItem,
): ItemSlot | undefined {
  const itemClass = itemPropertyGet(item, 'itemClass');
  if (!itemClass) return undefined;

  const slot = EquipHash[itemClass];

  if (slot === ItemSlot.Ring) {
    if (
      player.items.equipment[ItemSlot.Ring1] &&
      player.items.equipment[ItemSlot.Ring2]
    ) {
      return undefined;
    }
    if (player.items.equipment[ItemSlot.Ring1]) return ItemSlot.Ring2;
    if (player.items.equipment[ItemSlot.Ring2]) return ItemSlot.Ring1;
    return ItemSlot.Ring1;
  }

  if (slot === ItemSlot.Armor) {
    if (player.items.equipment[ItemSlot.Armor]) return undefined;
  }

  if (slot === ItemSlot.Robe) {
    if (
      player.items.equipment[ItemSlot.Armor] &&
      player.items.equipment[ItemSlot.Robe1] &&
      player.items.equipment[ItemSlot.Robe2]
    ) {
      return undefined;
    }

    if (!player.items.equipment[ItemSlot.Armor]) return ItemSlot.Armor;
    if (player.items.equipment[ItemSlot.Robe1]) return ItemSlot.Robe2;
    if (player.items.equipment[ItemSlot.Robe2]) return ItemSlot.Robe1;
    return ItemSlot.Robe1;
  }

  // wands can only be equipped if you have the trait to do it
  if (
    slot === ItemSlot.Ammo &&
    itemClass === ItemClass.Wand &&
    !traitHasLearned(player, 'MagicalStrikes')
  ) {
    return undefined;
  }

  return slot;
}
