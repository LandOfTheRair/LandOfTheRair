import {
  MacroCommand,
  worldGetMapAndState,
  interactionDoorTryOpen,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { directionFromText, directionToOffset } from '@lotr/shared';

export class Door extends MacroCommand {
  override aliases = ['open', 'close'];
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) return;

    let offset = { x: 0, y: 0 };
    const dir = directionFromText(args.stringArgs);
    if (dir) {
      offset = directionToOffset(dir);
    } else {
      [offset.x, offset.y] = args.arrayArgs.map((z) => +z) as [number, number];
    }

    const door = worldGetMapAndState(player.map).map?.getInteractableAt(
      player.x + offset.x,
      player.y + offset.y,
    );
    if (!door) {
      return this.sendMessage(player, 'There is no door there.');
    }

    interactionDoorTryOpen(player, door);
  }
}
