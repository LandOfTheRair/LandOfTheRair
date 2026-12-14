import type { IAccount, SilverPurchase } from '@lotr/interfaces';
import { lobbyAccountSave } from '@lotr/lobby';
import { consoleLog } from '@lotr/logger';
import { premiumSilverItemGet, premiumSilverModify } from '@lotr/premium';
import { dynamicEventFestivalStart } from './dynamicevents';

export async function premiumSilverPurchaseTotalUpdate(
  account: IAccount,
  purchase: SilverPurchase,
  delta = 1,
): Promise<void> {
  account.premium.silverPurchases ??= {};
  account.premium.silverPurchases[purchase] ??= 0;
  account.premium.silverPurchases[purchase]! += delta;

  const festival = premiumSilverItemGet(purchase)?.festival;
  if (festival) {
    dynamicEventFestivalStart(account, festival);
  }

  consoleLog(
    'Subscription:SilverPurchaseTotal',
    `${account.username} has bought ${purchase}.`,
  );

  await lobbyAccountSave(account);
}

export function premiumSilverItemBuy(
  account: IAccount,
  purchaseKey: SilverPurchase,
): void {
  const purchase = premiumSilverItemGet(purchaseKey);
  if (!purchase) return;

  premiumSilverModify(account, -purchase.cost);
  premiumSilverPurchaseTotalUpdate(account, purchaseKey, 1);
}
