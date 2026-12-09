import { playerActionQueueClear } from '@lotr/characters';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import type { Player } from '../../../../../models';
import { messageSendLogToPlayer } from '@lotr/messages';

export class ClearCommand extends MacroCommand {
  override aliases = ['clear'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    playerActionQueueClear(player as Player);
    messageSendLogToPlayer(player, {
      message: 'Command buffer and current target cleared.',
      setTarget: null,
    });
  }
}
