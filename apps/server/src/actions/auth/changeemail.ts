import { isString } from 'lodash';

import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';
import { ServerAction } from '../../models/ServerAction';
import { dbAccountExistsByEmail, dbAccountEmailChange } from '@lotr/db';
import { lobbyAccountUpdate } from '@lotr/lobby';

export class ChangeEmailAction extends ServerAction {
  override type = GameServerEvent.ChangeEmail;
  override requiredKeys = ['newEmail'];
  override requiresLoggedIn = true;

  override async act(game: IServerGame, callbacks, data) {
    if (!isString(data.newEmail) || !data.newEmail) {
      return { message: 'Must specify email.' };
    }
    if (!data.newEmail.includes('.') || !data.newEmail.includes('@')) {
      return { message: 'Email must match basic format.' };
    }

    const doesExistEmail = await dbAccountExistsByEmail(data.newEmail);
    if (doesExistEmail) return { message: 'Email already registered.' };

    try {
      await dbAccountEmailChange(data.account, data.newEmail);
    } catch {
      return {
        wasSuccess: false,
        message: 'Email already registered to a different account.',
      };
    }

    lobbyAccountUpdate(data.account);

    return {
      wasSuccess: true,
      message: `Your account email is now ${data.newEmail}!`,
    };
  }
}
