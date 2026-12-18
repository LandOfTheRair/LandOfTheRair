import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildMemberKick } from '@lotr/guilds';

export class GuildKick extends MacroCommand {
  override aliases = ['guild kick'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    guildMemberKick(player as Player, args.stringArgs);
  }
}
