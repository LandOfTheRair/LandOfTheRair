import { SubscriptionTier } from '@lotr/interfaces';

import type { ILobbyCommand } from '../../../interfaces';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { IServerGame } from '@lotr/interfaces';
import { lobbyGetAccount } from '@lotr/lobby';
import { messageGetSystemObject } from '@lotr/messages';
import { premiumTrialStart } from '@lotr/premium';

export class SubscribeCommand implements ILobbyCommand {
  name = '/subscribe';
  syntax = '/subscribe <days> <accountname> (account must be online)';

  async do(message: string, game: IServerGame, emit: (args) => void) {
    const [cmd, days, rest] = message.split(' ');

    if (!rest) return false;

    const account = lobbyGetAccount(rest);
    if (!account) return false;

    premiumTrialStart(account, +days, SubscriptionTier.Trial);

    emit(
      messageGetSystemObject(
        `${account.username} was given a ${days}-day subscription.`,
      ),
    );

    return true;
  }
}
