import { MacroCommand, movementMoveTowards } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class Chase extends MacroCommand {
  override aliases = ['chase'];
  override canBeInstant = false;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);

    if (!target) {
      this.sendMessage(player, "You don't see that target!");
      return;
    }

    movementMoveTowards(this.game, player, target);
  }
}
