import { isDead } from '@lotr/characters';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectAdd } from '@lotr/effects-engine';
import { combatOnesidedDamageDeal } from '@lotr/core';

export class FillLava extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    const damage = Math.floor(char.hp.maximum * 5);

    combatOnesidedDamageDeal(this.game, char, {
      damage,
      damageClass: DamageClass.Fire,
      damageMessage: 'The lava sears your insides!',
    });

    if (!isDead(char)) {
      effectAdd(char, char, 'BarFire', {
        effect: { duration: 7200, extra: { potency: damage } },
      });
    }
  }
}
