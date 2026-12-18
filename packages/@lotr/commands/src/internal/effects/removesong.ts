import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { effectRemoveManually } from '@lotr/effects-engine';

export class RemoveSongCommand extends MacroCommand {
  override aliases = ['removesong'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    effectRemoveManually(player, args.stringArgs.trim());
  }
}
