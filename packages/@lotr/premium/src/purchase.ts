import { corePremium } from '@lotr/content';
import type { IAccount, ISilverPerk, SilverPurchase } from '@lotr/interfaces';

export function premiumSilverItemGet(
  purchaseKey: string,
): ISilverPerk | undefined {
  const silverPurchases = corePremium().silverPurchases;
  return silverPurchases.find((x) => x.key === purchaseKey);
}

export function premiumSilverItemCanBuy(
  account: IAccount,
  purchaseKey: SilverPurchase,
): boolean {
  const purchase = premiumSilverItemGet(purchaseKey);
  if (!purchase) return false;

  const purchases = account.premium.silverPurchases?.[purchaseKey] ?? 0;
  if (purchase.maxPurchases > -1 && purchases >= purchase.maxPurchases) {
    return false;
  }

  return (account.premium.silver ?? 0) >= purchase.cost;
}
