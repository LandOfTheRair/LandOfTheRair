import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectRemoveByName } from '@lotr/effects-engine';

export class BonusGains extends Effect {
  override create(char: ICharacter, effect: IStatusEffect) {
    effect.effectInfo.unique = char.map;
  }

  override tick(char: ICharacter, effect: IStatusEffect) {
    if (char.map === effect.effectInfo.unique) return;
    effectRemoveByName(char, 'BonusGains');
  }
}
