import { MacroCommand } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildInviteAccept } from '@lotr/guilds';

export class GuildInviteAccept extends MacroCommand {
  override aliases = ['guild inviteaccept'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer) {
    guildInviteAccept(player as Player);
  }
}
