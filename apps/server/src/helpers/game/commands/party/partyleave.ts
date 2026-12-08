import { MacroCommand, worldPartyIsInParty } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class PartyLeave extends MacroCommand {
  override aliases = ['party leave'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!worldPartyIsInParty(player)) {
      return this.sendMessage(player, 'You are not in a party!');
    }

    this.game.partyManager.leaveParty(player);
    this.sendMessage(player, "You've left the party.");
  }
}
