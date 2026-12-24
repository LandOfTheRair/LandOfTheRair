import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import {
  lobbyBlockingGame,
  lobbyGetOnlineUsernames,
  lobbyToggleBlockingGame,
} from '@lotr/lobby';
import { consoleError } from '@lotr/logger';
import { ServerAction } from '../../models/ServerAction';

export class BlockGameAndKickAllAction extends ServerAction {
  override type = GameServerEvent.BlockAndKickAll;
  override canBeUnattended = true;
  override requiredKeys = [];

  // eslint-disable-next-line no-empty-pattern
  override async act(game: IServerGame, {}, data) {
    if (!game.lobbyManager.isConnectedGm(data.username)) {
      return { message: 'Not a GM.' };
    }

    try {
      // a second call must not open the game back up
      if (!lobbyBlockingGame()) lobbyToggleBlockingGame();

      // kick everyone
      lobbyGetOnlineUsernames().forEach((username) => {
        if (game.lobbyManager.hasJoinedGame(username)) {
          game.lobbyManager.forceLeaveGame(username);
        }
      });
    } catch (e) {
      consoleError('BlockGameAndKickAllAction', e as Error);
      return {
        message:
          'Could not kick all/block? I would normally say to contact a GM, but this is probably your fault.',
      };
    }

    return {};
  }
}
