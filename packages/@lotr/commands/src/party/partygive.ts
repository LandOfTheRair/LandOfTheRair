import {
  MacroCommand,
  worldPartyGiveLeader,
  worldPartyIsInParty,
  worldPartyIsInSameParty,
  worldPartyIsLeader,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { worldPlayerGet } from '@lotr/core';

export class PartyGive extends MacroCommand {
  override aliases = ['party give'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!worldPartyIsInParty(player)) {
      return this.sendMessage(player, 'You are not in a party!');
    }
    if (!worldPartyIsLeader(player)) {
      return this.sendMessage(player, 'You are not the party leader!');
    }
    if (player.username === args.stringArgs) {
      return this.sendMessage(player, 'You cannot give lead to yourself!');
    }

    const newLeaderPlayer = worldPlayerGet(args.stringArgs);
    if (!newLeaderPlayer) {
      return this.sendMessage(player, 'That person is not in game!');
    }

    if (!worldPartyIsInSameParty(player, newLeaderPlayer)) {
      return this.sendMessage(player, 'That person is not in your party!');
    }

    worldPartyGiveLeader(newLeaderPlayer);

    this.sendMessage(
      player,
      `${newLeaderPlayer.name} is the new party leader.`,
    );
  }
}
