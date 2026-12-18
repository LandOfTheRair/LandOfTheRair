import { itemPropertyGet, itemReroll } from '@lotr/content';
import { worldGetMapAndState } from '@lotr/core';
import type { IGroundItem, ISimpleItem } from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import {
  inventoryAddMaterial,
  inventoryGetMaterialData,
  inventoryGetMaterialRef,
  inventoryMaterialSpaceLeft,
} from '@lotr/inventory';
import { countBy } from 'lodash';
import { moveAllowed } from './allowed';
import type { IMoveContainer } from './containers';
import type { IMoveContext, IMoveSource } from './context';

export interface IGroundPile {
  stacks: IGroundItem[];
  remove: (uuid: string, count: number) => void;
}

export function groundPileGet(ctx: IMoveContext): IGroundPile | undefined {
  const { player, srcSlot, notify } = ctx;
  const { x, y } = player;
  const [itemClass, uuid] = srcSlot.split(':') as [ItemClass, string];

  // without a class the lookup searches every class, but removal is keyed on it, so nothing would leave the ground
  if (!itemClass) {
    notify('Invalid item move origin.');
    return undefined;
  }

  const state = worldGetMapAndState(player.map)?.state;
  if (!state) return undefined;

  const stacks = state.getItemsFromGround(x, y, itemClass, uuid);
  if (stacks.length === 0) {
    notify('No items to grab.');
    return undefined;
  }

  return {
    stacks,
    remove: (removeUUID, count) =>
      state.removeItemFromGround(x, y, itemClass, removeUUID, count),
  };
}

// taking one item from the first stack
export function groundSource(ctx: IMoveContext): IMoveSource | undefined {
  const pile = groundPileGet(ctx);
  if (!pile) return undefined;

  const { item } = pile.stacks[0]!;
  return {
    item,
    take: () => itemReroll(item, false),
    settle: () => pile.remove(item.uuid, 1),
  };
}

interface IGrabbedItem {
  sourceUUID: string;
  item: ISimpleItem;
}

function groundItemsGrab(
  ctx: IMoveContext,
  { stacks }: IGroundPile,
  container: IMoveContainer,
): IGrabbedItem[] {
  const spaceLeft = container.spaceLeft(ctx.player);
  const grabbed: IGrabbedItem[] = [];

  stacks.forEach(({ item, count }) => {
    if (!moveAllowed(ctx, item)) return;

    const needsSpace =
      !container.takesCoinsWhenFull ||
      itemPropertyGet(item, 'itemClass') !== ItemClass.Coin;

    for (let i = 0; i < count; i++) {
      if (needsSpace && grabbed.length >= spaceLeft) return;
      grabbed.push({ sourceUUID: item.uuid, item: itemReroll(item, false) });
    }
  });

  return grabbed;
}

export function groundTakeInto(
  ctx: IMoveContext,
  pile: IGroundPile,
  container: IMoveContainer,
): void {
  const { player, notify } = ctx;

  const added = groundItemsGrab(ctx, pile, container).filter(({ item }) => {
    if (!container.canAdd(player, item)) {
      notify(container.fullMessage);
      return false;
    }

    container.add(player, item);
    return true;
  });

  Object.entries(countBy(added, 'sourceUUID')).forEach(([uuid, count]) =>
    pile.remove(uuid, count),
  );
}

function groundStackDeposit(
  { player, notify }: IMoveContext,
  pile: IGroundPile,
  { item, count }: IGroundItem,
): void {
  const material = inventoryGetMaterialRef(item.name);
  if (!material) return notify('That is not a material!');

  const spaceLeft = inventoryMaterialSpaceLeft(player, material);
  if (spaceLeft < 0) return notify('You have no more space for that material!');

  if (!inventoryGetMaterialData(material).withdrawInOunces) {
    const deposited = Math.min(spaceLeft, count);
    inventoryAddMaterial(player, material, deposited);
    pile.remove(item.uuid, deposited);
    return;
  }

  const ounces = count * (itemPropertyGet(item, 'ounces') ?? 1);
  if (ounces > spaceLeft) {
    return notify('There is not enough space for all these items!');
  }

  item.mods.ounces = 0;
  inventoryAddMaterial(player, material, ounces);
  pile.remove(item.uuid, count);
}

export function groundDeposit(ctx: IMoveContext, pile: IGroundPile): void {
  // removing a finished stack shortens this array, so the stack after it is skipped
  pile.stacks.forEach((stack) => groundStackDeposit(ctx, pile, stack));
}
