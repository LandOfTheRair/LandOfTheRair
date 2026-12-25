import { itemCreate, itemCreateGold, itemExists } from '@lotr/content';
import { groundChestIsLooted } from '@lotr/ground';
import type {
  ICharacter,
  IMapScriptAction,
  IMapScriptChest,
  IMapScriptData,
  IMapState,
  ISimpleItem,
  IWorldMap,
} from '@lotr/interfaces';
import { MapScriptActionType, ObjectType } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { messageSendSimple } from '@lotr/messages';
import { rngLootChooseWithReplacement } from '@lotr/rng';
import { darknessCreatePermanent } from '@lotr/visibility';

function scriptError(script: IMapScriptData, message: string): void {
  consoleError(`MapScript:${script.name}`, new Error(message));
}

function chestItemNames(chest: IMapScriptChest): string[] {
  const { choices, count } = chest.randomItems ?? { choices: [], count: 0 };
  return [...chest.items, ...rngLootChooseWithReplacement(choices, count)];
}

function chestItems(
  script: IMapScriptData,
  chest: IMapScriptChest,
): ISimpleItem[] {
  const names = chestItemNames(chest).filter((name) => {
    if (!itemExists(name)) scriptError(script, `Item ${name} does not exist.`);
    return itemExists(name);
  });

  return [
    ...(chest.gold ? [itemCreateGold(chest.gold)] : []),
    ...names.map((name) => itemCreate(name)),
  ];
}

function chestFill(
  script: IMapScriptData,
  chest: IMapScriptChest,
  map: IWorldMap,
): void {
  if (groundChestIsLooted(map.name, chest.interactable)) return;

  const ref = map.findInteractableByName(chest.interactable);
  if (!ref) {
    scriptError(script, `Chest ${chest.interactable} is not on ${map.name}.`);
    return;
  }

  ref.searchItems = chestItems(script, chest);
}

export function mapScriptDataSetup(
  script: IMapScriptData,
  map: IWorldMap,
): void {
  script.chests.forEach((chest) => chestFill(script, chest, map));
  script.darkness.forEach(({ x, y }) =>
    darknessCreatePermanent(map.name, x, y),
  );
}

function doorIds(action: IMapScriptAction, map: IWorldMap): number[] {
  return (action.doors ?? [])
    .map((name) => map.findInteractableByName(name))
    .filter((door) => door?.type === ObjectType.Door)
    .map((door) => door.id);
}

function actionRun(
  action: IMapScriptAction,
  map: IWorldMap,
  state: IMapState,
  trigger: ICharacter,
): void {
  if (action.type === MapScriptActionType.Message) {
    messageSendSimple(trigger, action.message ?? '');
  }

  if (action.type === MapScriptActionType.OpenDoors) {
    doorIds(action, map).forEach((id) => state.openDoor(id));
  }

  if (action.type === MapScriptActionType.CloseDoors) {
    doorIds(action, map).forEach((id) => state.closeDoor(id));
  }
}

export function mapScriptDataHandleEvent(
  script: IMapScriptData,
  event: string,
  map: IWorldMap,
  state: IMapState,
  trigger: ICharacter,
): void {
  script.events
    .filter((entry) => entry.event === event)
    .forEach((entry) =>
      entry.actions.forEach((action) => actionRun(action, map, state, trigger)),
    );
}
