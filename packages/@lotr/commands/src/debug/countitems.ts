import { groundItemsAllGet } from '@lotr/ground';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { MessageType } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';

export class DebugCountItems extends MacroCommand {
  override aliases = ['&items'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const mapItemCount = groundItemsAllGet(player.map).length;
    const message = `[Debug] There are currently ${mapItemCount} items on the ground in this world.`;
    messageSendLogToPlayer(player, { message, sfx: undefined }, [
      MessageType.Description,
    ]);
  }
}
