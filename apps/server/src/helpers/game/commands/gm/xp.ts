import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { playerExpGain } from '@lotr/characters';

export class GMXP extends MacroCommand {
  override aliases = ['@gainexp', '@xp'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) {
      this.sendMessage(player, 'Syntax: XPGained');
      return;
    }

    const value = +args.stringArgs;
    playerExpGain(player, value);

    this.sendMessage(player, `You gained ${value} XP.`);
  }
}
