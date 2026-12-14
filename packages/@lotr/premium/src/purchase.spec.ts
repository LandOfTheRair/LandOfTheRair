import type { IAccount, SilverPurchase } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@lotr/content', () => ({
  corePremium: () => ({
    silverPurchases: [
      { key: 'Limited', cost: 10, maxPurchases: 2 },
      { key: 'Unlimited', cost: 5, maxPurchases: -1 },
      { key: 'Once', cost: 1, maxPurchases: 1 },
    ],
  }),
}));

import { premiumSilverItemCanBuy, premiumSilverItemGet } from './purchase';

const makeAccount = (silver?: number, bought?: Record<string, number>) =>
  ({ premium: { silver, silverPurchases: bought } }) as unknown as IAccount;
const key = (k: string) => k as SilverPurchase;

describe('premiumSilverItemGet', () => {
  it('finds a perk by key', () => {
    expect(premiumSilverItemGet('Unlimited')?.cost).toBe(5);
    expect(premiumSilverItemGet('Nope')).toBeUndefined();
  });
});

describe('premiumSilverItemCanBuy', () => {
  it('needs a known perk and enough silver', () => {
    expect(premiumSilverItemCanBuy(makeAccount(100), key('Nope'))).toBe(false);
    expect(premiumSilverItemCanBuy(makeAccount(10), key('Limited'))).toBe(true);
    expect(premiumSilverItemCanBuy(makeAccount(9), key('Limited'))).toBe(false);
    expect(premiumSilverItemCanBuy(makeAccount(), key('Unlimited'))).toBe(
      false,
    );
  });

  it('stops at the purchase limit unless it is unlimited', () => {
    expect(premiumSilverItemCanBuy(makeAccount(5), key('Once'))).toBe(true);
    expect(
      premiumSilverItemCanBuy(makeAccount(100, { Limited: 1 }), key('Limited')),
    ).toBe(true);
    expect(
      premiumSilverItemCanBuy(makeAccount(100, { Limited: 2 }), key('Limited')),
    ).toBe(false);
    expect(
      premiumSilverItemCanBuy(
        makeAccount(100, { Unlimited: 99 }),
        key('Unlimited'),
      ),
    ).toBe(true);
  });
});
