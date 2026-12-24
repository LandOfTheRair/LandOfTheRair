import type { Account } from '@lotr/db';
import {
  dbWorldMotdGet,
  dbPrepareForTransmission,
  dbAccountGetForLogin,
  dbAccountIPRegister,
} from '@lotr/db';
import type { IServerGame } from '@lotr/interfaces';
import {
  GameAction,
  GameServerEvent,
  GameServerResponse,
} from '@lotr/interfaces';
import * as meta from '../../../content/_output/meta.json';

import { coreCharSelect, currentHoliday } from '@lotr/content';
import { dynamicEventsForPlayerGet } from '@lotr/core';
import { lobbyAccountWorkSettled } from '@lotr/lobby';
import { premiumExpirationCheck } from '@lotr/premium';
import { isString } from 'lodash';
import { consoleError, consoleLog } from '@lotr/logger';
import {
  loginAttemptsClear,
  loginAttemptTry,
} from '../../helpers/account/loginattempts';
import { ServerAction } from '../../models/ServerAction';
import { LogoutAction } from './logout';

export class LoginAction extends ServerAction {
  override type = GameServerEvent.Login;
  override requiredKeys = ['username', 'password'];
  override requiresLoggedIn = false;

  override async act(
    game: IServerGame,
    { broadcast, emit, register, unregister },
    data,
  ) {
    // objects here would be read as query operators
    if (!isString(data.username) || !data.username) {
      return { wasSuccess: false, message: 'No username specified.' };
    }
    if (!isString(data.password) || !data.password) {
      return { wasSuccess: false, message: 'No password specified.' };
    }

    let account;
    try {
      account = await dbAccountGetForLogin(data.username);
    } catch (e) {
      consoleError('LoginAction#getAccount', e as Error);
      return {
        message:
          'Could not get account; try again or contact a GM if this persists.',
      };
    }

    if (!account) {
      return { wasSuccess: false, message: 'Username not registered.' };
    }

    if (!loginAttemptTry(data.socketIp, data.username)) {
      return {
        wasSuccess: false,
        message: 'Too many login attempts. Try again in a minute.',
      };
    }

    if (!(await game.accountDB.checkPassword(data, account))) {
      return { wasSuccess: false, message: 'Incorrect password.' };
    }

    loginAttemptsClear(data.socketIp, data.username);

    if (account.isBanned) {
      return { wasSuccess: false, message: 'You are banned.' };
    }

    // the other session is logged out only after the password check, so a failed login can't kick anyone
    if (data.replacesSession) {
      await new LogoutAction().act(
        game,
        { broadcast, unregister },
        { username: data.username },
      );
    }

    try {
      // a leave or a create still writing would be missed by the load below
      await lobbyAccountWorkSettled(data.username);

      const realAccount = await game.accountDB.getAccount(data.username);
      if (!realAccount) {
        return { message: 'Could not get real account from login.' };
      }

      dbAccountIPRegister(realAccount as Account, data.socketIp);

      if (game.lobbyManager.hasJoinedGame(data.username)) {
        game.lobbyManager.leaveGame(data.username);
      }

      const simpleAccount = game.accountDB.simpleAccount(realAccount);

      broadcast({
        action: GameAction.ChatAddUser,
        user: simpleAccount,
      });

      register(data.username);

      premiumExpirationCheck(realAccount);

      game.lobbyManager.joinLobby(realAccount);

      consoleLog(
        'Auth:Login',
        `${data.username} logged in (${data.socketIp}).`,
      );

      const sortedPlayers = realAccount.players.reduce((prev, cur) => {
        prev[cur.charSlot] = cur;
        return prev;
      }, [] as any[]);

      emit({
        type: GameServerResponse.Login,
        account: {
          ...dbPrepareForTransmission(realAccount),
          players: sortedPlayers,
        },
        motd: dbWorldMotdGet(),
        onlineUsers: game.lobbyManager.simpleOnlineAccounts,
        currentHoliday: currentHoliday(),
      });

      emit({
        action: GameAction.SetCharacterCreateInformation,
        charCreateInfo: coreCharSelect(),
      });

      emit({
        action: GameAction.SettingsSetAssetHash,
        assetHash: meta.hash,
      });

      emit({
        action: GameAction.SettingsSetServerTimestamp,
        serverTimestamp: Date.now(),
      });

      emit({
        action: GameAction.EventSetList,
        events: dynamicEventsForPlayerGet(),
      });

      // if they manage to log in with a temporary password, change their password to their temporary one so it can be reset
      if (
        account.temporaryPassword &&
        data.password === account.temporaryPassword
      ) {
        game.accountDB.changePassword(realAccount, account.temporaryPassword);
      }
    } catch (e) {
      consoleError('LoginAction', e as Error);
      throw new Error('Could not login username?');
    }

    return {};
  }
}
