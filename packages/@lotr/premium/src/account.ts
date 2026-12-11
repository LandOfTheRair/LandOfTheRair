import type { Account } from '@lotr/db';
import { dbAccountSave } from '@lotr/db';
import type { IAccount, IPlayer, SilverPurchase } from '@lotr/interfaces';
import { lobbyAccountSave, lobbyGetAccount } from '@lotr/lobby';
import { consoleLog } from '@lotr/logger';

export function premiumCosmeticTake(
  account: IAccount,
  cosmetic: SilverPurchase,
): void {
  if (!account.premium.silverPurchases[cosmetic]) return;

  const amount = account.premium.silverPurchases[cosmetic] ?? 1;
  account.premium.silverPurchases[cosmetic] = amount - 1;
  dbAccountSave(account as Account);
}

export async function premiumSilverModify(
  account: IAccount,
  amount = 0,
): Promise<void> {
  account.premium.silver ??= 0;
  account.premium.silver += amount;

  const message = amount > 0 ? 'was given' : 'has spent';
  consoleLog(
    'Subscription:SilverChange',
    `${account.username} ${message} ${amount} silver.`,
  );

  await lobbyAccountSave(account);
}

export function premiumSilverGain(player: IPlayer, amount = 0): void {
  const account = lobbyGetAccount(player.username);
  if (!account) return;

  premiumSilverModify(account, amount);
}
