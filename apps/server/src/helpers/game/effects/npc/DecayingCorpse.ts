import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { combatOnesidedDamageDeal } from '@lotr/core';

export class DecayingCorpse extends Effect {
  public override unapply(char: ICharacter, effect: IStatusEffect) {
    combatOnesidedDamageDeal(this.game, char, {
      damage: char.hp.maximum,
      damageClass: DamageClass.Sonic,
      damageMessage: 'You succumbed to the cycle of life.',
    });
  }
}
