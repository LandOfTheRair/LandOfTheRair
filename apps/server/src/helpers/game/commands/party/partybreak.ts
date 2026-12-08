import {
  MacroCommand,
  worldPartyIsInParty,
  worldPartyIsLeader,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class PartyBreak extends MacroCommand {
  override aliases = ['party break'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!worldPartyIsInParty(player)) {
      return this.sendMessage(player, 'You are not in a party!');
    }
    if (!worldPartyIsLeader(player)) {
      return this.sendMessage(player, 'You are not the party leader!');
    }

    this.game.partyManager.breakParty(player);

    this.sendMessage(player, 'Broke up the party.');
  }
}
