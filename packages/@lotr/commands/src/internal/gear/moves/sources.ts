import { itemCreate, itemCreateGold } from '@lotr/content';
import { getCurrency, loseCurrency } from '@lotr/currency';
import { equipmentSlotSet } from '@lotr/equipment';
import type { ISimpleItem } from '@lotr/interfaces';
import { Currency, ItemSlot } from '@lotr/interfaces';
import {
  inventoryCanAddMaterial,
  inventoryGetLockerFromString,
  inventoryGetMaterialData,
  inventoryHasLockerFromString,
  inventoryRemoveItemFromBelt,
  inventoryRemoveItemFromBuyback,
  inventoryRemoveItemFromLocker,
  inventoryRemoveItemFromPouch,
  inventoryRemoveItemFromSack,
  inventoryRemoveMaterial,
} from '@lotr/inventory';
import { cleanNumber } from '@lotr/shared';
import type { IMoveContext, IMoveSource } from './context';
import { groundSource } from './ground';
import { merchantSource } from './merchant';

type SourceResolver = (ctx: IMoveContext) => IMoveSource | undefined;

function storedItem(
  { notify }: IMoveContext,
  item: ISimpleItem | undefined,
  remove: () => void,
  missingMessage = "You don't have an item there!",
): IMoveSource | undefined {
  if (!item) {
    notify(missingMessage);
    return undefined;
  }

  return {
    item,
    take: () => {
      remove();
      return item;
    },
  };
}

const handSource =
  (hand: ItemSlot): SourceResolver =>
  (ctx) =>
    storedItem(
      ctx,
      ctx.player.items.equipment[hand],
      () => equipmentSlotSet(ctx.player, hand, undefined),
      "You aren't holding anything in that hand!",
    );

const equipmentSource: SourceResolver = (ctx) => {
  const { player } = ctx;
  const slot = ctx.srcSlot as ItemSlot;

  // hands have their own moves; as a source here they would copy the item into the other hand
  const isHand = slot === ItemSlot.RightHand || slot === ItemSlot.LeftHand;

  return storedItem(
    ctx,
    isHand ? undefined : player.items.equipment[slot],
    () => equipmentSlotSet(player, slot, undefined),
    "You don't have anything equipped there!",
  );
};

const beltSource: SourceResolver = (ctx) =>
  storedItem(ctx, ctx.player.items.belt.items[+ctx.srcSlot], () =>
    inventoryRemoveItemFromBelt(ctx.player, +ctx.srcSlot),
  );

const sackSource: SourceResolver = (ctx) =>
  storedItem(ctx, ctx.player.items.sack.items[+ctx.srcSlot], () =>
    inventoryRemoveItemFromSack(ctx.player, +ctx.srcSlot),
  );

const pouchSource: SourceResolver = (ctx) =>
  storedItem(ctx, ctx.player.accountLockers.pouch.items[+ctx.srcSlot], () =>
    inventoryRemoveItemFromPouch(ctx.player, +ctx.srcSlot),
  );

const lockerSource: SourceResolver = (ctx) => {
  const { player, srcSlot, notify } = ctx;
  if (!inventoryHasLockerFromString(player, srcSlot)) {
    notify('Invalid item move origin.');
    return undefined;
  }

  const locker = inventoryGetLockerFromString(player, srcSlot);
  const slot = +srcSlot.split(':')[2]!;
  return storedItem(ctx, locker.items[slot], () =>
    inventoryRemoveItemFromLocker(player, slot, locker),
  );
};

const buybackSource: SourceResolver = (ctx) => {
  const { player } = ctx;
  const slot = +ctx.srcSlot.split(':')[1]!;
  const source = storedItem(ctx, player.items.buyback[slot], () =>
    inventoryRemoveItemFromBuyback(player, slot),
  );
  if (!source) return undefined;

  return {
    ...source,
    settle: () =>
      loseCurrency(player, source.item.mods.buybackValue ?? 0, Currency.Gold),
  };
};

const coinSource: SourceResolver = ({ player, srcSlot }) => {
  const amount = Math.min(
    getCurrency(player),
    cleanNumber(srcSlot, 0, { floor: true }),
  );
  if (amount <= 0) return undefined;

  const item = itemCreateGold(amount);
  return {
    item,
    take: () => item,
    settle: () => loseCurrency(player, amount, Currency.Gold),
  };
};

function materialCountGet(
  { player, destSlot }: IMoveContext,
  material: string,
): number {
  const wanted = inventoryGetMaterialData(material).withdrawInOunces
    ? cleanNumber(destSlot, 0, { floor: true })
    : 1;
  return Math.min(wanted, player.accountLockers.materials[material] ?? 0);
}

const materialSource: SourceResolver = (ctx) => {
  const { player, srcSlot, notify } = ctx;
  const material = srcSlot.split(':')[1]!;
  if (!inventoryCanAddMaterial(player, material)) {
    notify('Invalid item move origin.');
    return undefined;
  }

  const taken = materialCountGet(ctx, material);
  if (taken <= 0) {
    notify('You cannot take that many items!');
    return undefined;
  }

  const { items, withdrawInOunces } = inventoryGetMaterialData(material);
  const item = itemCreate(items[0]!);
  if (withdrawInOunces) item.mods.ounces = taken;

  return {
    item,
    take: () => item,
    settle: () => inventoryRemoveMaterial(player, material, taken),
  };
};

export const sources: Record<string, SourceResolver> = {
  R: handSource(ItemSlot.RightHand),
  L: handSource(ItemSlot.LeftHand),
  E: equipmentSource,
  B: beltSource,
  S: sackSource,
  D: pouchSource,
  C: coinSource,
  G: groundSource,
  M: merchantSource,
  O: buybackSource,
  W: lockerSource,
  K: materialSource,
};
