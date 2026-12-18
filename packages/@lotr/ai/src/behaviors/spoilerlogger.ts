import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IDialogChatAction,
  INPC,
  IPlayer,
  IServerGame,
  ISpoilerLogger,
} from '@lotr/interfaces';
import { rngDungeonSpoilerLogGet } from '@lotr/content';
import { GameServerResponse } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';

import { transmissionSendResponseToAccount } from '@lotr/transmission';

export class SpoilerLoggerBehavior implements IAIBehavior {
  init(game: IServerGame, npc: INPC, parser: Parser, behavior: ISpoilerLogger) {
    const { spoilerLog } = behavior;

    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        if (!spoilerLog) {
          return 'Hello, I seem to not have scouted anything today. Check back later!';
        }

        const messages = [
          `Hello, ${env?.player.name}! I've done some scouting of ${spoilerLog}, and here are my findings:<br><br>`,
        ];

        const log = rngDungeonSpoilerLogGet(spoilerLog);
        const visibleLogs = (player as IPlayer).isGM
          ? log
          : log.filter((x) => !x.isGM);

        messages.push(...visibleLogs.map((x) => `• ${x.message}`));

        const formattedChat: IDialogChatAction = {
          message: messages.join('<br>'),
          displayTitle: npc.name,
          displayNPCName: npc.name,
          displayNPCSprite: npc.sprite,
          displayNPCUUID: npc.uuid,
          options: [{ text: 'Thanks', action: 'noop' }],
        };

        transmissionSendResponseToAccount(
          player.username,
          GameServerResponse.DialogChat,
          formattedChat,
        );

        return messages;
      });
  }

  tick() {}
}
