import { MacroCommand, movementPathfind } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class Move extends MacroCommand {
  override aliases = ['move'];
  override canBeFast = true;
  override canBeInstant = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [x, y] = args.arrayArgs.map((v) => +v) as [number, number];
    movementPathfind(this.game, player, {
      xDiff: x,
      yDiff: y,
    });
  }
}
