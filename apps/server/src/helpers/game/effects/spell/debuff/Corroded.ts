import { type ICharacter, type IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../../models';
import { combatItemDamageRandom } from '@lotr/core';

export class Corroded extends Effect {
  override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    combatItemDamageRandom(char, 500);
  }
}
