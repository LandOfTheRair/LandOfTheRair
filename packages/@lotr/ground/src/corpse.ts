import type { LoggerTimer } from 'logger-timer';

import { itemPropertyGet, settingGameGet } from '@lotr/content';
import {
  corpseMoveOntoMap,
  corpsePlayerRefGet,
  corpsePlayerRefRemove,
  corpsePlayerRefSet,
  equipmentHandDrop,
  equipmentSlotSet,
} from '@lotr/equipment';
import type { IPlayer, ISimpleItem } from '@lotr/interfaces';
import { ItemClass, ItemSlot } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import { worldGetMapAndState, worldPlayerGet } from '@lotr/world';

const corpseRefs: Record<string, ISimpleItem> = {}; // corpseuuid:corpseitem
const corpsePlayers: Record<string, string> = {}; // the record of username:corpseuuid
const corpsePositions: Record<string, { x: number; y: number; map: string }> =
  {}; // corpseuuid:map,x,y
const corpseExpiration: Record<string, number> = {}; // corpseuuid:rottime

// search a corpse and drop its items on the ground
export function corpseSearch(uuid: string): void {
  const corpseRef = corpseRefs[uuid];
  if (!corpseRef || !corpseRef.mods.searchItems) return;

  const corpsePos = corpsePositions[uuid];
  worldGetMapAndState(corpsePos.map).state?.addItemsToGround(
    corpsePos.x,
    corpsePos.y,
    corpseRef.mods.searchItems ?? [],
  );
  corpseRef.mods.searchItems = [];
}

export function corpseTick(
  timer: LoggerTimer,
  activeMaps: Record<string, boolean>,
) {
  const now = Date.now();

  timer.startTimer(`corpseexpiration-${now}`);

  Object.keys(corpseExpiration).forEach((corpseUUID) => {
    const expTime = corpseExpiration[corpseUUID];
    const corpsePos = corpsePositions[corpseUUID];
    if (expTime > now || !activeMaps[corpsePos.map]) return;

    corpseSearch(corpseUUID);
    worldGetMapAndState(corpsePos.map).state?.removeItemFromGround(
      corpsePos.x,
      corpsePos.y,
      ItemClass.Corpse,
      corpseUUID,
    );
  });

  timer.stopTimer(`corpseexpiration-${now}`);
}

// add a corpse to special management
export function corpseAdd(
  map: string,
  corpse: ISimpleItem,
  x: number,
  y: number,
): void {
  const uuid = corpse.uuid;
  const corpseUsername = corpse.mods.corpseUsername;

  const { playerExpire, npcExpire } = settingGameGet('corpse');

  corpseExpiration[uuid] =
    Date.now() +
    1000 * (corpseUsername ? (playerExpire ?? 500) : (npcExpire ?? 120));

  corpsePositions[uuid] = { map, x, y };
  corpseRefs[uuid] = corpse;

  if (corpseUsername) {
    corpsePlayers[corpseUsername] = uuid;
    corpsePlayerRefSet(corpseUsername, corpse);
  }
}

// remove a corpse from special management
export function corpseRemove(corpse: ISimpleItem): void {
  delete corpseExpiration[corpse.uuid];
  delete corpsePositions[corpse.uuid];
  delete corpseRefs[corpse.uuid];
  delete corpsePlayers[corpse.mods?.corpseUsername ?? ''];
}

// a regenerated map must not get old corpse loot dropped at stale coordinates
export function corpsesMapRemove(map: string): void {
  Object.keys(corpsePositions).forEach((uuid) => {
    if (corpsePositions[uuid].map !== map) return;
    corpseRemove(corpseRefs[uuid]);
  });
}

// remove a player corpse - requires a call at a special time so it isn't just removed while players are holding it
export function corpsePlayerRemove(username: string): void {
  const corpse = corpsePlayerRefGet(username);
  if (!corpse) return;

  corpseRemove(corpse);
  corpsePlayerRefRemove(username);

  const { lastHeldBy, lastMap, lastX, lastY } = corpse.mods;
  if (lastHeldBy) {
    // if this is ever a NPC holding a player corpse, this will not work
    const holdingPlayer = worldPlayerGet(lastHeldBy);
    if (holdingPlayer) {
      if (
        holdingPlayer.items.equipment[ItemSlot.RightHand]?.uuid === corpse.uuid
      ) {
        equipmentSlotSet(holdingPlayer, ItemSlot.RightHand, undefined);
      }

      if (
        holdingPlayer.items.equipment[ItemSlot.LeftHand]?.uuid === corpse.uuid
      ) {
        equipmentSlotSet(holdingPlayer, ItemSlot.LeftHand, undefined);
      }

      messageSendLogToPlayer(holdingPlayer, {
        message: 'Your corpse has turned to dust in your hands.',
      });
    }
  } else if (lastMap && lastX !== undefined && lastY !== undefined) {
    worldGetMapAndState(lastMap).state?.removeItemFromGround(
      lastX,
      lastY,
      ItemClass.Corpse,
      corpse.uuid,
    );
  }
}

// search a lot of corpses. they all are assumed to be in the same spot.
export function corpsesSearch(uuids: string[]): void {
  const firstCorpse = corpsePositions[uuids[0]];
  if (!firstCorpse) return;

  const allItems: ISimpleItem[] = [];

  uuids.forEach((uuid) => {
    const corpseRef = corpseRefs[uuid];
    if (!corpseRef || !corpseRef.mods.searchItems) return;

    allItems.push(...(corpseRef.mods.searchItems ?? []));
    corpseRef.mods.searchItems = [];
  });

  worldGetMapAndState(firstCorpse.map).state?.addItemsToGround(
    firstCorpse.x,
    firstCorpse.y,
    allItems,
  );
}

// get a reference to a corpse, if possible
export function corpseRefGet(search: string): ISimpleItem | undefined {
  return (
    corpsePlayerRefGet(search) ||
    corpseRefs[corpsePlayers[search]] ||
    corpseRefs[search]
  );
}

// delete any corpses from a player's hands without dropping them on the ground (called on game join)
export function corpsesInHandsDelete(player: IPlayer): void {
  const rightHand = player.items.equipment[ItemSlot.RightHand];
  const leftHand = player.items.equipment[ItemSlot.LeftHand];

  if (
    rightHand &&
    itemPropertyGet(rightHand, 'itemClass') === ItemClass.Corpse
  ) {
    equipmentSlotSet(player, ItemSlot.RightHand, undefined);
  }
  if (leftHand && itemPropertyGet(leftHand, 'itemClass') === ItemClass.Corpse) {
    equipmentSlotSet(player, ItemSlot.LeftHand, undefined);
  }
}

// force a player to drop any corpses they are holding (called on game quit)
export function corpsesHeldDrop(player: IPlayer): void {
  const rightHand = player.items.equipment[ItemSlot.RightHand];
  const leftHand = player.items.equipment[ItemSlot.LeftHand];

  if (
    rightHand &&
    itemPropertyGet(rightHand, 'itemClass') === ItemClass.Corpse
  ) {
    corpseMoveOntoMap(rightHand, player);
    equipmentHandDrop(player, 'right');
  }

  if (leftHand && itemPropertyGet(leftHand, 'itemClass') === ItemClass.Corpse) {
    corpseMoveOntoMap(leftHand, player);
    equipmentHandDrop(player, 'left');
  }
}
