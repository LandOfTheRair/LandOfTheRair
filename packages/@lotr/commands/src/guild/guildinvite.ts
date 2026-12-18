import { isPlayer } from '@lotr/characters';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';
import { guildMemberInvite } from '@lotr/guilds';

export class GuildInvite extends MacroCommand {
  override aliases = ['guild invite'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);
    if (!target) return this.youDontSeeThatPerson(player, args.stringArgs);

    if (!isPlayer(target)) {
      this.sendMessage(player, 'That is not a player!');
      return;
    }

    guildMemberInvite(player as Player, target as Player);
  }
}
