import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectAdd } from '@lotr/effects-engine';

export class ExactHealRegen extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    effectAdd(char, '', 'ExactHeal', {
      effect: { extra: { potency: effect.effectInfo.potency } },
    });
    effectAdd(char, '', 'Regen', {
      effect: {
        duration: 5,
        extra: { potency: effect.effectInfo.potency / 10 },
      },
    });
  }
}
