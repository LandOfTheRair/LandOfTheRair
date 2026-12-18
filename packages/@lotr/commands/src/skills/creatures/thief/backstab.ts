import { isWeapon } from '@lotr/content';
import {
  SkillCommand,
  movementMoveTowards,
  combatPhysicalAttack,
} from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type {
  ICharacter,
  IMacroCommandArgs,
  IPlayer,
  PhysicalAttackArgs,
} from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import {
  visibilityCanSeeThroughStealthOf,
  targetGetFirstPossibleInViewRange,
} from '@lotr/visibility';

export class Backstab extends SkillCommand {
  override aliases = ['bs', 'backstab'];

  override range(char: ICharacter) {
    return this.calcPlainAttackRange(char);
  }

  override canUse(char: ICharacter) {
    return hasEffect(char, 'Hidden') || hasEffect(char, 'Shadowmeld');
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) return false;

    const hidden = hasEffect(player, 'Hidden');
    const shadowMeld = hasEffect(player, 'Shadowmeld');
    if (!hidden && !shadowMeld) {
      return this.sendMessage(player, 'You are not hidden!');
    }

    const weapon = player.items.equipment[ItemSlot.RightHand];
    if (!weapon) {
      return this.sendMessage(
        player,
        'You need a weapon in your hand to backstab!',
      );
    }

    if (!isWeapon(weapon)) {
      return this.sendMessage(
        player,
        'You need a weapon in your hand to backstab!',
      );
    }

    const range = this.range(player);
    if (range === -1) {
      return this.sendMessage(
        player,
        'You need to have your left hand empty to use that weapon!',
      );
    }

    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);
    if (!target) return this.youDontSeeThatPerson(player, args.stringArgs);

    if (visibilityCanSeeThroughStealthOf(target, player)) {
      return this.sendMessage(
        player,
        'You do not have the element of surprise!',
      );
    }

    if (target === player) return;

    this.use(player, target, { attackRange: range });
  }

  override use(
    user: ICharacter,
    target: ICharacter,
    opts: PhysicalAttackArgs = {},
  ): void {
    movementMoveTowards(this.game, user, target);

    combatPhysicalAttack(this.game, user, target, {
      ...opts,
      isBackstab: true,
      attackRange: 0,
    });
  }
}
