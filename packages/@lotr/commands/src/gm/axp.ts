import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { playerAxpGain } from '@lotr/characters';

export class GMAXP extends MacroCommand {
  override aliases = ['@gainaxp', '@axp'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) {
      this.sendMessage(player, 'Syntax: AXPGained');
      return;
    }

    const value = +args.stringArgs;
    playerAxpGain(player, value);

    this.sendMessage(player, `You gained ${value} AXP.`);
  }
}
