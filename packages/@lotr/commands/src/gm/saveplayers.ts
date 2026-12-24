import { groundAllSave } from '@lotr/ground';
import { MacroCommand, playerSaveAllInBackground } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class GMSavePlayers extends MacroCommand {
  override aliases = ['@saveplayers', '@saveground', '@save', '@sp'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    playerSaveAllInBackground('GMSavePlayers');
    groundAllSave();
    this.sendMessage(player, 'Saved all players & ground.');
  }
}
