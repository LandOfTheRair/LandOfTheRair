import { MacroCommand } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildLeave } from '@lotr/guilds';

export class GuildLeave extends MacroCommand {
  override aliases = ['guild leave'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer) {
    guildLeave(player as Player);
  }
}
