import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import { ServerAction } from '../../models';
import { worldPlayerGet } from '@lotr/core';

export class CommandAction extends ServerAction {
  override type = GameServerEvent.DoCommand;
  override requiredKeys = ['command'];

  override async act(game: IServerGame, callbacks, data) {
    if (!game.lobbyManager.hasJoinedGame(data.username)) return { message: '' };

    const player = worldPlayerGet(data.account.username);
    if (!player) return { message: 'Player ref is not available.' };

    game.commandHandler.doCommand(player, data, callbacks);

    return {};
  }
}
