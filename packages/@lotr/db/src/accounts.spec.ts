import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dbAccountAlwaysOnlineSet,
  dbAccountBan,
  dbAccountDiscordTagChange,
  dbAccountDiscordTagExists,
  dbAccountEmailChange,
  dbAccountEmailVerify,
  dbAccountEventWatcherSet,
  dbAccountExists,
  dbAccountExistsByEmail,
  dbAccountGetForLogin,
  dbAccountGMToggle,
  dbAccountIPRegister,
  dbAccountMuteToggle,
  dbAccountSave,
  dbAccountTemporaryPasswordSet,
  dbAccountTesterToggle,
  dbAccountUsernameGetByEmail,
} from './accounts';
import { Account } from './models/orm/Account';

const store = vi.hoisted(() => ({
  findOne: vi.fn(),
  updateOne: vi.fn(),
  findSingle: vi.fn(),
  save: vi.fn(),
  collections: [] as unknown[],
}));

vi.mock('./database', () => ({
  dbCollectionGet: (entity: unknown) => {
    store.collections.push(entity);
    return { findOne: store.findOne, updateOne: store.updateOne };
  },
  dbFindSingle: store.findSingle,
  dbSave: store.save,
}));

const makeTestAccount = (): Account => {
  const account = new Account();
  account.email = 'old@a.b';
  account.emailVerified = true;
  return account;
};

describe('account db', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.save.mockResolvedValue(undefined);
    store.collections = [];
  });

  it('checks existence with narrow projections on the account collection', async () => {
    await dbAccountExists('bob');
    await dbAccountExistsByEmail('b@b.b');
    await dbAccountDiscordTagExists('bob#1');
    await dbAccountGetForLogin('bob');

    expect(store.collections).toEqual([Account, Account, Account, Account]);
    expect(store.findOne.mock.calls).toEqual([
      [{ username: 'bob' }, { projection: { username: 1 } }],
      [{ email: 'b@b.b' }, { projection: { email: 1 } }],
      [{ discordTag: 'bob#1' }, { projection: { username: 1 } }],
      [
        { username: 'bob' },
        {
          projection: {
            username: 1,
            password: 1,
            temporaryPassword: 1,
            isBanned: 1,
          },
        },
      ],
    ]);
  });

  it('finds a username by email, or empty when missing', async () => {
    store.findSingle.mockResolvedValueOnce({ username: 'bob' });
    expect(await dbAccountUsernameGetByEmail('b@b.b')).toBe('bob');
    expect(store.findSingle).toHaveBeenCalledWith(Account, { email: 'b@b.b' });

    store.findSingle.mockResolvedValueOnce(null);
    expect(await dbAccountUsernameGetByEmail('x@b.b')).toBe('');
  });

  it('adds IPs and sets temporary passwords with updates', async () => {
    const account = makeTestAccount();
    account.username = 'bob';
    account.ips = ['9.9.9.9'];
    await dbAccountIPRegister(account, '1.2.3.4');
    await dbAccountIPRegister(account, '1.2.3.4');
    store.updateOne.mock.calls.pop();
    expect(account.ips).toEqual(['9.9.9.9', '1.2.3.4']);

    await dbAccountTemporaryPasswordSet('b@b.b', 'temp');

    expect(store.updateOne.mock.calls).toEqual([
      [{ username: 'bob' }, { $addToSet: { ips: '1.2.3.4' } }],
      [{ email: 'b@b.b' }, { $set: { temporaryPassword: 'temp' } }],
    ]);
  });

  it('saves the premium record only when present', async () => {
    const account = makeTestAccount();
    await dbAccountSave(account);
    expect(store.save.mock.calls).toEqual([[account]]);

    store.save.mockClear();
    account.premium = { silver: 1 } as Account['premium'];
    await dbAccountSave(account);
    expect(store.save.mock.calls).toEqual([[account], [account.premium]]);
  });

  it('changes the email and unverifies it', async () => {
    const account = makeTestAccount();

    await dbAccountEmailChange(account, 'new@a.b');

    expect(account.email).toBe('new@a.b');
    expect(account.emailVerified).toBe(false);
    expect(store.save).toHaveBeenCalledWith(account);
  });

  it('restores the email when the save fails', async () => {
    const account = makeTestAccount();
    store.save.mockRejectedValueOnce(new Error('dupe'));

    await expect(dbAccountEmailChange(account, 'new@a.b')).rejects.toThrow(
      'dupe',
    );
    expect(account.email).toBe('old@a.b');
    expect(account.emailVerified).toBe(true);
  });

  it('sets flags and saves', async () => {
    const account = makeTestAccount();
    account.emailVerified = false;

    await dbAccountEmailVerify(account);
    await dbAccountAlwaysOnlineSet(account, true);
    await dbAccountEventWatcherSet(account, true);
    await dbAccountBan(account);

    expect(account).toMatchObject({
      emailVerified: true,
      alwaysOnline: true,
      eventWatcher: true,
      isBanned: true,
    });
    expect(store.save).toHaveBeenCalledTimes(4);
  });

  it('toggles tester, GM and mute both ways', async () => {
    const account = makeTestAccount();

    await dbAccountTesterToggle(account);
    await dbAccountGMToggle(account);
    await dbAccountMuteToggle(account);
    expect(account).toMatchObject({
      isTester: true,
      isGameMaster: true,
      isMuted: true,
    });

    await dbAccountTesterToggle(account);
    await dbAccountGMToggle(account);
    await dbAccountMuteToggle(account);
    expect(account).toMatchObject({
      isTester: false,
      isGameMaster: false,
      isMuted: false,
    });
    expect(store.save).toHaveBeenCalledTimes(6);
  });

  it('refuses a discord tag that is taken', async () => {
    const account = makeTestAccount();
    store.findOne.mockResolvedValueOnce({ username: 'other' });

    await expect(dbAccountDiscordTagChange(account, 'tag#1')).rejects.toThrow(
      'Discord tag already taken.',
    );
    expect(account.discordTag).toBeUndefined();
    expect(store.save).not.toHaveBeenCalled();
  });

  it('sets a free discord tag, and clears it without a lookup', async () => {
    const account = makeTestAccount();
    store.findOne.mockResolvedValueOnce(null);

    await dbAccountDiscordTagChange(account, 'tag#1');
    expect(account.discordTag).toBe('tag#1');

    await dbAccountDiscordTagChange(account, '');
    expect(account.discordTag).toBe('');
    expect(store.findOne).toHaveBeenCalledTimes(1);
    expect(store.save).toHaveBeenCalledTimes(2);
  });
});
