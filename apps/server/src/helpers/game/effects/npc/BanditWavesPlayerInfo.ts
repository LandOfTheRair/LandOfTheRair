import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectRemove } from '@lotr/effects-engine';

export class BanditWavesPlayerInfo extends Effect {
  override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    if (!char.map.includes('BanditCave-Dungeon')) {
      effectRemove(char, effect);
      return;
    }
  }
}
