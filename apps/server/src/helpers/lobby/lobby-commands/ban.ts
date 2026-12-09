import { lobbyGetAccount } from '@lotr/lobby';
import type { ILobbyCommand } from '../../../interfaces';
import type { Account } from '@lotr/db';
import { dbAccountBan } from '@lotr/db';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { IServerGame } from '@lotr/interfaces';
import { messageGetSystemObject } from '@lotr/messages';

export class BanCommand implements ILobbyCommand {
  name = '/ban';
  syntax = '/ban <accountname> (account must be online)';

  async do(message: string, game: IServerGame, emit: (args) => void) {
    const [cmd, rest] = message.split(' ');

    if (!rest) return false;

    const account = lobbyGetAccount(rest);
    if (!account) return false;

    dbAccountBan(account as Account);

    emit(messageGetSystemObject(`${account.username} is banned.`));

    return true;
  }
}
