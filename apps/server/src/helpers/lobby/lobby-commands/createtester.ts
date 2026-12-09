import { lobbyGetAccount } from '@lotr/lobby';
import type { ILobbyCommand } from '../../../interfaces';
import type { Account } from '@lotr/db';
import { dbAccountTesterToggle } from '@lotr/db';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { IServerGame } from '@lotr/interfaces';
import { messageGetSystemObject } from '@lotr/messages';

export class CreateTesterCommand implements ILobbyCommand {
  name = '/createtester';
  syntax = '/createtester <accountname> (account must be online)';

  async do(message: string, game: IServerGame, emit: (args) => void) {
    const [cmd, rest] = message.split(' ');

    if (!rest) return false;

    const account = lobbyGetAccount(rest);
    if (!account) return false;

    dbAccountTesterToggle(account as Account);

    emit(
      messageGetSystemObject(
        `${account.username} is ${account.isTester ? 'now' : 'no longer'} a tester.`,
      ),
    );

    return true;
  }
}
