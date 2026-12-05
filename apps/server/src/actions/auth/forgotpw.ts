import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import { ServerAction } from '../../models/ServerAction';

export class ForgotPasswordAction extends ServerAction {
  override type = GameServerEvent.ForgotPassword;
  override requiredKeys = ['email'];
  override requiresLoggedIn = false;

  override async act(game: IServerGame, callbacks, data) {
    try {
      await game.emailHelper.requestTemporaryPassword(data.email);
    } catch (e: any) {
      return { wasSuccess: false, message: e.message };
    }

    return {
      wasSuccess: true,
      message:
        'If that account exists, a temporary password has been sent to its email.',
    };
  }
}
