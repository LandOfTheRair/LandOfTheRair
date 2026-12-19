import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../effect';
import { commandRegistryGet } from '@lotr/core';

export class Lightbath extends Effect {
  public override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    commandRegistryGet('Light').use(undefined, char);
  }
}
