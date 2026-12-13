import { isWeapon } from '@lotr/content';
import {
  SkillCommand,
  movementMoveTowards,
  combatPhysicalAttack,
} from '@lotr/core';
import { getEffect } from '@lotr/effects';
import type {
  ICharacter,
  IMacroCommandArgs,
  IPlayer,
  PhysicalAttackArgs,
} from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class ChargeCommand extends SkillCommand {
  override aliases = ['c', 'charge'];

  override range(char: ICharacter) {
    return this.calcPlainAttackRange(char);
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) return false;

    const isBerserked = getEffect(player, 'Berserk');
    if (isBerserked) return;

    const weapon = player.items.equipment[ItemSlot.RightHand];
    if (!weapon) {
      return this.sendMessage(
        player,
        'You need a weapon in your hand to charge!',
      );
    }

    if (!isWeapon(weapon)) {
      return this.sendMessage(
        player,
        'You need a weapon in your hand to charge!',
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

    if (target === player) return;

    this.use(player, target, { attackRange: range });
  }

  override use(
    user: ICharacter,
    target: ICharacter,
    opts: PhysicalAttackArgs = {},
  ): void {
    movementMoveTowards(this.game, user, target);

    if (distanceFrom(user, target) > this.range(user)) {
      return this.sendMessage(user, 'That target is too far away!');
    }

    combatPhysicalAttack(this.game, user, target, opts);
  }
}
