import stripe from 'stripe';

import { corePremium } from '@lotr/content';
import { wsSendToSocket } from '@lotr/core';
import type { IAccount } from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { premiumSilverModify, premiumSubscribe } from '@lotr/premium';

const Stripe = (stripe as any)(process.env.STRIPE_TOKEN);

// buy with irl money
export async function stripePurchase(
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

      await premiumSubscribe(account, purchaseItem.duration ?? 1);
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
