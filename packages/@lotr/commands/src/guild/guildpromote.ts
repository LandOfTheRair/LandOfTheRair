import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildMemberPromote } from '@lotr/guilds';

export class GuildPromote extends MacroCommand {
  override aliases = ['guild promote'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    guildMemberPromote(player as Player, args.stringArgs);
  }
}
