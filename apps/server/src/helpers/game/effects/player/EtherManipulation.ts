import type { ICharacter } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectRemoveByName } from '@lotr/effects-engine';
import { worldMapIsDungeon } from '@lotr/core';

export class EtherManipulation extends Effect {
  override tick(char: ICharacter) {
    if (worldMapIsDungeon(char.map)) return;
    effectRemoveByName(char, 'EtherManipulation');
  }
}
