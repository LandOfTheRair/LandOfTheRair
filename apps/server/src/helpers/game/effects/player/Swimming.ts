import { hasEffect } from '@lotr/effects';
import type { ICharacter, IPlayer, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';

export class Swimming extends Effect {
  override tick(char: ICharacter, effect: IStatusEffect) {
    if ((char as IPlayer).swimElement === DamageClass.Fire) {
      effectRemoveByName(char, 'Swimming');
    }
  }

  override unapply(char: ICharacter, effect: IStatusEffect) {
    if (
      (char as IPlayer).swimElement === DamageClass.Water &&
      hasEffect(char, 'WaterBreathing')
    ) {
      return;
    }

    effectAdd(char, '', 'Drowning', {
      effect: { duration: -1 },
    });
  }
}
