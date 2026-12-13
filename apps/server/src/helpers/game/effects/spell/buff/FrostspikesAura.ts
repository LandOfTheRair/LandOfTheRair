import type { DamageArgs, ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../../models';
import { combatMagicalAttack } from '@lotr/core';

export class FrostspikesAura extends Effect {
  public override incoming(
    effect: IStatusEffect,
    char: ICharacter,
    attacker: ICharacter | undefined,
    damageArgs: DamageArgs,
    currentDamage: number,
  ): number {
    if (currentDamage < 0) return currentDamage;

    if (!attacker || damageArgs.damageClass !== DamageClass.Physical) {
      return currentDamage;
    }

    combatMagicalAttack(this.game, char, attacker, {
      atkMsg: 'Your frostspikes strike %0!',
      defMsg: "%0's spiky aura struck you!",
      damage: effect.effectInfo.potency,
      damageClass: DamageClass.Ice,
    });

    return currentDamage;
  }
}
