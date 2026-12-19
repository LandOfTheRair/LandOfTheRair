import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../effect';

export class Frozen extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    effect.effectInfo.isFrozen = true;
  }
}
