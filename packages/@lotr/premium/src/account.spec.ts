import type { IAccount, IPlayer } from '@lotr/interfaces';
import { SilverPurchase } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  calls: [] as unknown[][],
  accounts: {} as Record<string, unknown>,
  saveResult: Promise.resolve() as Promise<void>,
}));

vi.mock('@lotr/db', () => ({
  dbAccountSave: (account: IAccount) => {
    state.calls.push(['dbAccountSave', account.username]);
    return state.saveResult;
  },
}));
vi.mock('@lotr/logger', () => ({
  consoleLog: (tag: string, message: string) =>
    state.calls.push(['consoleLog', tag, message]),
}));
vi.mock('@lotr/lobby', () => ({
  lobbyGetAccount: (username: string) => state.accounts[username],
  lobbyAccountSave: async (account: IAccount) => {
    state.calls.push(['lobbyAccountSave', account.username]);
  },
}));

import {
  premiumCosmeticTake,
  premiumSilverGain,
  premiumSilverModify,
} from './account';

const makeAccount = (premium: Record<string, unknown> = {}) =>
  ({
    username: 'acct',
    premium: { silverPurchases: {}, ...premium },
  }) as unknown as IAccount;

describe('premium account', () => {
  beforeEach(() => {
    state.calls = [];
    state.accounts = {};
    state.saveResult = Promise.resolve();
  });

  it('takes one cosmetic and saves without sending', async () => {
    const account = makeAccount({
      silverPurchases: { [SilverPurchase.CosmeticInversify]: 2 },
    });
    premiumCosmeticTake(account, SilverPurchase.CosmeticInversify);
    await state.saveResult;
    await Promise.resolve();
    expect(
      account.premium.silverPurchases[SilverPurchase.CosmeticInversify],
    ).toBe(1);
    expect(state.calls).toEqual([['dbAccountSave', 'acct']]);
  });

  it('does nothing when the cosmetic is not owned', () => {
    const account = makeAccount({
      silverPurchases: { [SilverPurchase.CosmeticInversify]: 0 },
    });
    premiumCosmeticTake(account, SilverPurchase.CosmeticInversify);
    premiumCosmeticTake(account, SilverPurchase.CosmeticAncientify);
    expect(
      account.premium.silverPurchases[SilverPurchase.CosmeticInversify],
    ).toBe(0);
    expect(
      account.premium.silverPurchases[SilverPurchase.CosmeticAncientify],
    ).toBeUndefined();
    expect(state.calls).toEqual([]);
  });

  it('adds silver from zero, logs, saves and sends', async () => {
    const account = makeAccount();
    await premiumSilverModify(account, 5);
    expect(account.premium.silver).toBe(5);
    expect(state.calls).toEqual([
      ['consoleLog', 'Subscription:SilverChange', 'acct was given 5 silver.'],
      ['lobbyAccountSave', 'acct'],
    ]);
  });

  it('logs spending for zero or negative amounts', async () => {
    const account = makeAccount({ silver: 10 });
    await premiumSilverModify(account, -3);
    await premiumSilverModify(account);
    expect(account.premium.silver).toBe(7);
    expect(state.calls[0]).toEqual([
      'consoleLog',
      'Subscription:SilverChange',
      'acct has spent -3 silver.',
    ]);
    expect(state.calls[2][2]).toBe('acct has spent 0 silver.');
  });

  it('gives silver to the online account of a player', async () => {
    const account = makeAccount({ silver: 1 });
    state.accounts.acct = account;
    premiumSilverGain({ username: 'acct' } as IPlayer, 4);
    premiumSilverGain({ username: 'acct' } as IPlayer);
    premiumSilverGain({ username: 'gone' } as IPlayer, 4);
    await Promise.resolve();
    expect(account.premium.silver).toBe(5);
    expect(state.calls.filter((c) => c[0] === 'consoleLog')).toHaveLength(2);
  });
});
