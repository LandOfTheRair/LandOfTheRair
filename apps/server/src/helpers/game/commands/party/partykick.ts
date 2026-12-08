import {
  MacroCommand,
  worldPartyIsInParty,
  worldPartyIsInSameParty,
  worldPartyIsLeader,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { worldPlayerGet } from '@lotr/core';

export class PartyKick extends MacroCommand {
  override aliases = ['party kick'];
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
      return this.sendMessage(player, 'You cannot kick yourself!');
    }

    const kickedPlayer = worldPlayerGet(args.stringArgs);
    if (!kickedPlayer) {
      return this.sendMessage(player, 'That person is not in game!');
    }

    if (!worldPartyIsInSameParty(player, kickedPlayer)) {
      return this.sendMessage(player, 'That person is not in your party!');
    }

    this.game.partyManager.kickPartyMember(kickedPlayer);

    this.sendMessage(player, `Kicked ${kickedPlayer.name} from your party.`);
  }
}
