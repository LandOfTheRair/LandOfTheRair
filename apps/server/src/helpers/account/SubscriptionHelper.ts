import { Injectable } from 'injection-js';
import stripe from 'stripe';

import { corePremium } from '@lotr/content';
import { dynamicEventFestivalStart, wsSendToSocket } from '@lotr/core';
import type { IAccount, ISilverPerk, SilverPurchase } from '@lotr/interfaces';
import { GameServerResponse, SubscriptionTier } from '@lotr/interfaces';
import { consoleLog } from '@lotr/logger';
import { lobbyAccountSave } from '@lotr/lobby';
import { premiumSilverModify } from '@lotr/premium';
import { BaseService } from '../../models/BaseService';

const Stripe = (stripe as any)(process.env.STRIPE_TOKEN);

@Injectable()
export class SubscriptionHelper extends BaseService {
  public init() {}

  public async checkAccountForExpiration(account: IAccount) {
    if (Date.now() < account.premium.subscriptionEnds) return;

    account.premium.subscriptionEnds = 0;
    account.premium.subscriptionTier = SubscriptionTier.None;

    await lobbyAccountSave(account);
  }

  // buy with irl money
  public async buyWithIRLMoney(
    account: IAccount,
    token: any,
    item: any,
  ): Promise<void> {
    if (!process.env.STRIPE_TOKEN) throw new Error('Stripe is not configured');
    if (!item || !token) throw new Error('No item or no valid token');

    const silverTiers = corePremium().silverTiers;

    // subscription
    if (item.key.includes('sub')) {
      const purchaseItem = silverTiers.subscription.find(
        (x) => x.key === item.key,
      );
      if (!purchaseItem) throw new Error('Invalid purchase item');

      // monthly
      // eslint-disable-next-line no-useless-catch
      try {
        const customer = await Stripe.customers.create({
          email: account.email,
        });

        const source = await Stripe.customers.createSource(customer.id, {
          source: token.id,
        });

        await Stripe.charges.create({
          amount: purchaseItem.price,
          currency: 'usd',
          customer: source.customer,
        });

        await this.subscribe(account, purchaseItem.duration ?? 1);
      } catch (e) {
        throw e;
      }

      // microtransaction
    } else {
      const purchaseItem = silverTiers.microtransaction.find(
        (x) => x.key === item.key,
      );
      if (!purchaseItem) throw new Error('Invalid purchase item');

      // eslint-disable-next-line no-useless-catch
      try {
        const customer = await Stripe.customers.create({
          email: account.email,
        });

        const source = await Stripe.customers.createSource(customer.id, {
          source: token.id,
        });

        await Stripe.charges.create({
          amount: purchaseItem.price,
          currency: 'usd',
          customer: source.customer,
        });

        await premiumSilverModify(account, purchaseItem.silver);
      } catch (e) {
        throw e;
      }
    }

    wsSendToSocket(account.username, {
      type: GameServerResponse.SendAlert,
      title: 'Payment Success!',
      content: 'Your payment has gone through. Enjoy your new content!',
    });
  }

  public getSilverItem(purchaseKey: string): ISilverPerk | undefined {
    const silverPurchases = corePremium().silverPurchases;
    return silverPurchases.find((x) => x.key === purchaseKey);
  }

  public canBuySilverItem(
    account: IAccount,
    purchaseKey: SilverPurchase,
  ): boolean {
    const purchase = this.getSilverItem(purchaseKey);
    if (!purchase) return false;

    const purchases = account.premium.silverPurchases?.[purchaseKey] ?? 0;
    if (purchase.maxPurchases > -1 && purchases >= purchase.maxPurchases) {
      return false;
    }

    return (account.premium.silver ?? 0) >= purchase.cost;
  }

  public buySilverItem(account: IAccount, purchaseKey: SilverPurchase): void {
    const purchase = this.getSilverItem(purchaseKey);
    if (!purchase) return;

    premiumSilverModify(account, -purchase.cost);
    this.updateSilverPurchaseTotal(account, purchaseKey, 1);
  }

  public async updateSilverPurchaseTotal(
    account: IAccount,
    purchase: SilverPurchase,
    delta = 1,
  ): Promise<void> {
    account.premium.silverPurchases ??= {};
    account.premium.silverPurchases[purchase] ??= 0;
    account.premium.silverPurchases[purchase]! += delta;

    const festival = this.getSilverItem(purchase)?.festival;
    if (festival) {
      dynamicEventFestivalStart(account, festival);
    }

    consoleLog(
      'Subscription:SilverPurchaseTotal',
      `${account.username} has bought ${purchase}.`,
    );

    await lobbyAccountSave(account);
  }

  public async subscribe(account: IAccount, months: number): Promise<void> {
    await this.startTrial(account, months * 30, SubscriptionTier.Basic);
    await premiumSilverModify(account, months * 500);

    await lobbyAccountSave(account);
  }

  public async unsubscribe(account: IAccount): Promise<void> {
    account.premium.subscriptionTier = SubscriptionTier.None;

    await lobbyAccountSave(account);
  }

  public async startTrial(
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
}
