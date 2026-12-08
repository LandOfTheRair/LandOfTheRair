import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { worldPlayerGet } from '@lotr/core';

export class PartyGive extends MacroCommand {
  override aliases = ['party give'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!this.game.partyHelper.isInParty(player)) {
      return this.sendMessage(player, 'You are not in a party!');
    }
    if (!this.game.partyHelper.isLeader(player)) {
      return this.sendMessage(player, 'You are not the party leader!');
    }
    if (player.username === args.stringArgs) {
      return this.sendMessage(player, 'You cannot give lead to yourself!');
    }

    const newLeaderPlayer = worldPlayerGet(args.stringArgs);
    if (!newLeaderPlayer) {
      return this.sendMessage(player, 'That person is not in game!');
    }

    if (!this.game.partyHelper.isInSameParty(player, newLeaderPlayer)) {
      return this.sendMessage(player, 'That person is not in your party!');
    }

    this.game.partyHelper.giveParty(newLeaderPlayer);

    this.sendMessage(
      player,
      `${newLeaderPlayer.name} is the new party leader.`,
    );
  }
}
