import type { IAccount } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  calls: [] as unknown[][],
  saveResult: Promise.resolve() as Promise<void>,
}));

vi.mock('@lotr/db', () => ({
  dbAccountSave: (account: IAccount) => {
    state.calls.push(['dbAccountSave', account.username]);
    return state.saveResult;
  },
  dbPrepareForTransmission: (account: IAccount) => ({
    prepared: account.username,
  }),
}));
vi.mock('@lotr/transmission', () => ({
  wsSendToSocket: (username: string, data: unknown) =>
    state.calls.push(['wsSendToSocket', username, data]),
}));

import { lobbyAccountSave, lobbyAccountUpdate } from './account';

const testAccount = { username: 'acct' } as IAccount;

const sendCall = [
  'wsSendToSocket',
  'acct',
  { action: GameAction.SetAccount, account: { prepared: 'acct' } },
];

describe('lobby account', () => {
  beforeEach(() => {
    state.calls = [];
    state.saveResult = Promise.resolve();
  });

  it('sends the prepared account to its socket', () => {
    lobbyAccountUpdate(testAccount);
    expect(state.calls).toEqual([sendCall]);
  });

  it('sends the account only after the save finishes', async () => {
    let resolve!: () => void;
    state.saveResult = new Promise((r) => (resolve = r));
    const done = lobbyAccountSave(testAccount);
    await Promise.resolve();
    expect(state.calls).toEqual([['dbAccountSave', 'acct']]);
    resolve();
    await done;
    expect(state.calls).toEqual([['dbAccountSave', 'acct'], sendCall]);
  });
});
