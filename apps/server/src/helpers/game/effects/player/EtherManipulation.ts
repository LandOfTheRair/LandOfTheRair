import type { ICharacter } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { effectRemoveByName } from '@lotr/effects-engine';

export class EtherManipulation extends Effect {
  override tick(char: ICharacter) {
    if (this.game.worldManager.isDungeon(char.map)) return;
    effectRemoveByName(char, 'EtherManipulation');
  }
}
