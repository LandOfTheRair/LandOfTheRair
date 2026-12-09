import { Injectable } from 'injection-js';
import {
  cloneDeep,
  get,
  isEqual,
  mapValues,
  setWith,
  sortBy,
  updateWith,
} from 'lodash';
import {
  ObjectId,
  Ground,
  dbFindMany,
  dbGroundRemove,
  dbGroundsRemoveByParty,
  dbGroundsSave,
} from '@lotr/db';

import { itemPropertiesGet, settingGameGet, itemReroll } from '@lotr/content';
import { worldGetMapAndState, worldMapIsDungeon } from '@lotr/core';
import type {
  IGround,
  IGroundItem,
  ISerializableSpawner,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class GroundManager extends BaseService {
  private saveTicks = 150; // save the ground every 5 minutes
  private expireTicks = 1800; // expire the ground every 30 minutes
  private currentTick = 0;

  private groundEntities: Record<string, Ground> = {};

  private ground: Record<string, IGround> = {};
  private saveableGround: Record<string, IGround> = {};
  private loadedSpawners: Record<string, ISerializableSpawner[]> = {};

  // load ground
  public async init() {
    await this.loadGround();

    const { saveTicks, expireTicks } = settingGameGet('ground');
    this.saveTicks = saveTicks ?? 150;
    this.expireTicks = expireTicks ?? 1800;
  }

  // create new entities where necessary
  public initGroundForMap(map: string, partyName?: string) {
    if (this.groundEntities[map]) return;

    this.groundEntities[map] = new Ground();
    this.groundEntities[map]._id = new ObjectId();
    this.groundEntities[map].treasureChests = {};

    if (partyName) {
      this.groundEntities[map].partyName = partyName;
    }
  }

  public async removeGroundsForParties(partyName: string): Promise<void> {
    await dbGroundsRemoveByParty(partyName);

    Object.keys(this.groundEntities).forEach((groundName) => {
      if (this.groundEntities[groundName].partyName !== partyName) return;

      delete this.groundEntities[groundName];
      delete this.saveableGround[groundName];
      delete this.ground[groundName];
      delete this.loadedSpawners[groundName];

      // a party member can leave or break the party while standing in its instance
      const state = worldGetMapAndState(groundName)?.state;
      state?.triggerGroundUpdateAt(state.allPlayers);
    });
  }

  public isChestLooted(map: string, chestName: string): boolean {
    return this.groundEntities[map].treasureChests?.[chestName];
  }

  public lootChest(map: string, chestName: string) {
    this.groundEntities[map].treasureChests[chestName] = true;
  }

  // load the ground from the db and sort it out
  public async loadGround() {
    const grounds = await dbFindMany<Ground>(Ground, {});
    grounds.forEach((groundEntity) => {
      // instances older than 24h will not be loaded on next reboot
      if (
        worldMapIsDungeon(groundEntity.map) &&
        Date.now() > groundEntity.savedAt + 3600 * 1000 * 24
      ) {
        return;
      }

      // if it has a time it was saved, boost it on next reboot
      if (groundEntity.savedAt) {
        this.boostSpawnersInMapBasedOnTimestamp(
          groundEntity.map,
          groundEntity.savedAt,
          groundEntity,
        );
      }

      this.groundEntities[groundEntity.map] = new Ground();
      this.groundEntities[groundEntity.map]._id = groundEntity._id;
      this.groundEntities[groundEntity.map].partyName =
        groundEntity.partyName || '';
      this.groundEntities[groundEntity.map].treasureChests =
        groundEntity.treasureChests || {};

      this.ground[groundEntity.map] = cloneDeep(groundEntity.ground);
      this.saveableGround[groundEntity.map] = this.shareGroundStacks(
        this.ground[groundEntity.map],
      );
      this.loadedSpawners[groundEntity.map] = cloneDeep(groundEntity.spawners);
    });
  }

  // saveable ground holds the same stack objects as ground, so stacking and partial removal stay in sync
  private shareGroundStacks(ground: IGround): IGround {
    return mapValues(ground, (column) =>
      mapValues(column, (tile) => mapValues(tile, (stacks) => [...stacks])),
    );
  }

  // save a single ground area
  public async saveSingleGround(mapName: string) {
    const save = this.getSaveGround(mapName);
    if (!save) return;

    return this.persistGrounds([save]);
  }

  public async saveAllGround(): Promise<any> {
    const maps = Object.keys(this.groundEntities);
    if (maps.length === 0) return;

    return this.saveGround(maps);
  }

  private async saveGround(maps?: string[]): Promise<any> {
    if (!maps || maps.length === 0) return;

    const allSaves = maps
      .map((map) => this.getSaveGround(map))
      .filter(Boolean) as Ground[];
    return this.persistGrounds(allSaves);
  }

  // unclaimed dungeon instances are never saved
  private async persistGrounds(grounds: Ground[]): Promise<any> {
    grounds = grounds.filter(
      (x) =>
        !worldMapIsDungeon(x.map) || (worldMapIsDungeon(x.map) && x.partyName),
    );

    return dbGroundsSave(grounds);
  }

  private getSaveGround(mapName: string): Ground | undefined {
    const entity = this.groundEntities[mapName];
    if (!entity) return undefined;

    entity.map = mapName;
    entity.ground = this.saveableGround[mapName] || {};
    entity.spawners = this.collectSpawners(mapName) || [];
    return entity;
  }

  public boostSpawnersInMapBasedOnTimestamp(
    map: string,
    inactiveSince: number,
    groundEntity?: Ground,
  ): void {
    if (!inactiveSince) return;

    const now = Date.now();
    const tickIncrease = Math.floor((now - inactiveSince) / 1000);

    // if we pass an entity, it has not been loaded yet
    if (groundEntity) {
      groundEntity.spawners?.forEach((spawner) => {
        spawner.currentTick = spawner.currentTick ?? 0;
        if (spawner.currentTick === 0) return;

        spawner.currentTick += tickIncrease;
      });
    }

    // if we do not pass an entity, it has been loaded
    if (!groundEntity) {
      const mapData = worldGetMapAndState(map);
      if (mapData?.state) {
        mapData.state.allSpawners.forEach((spawner) => {
          if (spawner.areAnyNPCsAlive || !spawner.areCreaturesDangerous) return;

          spawner.increaseTick(tickIncrease);
        });
      }
    }
  }

  tick(timer) {
    const now = Date.now();

    timer.startTimer(`ground-${now}`);

    this.currentTick++;
    if (this.currentTick % this.saveTicks === 0) {
      // save only the maps that are running - others are saved when they're emptied
      this.saveGround(this.game.worldManager.currentlyActiveMaps);
    }

    // expire the ground every so often
    if (this.currentTick % this.expireTicks === 0) {
      timer.startTimer(`groundexpire-${now}`);
      this.checkGroundExpire(this.game.worldManager.currentlyActiveMaps);
      timer.stopTimer(`groundexpire-${now}`);
    }

    timer.stopTimer(`ground-${now}`);
  }

  public getMapSpawners(mapName: string): ISerializableSpawner[] {
    return (
      this.loadedSpawners[mapName] ||
      this.groundEntities[mapName]?.spawners ||
      []
    );
  }

  // get all serializable spawners for a map for their current state
  private collectSpawners(mapName: string): ISerializableSpawner[] {
    const state = worldGetMapAndState(mapName)?.state;
    if (!state) return [];

    const spawners = sortBy(
      state.getSerializableSpawners() ?? [],
      (s) => !s.areCreaturesDangerous,
    );

    return spawners;
  }

  public getGroundAround(
    mapName: string,
    x: number,
    y: number,
    radius = 4,
  ): IGround {
    const baseGround = this.getGround(mapName);

    const ground: IGround = {};

    for (let xx = x - radius; xx <= x + radius; xx++) {
      for (let yy = y - radius; yy <= y + radius; yy++) {
        const atCoord = get(baseGround, [xx, yy], {});
        if (Object.keys(atCoord).length !== 0) {
          setWith(ground, [xx, yy], atCoord, Object);
        }
      }
    }

    return ground;
  }

  private getGround(mapName: string): IGround {
    return this.ground[mapName];
  }

  public addItemToGround(
    mapName: string,
    x: number,
    y: number,
    item: ISimpleItem,
    forceSave?: boolean,
  ): void {
    if (!item) return;

    const { itemClass: itemItemClass, sprite } = itemPropertiesGet(item, [
      'itemClass',
      'sprite',
    ]);

    const itemClass = itemItemClass ?? ItemClass.Box;

    // bad items can't get put on the ground
    if (sprite === -1) return;

    // if the item has an owner, it expires in 24h. else, 3h.
    const expiresAt =
      Date.now() + 1000 * (item.mods.owner || forceSave ? 86400 : 10800);

    const potentialGroundItem: IGroundItem = {
      item,
      count: 1,
      expiresAt,
    };

    const cloneGroundItem = cloneDeep(potentialGroundItem);

    // corpses get a lil special treatment
    if (itemClass === ItemClass.Corpse) {
      this.game.corpseManager.addCorpse(mapName, cloneGroundItem.item, x, y);
    }

    updateWith(
      this.ground,
      [mapName, x, y, itemClass],
      (old) => old ?? [],
      Object,
    );
    const container = this.ground[mapName][x][y][itemClass];

    const matchingItem = container.find((gItem: IGroundItem) => {
      if (gItem.item.name !== item.name) return false;
      if (
        itemClass !== ItemClass.Coin &&
        !isEqual(item.mods, gItem.item.mods)
      ) {
        return false;
      }
      return true;
    });

    if (matchingItem) {
      // if we have a coin, we add to the value, instead of count
      if (itemClass === ItemClass.Coin) {
        matchingItem.item.mods.value =
          (matchingItem.item.mods.value || 0) + (item.mods.value || 0);
      } else {
        matchingItem.count++;
      }

      // reset expiresAt so a stack or coin pile doesn't just go poof, but never shorten a saved one
      matchingItem.expiresAt = Math.max(matchingItem.expiresAt, expiresAt);
    } else {
      container.push(cloneGroundItem);
    }

    if (itemClass === ItemClass.Corpse) return;
    if (!item.mods.owner && !forceSave) return;

    // a saved item can merge into a stack that was never saved
    const stack = matchingItem ?? cloneGroundItem;
    updateWith(
      this.saveableGround,
      [mapName, x, y, itemClass],
      (old: IGroundItem[] | undefined) =>
        old?.includes(stack) ? old : [...(old ?? []), stack],
      Object,
    );
  }

  public getEntireGround(
    mapName: string,
    x: number,
    y: number,
  ): Record<ItemClass, IGroundItem[]> {
    return get(this.ground, [mapName, x, y], {} as any);
  }

  public getTrapsFromGround(
    mapName: string,
    x: number,
    y: number,
    uuid = '',
  ): IGroundItem[] {
    return this.getItemsFromGround(
      mapName,
      x,
      y,
      ItemClass.TrapSet,
      uuid,
      true,
    );
  }

  public getItemsFromGround(
    mapName: string,
    x: number,
    y: number,
    itemClass: ItemClass,
    uuid = '',
    allowTraps = false,
  ): IGroundItem[] {
    if (itemClass === ItemClass.TrapSet && !allowTraps) return [];

    const ground = get(this.ground, [mapName, x, y], {}) as Record<
      ItemClass,
      IGroundItem[]
    >;
    if (!ground) return [];

    let potentialItems: IGroundItem[] = [];
    // own keys only, since the class can come from a client command
    if (itemClass) {
      potentialItems = Object.prototype.hasOwnProperty.call(ground, itemClass)
        ? ground[itemClass]
        : [];
    } else {
      Object.keys(ground).forEach((itemClassKey) => {
        if (itemClassKey === ItemClass.TrapSet && !allowTraps) return;

        (ground[itemClassKey] || []).forEach((item: IGroundItem) => {
          potentialItems.push(item);
        });
      });
    }

    // no uuid means grab the entire group
    if (!uuid) return potentialItems;

    const itemStack = potentialItems.find((i) => i.item.uuid === uuid);
    if (!itemStack) return [];

    return [itemStack];
  }

  public getAllItemsFromGroundAtPosition(
    mapName: string,
    x: number,
    y: number,
  ): IGroundItem[] {
    const items: IGroundItem[] = [];
    Object.keys(this.ground[mapName]?.[x]?.[y] || {}).forEach((itemClass) => {
      (this.ground[mapName][x][y][itemClass] || []).forEach(
        (item: IGroundItem) => {
          items.push(item);
        },
      );
    });

    return items;
  }

  public getAllItemsFromGround(mapName: string): IGroundItem[] {
    const items: IGroundItem[] = [];
    Object.keys(this.ground[mapName] || {}).forEach((x) => {
      Object.keys(this.ground[mapName][x] || {}).forEach((y) => {
        items.push(...this.getAllItemsFromGroundAtPosition(mapName, +x, +y));
      });
    });

    return items;
  }

  public convertItemStackToList(item: IGroundItem, count = 1): ISimpleItem[] {
    return Array(count)
      .fill(null)
      .map(() => itemReroll(item.item, false));
  }

  // used to remove RNG dungeon grounds - not for anywhere else
  public async removeGround(mapName: string): Promise<void> {
    await dbGroundRemove(mapName);

    this.ground[mapName] = {};
    this.saveableGround[mapName] = {};
    this.loadedSpawners[mapName] = [];
    this.game.corpseManager.removeCorpsesFromMap(mapName);

    this.groundEntities[mapName] = new Ground();
    this.groundEntities[mapName]._id = new ObjectId();
    this.groundEntities[mapName].treasureChests = {};
  }

  public removeItemFromGround(
    mapName: string,
    x: number,
    y: number,
    itemClass: ItemClass,
    uuid: string,
    count = 1,
  ): void {
    const groundItem = this.removeItemFromSpecificGround(
      this.ground[mapName] || {},
      x,
      y,
      itemClass,
      uuid,
      count,
    );

    // the shared stack is already decremented, so saveable ground only drops it once empty
    if (!groundItem || groundItem.count > 0) return;

    this.removeItemFromSpecificGround(
      this.saveableGround[mapName] || {},
      x,
      y,
      itemClass,
      uuid,
      0,
    );
  }

  private removeItemFromSpecificGround(
    ground: IGround,
    x: number,
    y: number,
    itemClass: ItemClass,
    uuid: string,
    count = 1,
  ): IGroundItem | undefined {
    const groundItems = get(
      ground,
      [x, y, itemClass],
      [],
    ) as Array<IGroundItem>;

    // find a ground item with the specified uuid
    const groundItem = groundItems.find((i) => i.item.uuid === uuid);
    if (!groundItem) return undefined;

    // make sure we don't remove too much
    const maxStackSize = Math.min(groundItem.count, count);
    groundItem.count -= maxStackSize;

    // if the ground item gets to a count of 0, to the axe with it
    if (groundItem.count <= 0) {
      groundItems.splice(groundItems.indexOf(groundItem), 1);

      // clean up the save object so we don't send every possible combination everywhere
      if (groundItems.length === 0) delete ground[x][y][itemClass];
      if (Object.keys(ground[x][y]).length === 0) delete ground[x][y];
      if (Object.keys(ground[x]).length === 0) delete ground[x];
    }

    if (itemClass === ItemClass.Corpse) {
      this.game.corpseManager.removeCorpse(groundItem.item);
    }

    return groundItem;
  }

  // check these maps for expiration!
  private checkGroundExpire(maps: string[]): void {
    maps.forEach((map) => {
      const expiredAt: Array<{ x: number; y: number }> = [];
      Object.keys(this.ground[map] || {}).forEach((x) => {
        Object.keys(this.ground[map][x] || {}).forEach((y) => {
          Object.keys(this.ground[map][x][y] || {}).forEach((itemClass) => {
            // a copy, since removing a stack splices the live array
            [...(this.ground[map][x][y][itemClass] || [])].forEach(
              (item: IGroundItem) => {
                if (Date.now() < item.expiresAt) return;

                expiredAt.push({ x: +x, y: +y });
                this.removeItemFromGround(
                  map,
                  +x,
                  +y,
                  itemClass as ItemClass,
                  item.item.uuid,
                  item.count,
                );
              },
            );
          });
        });
      });

      if (expiredAt.length > 0) {
        worldGetMapAndState(map)?.state?.triggerGroundUpdateAt(expiredAt);
      }
    });
  }
}
