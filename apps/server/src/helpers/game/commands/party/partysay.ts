import { MacroCommand, worldPartyNameOf } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { cleanMessage, truncateMessage } from '@lotr/shared';
import { worldPartyGet } from '@lotr/core';

export class PartySay extends MacroCommand {
  override aliases = ['partysay'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const partyName = worldPartyNameOf(player);
    if (!partyName) {
      this.sendMessage(player, 'You do not have a party!');
      return;
    }

    const party = worldPartyGet(partyName);
    if (!party) {
      this.sendMessage(player, 'You do not have a party!');
      return;
    }

    this.game.partyManager.partyMessage(
      party,
      `[Party] **${player.name}**: ${truncateMessage(cleanMessage(args.stringArgs))}`,
    );
  }
}
