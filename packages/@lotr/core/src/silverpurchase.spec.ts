import type { IAccount, SilverPurchase } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ calls: [] as unknown[][] }));

vi.mock('@lotr/logger', () => ({
  consoleLog: (tag: string, message: string) =>
    state.calls.push(['consoleLog', tag, message]),
}));
vi.mock('@lotr/lobby', () => ({
  lobbyAccountSave: async () => {
    state.calls.push(['save']);
  },
}));
vi.mock('@lotr/premium', () => ({
  premiumSilverItemGet: (k: string) =>
    ({
      Plain: { key: 'Plain', cost: 10 },
      Fest: { key: 'Fest', cost: 20, festival: { name: 'XP Fest', stats: {} } },
    })[k],
  premiumSilverModify: (_: IAccount, amount: number) =>
    state.calls.push(['silver', amount]),
}));
vi.mock('./dynamicevents', () => ({
  dynamicEventFestivalStart: (_: IAccount, festival: { name: string }) =>
    state.calls.push(['festival', festival.name]),
}));

import {
  premiumSilverItemBuy,
  premiumSilverPurchaseTotalUpdate,
} from './silverpurchase';

const makeAccount = (silverPurchases?: Record<string, number>) =>
  ({ username: 'acct', premium: { silverPurchases } }) as unknown as IAccount;
const key = (k: string) => k as SilverPurchase;

beforeEach(() => {
  state.calls = [];
});

describe('premiumSilverPurchaseTotalUpdate', () => {
  it('counts the purchase, logs it and saves', async () => {
    const account = makeAccount();
    await premiumSilverPurchaseTotalUpdate(account, key('Plain'));
    await premiumSilverPurchaseTotalUpdate(account, key('Plain'), 2);
    expect(account.premium.silverPurchases).toEqual({ Plain: 3 });
    expect(state.calls.slice(0, 2)).toEqual([
      [
        'consoleLog',
        'Subscription:SilverPurchaseTotal',
        'acct has bought Plain.',
      ],
      ['save'],
    ]);
  });

  it('starts the festival a perk carries', async () => {
    await premiumSilverPurchaseTotalUpdate(makeAccount({}), key('Fest'));
    expect(state.calls[0]).toEqual(['festival', 'XP Fest']);
  });
});

describe('premiumSilverItemBuy', () => {
  it('takes the cost and counts one purchase without waiting', () => {
    const account = makeAccount({ Plain: 1 });
    premiumSilverItemBuy(account, key('Plain'));
    expect(state.calls[0]).toEqual(['silver', -10]);
    expect(account.premium.silverPurchases).toEqual({ Plain: 2 });
  });

  it('ignores unknown perks', () => {
    const account = makeAccount({});
    premiumSilverItemBuy(account, key('Nope'));
    expect(state.calls).toEqual([]);
    expect(account.premium.silverPurchases).toEqual({});
  });
});
