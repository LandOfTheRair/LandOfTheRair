import { manaDamage } from '@lotr/characters';
import { traitLevel } from '@lotr/content';
import { hasEffect } from '@lotr/effects';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { rollTraitValue } from '@lotr/rng';
import { Effect } from '../../../../../models';
import {
  effectAdd,
  effectRemoveByName,
  effectRemove,
} from '@lotr/effects-engine';

export class Song extends Effect {
  // add a generic song buff
  override apply(char: ICharacter) {
    effectAdd(char, char, 'Singing');
  }

  // remove the buff
  override unapply(char: ICharacter) {
    effectRemoveByName(char, 'Singing');
  }

  public override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    if (!rollTraitValue(char, 'Ventriloquism')) {
      manaDamage(char, 5);
    }

    if (char.mp.current <= 0) {
      this.sendMessage(char, { message: 'You run out of breath!' });
      effectRemove(char, effect);
    }

    if (hasEffect(char, 'Hidden') && !traitLevel(char, 'Shadowsong')) {
      this.sendMessage(char, {
        message: 'Your singing gives your position away!',
      });
      effectRemoveByName(char, 'Hidden');
    }
  }
}
