import type { IAccount } from '@lotr/interfaces';
import { SubscriptionTier } from '@lotr/interfaces';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ calls: [] as unknown[][] }));

vi.mock('@lotr/logger', () => ({
  consoleLog: (tag: string, message: string) =>
    state.calls.push(['consoleLog', tag, message]),
}));
vi.mock('@lotr/lobby', () => ({
  lobbyAccountSave: async (account: IAccount) => {
    state.calls.push(['save', { ...account.premium }]);
  },
}));
vi.mock('./account', () => ({
  premiumSilverModify: async (_: IAccount, amount: number) => {
    state.calls.push(['silver', amount]);
  },
}));

import {
  premiumExpirationCheck,
  premiumSubscribe,
  premiumTrialStart,
  premiumUnsubscribe,
} from './subscription';

const DAY = 24 * 3600 * 1000;
const NOW = new Date(2026, 5, 1).getTime();

const makeAccount = (premium: Record<string, unknown> = {}) =>
  ({ username: 'acct', premium: { ...premium } }) as unknown as IAccount;

beforeEach(() => {
  state.calls = [];
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe('premiumExpirationCheck', () => {
  it('keeps a subscription that has not ended', async () => {
    const account = makeAccount({
      subscriptionEnds: NOW + 1,
      subscriptionTier: 1,
    });
    await premiumExpirationCheck(account);
    expect(account.premium.subscriptionTier).toBe(1);
    expect(state.calls).toEqual([]);
  });

  it('does not save an account with no subscription', async () => {
    const account = makeAccount({ subscriptionEnds: 0 });
    await premiumExpirationCheck(account);
    await premiumExpirationCheck(makeAccount());
    expect(state.calls).toEqual([]);
  });

  it('clears and saves an ended subscription', async () => {
    const account = makeAccount({ subscriptionEnds: NOW, subscriptionTier: 1 });
    await premiumExpirationCheck(account);
    expect(account.premium).toEqual({
      subscriptionEnds: 0,
      subscriptionTier: SubscriptionTier.None,
    });
    expect(state.calls).toHaveLength(1);
  });
});

describe('premiumTrialStart', () => {
  it('starts from now and marks a trial', async () => {
    const account = makeAccount();
    await premiumTrialStart(account);
    expect(account.premium).toEqual({
      subscriptionEnds: NOW + 30 * DAY,
      hasDoneTrial: true,
      subscriptionTier: SubscriptionTier.Trial,
    });
    expect(state.calls[0]).toEqual([
      'consoleLog',
      'Subscription:SubscriptionStart',
      `acct has started a tier ${SubscriptionTier.Trial} trial.`,
    ]);
  });

  it('extends a later end date and does not mark higher tiers', async () => {
    const account = makeAccount({ subscriptionEnds: NOW + 5 * DAY });
    await premiumTrialStart(account, 3, SubscriptionTier.Basic);
    expect(account.premium.subscriptionEnds).toBe(NOW + 8 * DAY);
    expect(account.premium.hasDoneTrial).toBe(SubscriptionTier.Basic <= 1);
    expect(account.premium.subscriptionTier).toBe(SubscriptionTier.Basic);
  });
});

describe('premiumSubscribe', () => {
  it('adds 30 days and 500 silver per month', async () => {
    const account = makeAccount();
    await premiumSubscribe(account, 2);
    expect(account.premium.subscriptionEnds).toBe(NOW + 60 * DAY);
    expect(account.premium.subscriptionTier).toBe(SubscriptionTier.Basic);
    expect(state.calls.map((x) => x[0])).toEqual([
      'consoleLog',
      'save',
      'silver',
      'save',
    ]);
    expect(state.calls[2]).toEqual(['silver', 1000]);
  });
});

describe('premiumUnsubscribe', () => {
  it('drops the tier and keeps the end date', async () => {
    const account = makeAccount({ subscriptionEnds: 5, subscriptionTier: 1 });
    await premiumUnsubscribe(account);
    expect(account.premium).toEqual({
      subscriptionEnds: 5,
      subscriptionTier: SubscriptionTier.None,
    });
    expect(state.calls).toHaveLength(1);
  });
});
