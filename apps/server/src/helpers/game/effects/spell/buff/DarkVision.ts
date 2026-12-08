import { isPlayer } from '@lotr/characters';
import { playerFOVCalculate } from '@lotr/core';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import type { Player } from '../../../../../models';
import { Effect } from '../../../../../models';

export class DarkVision extends Effect {
  public override apply(char: ICharacter, effect: IStatusEffect) {
    if (isPlayer(char)) {
      playerFOVCalculate(char as Player);
      this.game.playerHelper.refreshPlayerMapState(char as Player);
    }
  }

  public override unapply(char: ICharacter, effect: IStatusEffect) {
    if (isPlayer(char)) {
      playerFOVCalculate(char as Player);
      this.game.playerHelper.refreshPlayerMapState(char as Player);
    }
  }
}
