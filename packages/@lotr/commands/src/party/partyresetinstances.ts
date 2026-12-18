import { groundsPartyRemove } from '@lotr/ground';
import {
  MacroCommand,
  worldPartyIsInParty,
  worldPartyIsLeader,
  worldPartyNameOf,
  worldMapPartyHasPlayers,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class PartyResetInstances extends MacroCommand {
  override aliases = ['party resetinstances'];
  override canBeInstant = true;
  override canBeFast = true;

  override async execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!worldPartyIsInParty(player)) {
      return this.sendMessage(player, 'You are not in a party!');
    }
    if (!worldPartyIsLeader(player)) {
      return this.sendMessage(player, 'You are not the party leader!');
    }

    const partyName = worldPartyNameOf(player);

    // validate if any player exists in any party map
    if (worldMapPartyHasPlayers(partyName)) {
      return this.sendMessage(
        player,
        'Someone is in one of your party instances, and they cannot be cleared at this time.',
      );
    }

    // remove all the grounds for the party that exists
    await groundsPartyRemove(partyName);

    this.sendMessage(player, "You've reset all instances for your party!");
  }
}
