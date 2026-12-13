import { isDead } from '@lotr/characters';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectAdd } from '@lotr/effects-engine';
import { combatOnesidedDamageDeal } from '@lotr/core';

export class FillChilledWater extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    const damage = Math.floor(char.hp.maximum * 0.2);

    combatOnesidedDamageDeal(this.game, char, {
      damage,
      damageClass: DamageClass.Ice,
      damageMessage: 'The water is freezing!',
    });

    if (!isDead(char)) {
      effectAdd(char, char, 'BarFrost', {
        effect: { duration: 7200, extra: { potency: damage } },
      });
    }
  }
}
