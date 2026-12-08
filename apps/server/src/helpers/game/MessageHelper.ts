import { Injectable } from 'injection-js';
import { set } from 'lodash';

import { wsBroadcast } from '@lotr/core';
import type { ICharacter, IMessageHelper, MessageInfo } from '@lotr/interfaces';
import { GameAction, GameServerResponse } from '@lotr/interfaces';
import { lobbyGetAccount } from '@lotr/lobby';
import { distanceFrom } from '@lotr/shared';
import type { Player } from '../../models';
import {
  messageSendBannerToPlayer,
  messageSendLogToPlayer,
} from '@lotr/messages';
import { BaseService } from '../../models/BaseService';
import { worldPlayersInMap } from '@lotr/core';

@Injectable()
export class MessageHelper extends BaseService implements IMessageHelper {
  public init() {}

  public getVFXTilesForTile(
    center: { x: number; y: number; map: string },
    radius: number,
  ) {
    const tiles: { x: number; y: number }[] = [];

    for (let x = center.x - radius; x <= center.x + radius; x++) {
      for (let y = center.y - radius; y <= center.y + radius; y++) {
        const numStepsTo = this.game.movementHelper.numStepsTo(center, {
          x,
          y,
        });
        const distanceTo = distanceFrom(center, { x, y });

        if (numStepsTo === distanceTo) tiles.push({ x, y });
      }
    }

    return tiles;
  }

  public broadcastSystemMessage(message: string): void {
    this.sendMessage('★System', message, true);
    this.game.discordHelper.broadcastSystemMessage(message);
  }

  public sendMessageToMap(map: string, msgInfo: MessageInfo): void {
    worldPlayersInMap(map).forEach((char) => {
      messageSendLogToPlayer(char, msgInfo);
    });
  }

  public sendBannerMessageToMap(map: string, msgInfo: MessageInfo): void {
    worldPlayersInMap(map).forEach((char) => {
      messageSendBannerToPlayer(char, msgInfo);
    });
  }

  public sendMessageBannerAndChatToMap(map: string, msgInfo: MessageInfo) {
    this.sendBannerMessageToMap(map, msgInfo);
    this.sendMessageToMap(map, msgInfo);
  }

  public broadcastChatMessage(player: ICharacter, message: string): void {
    const account = lobbyGetAccount((player as Player).username);
    if (!account) return;

    const username = (player as Player).username;

    this.sendMessage(username, message);
  }

  public sendMessage(
    from: string,
    message: string,
    fromDiscord = false,
    verified = false,
  ): void {
    message = message.trim();
    if (!message) return;

    const source =
      fromDiscord && from !== '★System' ? `${verified ? 'ᐎ' : ''}Discord` : '';

    wsBroadcast({
      action: GameAction.ChatAddMessage,
      timestamp: Date.now(),
      message,
      from,
      source,
    });

    wsBroadcast({
      type: GameServerResponse.Chat,
      timestamp: Date.now(),
      message,
      from,
      source,
    });

    if (!fromDiscord) {
      this.game.discordHelper.chatMessage(from, message);
    }
  }

  public getMergeObjectFromArgs(args: string): any {
    const matches = args.match(/(?:[^\s"']+|['"][^'"]*["'])+/g) || [];

    const mergeObj = matches.reduce((obj, prop) => {
      const propData = prop.split('=');
      const key = propData[0];
      let val: string | number | boolean = propData[1];

      if (!val) return obj;

      val = val.trim();

      if (!isNaN(+val)) {
        val = +val;
      } else if (val.startsWith('"')) {
        val = val.substring(1, val.length - 1);
      }

      if (val === 'false') val = false;
      if (val === 'true') val = true;

      set(obj, key.trim(), val);
      return obj;
    }, {});

    return mergeObj;
  }
}
