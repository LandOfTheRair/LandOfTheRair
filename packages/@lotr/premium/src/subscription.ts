import type { IAccount, IPlayer } from '@lotr/interfaces';
import { SubscriptionTier } from '@lotr/interfaces';
import { lobbyAccountSave } from '@lotr/lobby';
import { consoleLog } from '@lotr/logger';
import { premiumSilverModify } from './account';

export function isSubscribed(account: IAccount): boolean {
  return (
    account.isGameMaster ||
    account.isTester ||
    (account.premium?.subscriptionTier ?? SubscriptionTier.None) >
      SubscriptionTier.None
  );
}

export function isAtLeastTester(player: IPlayer): boolean {
  return player.isGM || player.isTester;
}

export function isPlayerSubscribed(player: IPlayer): boolean {
  return player.subscriptionTier > 0;
}

export function getSubscriptionTier(account: IAccount): SubscriptionTier {
  if (account.isGameMaster) return SubscriptionTier.GM;
  if (account.isTester) return SubscriptionTier.Tester;
  return account.premium.subscriptionTier ?? 0;
}

export async function premiumExpirationCheck(account: IAccount) {
  const tier = account.premium.subscriptionTier ?? SubscriptionTier.None;
  if (tier === SubscriptionTier.None) return;
  if (Date.now() < account.premium.subscriptionEnds) return;

  account.premium.subscriptionEnds = 0;
  account.premium.subscriptionTier = SubscriptionTier.None;

  await lobbyAccountSave(account);
}

export async function premiumTrialStart(
  account: IAccount,
  expirationDays = 30,
  tier = SubscriptionTier.Trial,
): Promise<void> {
  const date = new Date(
    Math.max(Date.now(), account.premium.subscriptionEnds ?? 0),
  );

  date.setDate(date.getDate() + expirationDays);
  account.premium.subscriptionEnds = date.getTime();
  account.premium.hasDoneTrial = tier <= 1;
  account.premium.subscriptionTier = tier;

  consoleLog(
    'Subscription:SubscriptionStart',
    `${account.username} has started a tier ${tier} trial.`,
  );

  await lobbyAccountSave(account);
}

export async function premiumSubscribe(
  account: IAccount,
  months: number,
): Promise<void> {
  await premiumTrialStart(account, months * 30, SubscriptionTier.Basic);
  await premiumSilverModify(account, months * 500);

  await lobbyAccountSave(account);
}

export async function premiumUnsubscribe(account: IAccount): Promise<void> {
  account.premium.subscriptionTier = SubscriptionTier.None;

  await lobbyAccountSave(account);
}
