import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { worldPlayersAll } from '@lotr/core';

export class GMListPlayers extends MacroCommand {
  override aliases = ['@listplayers', '@lp', '@whois'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const allPlayers = worldPlayersAll().map(
      (p) => `${p.name} (${p.username}) | ${p.map}:${p.x},${p.y}`,
    );

    const message = `**All Players**: <br><br>${allPlayers.join('<br>')}`;

    this.sendMessage(player, message);

    args.callbacks.emit({
      type: GameServerResponse.SendAlert,
      title: `Player List`,
      content: message,
    });
  }
}
