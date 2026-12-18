import { itemAllGet, itemCreate } from '@lotr/content';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { EquipHash, ItemSlot, Stat } from '@lotr/interfaces';
import { cleanNumber } from '@lotr/shared';
import { sortBy } from 'lodash';
import { equipmentSlotSet } from '@lotr/equipment';

export class GMGearUp extends MacroCommand {
  override aliases = ['@gearup', '@gear', '@gu'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [stat, level] = args.arrayArgs as [Stat, string];

    const cleanLevel = cleanNumber(level, 1, {
      floor: true,
      abs: true,
    });

    if (!Object.values(Stat).includes(stat as Stat)) {
      this.sendMessage(player, 'Invalid stat.');
      return;
    }

    const validItems = Object.values(itemAllGet()).filter(
      (i) => (i.requirements?.level ?? 0) <= cleanLevel,
    );

    const slotsToFill = [
      ItemSlot.Armor,
      ItemSlot.Robe,
      ItemSlot.Head,
      ItemSlot.Neck,
      ItemSlot.Ear,
      ItemSlot.Waist,
      ItemSlot.Wrists,
      ItemSlot.Ring,
      ItemSlot.Hands,
      ItemSlot.Feet,
      ItemSlot.Trinket,
    ];

    slotsToFill.forEach((itemSlot) => {
      const slotItems = validItems.filter(
        (i) => EquipHash[i.itemClass] === itemSlot,
      );
      const validItemsForSlot = sortBy(slotItems, [
        (i) => -(i.stats?.[stat] as number),
        (i) => i.requirements?.level ?? 0,
      ]);

      let chosenItem;
      const chosenItemDef = validItemsForSlot[0];
      if (chosenItemDef) {
        chosenItem = itemCreate(chosenItemDef.name);
        chosenItem.mods.owner = player.username;
      }

      if (itemSlot === ItemSlot.Ring) {
        equipmentSlotSet(player, ItemSlot.Ring1, chosenItem);
        equipmentSlotSet(player, ItemSlot.Ring2, chosenItem);
        return;
      }

      if (itemSlot === ItemSlot.Robe) {
        equipmentSlotSet(player, ItemSlot.Robe1, chosenItem);
        equipmentSlotSet(player, ItemSlot.Robe2, chosenItem);
        return;
      }

      equipmentSlotSet(player, itemSlot, chosenItem);
    });
  }
}
