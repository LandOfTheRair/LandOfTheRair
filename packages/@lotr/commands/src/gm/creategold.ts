import { MacroCommand, worldGetMapAndState } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { cleanNumber } from '@lotr/shared';
import { itemCreateGold } from '@lotr/content';
import { equipmentSlotSet } from '@lotr/equipment';

export class GMCreateGold extends MacroCommand {
  override aliases = ['@creategold', '@gold', '@g'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const value = cleanNumber(args.arrayArgs[0]!, 0, {
      floor: true,
      abs: true,
    });
    if (!value) {
      this.sendMessage(player, 'Enter a valid amount of gold.');
      return;
    }

    const gold = itemCreateGold(value);
    if (!player.items.equipment[ItemSlot.RightHand]) {
      equipmentSlotSet(player, ItemSlot.RightHand, gold);
      this.sendMessage(player, `${value} gold added to your right hand.`);
    } else {
      worldGetMapAndState(player.map).state?.addItemToGround(
        player.x,
        player.y,
        gold,
      );
      this.sendMessage(player, `${value} gold added to ground.`);
    }
  }
}
