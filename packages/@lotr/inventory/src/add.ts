import { achievementEarn, isPlayer } from '@lotr/characters';
import {
  achievementGetRelatedItem,
  itemPropertiesGet,
  itemPropertySet,
} from '@lotr/content';
import { gainCurrency } from '@lotr/currency';
import type {
  ICharacter,
  IItemContainer,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { messageSendLogToPlayer, messageSendLogToRadius } from '@lotr/messages';
import {
  inventoryCanAddItemToBelt,
  inventoryCanAddItemToPouch,
  inventoryCanAddItemToSack,
} from './containers';

export function inventoryTryToBindItem(
  character: ICharacter,
  item: ISimpleItem,
): void {
  const { binds, desc, tellsBind, itemClass, owner } = itemPropertiesGet(item, [
    'binds',
    'tellsBind',
    'itemClass',
    'owner',
    'desc',
  ]);

  if (binds && (character as IPlayer).username && !owner) {
    itemPropertySet(item, 'owner', (character as IPlayer).username);
    messageSendLogToPlayer(character, {
      message: `The ${(itemClass || 'item').toLowerCase()} feels momentarily warm to the touch as it molds to fit your grasp.`,
    });

    if (tellsBind) {
      messageSendLogToRadius(character, 4, {
        message: `*** ${character.name} has looted ${desc}.`,
      });
    }

    const ach = achievementGetRelatedItem(item.name);
    if (isPlayer(character) && ach) {
      achievementEarn(character as IPlayer, ach.name);
    }
  }
}

export function inventoryAddItemToSack(
  player: ICharacter,
  item: ISimpleItem,
): boolean {
  if (!inventoryCanAddItemToSack(player, item)) return false;

  const { itemClass, currency, value } = itemPropertiesGet(item, [
    'itemClass',
    'currency',
    'value',
  ]);
  if (itemClass === ItemClass.Coin) {
    gainCurrency(player, value ?? 0, currency);
    return true;
  }

  inventoryTryToBindItem(player, item);

  player.items.sack.items.push(item);
  player.items.sack.items = player.items.sack.items.filter(Boolean);

  return true;
}

export function inventoryAddItemToBelt(
  player: ICharacter,
  item: ISimpleItem,
): boolean {
  if (!inventoryCanAddItemToBelt(player, item)) return false;

  player.items.belt.items.push(item);
  player.items.belt.items = player.items.belt.items.filter(Boolean);

  inventoryTryToBindItem(player, item);

  return true;
}

export function inventoryAddItemToPouch(
  player: IPlayer,
  item: ISimpleItem,
): boolean {
  if (!inventoryCanAddItemToPouch(player, item)) return false;

  player.accountLockers.pouch.items.push(item);
  player.accountLockers.pouch.items =
    player.accountLockers.pouch.items.filter(Boolean);

  inventoryTryToBindItem(player, item);

  return true;
}

export function inventoryAddItemToLocker(
  player: IPlayer,
  item: ISimpleItem,
  locker: IItemContainer,
): boolean {
  locker.items.push(item);
  locker.items = locker.items.filter(Boolean);

  inventoryTryToBindItem(player, item);

  return true;
}
