import { merge } from 'lodash';

import type { IServerGame, IWorldMap } from '@lotr/interfaces';
import { GameAction, GameServerEvent } from '@lotr/interfaces';

import { worldGetMapAndState, worldPlayerMapStateRefresh } from '@lotr/core';
import { lobbyBlockingGame, lobbyGetAccount } from '@lotr/lobby';
import type { Player } from '@lotr/db';
import { dbPrepareForTransmission } from '@lotr/db';
import { ServerAction } from '../../models/ServerAction';
import { messageGetSystemObject } from '@lotr/messages';

// joining waits on the database, so a second request could pass the in-game check meanwhile
const joiningUsernames = new Set<string>();

export class PlayAction extends ServerAction {
  override type = GameServerEvent.PlayCharacter;
  override requiredKeys = ['charSlot'];

  override async act(game: IServerGame, { broadcast, emit }, data) {
    if (data.account.isBanned) {
      emit(
        messageGetSystemObject(
          'You are not able to enter the game at this time. Contact a GM or email help@rair.land if you believe this is in error.',
        ),
      );

      return {};
    }

    if (lobbyBlockingGame()) {
      emit(
        messageGetSystemObject(`The game is currently updating, so play is disabled for a few minutes.
        If this persists for too long, contact a GM or email help@rair.land.`),
      );

      return {};
    }

    if (
      game.lobbyManager.hasJoinedGame(data.username) ||
      joiningUsernames.has(data.username)
    ) {
      return { message: 'Already in game.' };
    }

    const charSlot = data.charSlot;

    let player!: Player;
    for (const checkPlayer of data.account.players) {
      if (checkPlayer?.charSlot !== charSlot) continue;
      player = checkPlayer;
    }

    if (!player) return { message: `No character in slot ${charSlot}.` };

    const autoApplyUserData = game.testHelper.autoApplyUserData;
    merge(player, autoApplyUserData);

    const mapName = player.map;

    let map: IWorldMap | undefined = worldGetMapAndState(mapName)?.map;
    if (!map || !player.x || !player.y || isNaN(player.x) || isNaN(player.y)) {
      map = worldGetMapAndState('Tutorial')?.map;

      player.map = 'Tutorial';
      player.x = 14;
      player.y = 14;
    }

    // if they're out of bounds, drop them on the respawn point
    if (
      map &&
      (player.x > map.width - 4 ||
        player.y > map.height - 4 ||
        player.x <= 4 ||
        player.y <= 4)
    ) {
      player.x = map.respawnPoint.x;
      player.y = map.respawnPoint.y;
    }

    if (map && map.properties.respawnKick && map.properties.kickMap) {
      const respawnMap = map.properties.kickMap;
      const respawnX = map.properties.kickX ?? 0;
      const respawnY = map.properties.kickY ?? 0;

      map = worldGetMapAndState(respawnMap)?.map;

      player.map = respawnMap;
      player.x = respawnX;
      player.y = respawnY;
    }

    joiningUsernames.add(data.username);
    try {
      await game.lobbyManager.joinGame(data.account, player);
    } finally {
      joiningUsernames.delete(data.username);
    }

    // a logout or newer login during the join already ran without seeing this player
    if (lobbyGetAccount(data.username) !== data.account) {
      game.lobbyManager.leaveGame(data.username);
      return {};
    }

    emit({
      action: GameAction.GamePlay,
    });

    emit({
      action: GameAction.GameSetPlayer,
      player: dbPrepareForTransmission(player),
    });

    emit({
      action: GameAction.GameSetMap,
      rawJSON: { map: map!.mapDataJSON },
    });

    broadcast({
      action: GameAction.ChatUserEnterGame,
      username: data.username,
    });

    worldPlayerMapStateRefresh(player);

    return {};
  }
}
