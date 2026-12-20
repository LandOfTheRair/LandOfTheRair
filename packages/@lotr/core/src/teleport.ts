import type { Player } from '@lotr/db';
import { dbWorldMapBonusXPGet } from '@lotr/db';

import { truncate } from 'lodash';

import { isDead, isPlayer } from '@lotr/characters';
import { traitLevelValue } from '@lotr/content';
import type {
  ICharacter,
  IDialogChatAction,
  IPlayer,
  IServerGame,
  ISuccorInfo,
} from '@lotr/interfaces';
import { GameAction, GameServerResponse } from '@lotr/interfaces';
import { consoleLog, logCrashContextEntry } from '@lotr/logger';
import { messageSendLogToPlayer, messageSendSimple } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';
import {
  transmissionDataSendPlayer,
  transmissionMovementPatchSend,
  transmissionSendResponseToAccount,
} from '@lotr/transmission';
import {
  worldGetMapAndState,
  worldMapIsDungeon,
  worldMapStateGetForCharacter,
  worldPartyIsInParty,
  worldPartyNameOf,
} from '@lotr/world';
import { playerFOVCalculate } from './playerfov';
import { playerStatusReset } from './playerstatus';
import {
  worldMapDestinationNameGet,
  worldMapEnsureExists,
  worldMapJoin,
  worldMapLeave,
} from './worldmaps';

export function teleportCharacterXYSet(char: ICharacter, x: number, y: number) {
  const oldPos = { oldX: char.x, oldY: char.y };

  char.x = x;
  char.y = y;

  const mapData = worldGetMapAndState(char.map);
  if (!mapData.map || !mapData.state) return;

  const { map, state } = mapData;

  if (
    char.x > map.width - 4 ||
    char.x < 4 ||
    char.y > map.height - 4 ||
    char.y < 4
  ) {
    char.x = map.respawnPoint.x;
    char.y = map.respawnPoint.y;
    messageSendSimple(
      char,
      `This teleport has gone out of bounds to ${x}, ${y} - please report this to a GM.`,
    );
  }

  state.moveNPCOrPlayer(char, oldPos);

  if (isPlayer(char)) {
    playerFOVCalculate(char as Player);
  }
}

// teleport a player somewhere
export function teleport(
  game: IServerGame,
  player: Player,
  { x, y, map }: { x: number; y: number; map?: string },
): boolean {
  logCrashContextEntry(
    player,
    `${player.username}#${player.name}: teleport to ${map ?? player.map}:${x},${y}`,
  );

  // if we're not changing maps, move on this one
  if (!map || player.map === map) {
    teleportCharacterXYSet(player, x, y);
    playerStatusReset(player, { sendFOV: false });
    transmissionMovementPatchSend(player);
  }

  // check if the new map even exists before going
  if (map && player.map !== map) {
    // get the real destination name (in case of dungeon) and ensure it exists before traveling there
    const destinationMapName = worldMapDestinationNameGet(player, map);

    worldMapEnsureExists(
      game,
      map,
      worldPartyNameOf(player),
      destinationMapName,
    );

    const mapData = worldGetMapAndState(destinationMapName);
    if (!mapData.state || !mapData.map) {
      messageSendLogToPlayer(player, {
        message: `Warning: map ${map} does not exist.`,
      });
      return false;
    }

    // some maps can temporarily block entry
    if (mapData.map.properties.blockEntry) {
      const message =
        mapData.map.properties.blockEntryMessage ||
        'That area is closed temporarily.';
      messageSendLogToPlayer(player, { message });
      return false;
    }

    if (!player.isBeingForciblyRespawned) {
      worldMapLeave(game, player);
    } else {
      worldMapStateGetForCharacter(player)?.removePlayer(player);
    }

    // order of operations here is REALLY important

    // first we update the map, then join the map
    player.map = destinationMapName;
    worldMapJoin(game, player);

    // then we send a blank FOV patch to the player so they don't see a random spot on the map
    transmissionMovementPatchSend(player, true);

    // then we update their x/y to the new x/y
    const oldPos = { oldX: player.x, oldY: player.y };
    player.x = x;
    player.y = y;

    // joinMap placed them at their old map's coordinates
    mapData.state.moveNPCOrPlayer(player, oldPos);

    // then we send them the new map
    transmissionDataSendPlayer(player, GameAction.GameSetMap, {
      rawJSON: { map: mapData.map.mapDataJSON },
    });

    // then we update their status based on the new map, and send them the new movement patch with their real FOV
    playerStatusReset(player, { sendFOV: false });
    transmissionMovementPatchSend(player);

    if (worldMapIsDungeon(player.map)) {
      effectAdd(player, '', 'EtherManipulation');
    }

    if (dbWorldMapBonusXPGet(player.map)) {
      effectAdd(player, '', 'BonusGains');
    }
  }

  return true;
}

// teleport a player to their respawn point
export function teleportToRespawnPoint(
  game: IServerGame,
  player: Player,
): void {
  teleport(game, player, {
    x: player.respawnPoint.x,
    y: player.respawnPoint.y,
    map: player.respawnPoint.map,
  });
}

// whether or not you can enter a map - instanced maps require you to be in a party
export function teleportCanEnterMap(player: Player, map: string): boolean {
  if (worldMapIsDungeon(map)) {
    return worldPartyIsInParty(player);
  }

  return true;
}

// these are all related to the teleport skill
export function teleportLocationsMax(player: IPlayer): number {
  return 20 + traitLevelValue(player, 'ExpandedMemory');
}

export function teleportLocationMemorize(
  player: IPlayer,
  name: string,
): boolean {
  name = truncate(name, { length: 15, omission: '' }).trim();
  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return false;

  if (!map.canMemorize || !map.canTeleport(player)) {
    messageSendLogToPlayer(player, {
      message:
        'The surroundings swirl together in your head, making it hard to concentrate.',
    });
    return false;
  }

  const maxTeleports = teleportLocationsMax(player);
  if (Object.keys(player.teleportLocations || {}).length >= maxTeleports) {
    messageSendLogToPlayer(player, {
      message: 'You find it difficult to remember any more locations.',
    });
    return false;
  }

  if (player.teleportLocations?.[name]) {
    messageSendLogToPlayer(player, {
      message: 'You already know a place by that name!',
    });
    return false;
  }

  player.teleportLocations = player.teleportLocations || {};
  player.teleportLocations[name] = {
    x: player.x,
    y: player.y,
    map: player.map,
  };

  return true;
}

export function teleportLocationForget(player: IPlayer, name: string): boolean {
  if (player.teleportLocations?.[name]) {
    delete player.teleportLocations[name];
    return true;
  }

  return false;
}

export function teleportLocationsShow(player: IPlayer, spell = 'teleport') {
  const teleports = Object.keys(player.teleportLocations || {});
  const teleportsCurrently = teleports.length;
  const teleportsMax = teleportLocationsMax(player);

  if (teleports.length === 0) {
    messageSendLogToPlayer(player, {
      message: 'You have not memorized any locations to teleport to.',
    });

    const memorizeChat: IDialogChatAction = {
      message: 'You need to memorize a new location first.',
      displayTitle: 'No Teleports',
      options: [
        { text: 'Cancel', action: 'noop' },
        {
          text: `Memorize New (${teleportsCurrently}/${teleportsMax})`,
          action: 'memorize',
        },
      ],
    };

    transmissionSendResponseToAccount(
      player.username,
      GameServerResponse.DialogChat,
      memorizeChat,
    );
    return;
  }

  const options = [
    { text: 'Nowhere', action: 'noop' },
    { text: 'Forget Location', action: 'forget' },
    {
      text: `Memorize New (${teleportsCurrently}/${teleportsMax})`,
      action: 'memorize',
    },
  ];

  let msg = `Your teleports (${teleportsCurrently}/${teleportsMax}):`;
  teleports.forEach((tp, i) => {
    msg = `${msg}<br>${i + 1}: ${tp} - ${player.teleportLocations[tp]!.map}`;
    options.push({
      text: `"${tp}" (${player.teleportLocations[tp]!.map})`,
      action: `cast ${spell} ${tp}`,
    });
  });

  messageSendLogToPlayer(player, { message: msg });

  const formattedChat: IDialogChatAction = {
    message: 'Teleport to where?',
    displayTitle: 'Teleport',
    width: '600px',
    options,
  };

  transmissionSendResponseToAccount(
    player.username,
    GameServerResponse.DialogChat,
    formattedChat,
  );
}

// teleport the player to the succor location
export function teleportSuccor(
  game: IServerGame,
  player: IPlayer,
  succorInfo: ISuccorInfo,
) {
  if (isDead(player)) return;

  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return;

  if (!map.canSuccor(player)) {
    messageSendSimple(player, 'The blob turns to ash in your hand!');
    return;
  }

  if (!succorInfo.map || !succorInfo.x || !succorInfo.y) {
    messageSendSimple(player, 'Your succor is not valid.');
    consoleLog(
      'PlayerHelper:DoSuccor',
      `Bad Succor: ${JSON.stringify(succorInfo)}`,
    );
    return;
  }

  messageSendSimple(
    player,
    'You are whisked back to the place in your stored memories!',
  );
  teleport(game, player as Player, succorInfo);
  transmissionMovementPatchSend(player as Player);
}
