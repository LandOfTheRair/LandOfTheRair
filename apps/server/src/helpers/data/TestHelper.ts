import type { IAccount, ICharacter } from '@lotr/interfaces';
import { Allegiance, BaseClass } from '@lotr/interfaces';
import { consoleError, consoleLog } from '@lotr/logger';
import { Injectable } from 'injection-js';
import { BaseService } from '../../models/BaseService';
import type { Account } from '@lotr/db';
import { dbAccountGMToggle } from '@lotr/db';

@Injectable()
export class TestHelper extends BaseService {
  private overrideUserData: Partial<ICharacter> = {};

  public get autoApplyUserData(): Partial<ICharacter> {
    return this.overrideUserData;
  }

  async init() {
    if (!process.env.TEST_MODE) return;

    consoleLog('Game:TestMode', 'Running in test mode. No data will be saved.');

    this.createTestAccount();
    this.extractTestProps();
  }

  private async createTestAccount() {
    const username = process.env.TEST_USER_NAME || '';
    const password = process.env.TEST_USER_PASSWORD || '';

    if (!username || !password) {
      consoleLog(
        'Game:TestMode',
        'Username or password not specified; skipping test user creation.',
      );
      return;
    }

    const prevAccount = await this.game.accountDB.getAccount(username);
    if (prevAccount) {
      consoleLog(
        'Game:TestMode',
        `Username ${username} already exists; skipping test user creation.`,
      );
      return;
    }

    const account = await this.game.accountDB.createAccount({
      username,
      password,
      email: 'lotrtestuser@rair.land',
    } as IAccount);

    if (!account) {
      consoleError('Game:TestMode', new Error('Unable to create test user.'));
      return;
    }

    await dbAccountGMToggle(account as Account);

    consoleLog(
      'Game:TestMode',
      `Created account ${username} with password ${password}.`,
    );

    await this.game.characterDB.createCharacter(account, {
      slot: 0,
      name: 'Testmage',
      gender: 'female',
      allegiance: Allegiance.GM,
      baseclass: BaseClass.Mage,
      weapons: 'Staves',
    });

    await this.game.characterDB.createCharacter(account, {
      slot: 1,
      name: 'Testthief',
      gender: 'female',
      allegiance: Allegiance.GM,
      baseclass: BaseClass.Thief,
      weapons: 'Daggers',
    });

    await this.game.characterDB.createCharacter(account, {
      slot: 2,
      name: 'Testhealer',
      gender: 'female',
      allegiance: Allegiance.GM,
      baseclass: BaseClass.Healer,
      weapons: 'Maces',
    });

    await this.game.characterDB.createCharacter(account, {
      slot: 3,
      name: 'Testwarrior',
      gender: 'female',
      allegiance: Allegiance.GM,
      baseclass: BaseClass.Warrior,
      weapons: 'Swords',
    });

    consoleLog(
      'Game:TestMode',
      'Created 4 characters: Testmage, Testthief, Testhealer, Testwarrior.',
    );
  }

  private extractTestProps() {
    try {
      const props = process.env.TEST_USER_PROPS || '{}';
      this.overrideUserData = JSON.parse(props)?.settings;

      consoleLog(
        'Game:TestMode',
        'Overriding all characters with props: ' +
          JSON.stringify(this.overrideUserData),
      );
    } catch {
      consoleError(
        'Game:TestMode',
        new Error('Unable to parse TEST_USER_PROPS.'),
      );
    }
  }
}
