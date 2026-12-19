import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../effect';

export class Daze extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {}
}
