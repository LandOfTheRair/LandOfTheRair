import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { Tradeskill } from '@lotr/interfaces';
import { playerTradeskillGain } from '@lotr/characters';

export class GMGainTradeskill extends MacroCommand {
  override aliases = ['@gaintradeskill', '@tradeskill', '@ts'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) {
      this.sendMessage(player, 'Syntax: TradeskillName Amount');
      return;
    }

    const skill =
      Tradeskill[args.stringArgs.split(' ')[0] as keyof typeof Tradeskill];
    const value = Math.round(+args.stringArgs.split(' ')[1]!);

    if (!skill) {
      return this.sendMessage(player, 'That is not a valid tradeskill name.');
    }

    try {
      playerTradeskillGain(player, skill, value);
      this.sendMessage(player, `You gained ${value} skill in ${skill}.`);
    } catch (e) {
      this.sendMessage(player, `@tradeskill function failed. ${e}`);
    }
  }
}
