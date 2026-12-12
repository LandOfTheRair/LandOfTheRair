import { discordRolesUpdate } from '@lotr/discord';
import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import { consoleError, consoleLog } from '@lotr/logger';
import { ServerAction } from '../../models/ServerAction';
import { dbAccountEventWatcherSet } from '@lotr/db';

export class ChangeEventWatcherAction extends ServerAction {
  override type = GameServerEvent.ChangeEventWatcher;
  override requiredKeys = ['eventWatcher'];
  override requiresLoggedIn = true;

  override async act(game: IServerGame, callbacks, data) {
    try {
      await dbAccountEventWatcherSet(data.account, data.eventWatcher);
      await discordRolesUpdate(data.account);
      consoleLog(
        'Auth:ChangeEventWatcher',
        `${data.username} changed event watcher.`,
      );
    } catch (e) {
      consoleError('ChangeEventWatcher', e as Error);
      return {
        message:
          'Could not change event watcher status? Try again, or contact a GM if this persists.',
      };
    }

    return {
      wasSuccess: true,
      message: 'Successfully changed your event watcher status.',
    };
  }
}
