import { hasEmptyHand } from '@lotr/characters';
import { itemPropertyGet, traitLevel } from '@lotr/content';
import { SkillCommand, movementMoveTowards } from '@lotr/core';
import { getCurrency } from '@lotr/currency';
import type { ICharacter, IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class Steal extends SkillCommand {
  override aliases = ['steal'];
  override canBeInstant = false;
  override canBeFast = false;

  override range(): number {
    return 0;
  }

  override canUse(char: ICharacter, target: ICharacter): boolean {
    if (!hasEmptyHand(char)) return false;

    const rightHand = char.items.equipment[ItemSlot.RightHand];

    if (rightHand) {
      const twoHanded = itemPropertyGet(rightHand, 'twoHanded');
      if (twoHanded && !traitLevel(char, 'TitanGrip')) {
        return false;
      }
    }

    return (
      distanceFrom(char, target) === 0 &&
      (getCurrency(target) > 0 || target.items.sack.items.length > 0)
    );
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const target = targetGetFirstPossibleInViewRange(
      player as IPlayer,
      args.stringArgs,
    );
    if (!target) {
      return this.youDontSeeThatPerson(player as IPlayer, args.stringArgs);
    }

    if (target === player) return;

    movementMoveTowards(this.game, player, target);

    if (distanceFrom(player, target) > 0) {
      return this.sendMessage(player, 'That target is too far away!');
    }

    this.use(player, target);
  }

  override use(char: ICharacter, target: ICharacter): void {
    this.game.stealHelper.trySteal(char, target);
  }
}
