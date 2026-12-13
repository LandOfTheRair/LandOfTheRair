import type { DamageArgs, ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { Effect } from '../../../../../models';
import { combatMagicalAttack } from '@lotr/core';

export class PhysicalToWater extends Effect {
  public override outgoing(
    effect: IStatusEffect,
    char: ICharacter,
    target: ICharacter,
    damageArgs: DamageArgs,
  ): void {
    if (damageArgs.damageClass !== DamageClass.Physical) return;

    if (!rollInOneHundred(20)) return;

    combatMagicalAttack(this.game, char, target, {
      damage: damageArgs.damage * (effect.effectInfo.potency ?? 1),
      damageClass: DamageClass.Water,
      atkMsg: 'You let loose a tidal surge on %0!',
      defMsg: '%0 struck you with a tidal surge!',
    });
  }
}
