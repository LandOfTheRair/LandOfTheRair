import { cloneDeep, random, sample } from 'lodash';
import type { LoggerTimer } from 'logger-timer';

import {
  coreEvents,
  coreRareSpawns,
  coreSettings,
  eventGet,
  npcGet,
} from '@lotr/content';
import {
  DynamicEvent,
  dbDelete,
  dbFindMany,
  dbPrepareForTransmission,
} from '@lotr/db';
import { hasEffect } from '@lotr/effects';
import type {
  IDynamicEvent,
  IDynamicEventMeta,
  INPC,
  IServerGame,
  IWorldMap,
} from '@lotr/interfaces';
import { DynamicEventSuccessType, GameAction } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { messageSystemBroadcast } from '@lotr/messages';
import { oneInX } from '@lotr/rng';
import { wsBroadcast } from '@lotr/transmission';
import {
  worldEventIsActive,
  worldEventsGet,
  worldEventsRecalculateStatTotals,
  worldEventsSet,
  worldGetMapAndState,
  worldPlayerCount,
} from '@lotr/world';
import { dynamicEventStart } from './dynamicevents';
import { npcDieFake } from './npcdeath';
import { Spawner } from './spawner';
import { worldMapNamesGet, worldMapsActiveHashGet } from './worldmaps';

const eventCooldowns: Record<string, number> = {};

function dynamicEventsStaleClean(): void {
  worldEventsSet(worldEventsGet().filter((x) => x.name !== 'Double Trouble'));
}

export async function dynamicEventsLoad() {
  worldEventsSet(await dbFindMany<DynamicEvent>(DynamicEvent, {}));
  dynamicEventsStaleClean();
  worldEventsRecalculateStatTotals();
}

// get events formatted to send to a player
export function dynamicEventsForPlayerGet(): IDynamicEvent[] {
  return worldEventsGet().map((x) => dbPrepareForTransmission(x));
}

function dynamicEventHasEnoughPlayers(): boolean {
  return worldPlayerCount() > 0;
}

function doubleTroubleCanDo(): boolean {
  let hasTarget = false;

  worldMapNamesGet().forEach((map) => {
    if (hasTarget) return;

    const mapData = worldGetMapAndState(map);
    if (!mapData) return;

    mapData.state?.allNPCS.forEach((npc) => {
      if (hasTarget) return;

      if (!hasEffect(npc, 'Dangerous')) return;
      if (worldGetMapAndState(npc.map).map?.holiday) return;
      const checkSpawner = worldGetMapAndState(npc.map).state?.getNPCSpawner(
        npc.uuid,
      );
      if (!checkSpawner) return;

      const checkSpawners = worldGetMapAndState(
        npc.map,
      ).state?.getNPCSpawnersByName(checkSpawner.spawnerName);
      if ((checkSpawners?.length ?? 0) > 1) return;

      hasTarget = true;
    });
  });

  return hasTarget;
}

function doubleTroubleStart(event: IDynamicEventMeta): void {
  const targets: INPC[] = [];

  worldMapNamesGet().forEach((map) => {
    const mapData = worldGetMapAndState(map);
    if (!mapData) return;

    mapData.state?.allNPCS.forEach((npc) => {
      if (!hasEffect(npc, 'Dangerous')) return;
      if (worldGetMapAndState(npc.map).map?.holiday) return;
      const checkSpawner = worldGetMapAndState(npc.map).state?.getNPCSpawner(
        npc.uuid,
      );
      if (!checkSpawner) return;
      if (!checkSpawner.areAnyNPCsAlive) return;
      if (checkSpawner.allNPCS.length > 1) return;

      const checkSpawners = worldGetMapAndState(
        npc.map,
      ).state?.getNPCSpawnersByName(checkSpawner.spawnerName);
      if ((checkSpawners?.length ?? 0) > 1) return;

      targets.push(npc);
    });
  });

  const target = sample(targets);
  if (!target) return;

  const spawner = worldGetMapAndState(target.map).state?.getNPCSpawner(
    target.uuid,
  );
  if (!spawner) return;

  const npcDef = npcGet(target.npcId)!;
  event.startMessage = `The ether is blurring around "${npcDef.name}", temporarily bringing a clone into the world!`;
  event.description = `There are two "${npcDef.name}" in the world!`;

  event.extraData = {
    map: target.map,
    spawner: spawner.spawnerName,
    name: target.name,
  };

  spawner.forceSpawnNPC();
}

function doubleTroubleEnd(event: IDynamicEvent): void {
  if (!event.extraData) return;

  const { map, spawner } = event.extraData;
  const spawnerRef =
    worldGetMapAndState(map).state?.getNPCSpawnerByName(spawner);
  if (!spawnerRef) return;

  if (spawnerRef.allNPCS.length <= 1) return;

  npcDieFake(spawnerRef.allNPCS[1]!);
}

function rareSpawnCanDo(): boolean {
  const allSpawns = coreRareSpawns();
  return Object.keys(allSpawns).some((map) =>
    allSpawns[map]!.spawns.some(
      (mon) =>
        !worldGetMapAndState(map).state?.getNPCSpawnerByName(`${mon} Spawner`),
    ),
  );
}

// capped so a full or walled-in map gives up instead of hanging the game loop
const RARE_SPAWN_ATTEMPTS = 300;

function rareSpawnMonsterPick(
  event: IDynamicEventMeta,
): { spawnMap: string; spawnMonster: string } | undefined {
  const allSpawns = coreRareSpawns();

  for (let attempt = 0; attempt < RARE_SPAWN_ATTEMPTS; attempt++) {
    const spawnMap: string | undefined =
      event.extraData?.map ?? sample(Object.keys(allSpawns));
    const spawnMonster = sample(allSpawns[spawnMap ?? '']?.spawns ?? []);
    if (!spawnMap || !spawnMonster) continue;

    const { state } = worldGetMapAndState(spawnMap);
    if (state?.getNPCSpawnerByName(`${spawnMonster} Spawner`)) continue;

    return { spawnMap, spawnMonster };
  }

  return undefined;
}

function rareSpawnTilePick(
  map: IWorldMap,
): { x: number; y: number } | undefined {
  for (let attempt = 0; attempt < RARE_SPAWN_ATTEMPTS; attempt++) {
    const x = random(4, map.width - 4);
    const y = random(4, map.height - 4);
    if (map.getWallAt(x, y) && !map.getDenseDecorAt(x, y)) continue;

    let isValidSpawn = true;
    for (let xx = x - 2; xx <= x + 2; xx++) {
      for (let yy = y - 2; yy <= y + 2; yy++) {
        if (map.getWallAt(xx, yy) || map.getDenseDecorAt(x, y)) {
          isValidSpawn = false;
        }
      }
    }

    if (isValidSpawn) return { x, y };
  }

  return undefined;
}

// false when no free monster or open tile was found
function rareSpawnStart(game: IServerGame, event: IDynamicEventMeta): boolean {
  const pick = rareSpawnMonsterPick(event);
  if (!pick) return false;

  const { spawnMap, spawnMonster } = pick;
  const checkMap = worldGetMapAndState(spawnMap).map;
  if (!checkMap) return false;

  const tile = rareSpawnTilePick(checkMap);
  if (!tile) return false;

  const { x, y } = tile;

  const spawnerOpts = {
    name: `${spawnMonster} Spawner`,
    npcIds: [spawnMonster],
    x,
    y,
    maxCreatures: 1,
    respawnRate: 0,
    initialSpawn: 1,
    spawnRadius: 0,
    randomWalkRadius: -1,
    leashRadius: -1,
    shouldStrip: false,
    removeWhenNoNPCs: true,
    removeDeadNPCs: true,
    respectKnowledge: false,
    doInitialSpawnImmediately: true,
    npcCreateCallback: (npc: INPC, npcSpawner: Spawner) => {
      messageSystemBroadcast(`${npc.name} is descending upon ${spawnMap}!`);

      const ai = npcSpawner.getNPCAI(npc.uuid);
      if (ai) {
        ai.death = (killer) => {
          let message = `${npc.name} has been slain by worldly forces!`;
          if (killer) {
            message = `${npc.name} has been slain by ${killer.name}!`;
          }

          messageSystemBroadcast(message);
        };
      }
    },
  } as Partial<Spawner>;

  const finalMapRef = worldGetMapAndState(spawnMap);
  if (!finalMapRef) return false;

  const { map, state } = finalMapRef;
  if (!map || !state) return false;

  const spawner = new Spawner(game, map, state, {
    ...spawnerOpts,
  } as Partial<Spawner>);

  state.addSpawner(spawner);

  spawner.tryInitialSpawn();
  return true;
}

function dynamicEventSpecialStart(
  game: IServerGame,
  event: IDynamicEventMeta,
): boolean {
  if (event.name === 'Avatar Spawn') return rareSpawnStart(game, event);
  if (event.name === 'Double Trouble') doubleTroubleStart(event);
  return true;
}

function dynamicEventSpecialEnd(event: IDynamicEvent): void {
  if (event.name === 'Double Trouble') return doubleTroubleEnd(event);
}

function dynamicEventCanDo(event: IDynamicEventMeta): boolean {
  if (event.name === 'Avatar Spawn') return rareSpawnCanDo();
  if (event.name === 'Double Trouble') return doubleTroubleCanDo();
  return true;
}

// start a dynamic event from its content definition
export function dynamicEventRefStart(
  game: IServerGame,
  event: IDynamicEventMeta,
): void {
  if (!event.name) {
    consoleError(
      'DynamicEventHelper',
      new Error(`Event ${JSON.stringify(event)} does not have a name!`),
    );
    return;
  }

  if (!dynamicEventCanDo(event)) return;
  if (!dynamicEventHasEnoughPlayers()) return;

  const newEvent = cloneDeep(event);
  if (!dynamicEventSpecialStart(game, newEvent)) return;

  dynamicEventStart({
    description: newEvent.description,
    endsAt: Date.now() + newEvent.duration * 1000,
    name: newEvent.name,
    eventRef: newEvent.name,
    eventData: newEvent,
    extraData: newEvent.extraData ?? {},
  });
}

function dynamicEventFollowUpTry(
  game: IServerGame,
  event: IDynamicEvent,
): void {
  const eventBase = event.eventData;
  if (!eventBase) return;

  const { spawnEventOnFailure, spawnEventOnSuccess, successMetrics } =
    eventBase;
  let startRef: IDynamicEventMeta | undefined;

  if (successMetrics.type === DynamicEventSuccessType.Kills) {
    if (
      (event.extraData?.totalKills ?? 0) >= successMetrics.count &&
      spawnEventOnSuccess
    ) {
      startRef = eventGet(spawnEventOnSuccess);
    }

    if (
      (event.extraData?.totalKills ?? 0) < successMetrics.count &&
      spawnEventOnFailure
    ) {
      startRef = eventGet(spawnEventOnFailure);
    }
  }

  if (startRef) {
    dynamicEventRefStart(game, startRef);
  }
}

export function dynamicEventStop(
  game: IServerGame,
  event: IDynamicEvent,
): void {
  worldEventsSet(worldEventsGet().filter((x) => x !== event));
  worldEventsRecalculateStatTotals();
  dbDelete(event as DynamicEvent);

  wsBroadcast({
    action: GameAction.EventDelete,
    event: dbPrepareForTransmission(event),
  });

  const eventRef = event.eventRef ?? '';
  if (!eventRef) return;

  const ref = eventGet(eventRef);
  const endMessage = event.eventData?.endMessage ?? ref?.endMessage;
  if (ref && endMessage) messageSystemBroadcast(endMessage);
  if (ref) eventCooldowns[eventRef] = Date.now() + 1000 * (ref.cooldown ?? 0);

  dynamicEventSpecialEnd(event);

  dynamicEventFollowUpTry(game, event);
}

// check for other events and start them possibly
function dynamicEventsOtherCheck(game: IServerGame): void {
  const events = coreEvents();
  const settings = coreSettings();

  const rarity = settings.event;

  Object.keys(events).forEach((eventName) => {
    const event = eventGet(eventName);
    if (!event) return;

    if ((eventCooldowns[eventName] ?? 0) > Date.now()) return;

    // if it can't trigger, bail
    if (!oneInX(rarity[event.rarity] ?? 1000)) {
      return;
    }

    // if it requires a previous event, bail.
    // this is triggered on event end
    if (event.requiresPreviousEvent) return;

    // if the map isn't active, bail
    if (event.map && !worldMapsActiveHashGet()[event.map]) {
      return;
    }

    if (event.npc) {
      let isAlive = false;

      worldMapNamesGet().forEach((map) => {
        const mapData = worldGetMapAndState(map);
        if (!mapData || !mapData.state) return;

        mapData.state.allNPCS.forEach((npc) => {
          if (npc.npcId !== event.npc) return;

          isAlive = true;
        });
      });

      if (!isAlive) return;
    }

    // if there's a conflicting event, bail
    if (event.conflicts && event.conflicts.some((e) => worldEventIsActive(e))) {
      return;
    }

    dynamicEventRefStart(game, event);
  });
}

// check all events for expiration
export function dynamicEventTick(game: IServerGame, timer: LoggerTimer) {
  const now = Date.now();

  timer.startTimer(`dynamicevent-${now}`);

  worldEventsGet().forEach((event) => {
    if (event.endsAt > Date.now()) return;

    dynamicEventStop(game, event);
  });

  dynamicEventsOtherCheck(game);

  timer.stopTimer(`dynamicevent-${now}`);
}
