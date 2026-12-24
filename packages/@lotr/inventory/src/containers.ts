import {
  itemPropertiesGet,
  itemPropertyGet,
  settingGameGet,
  traitHasLearned,
} from '@lotr/content';
import type {
  ICharacter,
  IItemContainer,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { premiumHasPouch } from '@lotr/premium';

const sackSize = (): number => settingGameGet('inventory', 'sackSize') ?? 25;

const beltSize = (): number => settingGameGet('inventory', 'beltSize') ?? 5;

const pouchSize = (): number => settingGameGet('inventory', 'pouchSize') ?? 5;

const lockerSize = (): number =>
  settingGameGet('inventory', 'lockerSize') ?? 25;

// sack functions
export function inventorySackSpaceLeft(player: ICharacter): number {
  return sackSize() - player.items.sack.items.length;
}

export function inventoryCanAddItemToSack(
  player: ICharacter,
  item: ISimpleItem,
): boolean {
  const { isSackable, itemClass } = itemPropertiesGet(item, [
    'isSackable',
    'itemClass',
  ]);
  if (itemClass === ItemClass.Coin) return true;
  if (!isSackable) return false;

  if (player.items.sack.items.length >= sackSize()) return false;

  return true;
}

export function inventoryRemoveItemFromSack(
  player: ICharacter,
  slot: number,
): boolean {
  player.items.sack.items.splice(slot, 1);
  player.items.sack.items = player.items.sack.items.filter(Boolean);

  return true;
}

export function inventoryRemoveItemsFromSackByUUID(
  player: ICharacter,
  uuids: string[],
): boolean {
  player.items.sack.items = player.items.sack.items.filter(
    (x) => !uuids.includes(x.uuid),
  );

  return true;
}

export function inventoryGetItemsFromSackByName(
  player: ICharacter,
  filter: string,
): ISimpleItem[] {
  return player.items.sack.items.filter((x) => x.name.includes(filter));
}

// belt functions
export function inventoryBeltSpaceLeft(player: ICharacter): number {
  return beltSize() - player.items.belt.items.length;
}

export function inventoryCanAddItemToBelt(
  player: ICharacter,
  item: ISimpleItem,
): boolean {
  const { isBeltable, itemClass } = itemPropertiesGet(item, [
    'isBeltable',
    'itemClass',
  ]);
  const isBigBeltHalberd =
    itemClass === ItemClass.Halberd &&
    traitHasLearned(player as IPlayer, 'BigBelt');
  if (!isBeltable && !isBigBeltHalberd) return false;

  if (player.items.belt.items.length >= beltSize()) return false;

  return true;
}

export function inventoryRemoveItemFromBelt(
  player: ICharacter,
  slot: number,
): boolean {
  player.items.belt.items.splice(slot, 1);
  player.items.belt.items = player.items.belt.items.filter(Boolean);

  return true;
}

export function inventoryRemoveItemsFromBeltByUUID(
  player: ICharacter,
  uuids: string[],
): boolean {
  player.items.belt.items = player.items.belt.items.filter(
    (x) => !uuids.includes(x.uuid),
  );

  return true;
}

// pouch functions
export function inventoryPouchSpaceLeft(player: IPlayer): number {
  return pouchSize() - player.accountLockers.pouch.items.length;
}

export function inventoryCanAddItemToPouch(
  player: IPlayer,
  item: ISimpleItem,
): boolean {
  if (!premiumHasPouch(player)) return false;

  // the pouch is shared by the account, so these would reach other characters
  const itemClass = itemPropertyGet(item, 'itemClass');
  if (
    itemClass === ItemClass.Corpse ||
    itemClass === ItemClass.Coin ||
    item.name.includes('Conjured') ||
    itemPropertyGet(item, 'succorInfo')
  ) {
    return false;
  }

  if (player.accountLockers.pouch.items.length >= pouchSize()) {
    return false;
  }

  return true;
}

export function inventoryRemoveItemFromPouch(
  player: IPlayer,
  slot: number,
): boolean {
  player.accountLockers.pouch.items.splice(slot, 1);
  player.accountLockers.pouch.items =
    player.accountLockers.pouch.items.filter(Boolean);

  return true;
}

export function inventoryRemoveItemsFromPouchByUUID(
  player: IPlayer,
  uuids: string[],
): boolean {
  player.accountLockers.pouch.items = player.accountLockers.pouch.items.filter(
    (x) => !uuids.includes(x.uuid),
  );

  return true;
}

// locker functions
export function inventoryLockerSpaceLeft(
  player: ICharacter,
  locker: IItemContainer,
): number {
  return lockerSize() - locker.items.length;
}

export function inventoryCanAddItemToLocker(
  player: IPlayer,
  item: ISimpleItem,
  locker: IItemContainer,
): boolean {
  const itemClass = itemPropertyGet(item, 'itemClass');
  const succorInfo = itemPropertyGet(item, 'succorInfo');

  if (
    itemClass === ItemClass.Coin ||
    itemClass === ItemClass.Corpse ||
    item.name.includes('Conjured') ||
    succorInfo
  ) {
    return false;
  }

  if (locker.items.length >= lockerSize()) return false;

  return true;
}

export function inventoryRemoveItemFromLocker(
  player: IPlayer,
  slot: number,
  locker: IItemContainer,
): boolean {
  locker.items.splice(slot, 1);
  locker.items = locker.items.filter(Boolean);

  return true;
}

export function inventoryRemoveItemsFromLockerByUUID(
  player: IPlayer,
  uuids: string[],
  locker: IItemContainer,
): boolean {
  locker.items = locker.items.filter((x) => !uuids.includes(x.uuid));
  locker.items = locker.items.filter(Boolean);

  return true;
}

// buyback functions
export function inventoryAddItemToBuyback(
  player: IPlayer,
  item: ISimpleItem,
): boolean {
  player.items.buyback.push(item);
  player.items.buyback = player.items.buyback.filter(Boolean);

  if (player.items.buyback.length > 5) player.items.buyback.shift();

  return true;
}

export function inventoryRemoveItemFromBuyback(
  player: IPlayer,
  slot: number,
): boolean {
  player.items.buyback.splice(slot, 1);
  player.items.buyback = player.items.buyback.filter(Boolean);

  return true;
}
