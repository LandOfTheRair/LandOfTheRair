import { itemPropertyGet } from '@lotr/content';
import {
  SkillCommand,
  playerSkillGain,
  trapCanDisarm,
  trapGet,
  trapRemove,
  trapTrigger,
} from '@lotr/core';
import type { ICharacter, IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { Skill } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';

export class Disarm extends SkillCommand {
  override aliases = ['disarm'];
  override requiresLearn = true;

  override range(char: ICharacter) {
    return 1;
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const target = this.getTarget(player, args.stringArgs, true, true);
    if (!target) return;

    const trap = trapGet(player.map, target.x, target.y);
    if (!trap) {
      this.sendMessage(player, 'There is not a trap there!');
      return;
    }

    const trapItem = trap.item;
    const trapEffect = itemPropertyGet(trapItem, 'trapEffect');
    if (trapItem.mods.trapSetBy === player.uuid) {
      return this.sendMessage(player, 'You cannot disarm your own traps!');
    }

    if (!trapCanDisarm(player, trapItem)) {
      // if you fail to disarm, you have a chance of springing it
      if (rollInOneHundred(10)) {
        trapTrigger(this.game, player, trap);
      }

      return this.sendMessage(player, 'You fail to disarm the trap!');
    }

    trapRemove(player.map, target.x, target.y, trap);
    playerSkillGain(player, Skill.Thievery, 5);
    this.sendMessage(
      player,
      `You disarmed the ${trapEffect?.name ?? 'unknown'} trap.`,
    );
  }
}
