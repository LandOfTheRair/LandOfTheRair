import { getBaseStat } from '@lotr/characters';
import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectRemoveByName } from '@lotr/effects-engine';

export class LowCON extends Effect {
  override tick(char: ICharacter) {
    if (getBaseStat(char, Stat.CON) <= 3) return;
    effectRemoveByName(char, 'LowCON');
  }
}
