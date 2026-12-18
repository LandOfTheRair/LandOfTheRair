import { groundRemove } from '@lotr/ground';
import type {
  IItemDefinition,
  INPCDefinition,
  IRNGDungeonMetaConfig,
  ISpawnerData,
  Rollable,
} from '@lotr/interfaces';
import { RNGDungeonMapGenerator } from '@lotr/procgen';
import fs from 'fs-extra';
import { Injectable } from 'injection-js';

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
  spawnerCustomAdd,
  spawnerCustomClearMap,
  rngDungeonSpoilerLogSet,
} from '@lotr/content';
import { worldGetMapAndState, worldMapCreateOrReplace } from '@lotr/core';
import { consoleError, consoleLog } from '@lotr/logger';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class RNGDungeonGenerator extends BaseService {
  public init() {}

  // generate the whole-ass dungeon!
  public generateDungeon(map: IRNGDungeonMetaConfig, seed?: number) {
    const config = coreRNGDungeonConfig();

    const defaultDungeon = worldGetMapAndState('RNGTemplate100');

    if (!defaultDungeon || !defaultDungeon.map) {
      consoleError(
        'RNGDungeonGenerator',
        new Error('Could not find default dungeon template.'),
      );
      return;
    }

    const defaultSeed =
      map.name
        .split('')
        .map((c) => c.charCodeAt(0))
        .reduce((a, b) => a + b, 0) + +dailyResetTime();
    seed ??= defaultSeed;

    consoleLog(
      'RNGDungeonGenerator',
      `Today's seed for ${map.name}: "${seed}"`,
    );

    const validRuneScrolls = itemGetMatchingName('Rune Scroll -')
      // filter out holiday scrolls
      .filter((f) => !f.binds)
      .filter((f) => (f.trait?.level ?? 0) <= map.itemProps.maxTraitLevel)
      .filter(
        (f) =>
          (f.requirements?.level ?? 0) >= map.itemProps.minTraitScrollLevel &&
          (f.requirements?.level ?? 0) <= map.itemProps.maxTraitScrollLevel,
      );
    const generator = new RNGDungeonMapGenerator(
      map,
      defaultDungeon.map.tiledJSON,
      seed,
      config,
      coreChallenge(),
      coreSpriteInfo(),
      itemGetMatchingName(map.name).concat(validRuneScrolls),
    );

    const { mapJSON, creatures, spawners, items, mapDroptable } =
      generator.generateBaseMap();

    // debug copy of the generated map
    fs.ensureDirSync('content/maps/generated');
    fs.writeJSON(`content/maps/generated/${map.name}.json`, mapJSON);

    const spoilerLog = generator.finalSpoilerLog;
    rngDungeonSpoilerLogSet(map.name, spoilerLog);

    this.updateMapDroptable(map.name, mapDroptable);
    this.updateItems(map.name, items);
    this.updateCreatures(map.name, creatures.flat());
    this.updateSpawners(map.name, spawners.flat());

    this.updateMap(map.name, mapJSON);
  }

  // updating the map info, file, and the content for the game
  private async updateMap(mapName: string, mapJSON: any) {
    const mapData = worldGetMapAndState(mapName);
    mapData?.state?.removeAllNPCs();

    // replace the map even if the ground wipe fails, or it stays locked until the next reset
    try {
      await groundRemove(mapName);
    } catch (e) {
      consoleError('RNGDungeonGenerator', e as Error);
    }

    worldMapCreateOrReplace(this.game, mapName, mapJSON);
  }

  private updateMapDroptable(mapName: string, droptable: Rollable[]) {
    droptableCustomMapAdd(mapName, droptable);
  }

  private updateItems(mapName: string, items: IItemDefinition[]) {
    itemCustomClearMap(mapName);
    items.forEach((item) => itemCustomAdd(mapName, item));
  }

  private updateCreatures(mapName: string, creatures: INPCDefinition[]) {
    npcCustomClearMap(mapName);
    creatures.forEach((creature) => npcCustomAdd(mapName, creature));
  }

  private updateSpawners(mapName: string, spawners: ISpawnerData[]) {
    spawnerCustomClearMap(mapName);
    spawners.forEach((spawner) =>
      spawnerCustomAdd(mapName, spawner.tag, spawner),
    );
  }
}
