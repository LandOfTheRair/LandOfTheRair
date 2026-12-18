import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IDialogChatAction,
  INPC,
  IResetterBehavior,
  IServerGame,
} from '@lotr/interfaces';
import { GameServerResponse, ItemSlot } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';

import { itemIsOwnedBy } from '@lotr/content';
import { transmissionSendResponseToAccount } from '@lotr/transmission';
import { characterRecalculateEverything } from '@lotr/equipment';

export class ResetterBehavior implements IAIBehavior {
  init(
    game: IServerGame,
    npc: INPC,
    parser: Parser,
    behavior: IResetterBehavior,
  ) {
    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async ({ env }) => {
        const player = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 0) return 'Closer move.';

        const message = `Greetings, ${player.name}! Can RESET items! Back to brand new.
        Irreversible. All upgrades gone.`;

        const formattedChat: IDialogChatAction = {
          message,
          displayTitle: npc.name,
          displayNPCName: npc.name,
          displayNPCSprite: npc.sprite,
          displayNPCUUID: npc.uuid,
          options: [
            { text: 'Reset my item', action: 'reset' },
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

    parser
      .addCommand('reset')
      .setSyntax(['reset'])
      .setLogic(async ({ env }) => {
        const player = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 0) return 'Closer move.';

        const message = 'Are you sure? YES?';

        const formattedChat: IDialogChatAction = {
          message,
          displayTitle: npc.name,
          displayNPCName: npc.name,
          displayNPCSprite: npc.sprite,
          displayNPCUUID: npc.uuid,
          options: [
            { text: 'Yes, reset my item', action: 'yes' },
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

    parser
      .addCommand('yes')
      .setSyntax(['yes'])
      .setLogic(async ({ env }) => {
        const player = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 0) return 'Closer move.';

        const item = player.items.equipment[ItemSlot.RightHand];
        if (!item) return 'Not holding anything!';
        if (!itemIsOwnedBy(player, item)) return 'Not yours!';

        item.mods.upgrades = [];

        characterRecalculateEverything(player);

        return 'Done!';
      });
  }

  tick() {}
}
