import { MacroCommand } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';

export class GMWallWalk extends MacroCommand {
  override aliases = ['@wallwalk', '@ww'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (hasEffect(player, 'WallWalk')) {
      effectRemoveByName(player, 'WallWalk');
      return;
    }

    effectAdd(player, '', 'WallWalk');
  }
}
