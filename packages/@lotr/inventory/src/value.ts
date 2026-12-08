import { getStat } from '@lotr/characters';
import {
  itemGet,
  itemPropertiesGet,
  settingGameGet,
  traitLevelValue,
} from '@lotr/content';
import type { ICharacter, IPlayer, ISimpleItem } from '@lotr/interfaces';
import { Currency, ItemClass, Stat } from '@lotr/interfaces';
import { gainCurrency } from '@lotr/currency';
import { messageSendSimple } from '@lotr/messages';
import { inventoryAddItemToBuyback } from './containers';

export function inventoryItemValue(
  check: ICharacter | undefined,
  item: ISimpleItem,
): number {
  const { ounces: baseOunces, sellValue: baseSellValue } = itemGet(item.name)!;
  const { itemClass, value, sellValue, ounces } = itemPropertiesGet(item, [
    'itemClass',
    'value',
    'sellValue',
    'ounces',
  ]);
  const baseItemValue = sellValue || value || 1;

  if (itemClass === ItemClass.Bottle && ounces === 0) return 100;

  const { sellValuePercent, sellChaBaseBoost, sellChaBaseDivisor } =
    settingGameGet('character');

  // default sell percent is 25% of value if it doesn't have a set sellValue
  let sellPercent = baseSellValue ? 100 : (sellValuePercent ?? 25);

  // items that do not have a modded sellvalue (ie, rare gems) can get modified
  if (check && !item.mods.sellValue) {
    // sliding scale % based on CHA
    const cha = getStat(check, Stat.CHA);

    // at a base of 10, you get +0.2% value per CHA
    const sellPercentMod =
      (cha - (sellChaBaseBoost ?? 10)) / (sellChaBaseDivisor ?? 5);
    sellPercent += sellPercentMod;
  }

  // get the total value, assign it to buyback (in case they wanna buy it back)
  let totalSellValue = Math.max(
    1,
    Math.floor(baseItemValue * (sellPercent / 100)),
  );

  if (check) {
    const ancientMult = 1 + traitLevelValue(check, 'AncientBartering');
    totalSellValue *= ancientMult;
  }

  const baseOz = baseOunces ?? 0;
  const checkOz = ounces ?? 0;
  if (baseOz > 0 && checkOz > 0) {
    totalSellValue = Math.round((totalSellValue * checkOz) / baseOz);
  }

  return totalSellValue;
}

// whether or not the player can sell an item
export function inventoryCanSellItem(
  player: IPlayer,
  item: ISimpleItem,
): boolean {
  const value = inventoryItemValue(player, item);
  return value > 10;
}

export function inventorySellItem(player: IPlayer, item: ISimpleItem): void {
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
