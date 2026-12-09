import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectAdd } from '@lotr/effects-engine';

export class ChristmasCarrot extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    effectAdd(char, 'Carrot', 'DarkVision', {
      effect: { duration: 7200 },
    });
    effectAdd(char, 'Carrot', 'EagleEye', {
      effect: { duration: 7200 },
    });
    effectAdd(char, 'Carrot', 'TrueSight', {
      effect: { duration: 7200 },
    });

    this.sendMessage(char, { message: 'Your eyes are far-out, man!' });
  }
}
