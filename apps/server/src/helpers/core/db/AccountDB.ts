import bcrypt from 'bcrypt';
import { Injectable } from 'injection-js';
import { cloneDeep, merge, pick } from 'lodash';
import {
  ObjectId,
  Account,
  AccountPremium,
  dbCollectionGet,
  dbFindSingle,
  dbAccountSave,
} from '@lotr/db';

import type { IAccount } from '@lotr/interfaces';
import { SubscriptionTier } from '@lotr/interfaces';
import { premiumMaxCharacters } from '@lotr/premium';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class AccountDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Account);
    coll.createIndex({ username: 1 }, { unique: true });
    coll.createIndex({ email: 1 }, { unique: true });
  }

  // get a fully populated account object post-signin validation
  public async getAccount(username: string): Promise<Account | null> {
    const account = await dbFindSingle<Account>(Account, {
      username,
    });
    if (!account) return null;

    const players = await this.game.characterDB.loadPlayers(account);
    account.players = players;

    if (!account.originalEmail) account.originalEmail = account.email;

    let [premium] = await Promise.all([
      dbFindSingle<AccountPremium>(AccountPremium, {
        _account: account._id,
      }),
    ]);

    if (!premium) {
      const newPrem = new AccountPremium();
      newPrem._id = new ObjectId();
      newPrem._account = account._id;
      newPrem.subscriptionTier = SubscriptionTier.None;
      newPrem.silver = 0;
      newPrem.silverPurchases = {};

      premium = newPrem;
    }

    account.premium = premium;

    // post-load setup
    const maxPlayers = premiumMaxCharacters(account, 4);
    if (account.players.length < maxPlayers) {
      account.players.length = maxPlayers;
    }

    return account;
  }

  // create a new account from the info given
  public async createAccount(accountInfo: IAccount): Promise<Account | null> {
    const account = new Account();
    account._id = new ObjectId();

    const checkUsernameAccount = await dbFindSingle<Account>(Account, {
      username: { $regex: `^${accountInfo.username}$`, $options: 'i' },
    });
    if (checkUsernameAccount) return null;

    const checkEmailAccount = await dbFindSingle<Account>(Account, {
      email: { $regex: `^${accountInfo.email}$`, $options: 'i' },
    });
    if (checkEmailAccount) return null;

    merge(account, {
      username: accountInfo.username,
      email: accountInfo.email,
      password: this.bcryptPassword(accountInfo.password as string),
    });

    await dbAccountSave(account);

    return this.getAccount(account.username);
  }

  public simpleAccount(account: Account): Partial<Account> {
    const accountObj = cloneDeep(account);
    return pick(accountObj, [
      'alwaysOnline',
      'eventWatcher',
      'isGameMaster',
      'premium.subscriptionTier',
      'isTester',
      'username',
    ]);
  }

  private bcryptPassword(password: string): string {
    return bcrypt.hashSync(password, 10);
  }

  public checkPassword(accountInfo: IAccount, account: Account): boolean {
    return (
      this.checkPasswordString(account, accountInfo.password as string) ||
      !!(
        account.temporaryPassword &&
        accountInfo.password === account.temporaryPassword
      )
    );
  }

  public checkPasswordString(account: Account, passwordCheck: string): boolean {
    return bcrypt.compareSync(passwordCheck, account.password);
  }

  public async changePassword(
    account: Account,
    newPassword: string,
  ): Promise<void> {
    account.password = this.bcryptPassword(newPassword);
    await dbAccountSave(account);
  }
}
