import { union } from 'lodash';
import { dbCollectionGet, dbFindSingle, dbSave } from './database';
import { Account } from './models/orm/Account';
import type { AccountPremium } from './models/orm/AccountPremium';

export async function dbAccountExists(
  username: string,
): Promise<Account | null> {
  return dbCollectionGet(Account).findOne(
    { username },
    { projection: { username: 1 } },
  );
}

export async function dbAccountExistsByEmail(
  email: string,
): Promise<Account | null> {
  return dbCollectionGet(Account).findOne(
    { email },
    { projection: { email: 1 } },
  );
}

export async function dbAccountDiscordTagExists(
  discordTag: string,
): Promise<Account | null> {
  return dbCollectionGet(Account).findOne(
    { discordTag },
    { projection: { username: 1 } },
  );
}

// get an unpopulated account for login purposes
// possibly this should take in a password and query the db instead of doing the checks later
export async function dbAccountGetForLogin(
  username: string,
): Promise<Account | null> {
  return dbCollectionGet(Account).findOne(
    { username },
    {
      projection: {
        username: 1,
        password: 1,
        temporaryPassword: 1,
        isBanned: 1,
      },
    },
  );
}

export async function dbAccountUsernameGetByEmail(
  email: string,
): Promise<string> {
  const account = await dbFindSingle<Account>(Account, { email });
  if (!account) return '';

  return account.username;
}

// register an IP with an account
export async function dbAccountIPRegister(
  account: Account,
  ip: string,
): Promise<any> {
  // a later save writes the account's own list
  account.ips = union(account.ips, [ip]);

  return dbCollectionGet(Account).updateOne(
    { username: account.username },
    { $addToSet: { ips: ip } },
  );
}

export async function dbAccountSave(account: Account): Promise<void> {
  const promises = [dbSave(account)];

  if (account.premium) {
    promises.push(dbSave(account.premium as AccountPremium));
  }

  await Promise.all(promises);
}

export async function dbAccountEmailChange(
  account: Account,
  newEmail: string,
): Promise<void> {
  const { email, emailVerified } = account;
  account.email = newEmail;
  account.emailVerified = false;

  try {
    await dbAccountSave(account);
  } catch (e) {
    // a failed save would otherwise leave every later save of this account failing too
    account.email = email;
    account.emailVerified = emailVerified;
    throw e;
  }
}

export async function dbAccountEmailVerify(account: Account): Promise<void> {
  account.emailVerified = true;
  await dbAccountSave(account);
}

export async function dbAccountAlwaysOnlineSet(
  account: Account,
  alwaysOnline: boolean,
): Promise<void> {
  account.alwaysOnline = alwaysOnline;
  await dbAccountSave(account);
}

export async function dbAccountEventWatcherSet(
  account: Account,
  eventWatcher: boolean,
): Promise<void> {
  account.eventWatcher = eventWatcher;
  await dbAccountSave(account);
}

export async function dbAccountTesterToggle(account: Account): Promise<void> {
  account.isTester = !account.isTester;
  await dbAccountSave(account);
}

export async function dbAccountGMToggle(account: Account): Promise<void> {
  account.isGameMaster = !account.isGameMaster;
  await dbAccountSave(account);
}

export async function dbAccountMuteToggle(account: Account): Promise<void> {
  account.isMuted = !account.isMuted;
  await dbAccountSave(account);
}

export async function dbAccountBan(account: Account): Promise<void> {
  account.isBanned = true;
  await dbAccountSave(account);
}

export async function dbAccountDiscordTagChange(
  account: Account,
  discordTag: string,
): Promise<void> {
  if (discordTag) {
    const doesTagExist = await dbAccountDiscordTagExists(discordTag);
    if (doesTagExist) throw new Error('Discord tag already taken.');
  }

  account.discordTag = discordTag;
  await dbAccountSave(account);
}

export async function dbAccountTemporaryPasswordSet(
  email: string,
  password: string,
): Promise<any> {
  return dbCollectionGet(Account).updateOne(
    { email },
    { $set: { temporaryPassword: password } },
  );
}
