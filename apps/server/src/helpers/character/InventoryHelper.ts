import { itemPropertiesGet } from '@lotr/content';
import { gainCurrency } from '@lotr/currency';
import type {
  ICharacter,
  IInventoryHelper,
  IItemContainer,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { Currency, ItemClass } from '@lotr/interfaces';
import { Injectable } from 'injection-js';
import { BaseService } from '../../models/BaseService';
import {
  inventoryAddItemToBuyback,
  inventoryCanAddItemToBelt,
  inventoryCanAddItemToPouch,
  inventoryCanAddItemToSack,
  inventoryItemValue,
} from '@lotr/inventory';
import { messageSendSimple } from '@lotr/messages';

@Injectable()
export class InventoryHelper extends BaseService implements IInventoryHelper {
  init() {}

  public addItemToSack(player: ICharacter, item: ISimpleItem): boolean {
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

    this.game.itemHelper.tryToBindItem(player, item);

    player.items.sack.items.push(item);
    player.items.sack.items = player.items.sack.items.filter(Boolean);

    return true;
  }

  public addItemToBelt(player: ICharacter, item: ISimpleItem): boolean {
    if (!inventoryCanAddItemToBelt(player, item)) return false;

    player.items.belt.items.push(item);
    player.items.belt.items = player.items.belt.items.filter(Boolean);

    this.game.itemHelper.tryToBindItem(player, item);

    return true;
  }

  public addItemToPouch(player: IPlayer, item: ISimpleItem): boolean {
    if (!inventoryCanAddItemToPouch(player, item)) return false;

    player.accountLockers.pouch.items.push(item);
    player.accountLockers.pouch.items =
      player.accountLockers.pouch.items.filter(Boolean);

    this.game.itemHelper.tryToBindItem(player, item);

    return true;
  }

  public addItemToLocker(
    player: IPlayer,
    item: ISimpleItem,
    locker: IItemContainer,
  ): boolean {
    locker.items.push(item);
    locker.items = locker.items.filter(Boolean);

    this.game.itemHelper.tryToBindItem(player, item);

    return true;
  }

  // sell items / deal with buyback
  public sellItem(player: IPlayer, item: ISimpleItem): void {
    // some items have a raw value they sell for
    const { itemClass } = itemPropertiesGet(item, ['itemClass']);

    // get the total value, assign it to buyback (in case they wanna buy it back)
    const totalSellValue = inventoryItemValue(player, item);

    item.mods.buybackValue = totalSellValue;
    inventoryAddItemToBuyback(player, item);

    // tell them they sold the item and give em the money
    gainCurrency(player, totalSellValue, Currency.Gold);
    messageSendSimple(
      player,
      `You sold the ${(itemClass || 'item').toLowerCase()} for ${totalSellValue.toLocaleString()} gold.`,
    );
  }
}
