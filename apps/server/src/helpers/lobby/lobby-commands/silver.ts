import { lobbyGetAccount } from '@lotr/lobby';
import type { ILobbyCommand } from '../../../interfaces';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { IServerGame } from '@lotr/interfaces';
import { messageGetSystemObject } from '@lotr/messages';
import { premiumSilverModify } from '@lotr/premium';

export class GiveSilverCommand implements ILobbyCommand {
  name = '/silver';
  syntax = '/silver <silver> <accountname> (account must be online)';

  async do(message: string, game: IServerGame, emit: (args) => void) {
    const [cmd, silver, rest] = message.split(' ');

    if (!rest) return false;

    const account = lobbyGetAccount(rest);
    if (!account) return false;

    premiumSilverModify(account, +silver);

    emit(
      messageGetSystemObject(`${account.username} was given ${silver} silver.`),
    );

    return true;
  }
}
