import { getBaseStat, characterPermanentStatGain } from '@lotr/characters';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { Effect } from '../../../../models';
import { effectAdd } from '@lotr/effects-engine';

export class ThanksgivingLUK extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    effectAdd(char, 'Cornbread', 'Nourishment', {
      effect: {
        duration: 14400,
        extra: {
          potency: 1,
          tooltip: '+2 CHA',
          message: 'The cornbread is delicious!',
          statChanges: { [Stat.CHA]: 2 },
        },
      },
    });

    if (getBaseStat(char, Stat.LUK) < 17 && rollInOneHundred(1)) {
      characterPermanentStatGain(char, Stat.LUK, 1);
      this.sendMessage(char, { message: 'You feel more lucky!' });
    }
  }
}
