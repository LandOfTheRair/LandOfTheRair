import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildByIdGet, guildMessageSend } from '@lotr/guilds';

export class GuildSay extends MacroCommand {
  override aliases = ['guildsay'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const guild = guildByIdGet((player as Player).guildId);
    if (!guild) {
      this.sendMessage(player, 'You do not have a guild!');
      return;
    }

    guildMessageSend(guild, `[Guild] **${player.name}**: ${args.stringArgs}`);
  }
}
