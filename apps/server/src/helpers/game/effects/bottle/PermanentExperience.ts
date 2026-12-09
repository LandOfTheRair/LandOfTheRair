import type { ICharacter, IPlayer, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { playerExpGain } from '@lotr/characters';

export class PermanentExperience extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    playerExpGain(char as IPlayer, effect.effectInfo.potency ?? 1);
    this.sendMessage(char, { message: 'You feel more experienced!' });
  }
}
