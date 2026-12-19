import { mkdirSync } from 'fs';
import { writeFile } from 'fs/promises';

import { sumBy } from 'lodash';
import type { LoggerTimer } from 'logger-timer';

import {
  coreChallenge,
  coreRNGDungeonConfig,
  coreSpriteInfo,
  dailyResetTime,
  droptableCustomMapAdd,
  itemCustomAdd,
  itemCustomClearMap,
  itemGetMatchingName,
  npcCustomAdd,
  npcCustomClearMap,
  rngDungeonSpoilerLogSet,
  spawnerCustomAdd,
  spawnerCustomClearMap,
} from '@lotr/content';
import type { Player } from '@lotr/db';
import { groundRemove } from '@lotr/ground';
import type {
  IItemDefinition,
  IMapProperties,
  INPCDefinition,
  IRNGDungeonMetaConfig,
  IServerGame,
  ISpawnerData,
} from '@lotr/interfaces';
import { consoleError, consoleLog } from '@lotr/logger';
import { messageSendLogToPlayer } from '@lotr/messages';
import { RNGDungeonMapGenerator } from '@lotr/procgen';
import { worldGetMapAndState, worldPlayersInMap } from '@lotr/world';
import { teleport, teleportToRespawnPoint } from './teleport';
import { worldMapCreateOrReplace } from './worldmaps';

// yyyy-MM-dd timestamp of last reset; used to prevent resetting the dungeon too often
let lastDungeonReset = '';

function resetDateGet(): string {
  return dailyResetTime().toFormat('yyyy-MM-dd');
}

function defaultSeedGet(mapName: string): number {
  return sumBy(mapName.split(''), (c) => c.charCodeAt(0)) + +dailyResetTime();
}

function runeScrollsGet({
  maxTraitLevel,
  minTraitScrollLevel,
  maxTraitScrollLevel,
}: IRNGDungeonMetaConfig['itemProps']): IItemDefinition[] {
  return (
    itemGetMatchingName('Rune Scroll -')
      // filter out holiday scrolls
      .filter((f) => !f.binds)
      .filter((f) => (f.trait?.level ?? 0) <= maxTraitLevel)
      .filter(
        (f) =>
          (f.requirements?.level ?? 0) >= minTraitScrollLevel &&
          (f.requirements?.level ?? 0) <= maxTraitScrollLevel,
      )
  );
}

function playerKick(
  game: IServerGame,
  player: Player,
  props: IMapProperties,
): void {
  // "respawnKick" maps kick us to their own location, others to our respawn point
  if (props.respawnKick && props.kickMap && props.kickX && props.kickY) {
    teleport(game, player, {
      x: props.kickX,
      y: props.kickY,
      map: props.kickMap,
    });
  } else {
    teleportToRespawnPoint(game, player);
  }

  messageSendLogToPlayer(player, {
    message: 'The ether forces you out of your current location!',
  });
}

// lock a map, and kick all the players out
function mapLockAndKick(game: IServerGame, mapName: string): void {
  const { map } = worldGetMapAndState(mapName);
  if (!map) return;

  map.properties.blockEntry = true;
  worldPlayersInMap(mapName).forEach((p) =>
    playerKick(game, p as Player, map.properties),
  );
}

// debug copy of the generated map, served by the map editor route
function debugMapWrite(mapName: string, mapJSON: unknown): void {
  mkdirSync('content/maps/generated', { recursive: true });
  writeFile(
    `content/maps/generated/${mapName}.json`,
    `${JSON.stringify(mapJSON)}\n`,
  ).catch((e) => consoleError('RNGDungeonGenerator', e as Error));
}

function contentReplace(
  mapName: string,
  items: IItemDefinition[],
  creatures: INPCDefinition[],
  spawners: ISpawnerData[],
): void {
  itemCustomClearMap(mapName);
  items.forEach((item) => itemCustomAdd(mapName, item));

  npcCustomClearMap(mapName);
  creatures.forEach((creature) => npcCustomAdd(mapName, creature));

  spawnerCustomClearMap(mapName);
  spawners.forEach((spawner) =>
    spawnerCustomAdd(mapName, spawner.tag, spawner),
  );
}

async function mapReplace(
  game: IServerGame,
  mapName: string,
  mapJSON: unknown,
): Promise<void> {
  worldGetMapAndState(mapName).state?.removeAllNPCs();

  // replace the map even if the ground wipe fails, or it stays locked until the next reset
  try {
    await groundRemove(mapName);
  } catch (e) {
    consoleError('RNGDungeonGenerator', e as Error);
  }

  worldMapCreateOrReplace(game, mapName, mapJSON);
}

// generate a dungeon, and swap its map and content for the new ones
export function rngDungeonGenerate(
  game: IServerGame,
  map: IRNGDungeonMetaConfig,
  seed = defaultSeedGet(map.name),
): void {
  mapLockAndKick(game, map.name);

  const template = worldGetMapAndState('RNGTemplate100').map;
  if (!template) {
    consoleError(
      'RNGDungeonGenerator',
      new Error('Could not find default dungeon template.'),
    );
    return;
  }

  consoleLog('RNGDungeonGenerator', `Today's seed for ${map.name}: "${seed}"`);

  const generator = new RNGDungeonMapGenerator(
    map,
    template.tiledJSON,
    seed,
    coreRNGDungeonConfig(),
    coreChallenge(),
    coreSpriteInfo(),
    itemGetMatchingName(map.name).concat(runeScrollsGet(map.itemProps)),
  );
  const { mapJSON, creatures, spawners, items, mapDroptable } =
    generator.generateBaseMap();

  debugMapWrite(map.name, mapJSON);
  rngDungeonSpoilerLogSet(map.name, generator.finalSpoilerLog);
  droptableCustomMapAdd(map.name, mapDroptable);
  contentReplace(map.name, items, creatures.flat(), spawners.flat());

  mapReplace(game, map.name, mapJSON);
}

export function rngDungeonsGenerate(game: IServerGame): void {
  consoleLog('RNGDungeonManager', 'Generating dungeons...');

  // reset the timestamp first, just in case the tick comes around again too quickly
  lastDungeonReset = resetDateGet();

  // lock every map and kick all players out before generation
  const dungeons = coreRNGDungeonConfig().dungeonConfigs;
  dungeons.forEach((map) => mapLockAndKick(game, map.name));
  dungeons.forEach((map) => rngDungeonGenerate(game, map));
}

export function rngDungeonTick(game: IServerGame, timer: LoggerTimer): void {
  const now = Date.now();

  timer.startTimer(`rngdungeon-${now}`);
  if (lastDungeonReset !== resetDateGet()) rngDungeonsGenerate(game);
  timer.stopTimer(`rngdungeon-${now}`);
}
