import { isPlayer } from '@lotr/characters';
import { worldPlayerMapStateRefresh } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { Effect } from '../../../../../models';

export class TrueSight extends Effect {
  // update everyone in sight so they can't see us (maybe)
  override apply(char: ICharacter) {
    if (isPlayer(char)) {
      worldPlayerMapStateRefresh(char as Player);
    }
  }

  // update everyone in sight so they can see us again (if they couldn't before)
  override unapply(char: ICharacter) {
    if (isPlayer(char)) {
      worldPlayerMapStateRefresh(char as Player);
    }
  }
}
