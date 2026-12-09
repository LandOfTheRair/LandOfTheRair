import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IBufferBehavior,
  IDialogChatAction,
  INPC,
  IServerGame,
} from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';

import { settingGameGet } from '@lotr/content';
import { transmissionSendResponseToAccount } from '@lotr/transmission';
import { effectAdd } from '@lotr/effects-engine';

export class BufferBehavior implements IAIBehavior {
  init(
    game: IServerGame,
    npc: INPC,
    parser: Parser,
    behavior: IBufferBehavior,
  ) {
    const buffs = settingGameGet('npcscript', 'buffer.buffs') ?? [
      'Invisibility',
      'DarkVision',
    ];
    const duration = settingGameGet('npcscript', 'buffer.duration') ?? 900;

    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async ({ env }) => {
        const player = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 0) return 'Please come closer.';

        const allBuffs = buffs
          .map((buff: string) => buff.toUpperCase())
          .join(', ');

        const message = `Greetings, ${player.name}! It is I who can grant unto thee some temporary relief.
        Just tell me one of these spells, and I'll fix you right up: ${allBuffs}.`;

        const formattedChat: IDialogChatAction = {
          message,
          displayTitle: npc.name,
          displayNPCName: npc.name,
          displayNPCSprite: npc.sprite,
          displayNPCUUID: npc.uuid,
          options: [
            ...buffs.map((buff: string) => ({
              text: buff,
              action: buff.toLowerCase(),
            })),
            { text: 'Leave', action: 'noop' },
          ],
        };

        transmissionSendResponseToAccount(
          player.username,
          GameServerResponse.DialogChat,
          formattedChat,
        );

        return message;
      });

    buffs.forEach((buff: string) => {
      parser
        .addCommand(buff.toLowerCase())
        .setSyntax([buff.toLowerCase()])
        .setLogic(async ({ env }) => {
          const player = env?.player;
          if (!player) return 'You do not exist.';

          if (distanceFrom(player, npc) > 0) return 'Please come closer.';

          effectAdd(player, npc, buff, {
            effect: { duration },
          });

          return 'There you go!';
        });
    });
  }

  tick() {}
}
