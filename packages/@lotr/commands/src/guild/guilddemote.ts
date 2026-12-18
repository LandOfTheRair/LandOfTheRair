import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildMemberDemote } from '@lotr/guilds';

export class GuildDemote extends MacroCommand {
  override aliases = ['guild demote'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    guildMemberDemote(player as Player, args.stringArgs);
  }
}
