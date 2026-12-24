import {
  MacroCommand,
  worldPlayerMapStateRefresh,
  teleport,
  playerSaveAllInBackground,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';

export class GMTeleport extends MacroCommand {
  override aliases = ['@teleport', '@t'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [x, y, map] = args.arrayArgs as [string, string, string?];
    // knowledge and spatial lookups are keyed by whole tiles
    if (!Number.isInteger(+x) || !Number.isInteger(+y)) {
      this.sendMessage(player, 'Syntax: X Y [Map]');
      return;
    }

    this.sendMessage(player, 'Woosh.');
    teleport(this.game, player as Player, { x: +x, y: +y, map });

    worldPlayerMapStateRefresh(player as Player);
    playerSaveAllInBackground('GMTeleport');
  }
}
