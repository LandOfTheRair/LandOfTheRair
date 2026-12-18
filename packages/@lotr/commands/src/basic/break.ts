import { itemIsOwnedBy, itemPropertyGet } from '@lotr/content';
import { MacroCommand, commandRegistryGet } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { ItemSlot, SoundEffect } from '@lotr/interfaces';
import { equipmentSlotSet } from '@lotr/equipment';

export class Break extends MacroCommand {
  override aliases = ['break'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const handChoice = args.stringArgs;
    if (!handChoice) {
      this.sendMessage(
        player,
        'You need to specify which hand has the item to break!',
      );
      return;
    }

    let itemSlot: ItemSlot | null = null;
    switch (handChoice) {
      case 'left':
        itemSlot = ItemSlot.LeftHand;
        break;
      case 'right':
        itemSlot = ItemSlot.RightHand;
        break;
      default:
        this.sendMessage(
          player,
          'That is not one of your hands! (left, or right)',
        );
        return;
    }

    const item = player.items.equipment[itemSlot];
    if (!item) {
      return this.sendMessage(
        player,
        'You are not even holding an item there!',
      );
    }
    if (!itemIsOwnedBy(player, item)) {
      return this.sendMessage(player, 'That item is not yours to break!');
    }

    equipmentSlotSet(player, itemSlot, undefined);

    this.sendMessage(
      player,
      `You break the item in your ${handChoice} hand!`,
      SoundEffect.CombatBlockArmor,
    );

    const effect = itemPropertyGet(item, 'breakEffect');
    if (effect) {
      this.sendMessage(player, 'You unleash a powerful magical force!');

      commandRegistryGet(effect.name).use(
        undefined,
        undefined,
        { overrideEffect: effect },
        player,
      );
    }
  }
}
