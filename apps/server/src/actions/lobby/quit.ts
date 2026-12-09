import type { IServerGame } from '@lotr/interfaces';
import { GameAction, GameServerEvent } from '@lotr/interfaces';

import { syncSessionStatistics } from '@lotr/characters';
import { ServerAction } from '../../models/ServerAction';
import { worldPlayerGet } from '@lotr/core';
import { dbPrepareForTransmission } from '@lotr/db';

export class QuitAction extends ServerAction {
  override type = GameServerEvent.QuitGame;
  override requiredKeys = [];

  override async act(game: IServerGame, { broadcast, emit }, data) {
    if (!game.lobbyManager.hasJoinedGame(data.username)) return { message: '' };

    const player = worldPlayerGet(data.account.username);

    game.lobbyManager.leaveGame(data.username);

    if (player) {
      syncSessionStatistics(player);

      emit({
        action: GameAction.SetCharacterSlotInformation,
        slot: player.charSlot,
        characterInfo: dbPrepareForTransmission(player),
      });

      emit({
        action: GameAction.SetSessionStatistics,
        statistics: player.sessionStatistics,
      });
    }

    broadcast({
      action: GameAction.ChatUserLeaveGame,
      username: data.username,
    });

    emit({
      action: GameAction.GameQuit,
    });

    return {};
  }
}
