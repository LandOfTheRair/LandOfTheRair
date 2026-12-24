import type { LoggerTimer } from 'logger-timer';
import {
  cloneDeep,
  get,
  isEqual,
  mapValues,
  setWith,
  sortBy,
  updateWith,
} from 'lodash';

import { itemPropertiesGet, settingGameGet } from '@lotr/content';
import {
  Ground,
  ObjectId,
  dbFindMany,
  dbGroundRemove,
  dbGroundsRemoveByParty,
  dbGroundsSave,
} from '@lotr/db';
import type {
  IGround,
  IGroundItem,
  ISerializableSpawner,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { worldGetMapAndState, worldMapIsDungeon } from '@lotr/world';
import { corpseAdd, corpseRemove, corpsesMapRemove } from './corpse';

let saveTicks = 150; // save the ground every 5 minutes
let expireTicks = 1800; // expire the ground every 30 minutes
let currentTick = 0;

const groundEntities: Record<string, Ground> = {};

const groundByMap: Record<string, IGround> = {};
const saveableGround: Record<string, IGround> = {};

export function groundSettingsLoad() {
  const { saveTicks: settingSaveTicks, expireTicks: settingExpireTicks } =
    settingGameGet('ground');
  saveTicks = settingSaveTicks ?? 150;
  expireTicks = settingExpireTicks ?? 1800;
}

// create new entities where necessary
export function groundMapInit(map: string, partyName?: string) {
  if (groundEntities[map]) return;

  groundEntities[map] = new Ground();
  groundEntities[map]._id = new ObjectId();
  groundEntities[map].treasureChests = {};

  if (partyName) {
    groundEntities[map].partyName = partyName;
  }
}

export async function groundsPartyRemove(partyName: string): Promise<void> {
  await dbGroundsRemoveByParty(partyName);

  Object.keys(groundEntities).forEach((groundName) => {
    if (groundEntities[groundName].partyName !== partyName) return;

    delete groundEntities[groundName];
    delete saveableGround[groundName];
    delete groundByMap[groundName];

    // a party member can leave or break the party while standing in its instance
    const state = worldGetMapAndState(groundName)?.state;
    state?.triggerGroundUpdateAt(state.allPlayers);
  });
}

export function groundChestIsLooted(map: string, chestName: string): boolean {
  return groundEntities[map].treasureChests?.[chestName];
}

export function groundChestLoot(map: string, chestName: string) {
  groundEntities[map].treasureChests[chestName] = true;
}

// saveable ground holds the same stack objects as ground, so stacking and partial removal stay in sync
function groundStacksShare(ground: IGround): IGround {
  return mapValues(ground, (column) =>
    mapValues(column, (tile) => mapValues(tile, (stacks) => [...stacks])),
  );
}

export function groundSpawnersBoost(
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

// load the ground from the db and sort it out
export async function groundLoad() {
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
      groundSpawnersBoost(groundEntity.map, groundEntity.savedAt, groundEntity);
    }

    groundEntities[groundEntity.map] = new Ground();
    groundEntities[groundEntity.map]._id = groundEntity._id;
    groundEntities[groundEntity.map].partyName = groundEntity.partyName || '';
    groundEntities[groundEntity.map].treasureChests =
      groundEntity.treasureChests || {};

    groundByMap[groundEntity.map] = cloneDeep(groundEntity.ground);
    saveableGround[groundEntity.map] = groundStacksShare(
      groundByMap[groundEntity.map],
    );
    groundEntities[groundEntity.map].spawners = cloneDeep(
      groundEntity.spawners,
    );
  });
}

// unclaimed dungeon instances are never saved
async function groundsPersist(grounds: Ground[]): Promise<any> {
  grounds = grounds.filter(
    (x) =>
      !worldMapIsDungeon(x.map) || (worldMapIsDungeon(x.map) && x.partyName),
  );

  return dbGroundsSave(grounds);
}

// get all serializable spawners for a map for their current state
function groundSpawnersCollect(
  mapName: string,
): ISerializableSpawner[] | undefined {
  const state = worldGetMapAndState(mapName)?.state;
  if (!state) return undefined;

  return sortBy(
    state.getSerializableSpawners() ?? [],
    (s) => !s.areCreaturesDangerous,
  );
}

function groundSaveGet(mapName: string): Ground | undefined {
  const entity = groundEntities[mapName];
  const spawners = groundSpawnersCollect(mapName);

  // saving a map that is not running would keep an unused instance from expiring
  if (!entity || !spawners) return undefined;

  entity.map = mapName;
  entity.ground = saveableGround[mapName] || {};
  entity.spawners = spawners;
  return entity;
}

// save a single ground area
export async function groundSingleSave(mapName: string) {
  const save = groundSaveGet(mapName);
  if (!save) return;

  return groundsPersist([save]);
}

async function groundSave(maps?: string[]): Promise<any> {
  if (!maps || maps.length === 0) return;

  const allSaves = maps
    .map((map) => groundSaveGet(map))
    .filter(Boolean) as Ground[];
  return groundsPersist(allSaves);
}

export async function groundAllSave(): Promise<any> {
  const maps = Object.keys(groundEntities);
  if (maps.length === 0) return;

  return groundSave(maps);
}

function groundItemRemoveFromSpecific(
  ground: IGround,
  x: number,
  y: number,
  itemClass: ItemClass,
  uuid: string,
  count = 1,
): IGroundItem | undefined {
  const groundItems = get(ground, [x, y, itemClass], []) as Array<IGroundItem>;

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
    corpseRemove(groundItem.item);
  }

  return groundItem;
}

export function groundItemRemove(
  mapName: string,
  x: number,
  y: number,
  itemClass: ItemClass,
  uuid: string,
  count = 1,
): void {
  const groundItem = groundItemRemoveFromSpecific(
    groundByMap[mapName] || {},
    x,
    y,
    itemClass,
    uuid,
    count,
  );

  // the shared stack is already decremented, so saveable ground only drops it once empty
  if (!groundItem || groundItem.count > 0) return;

  groundItemRemoveFromSpecific(
    saveableGround[mapName] || {},
    x,
    y,
    itemClass,
    uuid,
    0,
  );
}

// check these maps for expiration!
function groundExpireCheck(maps: string[]): void {
  maps.forEach((map) => {
    const expiredAt: Array<{ x: number; y: number }> = [];
    Object.keys(groundByMap[map] || {}).forEach((x) => {
      Object.keys(groundByMap[map][x] || {}).forEach((y) => {
        Object.keys(groundByMap[map][x][y] || {}).forEach((itemClass) => {
          // a copy, since removing a stack splices the live array
          [...(groundByMap[map][x][y][itemClass] || [])].forEach(
            (item: IGroundItem) => {
              if (Date.now() < item.expiresAt) return;

              expiredAt.push({ x: +x, y: +y });
              groundItemRemove(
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

export function groundTick(timer: LoggerTimer, activeMaps: string[]) {
  const now = Date.now();

  timer.startTimer(`ground-${now}`);

  currentTick++;
  if (currentTick % saveTicks === 0) {
    // save only the maps that are running - others are saved when they're emptied
    groundSave(activeMaps);
  }

  // expire the ground every so often
  if (currentTick % expireTicks === 0) {
    timer.startTimer(`groundexpire-${now}`);
    groundExpireCheck(activeMaps);
    timer.stopTimer(`groundexpire-${now}`);
  }

  timer.stopTimer(`ground-${now}`);
}

export function groundMapSpawnersGet(mapName: string): ISerializableSpawner[] {
  return groundEntities[mapName]?.spawners ?? [];
}

export function groundAroundGet(
  mapName: string,
  x: number,
  y: number,
  radius = 4,
): IGround {
  const baseGround = groundByMap[mapName];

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

export function groundItemAdd(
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

  updateWith(
    groundByMap,
    [mapName, x, y, itemClass],
    (old) => old ?? [],
    Object,
  );
  const container = groundByMap[mapName][x][y][itemClass];

  const matchingItem = container.find((gItem: IGroundItem) => {
    if (gItem.item.name !== item.name) return false;
    if (itemClass !== ItemClass.Coin && !isEqual(item.mods, gItem.item.mods)) {
      return false;
    }
    return true;
  });

  // an item that joins a pile is only counted, so it needs no copy of its own
  const groundItem: IGroundItem = matchingItem ?? {
    item: cloneDeep(item),
    count: 1,
    expiresAt,
  };

  // corpses get a lil special treatment
  if (itemClass === ItemClass.Corpse) {
    const corpse = matchingItem ? cloneDeep(item) : groundItem.item;
    corpseAdd(mapName, corpse, x, y);
  }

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
    container.push(groundItem);
  }

  if (itemClass === ItemClass.Corpse) return;
  if (!item.mods.owner && !forceSave) return;

  // a saved item can merge into a stack that was never saved
  updateWith(
    saveableGround,
    [mapName, x, y, itemClass],
    (old: IGroundItem[] | undefined) =>
      old?.includes(groundItem) ? old : [...(old ?? []), groundItem],
    Object,
  );
}

export function groundEntireGet(
  mapName: string,
  x: number,
  y: number,
): Record<ItemClass, IGroundItem[]> {
  return get(groundByMap, [mapName, x, y], {} as any);
}

export function groundItemsGet(
  mapName: string,
  x: number,
  y: number,
  itemClass: ItemClass,
  uuid = '',
  allowTraps = false,
): IGroundItem[] {
  if (itemClass === ItemClass.TrapSet && !allowTraps) return [];

  const ground = get(groundByMap, [mapName, x, y], {}) as Record<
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

export function groundTrapsGet(
  mapName: string,
  x: number,
  y: number,
  uuid = '',
): IGroundItem[] {
  return groundItemsGet(mapName, x, y, ItemClass.TrapSet, uuid, true);
}

export function groundItemsAtPositionGet(
  mapName: string,
  x: number,
  y: number,
): IGroundItem[] {
  const items: IGroundItem[] = [];
  Object.keys(groundByMap[mapName]?.[x]?.[y] || {}).forEach((itemClass) => {
    (groundByMap[mapName][x][y][itemClass] || []).forEach(
      (item: IGroundItem) => {
        items.push(item);
      },
    );
  });

  return items;
}

export function groundItemsAllGet(mapName: string): IGroundItem[] {
  const items: IGroundItem[] = [];
  Object.keys(groundByMap[mapName] || {}).forEach((x) => {
    Object.keys(groundByMap[mapName][x] || {}).forEach((y) => {
      items.push(...groundItemsAtPositionGet(mapName, +x, +y));
    });
  });

  return items;
}

// used to remove RNG dungeon grounds - not for anywhere else
export async function groundRemove(mapName: string): Promise<void> {
  await dbGroundRemove(mapName);

  groundByMap[mapName] = {};
  saveableGround[mapName] = {};
  corpsesMapRemove(mapName);

  groundEntities[mapName] = new Ground();
  groundEntities[mapName]._id = new ObjectId();
  groundEntities[mapName].treasureChests = {};
}
