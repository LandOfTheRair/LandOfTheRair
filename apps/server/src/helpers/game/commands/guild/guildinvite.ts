import { isPlayer } from '@lotr/characters';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '../../../../models';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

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

    this.game.guildManager.inviteMember(player as Player, target as Player);
  }
}
