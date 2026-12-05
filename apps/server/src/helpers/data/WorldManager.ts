import { Injectable } from 'injection-js';
import { LoggerTimer } from 'logger-timer';
import path from 'path';

import fs from 'fs-extra';
import { cloneDeep, zipObject } from 'lodash';
import readdir from 'recursive-readdir';

import { hasEffect } from '@lotr/effects';
import type {
  ICharacter,
  IMapScript,
  IMapState,
  IPlayer,
  ISpawner,
  IWorldMap,
} from '@lotr/interfaces';
import { ObjectType } from '@lotr/interfaces';
import type { Player } from '../../models';
import { BaseService } from '../../models/BaseService';

import { isDead } from '@lotr/characters';
import { coreRNGDungeonConfig } from '@lotr/content';
import {
  MapState,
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
  worldMapRemove,
  worldMapStateAll,
  worldMapStateGet,
  worldMapStateRemove,
  worldMapStateSet,
} from '@lotr/core';
import type { IWorldManager } from '@lotr/interfaces';
import {
  consoleDebug,
  consoleError,
  consoleLog,
  logCrashContextEntry,
} from '@lotr/logger';
import * as MapScripts from '../../models/world/mapscripts';

@Injectable()
export class WorldManager extends BaseService implements IWorldManager {
  // not live maps
  private mapsInactiveSince: Record<string, number> = {};
  private instancedMapPrototypes: Record<string, any> = {};

  // a list of map names for easy iteration
  private mapNames: string[] = [];
  public get allMapNames(): string[] {
    return this.mapNames;
  }

  // a record of all map scripts
  private mapScripts: Record<string, IMapScript> = {};

  // the number of players in each map, semaphore to indicate if a map should activate or not
  private mapPlayerCounts: Record<string, number> = {};

  // the maps players are currently located in
  private playersInMaps: Record<string, string> = {};

  // the list of active maps to run ticks on
  private activeMaps: Set<string> = new Set<string>();

  // players leaving the current map
  private isLeavingMap: Record<string, boolean> = {};

  // uninitialized spawners
  private totalSpawnersFromStart = 0;
  private uninitializedSpawners: ISpawner[] = [];

  public get currentlyActiveMaps(): string[] {
    return [...this.activeMaps];
  }

  public get currentlyActiveMapHash(): Record<string, any> {
    return zipObject(
      [...this.activeMaps],
      Array(this.activeMaps.size).fill(true),
    );
  }

  // whether or not you should be able to enter a dungeon
  public get shouldAllowNewSpawnersToBeInitializedFromDungeons(): boolean {
    return this.uninitializedSpawners.length < 50;
  }

  public get loadPercentage(): string {
    return (
      (
        (100 *
          (this.totalSpawnersFromStart - this.uninitializedSpawners.length)) /
        this.totalSpawnersFromStart
      ).toFixed(1) + '%'
    );
  }

  public async init() {
    // load map scripts first
    Object.keys(MapScripts).forEach((mapScript) => {
      const scriptObj = new MapScripts[mapScript]();
      this.mapScripts[scriptObj.name] = scriptObj;
    });

    const timer = new LoggerTimer({
      isActive: !process.env.DISABLE_TIMERS,
      dumpThreshold: 500,
    });

    timer.startTimer('basemaps');
    const baseMaps = await readdir('content/maps');
    timer.stopTimer('basemaps');

    timer.startTimer('outputmaps');
    const outMaps = await readdir('content/_output/maps');
    timer.stopTimer('outputmaps');

    const allMaps = [...baseMaps, ...outMaps];

    timer.startTimer('readmaps');
    const loadedMaps: Array<{ name: string; map: any }> = await Promise.all(
      allMaps
        .filter((x) => !x.includes('generated'))
        .map(async (x) => ({
          name: path.basename(x, '.json'),
          map: await fs.readJson(x),
        })),
    );
    timer.stopTimer('readmaps');

    timer.startTimer('loadmaps');
    loadedMaps.forEach(({ name, map }) => {
      if (this.isDungeon(name)) {
        this.instancedMapPrototypes[name] = map;
        return;
      }

      this.mapsInactiveSince[name] = Date.now();
      timer.startTimer('createmap-' + name);
      this.createMap(name, map);
      timer.stopTimer('createmap-' + name);
      this.mapNames.push(name);

      if (map.properties.script && !this.mapScripts[map.properties.script]) {
        consoleError(
          'MapLoading',
          new Error(
            `Map ${name} references script ${map.properties.script} which does not exist!`,
          ),
        );
      }
    });
    timer.stopTimer('loadmaps');

    timer.dumpTimers();
  }

  private addUninitializedSpawners(spawners: ISpawner[]): void {
    this.totalSpawnersFromStart += spawners.length;

    const isSpawnerImportant = (spawner: ISpawner) =>
      spawner.spawnerName.includes('Green NPC') ||
      spawner.areCreaturesDangerous;

    const importantSpawners = spawners.filter((s) => isSpawnerImportant(s));
    const unimportantSpawners = spawners.filter((s) => !isSpawnerImportant(s));

    this.uninitializedSpawners.unshift(...importantSpawners);
    this.uninitializedSpawners.push(...unimportantSpawners);
  }

  public initAllMaps() {
    const allSpawners: ISpawner[] = [];
    worldMapStateAll().forEach((state) => {
      state.init();
      allSpawners.push(...state.allSpawners);
    });

    this.addUninitializedSpawners(allSpawners);
  }

  private initSpecificMapState(mapName: string): void {
    const state = worldMapStateGet(mapName);
    if (!state) return;

    state.init();

    this.addUninitializedSpawners(state.allSpawners);
  }

  public createOrReplaceMap(mapName: string, mapJson: any) {
    this.mapsInactiveSince[mapName] = Date.now();
    if (!this.mapNames.includes(mapName)) this.mapNames.push(mapName);

    worldMapRemove(mapName);
    worldMapStateRemove(mapName);

    this.createMap(mapName, mapJson);
    this.initSpecificMapState(mapName);
  }

  private createMap(mapName: string, mapJson: any) {
    consoleDebug('WorldManager', `Creating map ${mapName}`);

    try {
      this.game.groundManager.initGroundForMap(mapName);
      worldMapAdd(mapName, mapJson);

      const mapRef = worldMapGet(mapName);
      if (mapRef) {
        const state = new MapState(this.game, mapRef);
        worldMapStateSet(mapName, state);
        this.handleMapSetup(mapRef, state);
      }
    } catch (e) {
      consoleError(
        'WorldManager',
        new Error(`Could not create map ${mapName}`),
        e,
      );
    }
  }

  private createInstancedMap(mapName: string, mapJson: any, partyName: string) {
    this.game.groundManager.initGroundForMap(mapName, partyName);

    worldMapInstanceAdd(mapName, cloneDeep(mapJson));

    const instanceRef = worldMapInstanceGet(mapName);
    if (!instanceRef) return;

    const state = new MapState(this.game, instanceRef);
    worldMapStateSet(mapName, state);
    this.handleMapSetup(instanceRef, state);
    this.initSpecificMapState(mapName);
  }

  private cleanUpInstancedMap(mapName: string) {
    worldMapInstanceRemove(mapName);
    worldMapStateRemove(mapName);
    worldMapInstancePrototypeRemove(mapName);
  }

  private handleMapSetup(map: IWorldMap, mapState: IMapState) {
    if (!map.properties.script) return;

    this.mapScripts[map.properties.script].setup(this.game, map, mapState);
    this.mapScripts[map.properties.script].events(this.game, map, mapState);
  }

  public isAnyPlayerInPartyMap(partyName: string): boolean {
    return (
      Object.keys(this.mapPlayerCounts).filter(
        (x) => this.mapPlayerCounts[x] > 0 && x.includes(`(${partyName})`),
      ).length > 0
    );
  }

  public getDestinationMapName(player: IPlayer, mapName: string): string {
    if (this.isDungeon(mapName)) {
      return `${mapName} (${this.game.partyHelper.partyName(player)})`;
    }

    return mapName;
  }

  public getMapScript(map: string): IMapScript | undefined {
    return this.mapScripts[map];
  }

  public ensureMapExists(
    mapName: string,
    partyName: string,
    mapNameWithParty: string,
  ): void {
    if (mapName === mapNameWithParty) return;
    if (worldMapInstanceGet(mapNameWithParty)) return;

    this.createInstancedMap(
      mapNameWithParty,
      this.instancedMapPrototypes[mapName],
      partyName,
    );

    worldMapInstancePrototypeAdd(mapNameWithParty, mapName);
  }

  public isEtherForceMap(mapName: string): boolean {
    return coreRNGDungeonConfig()
      .dungeonConfigs.map((x) => x.name)
      .includes(mapName);
  }

  public isDungeon(mapName: string): boolean {
    return mapName.includes('-Dungeon');
  }

  public getMapStateAndXYForCharacterItemDrop(
    character: ICharacter,
    defaultX: number,
    defaultY: number,
  ): { state: IMapState; x: number; y: number } {
    let state = worldMapStateGet(character.map)!;
    let x = defaultX;
    let y = defaultY;

    if (this.isDungeon(character.map)) {
      const instanceRef = worldMapInstanceGet(character.map);

      const newMap = instanceRef?.properties.gearDropMap ?? character.map;

      const instanceNewRef = worldMapInstanceGet(newMap);

      if (newMap !== character.map) {
        state = worldMapStateGet(newMap)!;
        x =
          instanceRef?.properties.gearDropX ??
          instanceNewRef?.respawnPoint.x ??
          10;
        y =
          instanceRef?.properties.gearDropY ??
          instanceNewRef?.respawnPoint.y ??
          10;
      }
    }

    // special case for non-dungeon, volatile maps (solokar, etc)
    const mapData = worldGetMapAndState(character.map);
    if (mapData.map?.properties.gearDropMap) {
      state = worldMapStateGet(mapData.map.properties.gearDropMap)!;
      if (state) {
        x = mapData.map.properties.gearDropX ?? mapData.map.respawnPoint.x;
        y = mapData.map.properties.gearDropY ?? mapData.map.respawnPoint.y;
      }
    }

    return { state, x, y };
  }

  // if a player logs into a closed door, send them to the respawn point
  public checkPlayerForDoorsBeforeJoiningGame(player: Player): void {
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

  public getPlayersInMap(map: string): ICharacter[] {
    return Object.keys(this.playersInMaps)
      .filter((x) => this.playersInMaps[x] === map)
      .map((x) =>
        this.game.playerManager.getPlayerByUsername(x),
      ) as ICharacter[];
  }

  public joinMap(player: Player) {
    this.leaveMap(player);

    const mapName = player.map;
    logCrashContextEntry(
      player,
      `${player.username}#${player.name}: join map ${mapName}`,
    );

    this.playersInMaps[player.username] = mapName;
    this.mapPlayerCounts[mapName] = this.mapPlayerCounts[mapName] || 0;
    this.mapPlayerCounts[mapName]++;

    if (!this.activeMaps.has(mapName)) {
      this.activeMaps.add(mapName);
      this.game.groundManager.boostSpawnersInMapBasedOnTimestamp(
        mapName,
        this.mapsInactiveSince[mapName] ?? 0,
      );
      delete this.mapsInactiveSince[mapName];
    }

    worldCharacterAdd(player);
    worldMapStateGet(mapName)?.addPlayer(player);

    consoleLog(
      'Map:Join',
      `${player.name} (${player.username}) joining map ${mapName} (${this.mapPlayerCounts[mapName]} players).`,
    );
  }

  public leaveMap(player: Player, kickToRespawnPointIfInDungeon = false) {
    if (this.isLeavingMap[player.username]) return;

    const startMap = this.playersInMaps[player.username];
    if (!startMap) return;

    logCrashContextEntry(
      player,
      `${player.username}#${player.name}: leave map ${startMap}`,
    );

    // before any revive, so a dead tutorial player respawns at the default point
    if (startMap === 'Tutorial') {
      this.game.playerHelper.resetSpawnPointToDefault(player);
    }

    // dead people leaving get auto-respawned; a respawn on another map rejoins there, so we leave wherever they end up
    if (isDead(player)) {
      player.isBeingForciblyRespawned = true;
      this.game.deathHelper.restore(player);
      player.isBeingForciblyRespawned = false;
    }

    const oldMap = this.playersInMaps[player.username];
    if (!oldMap) return;

    this.isLeavingMap[player.username] = true;

    // knowledge is keyed by position, so leave before any kick below moves the player
    worldCharacterRemove(player);
    worldMapStateGet(oldMap)?.removePlayer(player);

    const mapData = worldGetMapAndState(oldMap);

    // people leaving dungeons (via slam) get banished to respawn
    if (kickToRespawnPointIfInDungeon && this.isDungeon(oldMap)) {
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
      this.game.effectHelper.removeEffectByName(player, 'FindFamiliar');
    }

    delete this.playersInMaps[player.username];

    this.mapPlayerCounts[oldMap] = this.mapPlayerCounts[oldMap] || 0;
    this.mapPlayerCounts[oldMap] = Math.max(
      this.mapPlayerCounts[oldMap] - 1,
      0,
    );
    if (this.mapPlayerCounts[oldMap] <= 0) {
      this.activeMaps.delete(oldMap);

      if (!this.isDungeon(oldMap)) {
        this.mapsInactiveSince[oldMap] = Date.now();
      }
    }

    if (this.mapPlayerCounts[oldMap] === 0) {
      this.game.groundManager.saveSingleGround(oldMap);

      if (this.isDungeon(oldMap)) {
        this.cleanUpInstancedMap(oldMap);

        consoleLog('Map:Recycle', `Recycling instance map ${oldMap}.`);
      }
    }

    consoleLog(
      'Map:Leave',
      `${player.name} (${player.username}) leaving map ${oldMap} (${this.mapPlayerCounts[oldMap]} players).`,
    );

    this.isLeavingMap[player.username] = false;
  }

  public spawnerTick(timer) {
    const nextSpawners = this.uninitializedSpawners.slice(0, 25);
    if (nextSpawners.length === 0) return;

    consoleDebug(
      'WorldManager:SpawnerInit',
      `Initializing ${nextSpawners.length} spawners (${this.uninitializedSpawners.length} remain)...`,
    );

    nextSpawners.forEach((spawner) => {
      try {
        const oldSpawners = this.game.groundManager.getMapSpawners(
          spawner.mapName,
        );
        const spawnerRef = oldSpawners.find(
          (s) =>
            spawner.pos.x === s.x &&
            spawner.pos.y === s.y &&
            spawner.spawnerName === s.name,
        );

        spawner.setTick(spawnerRef?.currentTick ?? 0);
        spawner.tryInitialSpawn();

        // after the initial spawn, which needs tick 0
        if (!spawnerRef) spawner.desyncRespawnTimer();
      } catch (e) {
        // a bad spawner shouldn't stall the rest of the queue
        consoleError(
          'WorldManager:SpawnerInit',
          e as Error,
          `${spawner.spawnerName} @ ${spawner.mapName}:${spawner.pos.x},${spawner.pos.y}`,
        );
      }
    });

    this.uninitializedSpawners = this.uninitializedSpawners.slice(25);
  }

  public steadyTick(timer) {
    const now = Date.now();

    this.activeMaps.forEach((activeMap) => {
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

  public npcTick(timer) {
    this.activeMaps.forEach((activeMap) => {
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
}
