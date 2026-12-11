import type { ICharacter, IPlayer, IStatusEffect } from '@lotr/interfaces';
import { premiumSilverGain } from '@lotr/premium';
import { Effect } from '../../../../models';

export class GainSilver extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    const potency = effect.effectInfo.potency;
    premiumSilverGain(char as IPlayer, potency);
    this.sendMessage(char, { message: `You got ${potency} silver!` });
  }
}
