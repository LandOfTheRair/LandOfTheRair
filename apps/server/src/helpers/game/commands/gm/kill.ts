import { isDead } from '@lotr/characters';
import { MacroCommand, combatDamageDeal } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class GMKill extends MacroCommand {
  override aliases = ['@kill', '@k'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) {
      this.sendMessage(player, 'Syntax: Target');
      return;
    }

    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);
    if (!target) return this.youDontSeeThatPerson(player, args.stringArgs);

    combatDamageDeal(this.game, player, target, {
      damage: target.hp.maximum,
      damageClass: DamageClass.GM,
    });

    if (!isDead(target)) {
      this.sendMessage(
        player,
        `I'm not sure why ${target.name} is still alive. Have some relevant stats:`,
      );
      this.sendMessage(
        player,
        `${target.name} has ${target.hp.current}/${target.hp.maximum} HP`,
      );
      this.sendMessage(
        player,
        `${target.name} stats: ${JSON.stringify(target.totalStats)}`,
      );
    }
  }
}
