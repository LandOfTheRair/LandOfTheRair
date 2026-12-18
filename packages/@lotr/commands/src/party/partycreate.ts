import {
  MacroCommand,
  worldPartyCreate,
  worldPartyIsInParty,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { cleanPartyName } from '@lotr/shared';
import { worldPartyGet } from '@lotr/core';

export class PartyCreate extends MacroCommand {
  override aliases = ['party create'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (worldPartyIsInParty(player)) {
      return this.sendMessage(player, 'You are already in a party!');
    }
    const partyName = cleanPartyName(args.stringArgs);
    if (!partyName) {
      return this.sendMessage(
        player,
        'You need to specify a valid party name!',
      );
    }

    // check the stored name, or a longer or padded name could replace a live party
    if (worldPartyGet(partyName)) {
      return this.sendMessage(player, 'That party already exists!');
    }

    worldPartyCreate(player, partyName);
    this.sendMessage(player, `You've created the "${partyName}" party!`);
  }
}
