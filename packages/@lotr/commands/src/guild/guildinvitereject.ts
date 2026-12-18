import { MacroCommand } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildInviteDeny } from '@lotr/guilds';

export class GuildInviteReject extends MacroCommand {
  override aliases = ['guild invitereject'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer) {
    guildInviteDeny(player as Player);
  }
}
