import { dbWorldMotdSet } from '@lotr/db';
import { GameAction } from '@lotr/interfaces';

import type { ILobbyCommand } from '../../../interfaces';

import { wsBroadcast } from '@lotr/core';
import type { IServerGame } from '@lotr/interfaces';
import { messageGetSystemObject } from '@lotr/messages';

export class MOTDCommand implements ILobbyCommand {
  name = '/motd';
  syntax = '/motd <newmotd> (blank to reset)';

  async do(message: string, game: IServerGame) {
    const [cmd, ...rest] = message.split(' ');

    const motd = rest.join(' ') || 'Welcome to Land of the Rair!';
    dbWorldMotdSet(motd);

    wsBroadcast(messageGetSystemObject(motd));

    wsBroadcast({
      action: GameAction.ChatSetMOTD,
      motd,
    });

    return true;
  }
}
