import { getEmptyHand } from '@lotr/characters';
import {
  itemCanGetBenefitsFrom,
  itemIsOwnedBy,
  itemPropertyGet,
  reasonCantGetBenefitsFromItem,
} from '@lotr/content';
import { itemUseInSlot, worldGetMapAndState } from '@lotr/core';
import { hasCurrency } from '@lotr/currency';
import { equipmentSlotSet } from '@lotr/equipment';
import type { ISimpleItem } from '@lotr/interfaces';
import { Currency, ItemClass, ItemSlot, ObjectType } from '@lotr/interfaces';
import {
  inventoryCanAddItemToBelt,
  inventoryCanAddItemToLocker,
  inventoryCanAddItemToPouch,
  inventoryCanAddItemToSack,
  inventoryGetLockerFromString,
  inventoryHasLockerFromString,
  inventoryPouchSpaceLeft,
  inventoryRemoveItemsFromBeltByUUID,
  inventoryRemoveItemsFromPouchByUUID,
  inventoryRemoveItemsFromSackByUUID,
} from '@lotr/inventory';
import { premiumHasPouch, premiumHasSharedLocker } from '@lotr/premium';
import { distanceFrom } from '@lotr/shared';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';
import type { IMoveContext } from './context';
import { merchantIsNearby, vendorBehaviorGet } from './merchant';

type MoveRule = (ctx: IMoveContext, item: ISimpleItem) => boolean;

function refuse(ctx: IMoveContext, message: string): false {
  ctx.notify(message);
  return false;
}

function succorHandGet({ player, src }: IMoveContext): ItemSlot | null {
  if (src === 'L') return ItemSlot.LeftHand;
  if (src === 'R') return ItemSlot.RightHand;
  return getEmptyHand(player);
}

// succor items are used instead of being dropped
const succorIsNotDropped: MoveRule = (ctx, item) => {
  const { game, player, src, dest } = ctx;
  if (dest !== 'G' || !itemPropertyGet(item, 'succorInfo')) return true;

  const hand = succorHandGet(ctx);
  if (!hand) return refuse(ctx, 'You need an empty hand to do that!');

  if (src === 'S') inventoryRemoveItemsFromSackByUUID(player, [item.uuid]);
  if (src === 'B') inventoryRemoveItemsFromBeltByUUID(player, [item.uuid]);
  if (src === 'D') inventoryRemoveItemsFromPouchByUUID(player, [item.uuid]);

  equipmentSlotSet(player, hand, item);
  itemUseInSlot(game, player, hand);
  return false;
};

const itemFits: MoveRule = (ctx, item) => {
  const { player, dest } = ctx;

  if (dest === 'S' && !inventoryCanAddItemToSack(player, item)) {
    return refuse(ctx, 'That item cannot fit in your sack.');
  }

  if (dest === 'B' && !inventoryCanAddItemToBelt(player, item)) {
    return refuse(ctx, 'That item cannot fit in your belt.');
  }

  if (dest === 'E' && !itemCanGetBenefitsFrom(player, item)) {
    return refuse(ctx, reasonCantGetBenefitsFromItem(player, item));
  }

  return true;
};

const merchantIsFound: MoveRule = (ctx) => {
  const { player, dest, destSlot } = ctx;
  if (dest !== 'M') return true;
  if (!destSlot) return refuse(ctx, 'You do not see anyone nearby!');

  const npc = targetGetFirstPossibleInViewRange(player, destSlot);
  if (!npc) return refuse(ctx, 'You do not see that person.');
  if (!vendorBehaviorGet(npc)) {
    return refuse(ctx, 'That person is not a merchant!');
  }
  if (distanceFrom(player, npc) > 2) {
    return refuse(ctx, 'You are too far away from that person!');
  }

  return true;
};

const merchantWantsItem: MoveRule = (ctx, item) => {
  if (ctx.dest !== 'M') return true;

  if (!itemIsOwnedBy(ctx.player, item)) {
    return refuse(ctx, 'You do not own that item!');
  }

  const itemClass = itemPropertyGet(item, 'itemClass');
  if (itemClass === ItemClass.Corpse) {
    return refuse(ctx, 'Ew! Get that off my counter.');
  }
  if (itemClass === ItemClass.Coin) {
    return refuse(ctx, 'Why would you think I would buy currency?');
  }

  return true;
};

const buybackIsAffordable: MoveRule = (ctx, item) => {
  const { player, src, srcSlot } = ctx;
  if (src !== 'O') return true;
  if (!merchantIsNearby(ctx, srcSlot.split(':')[0]!)) return false;

  const { buybackValue } = item.mods;
  if (!buybackValue) return refuse(ctx, 'You cannot buy back that item!');
  if (!hasCurrency(player, buybackValue, Currency.Gold)) {
    return refuse(ctx, 'You cannot afford to buy that item back!');
  }

  return true;
};

const lockerIsNearby: MoveRule = (ctx) => {
  const { player, src, dest } = ctx;
  if (![src, dest].some((slot) => slot === 'W' || slot === 'K')) return true;

  const locker = worldGetMapAndState(player.map).map?.getInteractableOfTypeAt(
    player.x,
    player.y,
    ObjectType.Locker,
  );
  return locker ? true : refuse(ctx, 'You are not near a locker!');
};

const lockerTakesItem: MoveRule = (ctx, item) => {
  const { player, dest, destSlot } = ctx;
  if (dest !== 'W') return true;
  if (!destSlot || !inventoryHasLockerFromString(player, destSlot)) {
    return false;
  }

  if (destSlot.includes('Shared') && !premiumHasSharedLocker(player)) {
    return refuse(ctx, 'You do not have a shared wardrobe!');
  }

  const locker = inventoryGetLockerFromString(player, destSlot);
  if (!inventoryCanAddItemToLocker(player, item, locker)) {
    return refuse(ctx, 'That item cannot fit in your wardrobe!');
  }

  return true;
};

const pouchTakesItem: MoveRule = (ctx, item) => {
  const { player, dest } = ctx;
  if (dest !== 'D') return true;
  if (!premiumHasPouch(player)) return false;

  // a full pouch is reported by each move itself
  if (
    inventoryPouchSpaceLeft(player) > 0 &&
    !inventoryCanAddItemToPouch(player, item)
  ) {
    return refuse(ctx, 'That item cannot fit in your pouch!');
  }

  return true;
};

const trapIsDisarmed: MoveRule = (ctx, { mods }) => {
  if (ctx.src !== 'G' || mods.itemClass !== ItemClass.TrapSet) return true;
  if (mods.trapSetBy !== ctx.player.uuid) {
    return refuse(ctx, 'That is not your trap!');
  }

  delete mods.itemClass;
  delete mods.trapEffect;
  mods.trapUses = 1;
  return true;
};

const rules: MoveRule[] = [
  succorIsNotDropped,
  itemFits,
  merchantIsFound,
  merchantWantsItem,
  buybackIsAffordable,
  lockerIsNearby,
  lockerTakesItem,
  pouchTakesItem,
  trapIsDisarmed,
];

export function moveAllowed(ctx: IMoveContext, item: ISimpleItem): boolean {
  return rules.every((rule) => rule(ctx, item));
}
