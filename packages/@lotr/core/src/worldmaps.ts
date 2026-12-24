import { playerRestore } from './playerrestore';
import { cloneDeep, zipObject } from 'lodash';
import type { LoggerTimer } from 'logger-timer';

import { isDead } from '@lotr/characters';
import { coreRNGDungeonConfig } from '@lotr/content';
import type { Player } from '@lotr/db';
import { hasEffect } from '@lotr/effects';
import { effectRemoveByName } from '@lotr/effects-engine';
import {
  groundMapInit,
  groundMapSpawnersGet,
  groundSingleSave,
  groundSpawnersBoost,
} from '@lotr/ground';
import type {
  IMapState,
  IPlayer,
  IServerGame,
  ISpawner,
  IWorldMap,
} from '@lotr/interfaces';
import { ObjectType } from '@lotr/interfaces';
import {
  consoleDebug,
  consoleError,
  consoleLog,
  logCrashContextEntry,
} from '@lotr/logger';
import {
  worldCharacterAdd,
  worldCharacterRemove,
  worldGetMapAndState,
  worldMapAdd,
  worldMapGet,
  worldMapInstanceAdd,
  worldMapInstanceGet,
  worldMapInstancePrototypeAdd,
  worldMapInstancePrototypeRemove,
  worldMapInstanceRemove,
  worldMapIsDungeon,
  worldMapRemove,
  worldMapStateAll,
  worldMapStateGet,
  worldMapStateRemove,
  worldMapStateSet,
  worldPartyNameOf,
  worldPlayerMapGet,
  worldPlayerMapRemove,
  worldPlayerMapSet,
  worldMapScriptGet,
} from '@lotr/world';
import { MapState } from './mapstate';
import { playerRespawnPointReset } from './playerstatus';

// not live maps
const mapsInactiveSince: Record<string, number> = {};
const instancedMapPrototypes: Record<string, any> = {};

// a list of map names for easy iteration
const mapNames: string[] = [];

// the number of players in each map, semaphore to indicate if a map should activate or not
const mapPlayerCounts: Record<string, number> = {};

// the list of active maps to run ticks on
const activeMaps: Set<string> = new Set<string>();

// players leaving the current map
const isLeavingMap: Record<string, boolean> = {};

// uninitialized spawners
let totalSpawnersFromStart = 0;
let uninitializedSpawners: ISpawner[] = [];

// read when queued, since a ground save can overwrite the saved ticks before init
const queuedSpawnerTicks = new Map<ISpawner, number>();

export function worldMapNamesGet(): string[] {
  return mapNames;
}

export function worldMapsActiveGet(): string[] {
  return [...activeMaps];
}

export function worldMapsActiveHashGet(): Record<string, any> {
  return zipObject([...activeMaps], Array(activeMaps.size).fill(true));
}

// whether or not you should be able to enter a dungeon
export function worldMapsCanInitDungeonSpawners(): boolean {
  return uninitializedSpawners.length < 50;
}

export function worldMapsLoadPercentageGet(): string {
  return (
    (
      (100 * (totalSpawnersFromStart - uninitializedSpawners.length)) /
      totalSpawnersFromStart
    ).toFixed(1) + '%'
  );
}

function worldMapSpawnerSavedTickGet(spawner: ISpawner): number | undefined {
  return groundMapSpawnersGet(spawner.mapName).find(
    (s) =>
      spawner.pos.x === s.x &&
      spawner.pos.y === s.y &&
      spawner.spawnerName === s.name,
  )?.currentTick;
}

function worldMapSpawnersQueue(spawners: ISpawner[]): void {
  totalSpawnersFromStart += spawners.length;

  spawners.forEach((spawner) => {
    const savedTick = worldMapSpawnerSavedTickGet(spawner);
    if (savedTick !== undefined) queuedSpawnerTicks.set(spawner, savedTick);
  });

  const isSpawnerImportant = (spawner: ISpawner) =>
    spawner.spawnerName.includes('Green NPC') || spawner.areCreaturesDangerous;

  const importantSpawners = spawners.filter((s) => isSpawnerImportant(s));
  const unimportantSpawners = spawners.filter((s) => !isSpawnerImportant(s));

  uninitializedSpawners.unshift(...importantSpawners);
  uninitializedSpawners.push(...unimportantSpawners);
}

export function worldMapsInitAll() {
  const allSpawners: ISpawner[] = [];
  worldMapStateAll().forEach((state) => {
    state.init();
    allSpawners.push(...state.allSpawners);
  });

  worldMapSpawnersQueue(allSpawners);
}

function worldMapStateInit(mapName: string): void {
  const state = worldMapStateGet(mapName);
  if (!state) return;

  state.init();

  worldMapSpawnersQueue(state.allSpawners);
}

function worldMapScriptSetup(
  game: IServerGame,
  map: IWorldMap,
  mapState: IMapState,
) {
  if (!map.properties.script) return;

  worldMapScriptGet(map.properties.script)!.setup(game, map, mapState);
  worldMapScriptGet(map.properties.script)!.events(game, map, mapState);
}

function worldMapCreate(game: IServerGame, mapName: string, mapJson: any) {
  consoleDebug('WorldManager', `Creating map ${mapName}`);

  try {
    groundMapInit(mapName);
    worldMapAdd(mapName, mapJson);

    const mapRef = worldMapGet(mapName);
    if (mapRef) {
      const state = new MapState(game, mapRef);
      worldMapStateSet(mapName, state);
      worldMapScriptSetup(game, mapRef, state);
    }
  } catch (e) {
    consoleError('WorldManager:CreateMap', e, mapName);
  }
}

export function worldMapCreateOrReplace(
  game: IServerGame,
  mapName: string,
  mapJson: any,
) {
  mapsInactiveSince[mapName] = Date.now();
  if (!mapNames.includes(mapName)) mapNames.push(mapName);

  worldMapRemove(mapName);
  worldMapStateRemove(mapName);

  worldMapCreate(game, mapName, mapJson);
  worldMapStateInit(mapName);
}

function worldMapInstanceCreate(
  game: IServerGame,
  mapName: string,
  mapJson: any,
  partyName: string,
) {
  groundMapInit(mapName, partyName);

  worldMapInstanceAdd(mapName, cloneDeep(mapJson));

  const instanceRef = worldMapInstanceGet(mapName);
  if (!instanceRef) return;

  const state = new MapState(game, instanceRef);
  worldMapStateSet(mapName, state);
  worldMapScriptSetup(game, instanceRef, state);
  worldMapStateInit(mapName);
}

function worldMapInstanceCleanUp(mapName: string) {
  worldMapInstanceRemove(mapName);
  worldMapStateRemove(mapName);
  worldMapInstancePrototypeRemove(mapName);
}

export function worldMapPartyHasPlayers(partyName: string): boolean {
  return (
    Object.keys(mapPlayerCounts).filter(
      (x) => mapPlayerCounts[x]! > 0 && x.includes(`(${partyName})`),
    ).length > 0
  );
}

export function worldMapDestinationNameGet(
  player: IPlayer,
  mapName: string,
): string {
  if (worldMapIsDungeon(mapName)) {
    return `${mapName} (${worldPartyNameOf(player)})`;
  }

  return mapName;
}

export function worldMapEnsureExists(
  game: IServerGame,
  mapName: string,
  partyName: string,
  mapNameWithParty: string,
): void {
  if (mapName === mapNameWithParty) return;
  if (worldMapInstanceGet(mapNameWithParty)) return;

  worldMapInstanceCreate(
    game,
    mapNameWithParty,
    instancedMapPrototypes[mapName],
    partyName,
  );

  worldMapInstancePrototypeAdd(mapNameWithParty, mapName);
}

export function worldMapIsEtherForce(mapName: string): boolean {
  return coreRNGDungeonConfig()
    .dungeonConfigs.map((x) => x.name)
    .includes(mapName);
}

// if a player logs into a closed door, send them to the respawn point
export function worldMapDoorCheckOnLogin(player: Player): void {
  const { x, y } = player;

  const mapData = worldGetMapAndState(player.map);
  if (!mapData) return;

  const { map, state } = mapData;
  if (!map || !state) return;

  const door = map.getInteractableOfTypeAt(x, y, ObjectType.Door);

  if (door && !state.isDoorOpen(door.id)) {
    player.x = map.respawnPoint.x;
    player.y = map.respawnPoint.y;
    player.map = map.respawnPoint.map;
  }
}

function worldMapLeaveFrom(
  player: Player,
  oldMap: string,
  kickToRespawnPointIfInDungeon: boolean,
): void {
  // knowledge is keyed by position, so leave before any kick below moves the player
  worldCharacterRemove(player);
  worldMapStateGet(oldMap)?.removePlayer(player);

  const mapData = worldGetMapAndState(oldMap);

  // people leaving dungeons (via slam) get banished to respawn
  if (kickToRespawnPointIfInDungeon && worldMapIsDungeon(oldMap)) {
    player.map = player.respawnPoint.map;
    player.x = player.respawnPoint.x;
    player.y = player.respawnPoint.y;

    // if the map has a respawn kick set, we will also try to force to there (unless a teleport already picked a new map)
  } else if (player.map === oldMap && mapData.map?.properties.respawnKick) {
    player.map = mapData.map.properties.respawnMap;
    player.x = mapData.map.properties.respawnX;
    player.y = mapData.map.properties.respawnY;
  }

  // cannot keep summons when going between maps
  if (hasEffect(player, 'FindFamiliar')) {
    effectRemoveByName(player, 'FindFamiliar');
  }

  // the ids are of creatures on the map being left
  player.agro = {};

  worldPlayerMapRemove(player.username);

  mapPlayerCounts[oldMap] = mapPlayerCounts[oldMap] || 0;
  mapPlayerCounts[oldMap] = Math.max(mapPlayerCounts[oldMap] - 1, 0);
  if (mapPlayerCounts[oldMap] <= 0) {
    activeMaps.delete(oldMap);

    if (!worldMapIsDungeon(oldMap)) {
      mapsInactiveSince[oldMap] = Date.now();
    }
  }

  if (mapPlayerCounts[oldMap] === 0) {
    groundSingleSave(oldMap);

    if (worldMapIsDungeon(oldMap)) {
      worldMapInstanceCleanUp(oldMap);

      consoleLog('Map:Recycle', `Recycling instance map ${oldMap}.`);
    }
  }

  consoleLog(
    'Map:Leave',
    `${player.name} (${player.username}) leaving map ${oldMap} (${mapPlayerCounts[oldMap]} players).`,
  );
}

export function worldMapLeave(
  game: IServerGame,
  player: Player,
  kickToRespawnPointIfInDungeon = false,
) {
  if (isLeavingMap[player.username]) return;

  const startMap = worldPlayerMapGet(player.username);
  if (!startMap) return;

  logCrashContextEntry(
    player,
    `${player.username}#${player.name}: leave map ${startMap}`,
  );

  // before any revive, so a dead tutorial player respawns at the default point
  if (startMap === 'Tutorial') {
    playerRespawnPointReset(player);
  }

  // dead people leaving get auto-respawned; a respawn on another map rejoins there, so we leave wherever they end up
  if (isDead(player)) {
    player.isBeingForciblyRespawned = true;
    try {
      playerRestore(game, player);
    } finally {
      player.isBeingForciblyRespawned = false;
    }
  }

  const oldMap = worldPlayerMapGet(player.username);
  if (!oldMap) return;

  isLeavingMap[player.username] = true;

  // a flag left set by a throw would keep the player from ever leaving a map again
  try {
    worldMapLeaveFrom(player, oldMap, kickToRespawnPointIfInDungeon);
  } finally {
    isLeavingMap[player.username] = false;
  }
}

export function worldMapJoin(game: IServerGame, player: Player) {
  worldMapLeave(game, player);

  const mapName = player.map;
  logCrashContextEntry(
    player,
    `${player.username}#${player.name}: join map ${mapName}`,
  );

  worldPlayerMapSet(player.username, mapName);
  mapPlayerCounts[mapName] = mapPlayerCounts[mapName] || 0;
  mapPlayerCounts[mapName]++;

  if (!activeMaps.has(mapName)) {
    activeMaps.add(mapName);
    groundSpawnersBoost(mapName, mapsInactiveSince[mapName] ?? 0);
    delete mapsInactiveSince[mapName];
  }

  worldCharacterAdd(player);
  worldMapStateGet(mapName)?.addPlayer(player);

  consoleLog(
    'Map:Join',
    `${player.name} (${player.username}) joining map ${mapName} (${mapPlayerCounts[mapName]} players).`,
  );
}

export function worldMapSpawnerTick(timer: LoggerTimer) {
  const nextSpawners = uninitializedSpawners.slice(0, 25);
  if (nextSpawners.length === 0) return;

  consoleDebug(
    'WorldManager:SpawnerInit',
    `Initializing ${nextSpawners.length} spawners (${uninitializedSpawners.length} remain)...`,
  );

  nextSpawners.forEach((spawner) => {
    try {
      const savedTick = queuedSpawnerTicks.get(spawner);
      queuedSpawnerTicks.delete(spawner);

      spawner.setTick(savedTick ?? 0);
      spawner.tryInitialSpawn();

      // after the initial spawn, which needs tick 0
      if (savedTick === undefined) spawner.desyncRespawnTimer();
    } catch (e) {
      // a bad spawner shouldn't stall the rest of the queue
      consoleError(
        'WorldManager:SpawnerInit',
        e as Error,
        `${spawner.spawnerName} @ ${spawner.mapName}:${spawner.pos.x},${spawner.pos.y}`,
      );
    }
  });

  uninitializedSpawners = uninitializedSpawners.slice(25);
}

export function worldMapSteadyTick(timer: LoggerTimer) {
  const now = Date.now();

  activeMaps.forEach((activeMap) => {
    const state = worldMapStateGet(activeMap);
    if (!state) {
      consoleError(
        'WorldManager:MapTick',
        new Error(`Map ${activeMap} does not have state.`),
      );
      return;
    }

    timer.startTimer(`map-${activeMap}-${now}`);
    try {
      state.steadyTick(timer);
    } catch (e) {
      consoleError('WorldManager:SteadyTick', e as Error, activeMap);
    } finally {
      timer.stopTimer(`map-${activeMap}-${now}`);
    }
  });
}

export function worldMapNPCTick(timer: LoggerTimer) {
  activeMaps.forEach((activeMap) => {
    const state = worldMapStateGet(activeMap);
    if (!state) {
      consoleError(
        'WorldManager:MapTick',
        new Error(`Map ${activeMap} does not have state.`),
      );
      return;
    }

    timer.startTimer(`npc-${activeMap}`);
    try {
      state.npcTick();
    } catch (e) {
      consoleError('WorldManager:NPCTick', e as Error, activeMap);
    } finally {
      timer.stopTimer(`npc-${activeMap}`);
    }
  });
}

export function worldMapsLoad(
  game: IServerGame,
  loadedMaps: Array<{ name: string; map: any }>,
  timer: LoggerTimer,
): void {
  loadedMaps.forEach(({ name, map }) => {
    if (worldMapIsDungeon(name)) {
      instancedMapPrototypes[name] = map;
      return;
    }

    mapsInactiveSince[name] = Date.now();
    timer.startTimer('createmap-' + name);
    worldMapCreate(game, name, map);
    timer.stopTimer('createmap-' + name);
    mapNames.push(name);

    if (map.properties.script && !worldMapScriptGet(map.properties.script)) {
      consoleError(
        'MapLoading',
        new Error(
          `Map ${name} references script ${map.properties.script} which does not exist!`,
        ),
      );
    }
  });
}
