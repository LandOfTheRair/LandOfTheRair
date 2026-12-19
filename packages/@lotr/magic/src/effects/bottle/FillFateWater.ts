import { spellCast } from '@lotr/core';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../effect';

export class FillFateWater extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    spellCast(this.game, 'Fate', char);
  }
}
