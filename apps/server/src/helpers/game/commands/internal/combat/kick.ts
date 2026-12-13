import { SkillCommand, combatPhysicalAttack } from '@lotr/core';
import type {
  ICharacter,
  IMacroCommandArgs,
  IPlayer,
  PhysicalAttackArgs,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class KickCommand extends SkillCommand {
  override aliases = ['k', 'kick'];

  override range(char: ICharacter) {
    return 0;
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) return false;

    const range = this.range(player);
    if (range === -1) return;

    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);
    if (!target) return this.youDontSeeThatPerson(player, args.stringArgs);

    if (target === player) return;

    if (distanceFrom(player, target) > range) {
      return this.sendMessage(player, 'That target is too far away!');
    }

    this.use(player, target);
  }

  override use(
    user: ICharacter,
    target: ICharacter,
    opts: PhysicalAttackArgs = {},
  ): void {
    opts.isKick = true;
    opts.attackRange = 0;
    combatPhysicalAttack(this.game, user, target, opts);
  }
}
