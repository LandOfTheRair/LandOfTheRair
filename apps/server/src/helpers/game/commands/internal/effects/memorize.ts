import { hasLearned } from '@lotr/characters';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { effectAdd } from '@lotr/effects-engine';

export class MemorizeCommand extends MacroCommand {
  override aliases = ['memorize'];

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!hasLearned(player, 'Teleport')) {
      this.sendMessage(player, 'You do not have the ability to teleport!');
      return;
    }

    if (!args.stringArgs) {
      args.callbacks.emit({
        type: GameServerResponse.SendInput,
        title: 'Memorize Location',
        content: 'Please name this location for your memories.',
        extraData: { okText: 'Yes, memorize!', cancelText: 'No, cancel' },
        okAction: { command: 'memorize', args: '$value' },
      });

      this.sendMessage(player, 'You need to name this location!');

      return;
    }

    const didMemorize = this.game.teleportHelper.memorizeLocation(
      player,
      args.stringArgs,
    );
    if (!didMemorize) return;

    this.sendMessage(
      player,
      'You spend a moment taking in your surroundings...',
    );

    effectAdd(player, '', 'Stun', {
      effect: {
        duration: 5,
        extra: { disableMessages: true, disableRecently: true },
      },
    });
  }
}
