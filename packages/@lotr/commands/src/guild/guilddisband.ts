import { MacroCommand } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildDisband } from '@lotr/guilds';

export class GuildDisband extends MacroCommand {
  override aliases = ['guild disband'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer) {
    guildDisband(player as Player);
  }
}
