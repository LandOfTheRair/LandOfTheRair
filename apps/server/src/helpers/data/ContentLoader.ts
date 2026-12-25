import childProcess from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';
import { Injectable } from 'injection-js';

import dl from 'download-github-repo';

import {
  achievementsLoadForGame,
  holidaysLoadForGame,
  setContentKey,
  settingsLoadForGame,
  textLoadForGame,
} from '@lotr/content';
import type {
  IAchievement,
  IClassTraitTree,
  INPCDefinition,
  IMapScriptData,
  INPCScript,
  IQuest,
  IRecipe,
  ISpellData,
  IStatusEffectData,
  ITrait,
} from '@lotr/interfaces';
import {
  combatSettingsLoad,
  damagePhysicalSettingsLoad,
  deathSettingsLoad,
  itemConditionSettingsLoad,
  movementSettingsLoad,
} from '@lotr/core';
import { consoleLog, consoleWarn } from '@lotr/logger';
import { spellsRegisterAll } from '@lotr/magic';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class ContentLoader extends BaseService {
  private pending: Array<() => void> = [];
  private isReloading = false;

  public async reload() {
    if (this.isReloading) {
      throw new Error('A content reload is already running.');
    }

    this.isReloading = true;
    try {
      await new Promise<void>((resolve, reject) => {
        dl('LandOfTheRair/Content', 'content', (err) =>
          err ? reject(err) : resolve(),
        );
      });

      // the install step rebuilds _output, which init reads
      await promisify(childProcess.exec)(
        'cd content && npm install --unsafe-perm',
      );
      this.init();
      this.reinitContentCaches();
    } finally {
      this.isReloading = false;
    }
  }

  private stage<T extends Parameters<typeof setContentKey>[0]>(
    key: T,
    value: Parameters<typeof setContentKey<T>>[1],
  ) {
    this.pending.push(() => setContentKey(key, value));
  }

  // these services copy content or settings into fields during their own init
  private reinitContentCaches() {
    spellsRegisterAll(this.game);
    movementSettingsLoad();

    [this.game.commandHandler, this.game.playerManager].forEach((service) =>
      service.init(),
    );
  }

  public init() {
    // parse everything first so a bad file can't leave content half-replaced
    this.pending = [];
    this.loadCore();
    this.loadMapDroptables();
    this.loadRegionDroptables();
    this.loadItems();
    this.loadNPCs();
    this.loadNPCScripts();
    this.loadMapScripts();
    this.loadRecipes();
    this.loadSpawners();
    this.loadQuests();
    this.loadTraits();
    this.loadEffects();
    this.loadSpells();
    this.loadAchievements();
    this.pending.forEach((commit) => commit());

    settingsLoadForGame();
    combatSettingsLoad();
    damagePhysicalSettingsLoad();
    deathSettingsLoad();
    itemConditionSettingsLoad();
    textLoadForGame();
    holidaysLoadForGame();
    achievementsLoadForGame();
  }

  private readOutputJSON(file: string) {
    const onDisk = `content/_output/${file}.json`;

    // the packaged server has no content folder next to it, only a bundled one
    return fs.readJsonSync(
      fs.existsSync(onDisk)
        ? onDisk
        : path.join(__dirname, '../../../..', onDisk),
    );
  }

  private loadContentJSON(file: string) {
    if (fs.existsSync(`config/${file}.json`)) {
      consoleLog('ContentManager', `Using custom config file for ${file}...`);
      return fs.readJsonSync(`config/${file}.json`);
    }

    return this.readOutputJSON(file);
  }

  private loadCore() {
    this.stage('allegianceStats', this.loadContentJSON('allegiancestats'));
    this.stage('attributeStats', this.loadContentJSON('attributestats'));
    this.stage('challenge', this.loadContentJSON('challenge'));
    this.stage('charSelect', this.loadContentJSON('charselect'));
    this.stage('events', this.loadContentJSON('events'));
    this.stage('fate', this.loadContentJSON('fate'));
    this.stage('hideReductions', this.loadContentJSON('hidereductions'));
    this.stage('holidayDescs', this.loadContentJSON('holidaydescs'));
    this.stage('materialStorage', this.loadContentJSON('materialstorage'));
    this.stage('npcNames', this.loadContentJSON('npcnames'));
    this.stage('premium', this.loadContentJSON('premium'));
    this.stage('rarespawns', this.loadContentJSON('rarespawns'));
    this.stage('settings', this.loadContentJSON('settings'));
    this.stage('skillDescs', this.loadContentJSON('skilldescs'));
    this.stage(
      'statDamageMultipliers',
      this.loadContentJSON('statdamagemultipliers'),
    );
    this.stage('staticText', this.loadContentJSON('statictext'));
    this.stage('weaponTiers', this.loadContentJSON('weapontiers'));
    this.stage('weaponTiersNPC', this.loadContentJSON('weapontiersnpc'));
    this.stage('rngDungeonConfig', this.loadContentJSON('rngdungeonconfig'));
    this.stage('spriteinfo', this.loadContentJSON('sprite-data'));
  }

  private loadAchievements() {
    const achievementData = this.loadContentJSON('achievements') as Record<
      string,
      IAchievement
    >;

    this.stage('achievements', achievementData);
  }

  private loadSpells() {
    const spellData = this.loadContentJSON('spells') as Record<
      string,
      ISpellData
    >;

    this.stage('spells', spellData);
  }

  private loadEffects() {
    const effects = this.loadContentJSON('effect-data') as Record<
      string,
      IStatusEffectData
    >;

    this.stage('effectData', effects);
  }

  private loadTraits() {
    const traitData = {};

    const json = this.loadContentJSON('traits') as Record<string, ITrait>;

    Object.keys(json).forEach((traitId) => {
      if (traitData[traitId]) {
        consoleWarn(
          'ContentManager:LoadTraits',
          `Duplicate trait ${traitId}, skipping...`,
        );
        return;
      }

      traitData[traitId] = json[traitId];
    });

    this.stage('traits', traitData);

    const traitTreeData = this.readOutputJSON('trait-trees') as Record<
      string,
      IClassTraitTree
    >;

    this.stage('traitTrees', traitTreeData);
  }

  private loadQuests() {
    const questData = {};

    const json = this.loadContentJSON('quests') as Record<string, IQuest>;

    Object.values(json).forEach((cur) => {
      if (questData[cur.name]) {
        consoleWarn(
          'ContentManager:LoadQuests',
          `Duplicate quest ${cur.name}, skipping...`,
        );
        return;
      }

      questData[cur.name] = cur;
    });

    this.game.modkitManager.modQuests.forEach((quest) => {
      if (questData[quest.name]) {
        consoleWarn(
          'ContentManager:LoadQuestsMod',
          `Duplicate quest name (mod) ${quest.name}, skipping...`,
        );
        return;
      }

      questData[quest.name] = quest;
    });

    this.stage('quests', questData);
  }

  private loadMapDroptables() {
    const mapDroptables = {};

    this.loadContentJSON('droptable-maps').forEach((dt) => {
      if (mapDroptables[dt.mapName]) {
        consoleWarn(
          'ContentManager:LoadMapDroptables',
          `Duplicate map droptable ${dt.mapName}, skipping...`,
        );
        return;
      }

      mapDroptables[dt.mapName] = dt;
    });

    this.game.modkitManager.modMapDrops.forEach((dt) => {
      if (mapDroptables[dt.mapName]) {
        consoleWarn(
          'ContentManager:LoadMapDroptablesMod',
          `Duplicate map droptable (mod) ${dt.mapName}, skipping...`,
        );
        return;
      }

      mapDroptables[dt.mapName] = dt;
    });

    this.stage('mapDroptables', mapDroptables);
  }

  private loadRegionDroptables() {
    const regionDroptables = {};

    this.loadContentJSON('droptable-regions').forEach((dt) => {
      if (regionDroptables[dt.regionName]) {
        consoleWarn(
          'ContentManager:LoadRegionDroptables',
          `Duplicate region droptable for ${dt.regionName}, skipping...`,
        );
        return;
      }

      regionDroptables[dt.regionName] = dt;
    });

    this.game.modkitManager.modRegionDrops.forEach((dt) => {
      if (regionDroptables[dt.regionName]) {
        consoleWarn(
          'ContentManager:LoadRegionDroptablesMod',
          `Duplicate region droptable (mod) ${dt.regionName}, skipping...`,
        );
        return;
      }

      regionDroptables[dt.regionName] = dt;
    });

    this.stage('regionDroptables', regionDroptables);
  }

  private loadItems() {
    const contentItems = {};

    this.loadContentJSON('items').forEach((cur) => {
      if (contentItems[cur.name]) {
        consoleWarn(
          'ContentManager:LoadItems',
          `Duplicate item ${cur.name}, skipping...`,
        );
        return;
      }

      contentItems[cur.name] = cur;
    });

    this.game.modkitManager.modItems.forEach((item) => {
      if (contentItems[item.name]) {
        consoleWarn(
          'ContentManager:LoadItemsMod',
          `Duplicate item (mod) ${item.name}, skipping...`,
        );
        return;
      }

      contentItems[item.name] = item;
    });

    this.stage('items', contentItems);
  }

  private loadNPCs() {
    const npcData: Record<string, INPCDefinition> = {};

    this.loadContentJSON('npcs').forEach((cur) => {
      if (npcData[cur.npcId]) {
        consoleWarn(
          'ContentManager:LoadNPCs',
          `Duplicate NPC ${cur.npcId}, skipping...`,
        );
        return;
      }

      npcData[cur.npcId] = cur;
    });

    this.game.modkitManager.modNPCs.forEach((npc) => {
      if (npcData[npc.npcId]) {
        consoleWarn(
          'ContentManager:LoadNPCsMod',
          `Duplicate NPC (mod) ${npc.npcId}, skipping...`,
        );
        return;
      }

      npcData[npc.npcId] = npc;
    });

    this.stage('npcs', npcData);
  }

  private loadNPCScripts() {
    const npcScriptData: Record<string, INPCScript> = {};

    this.loadContentJSON('npc-scripts').forEach((cur) => {
      if (npcScriptData[cur.tag]) {
        consoleWarn(
          'ContentManager:LoadNPCScripts',
          `Duplicate NPC Script ${cur.tag}, skipping...`,
        );
        return;
      }

      npcScriptData[cur.tag] = cur;
    });

    this.game.modkitManager.modNPCScripts.forEach((script) => {
      if (npcScriptData[script.tag]) {
        consoleWarn(
          'ContentManager:LoadNPCScriptsMod',
          `Duplicate NPC Script (mod) ${script.tag}, skipping...`,
        );
        return;
      }

      npcScriptData[script.tag] = script;
    });

    this.stage('npcScripts', npcScriptData);
  }

  private loadMapScripts() {
    const mapScriptData: Record<string, IMapScriptData> = {};

    [
      ...this.loadContentJSON('map-scripts'),
      ...this.game.modkitManager.modMapScripts,
    ].forEach((script: IMapScriptData) => {
      if (mapScriptData[script.name]) {
        consoleWarn(
          'ContentManager:LoadMapScripts',
          `Duplicate Map Script ${script.name}, skipping...`,
        );
        return;
      }

      mapScriptData[script.name] = script;
    });

    this.stage('mapScripts', mapScriptData);
  }

  private loadRecipes() {
    const tradeskillRecipeData: Record<string, IRecipe[]> = {};
    const allRecipeData: Record<string, IRecipe> = {};

    this.loadContentJSON('recipes').forEach((recipe) => {
      if (allRecipeData[recipe.name]) {
        consoleWarn(
          'ContentManager:LoadRecipes',
          `Duplicate recipe ${recipe.name}, skipping...`,
        );
        return;
      }

      tradeskillRecipeData[recipe.recipeType] ??= [];
      tradeskillRecipeData[recipe.recipeType].push(recipe as IRecipe);

      allRecipeData[recipe.name] = recipe as IRecipe;
    });

    this.game.modkitManager.modRecipes.forEach((recipe) => {
      if (allRecipeData[recipe.name]) {
        consoleWarn(
          'ContentManager:LoadRecipesMod',
          `Duplicate recipe (mod) ${recipe.name}, skipping...`,
        );
        return;
      }

      tradeskillRecipeData[recipe.recipeType] =
        tradeskillRecipeData[recipe.recipeType] || [];
      tradeskillRecipeData[recipe.recipeType].push(recipe as IRecipe);

      allRecipeData[recipe.name] = recipe as IRecipe;
    });

    this.stage('tradeskillRecipes', tradeskillRecipeData);
    this.stage('allRecipes', allRecipeData);
  }

  private loadSpawners() {
    const spawnerData = {};

    this.loadContentJSON('spawners').forEach((cur) => {
      if (spawnerData[cur.tag]) {
        consoleWarn(
          'ContentManager:LoadSpawners',
          `Duplicate spawner ${cur.tag}, skipping...`,
        );
        return;
      }

      spawnerData[cur.tag] = cur;
    });

    this.game.modkitManager.modSpawners.forEach((spawner) => {
      if (spawnerData[spawner.tag]) {
        consoleWarn(
          'ContentManager:LoadSpawnersMod',
          `Duplicate spawner (mod) ${spawner.tag}, skipping...`,
        );
        return;
      }

      spawnerData[spawner.tag] = spawner;
    });

    this.stage('spawners', spawnerData);
  }
}
