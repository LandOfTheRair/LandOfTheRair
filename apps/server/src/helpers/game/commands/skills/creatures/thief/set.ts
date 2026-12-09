import {
  itemCanGetBenefitsFrom,
  itemPropertiesGet,
  traitLevelValue,
} from '@lotr/content';
import { SkillCommand } from '@lotr/core';
import type { ICharacter, IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { ItemClass, ItemSlot, Skill } from '@lotr/interfaces';
import { equipmentSlotSet } from '@lotr/equipment';

export class Set extends SkillCommand {
  override aliases = ['set'];
  override requiresLearn = true;

  override range(char: ICharacter) {
    return 1 + traitLevelValue(char, 'ThrownTraps');
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const rightHand = player.items.equipment[ItemSlot.RightHand];
    if (!rightHand) {
      return this.sendMessage(player, 'You are not holding a trap!');
    }

    const { itemClass, trapUses, trapEffect } = itemPropertiesGet(rightHand, [
      'itemClass',
      'trapUses',
      'trapEffect',
    ]);
    if (itemClass !== ItemClass.Trap) {
      return this.sendMessage(player, 'You are not holding a trap!');
    }

    if (!itemCanGetBenefitsFrom(player, rightHand)) {
      return this.sendMessage(player, 'You cannot use that trap!');
    }

    const target = this.getTarget(player, args.stringArgs, true, true);
    if (!target) return;

    if (!this.game.trapHelper.canPlaceTrap(player.map, target.x, target.y)) {
      return this.sendMessage(player, 'You cannot place a trap there!');
    }

    this.game.trapHelper.placeTrap(target.x, target.y, player, rightHand);
    rightHand.mods.trapUses = (trapUses ?? 1) - 1;

    if (rightHand.mods.trapUses <= 0) {
      equipmentSlotSet(player, ItemSlot.RightHand, undefined);
    }

    this.game.playerHelper.gainSkill(player, Skill.Thievery, 3);
    this.sendMessage(
      player,
      `You set the ${trapEffect?.name ?? 'unknown'} trap.`,
    );
  }
}
