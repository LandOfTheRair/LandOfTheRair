import { hasEffect } from '@lotr/effects';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectAdd } from '@lotr/effects-engine';

export class Sated extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {}

  override unapply(char: ICharacter) {
    // if we're nourished, we don't get malnourished
    if (hasEffect(char, 'Nourishment')) return;
    effectAdd(char, '', 'Malnourished', {
      effect: { duration: -1 },
    });
  }
}
