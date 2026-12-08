import { lobbyBlockingGame, lobbyToggleBlockingGame } from '@lotr/lobby';
import type { ILobbyCommand } from '../../../interfaces';

import type { IServerGame } from '@lotr/interfaces';
import { messageGetSystemObject } from '@lotr/messages';

export class LockGameCommand implements ILobbyCommand {
  name = '/lockgame';
  syntax = '/lockgame';

  async do(message: string, game: IServerGame, emit: (args) => void) {
    lobbyToggleBlockingGame();

    emit(
      messageGetSystemObject(
        `Game entry is ${lobbyBlockingGame() ? 'BLOCKED' : 'no longer blocked'}.`,
      ),
    );

    return true;
  }
}
