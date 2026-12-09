import { getBaseStat, characterPermanentStatGain } from '@lotr/characters';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { Effect } from '../../../../models';

export class MinorHP extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    if (getBaseStat(char, Stat.HP) >= 200) {
      return this.sendMessage(char, { message: 'The fluid was tasteless.' });
    }

    characterPermanentStatGain(char, Stat.HP, effect.effectInfo.potency);
    this.sendMessage(char, {
      message: 'You feel like you could take on the world!',
    });
  }
}
