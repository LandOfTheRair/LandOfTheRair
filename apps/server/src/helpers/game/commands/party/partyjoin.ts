import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { cleanPartyName } from '@lotr/shared';
import { worldPlayerGet } from '@lotr/core';

export class PartyJoin extends MacroCommand {
  override aliases = ['party join'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (this.game.partyHelper.isInParty(player)) {
      return this.sendMessage(player, 'You are already in a party!');
    }

    const party = this.game.partyManager.getParty(
      cleanPartyName(args.stringArgs),
    );
    if (!party) return this.sendMessage(player, 'That party does not exist!');

    const leaderPlayer = worldPlayerGet(party.members[0]);
    if (!leaderPlayer) {
      return this.sendMessage(player, 'Somehow, that person is not in game!');
    }

    if (!this.game.targettingHelper.isVisibleTo(player, leaderPlayer, true)) {
      return this.sendMessage(player, 'You do not see the leader!');
    }

    this.game.partyHelper.joinParty(player, party.name);

    this.sendMessage(player, `Welcome to the "${party.name}" party.`);
  }
}
