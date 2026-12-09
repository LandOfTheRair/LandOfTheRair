import { MacroCommand, playerFOVCalculate } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '../../../../models';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';

export class GMWallSight extends MacroCommand {
  override aliases = ['@wallsight', '@ws'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (hasEffect(player, 'WallSight')) {
      effectRemoveByName(player, 'WallSight');
      playerFOVCalculate(player as Player);
      return;
    }

    effectAdd(player, '', 'WallSight');
    playerFOVCalculate(player as Player);
  }
}
