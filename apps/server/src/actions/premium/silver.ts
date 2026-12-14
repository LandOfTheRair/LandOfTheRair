import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import { premiumSilverItemBuy } from '@lotr/core';
import { consoleLog } from '@lotr/logger';
import { premiumSilverItemCanBuy } from '@lotr/premium';
import { ServerAction } from '../../models';

export class BuyPremiumWithSilverAction extends ServerAction {
  override type = GameServerEvent.PremiumSilverBuy;
  override requiredKeys = ['item'];

  // eslint-disable-next-line no-empty-pattern
  override async act(game: IServerGame, {}, data) {
    if (game.lobbyManager.hasJoinedGame(data.username)) {
      return {
        wasSuccess: false,
        message: 'You cannot buy silver perks while in game.',
      };
    }

    if (!premiumSilverItemCanBuy(data.account, data.item)) {
      return { wasSuccess: false, message: 'You cannot buy that perk.' };
    }

    consoleLog(
      'Premium:BuyWithSilver',
      `${data.username} buying ${data.item}.`,
    );

    premiumSilverItemBuy(data.account, data.item);

    return {};
  }
}
