import {
  discordRolesRemove,
  discordRolesUpdate,
  discordTagIsInGuild,
} from '@lotr/discord';
import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';
import { consoleError, consoleLog } from '@lotr/logger';
import { ServerAction } from '../../models/ServerAction';
import { dbAccountDiscordTagChange } from '@lotr/db';

export class ChangeDiscordTagAction extends ServerAction {
  override type = GameServerEvent.ChangeDiscordTag;
  override requiredKeys = ['discordTag'];
  override requiresLoggedIn = true;

  override async act(game: IServerGame, callbacks, data) {
    try {
      try {
        await discordRolesRemove(data.account);

        const isUserInDiscord = await discordTagIsInGuild(data.discordTag);
        if (data.discordTag && !isUserInDiscord) {
          return {
            wasSuccess: false,
            message:
              'That Discord user ID is not in the Land of the Rair Discord. Join here: https://discord.rair.land',
          };
        }

        await dbAccountDiscordTagChange(data.account, data.discordTag);
        await discordRolesUpdate(data.account);
      } catch {
        return {
          wasSuccess: false,
          message: 'That Discord user ID is already in use or is invalid.',
        };
      }

      consoleLog(
        'Auth:ChangeDiscordTag',
        `${data.username} changed Discord user ID to ${data.discordTag}.`,
      );
    } catch (e) {
      consoleError('ChangeDiscordTag', e as Error);
      return {
        message:
          'Could not change Discord user ID? Try again, or contact a GM if this persists.',
      };
    }

    return {
      wasSuccess: true,
      message: 'Successfully changed your Discord user ID.',
    };
  }
}
