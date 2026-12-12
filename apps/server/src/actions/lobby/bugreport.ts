import { discordBugReportSend, discordBugReportsCanSend } from '@lotr/discord';
import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import { cleanMessage } from '@lotr/shared';
import { ServerAction } from '../../models/ServerAction';
import { worldPlayerGet } from '@lotr/core';

export class BugReportAction extends ServerAction {
  override type = GameServerEvent.BugReport;
  override requiredKeys = ['report', 'userAgent'];

  override async act(game: IServerGame, { broadcast, emit }, data) {
    if (!game.lobbyManager.hasJoinedGame(data.username)) return { message: '' };

    const player = worldPlayerGet(data.account.username);

    if (!player) {
      return { message: '' };
    }

    if (!discordBugReportsCanSend()) {
      return { message: 'Server not configured to handle bug reports.' };
    }

    data.report = cleanMessage(data.report);
    data.userAgent = cleanMessage(data.userAgent);

    discordBugReportSend(player, data);

    return {
      message: `Your bug was sent to #bugs on Discord. Follow ups will be there!`,
    };
  }
}
