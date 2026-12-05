import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';

export class GMUpdateContent extends MacroCommand {
  override aliases = ['@updatecontent', '@update'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override async execute(player: IPlayer, args: IMacroCommandArgs) {
    this.sendMessage(player, 'Initiating a content update.');

    try {
      await this.game.contentLoader.reload();
    } catch (e) {
      consoleError('GMUpdateContent', e as Error);
      return this.sendMessage(
        player,
        'Content update failed. Check the server log.',
      );
    }

    this.sendMessage(player, 'Content updated!');
  }
}
