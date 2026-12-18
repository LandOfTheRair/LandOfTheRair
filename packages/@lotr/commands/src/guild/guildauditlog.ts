import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { guildAuditLogSend } from '@lotr/guilds';

export class GuildAuditLog extends MacroCommand {
  override aliases = ['guild auditlog'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    guildAuditLogSend(player as Player);
  }
}
