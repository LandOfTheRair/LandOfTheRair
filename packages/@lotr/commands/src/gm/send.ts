import { isPlayer } from '@lotr/characters';
import {
  MacroCommand,
  worldPlayerMapStateRefresh,
  teleport,
  playerSaveAllInBackground,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class GMSend extends MacroCommand {
  override aliases = ['@send'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [targetName, x, y, map] = args.arrayArgs as [
      string,
      string,
      string,
      string?,
    ];
    // knowledge and spatial lookups are keyed by whole tiles
    if (!targetName || !Number.isInteger(+x) || !Number.isInteger(+y)) {
      this.sendMessage(player, 'Syntax: Player X Y [Map]');
      return;
    }

    const target = targetGetFirstPossibleInViewRange(player, targetName);
    if (!target) return this.youDontSeeThatPerson(player, targetName);

    if (!isPlayer(target)) {
      return this.sendMessage(player, 'That is not a player.');
    }

    this.sendMessage(target, 'Woosh.');
    teleport(this.game, target as Player, { x: +x, y: +y, map });

    worldPlayerMapStateRefresh(target as Player);
    playerSaveAllInBackground('GMSend');
  }
}
