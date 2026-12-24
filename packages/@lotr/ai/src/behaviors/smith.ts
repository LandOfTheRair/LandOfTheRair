import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IDialogChatAction,
  INPC,
  IPlayer,
  IServerGame,
  ISmithBehavior,
} from '@lotr/interfaces';
import { GameServerResponse, ItemSlot, LearnedSpell } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';

import { forceSpellLearnStatus, hasLearned } from '@lotr/characters';
import { settingGameGet } from '@lotr/content';
import { hasCurrency, loseCurrency } from '@lotr/currency';
import { premiumSmithMaxRepair } from '@lotr/premium';
import { transmissionSendResponseToAccount } from '@lotr/transmission';

export function smithRepairCost(
  baseCost: number,
  costPerThousand: number,
  missingCondition: number,
): number {
  return baseCost + Math.floor(costPerThousand * (missingCondition / 1000));
}

export class SmithBehavior implements IAIBehavior {
  init(game: IServerGame, npc: INPC, parser: Parser, behavior: ISmithBehavior) {
    let { costPerThousand, repairsUpToCondition } = behavior;
    costPerThousand ??= 10;
    repairsUpToCondition ??= 20000;

    const baseCost = settingGameGet('npcscript', 'smith.baseCost') ?? 100;

    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        const text = `Hello, ${player.name}! I am a Smith.
        I can repair your weapons and armor - just hold them in your right hand and say REPAIR!
        Or, you can tell me REPAIRALL and I'll repair everything you're wearing and holding.
        `;

        const options = [
          { text: 'Repair Right Hand', action: 'repair' },
          { text: 'Repair All', action: 'repairall' },
          { text: 'Leave', action: 'noop' },
        ];

        if (!hasLearned(player, 'Metalworking')) {
          options.unshift({
            text: 'Teach me about Metalworking',
            action: 'teach',
          });
        }

        const formattedChat: IDialogChatAction = {
          message: text,
          displayTitle: npc.name,
          displayNPCName: npc.name,
          displayNPCSprite: npc.sprite,
          displayNPCUUID: npc.uuid,
          options,
        };

        transmissionSendResponseToAccount(
          player.username,
          GameServerResponse.DialogChat,
          formattedChat,
        );

        return text;
      });

    parser
      .addCommand('repair')
      .setSyntax(['repair'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        const rightHand = player.items.equipment[ItemSlot.RightHand];
        if (!rightHand) return 'You need to hold something in your right hand!';

        const maxCondition = premiumSmithMaxRepair(
          player,
          repairsUpToCondition,
        );
        const missingCondition =
          maxCondition - (rightHand.mods.condition ?? 20000);
        if (missingCondition <= 0) {
          return "That item is as good as it's gonna get 'round here!";
        }

        const cost = smithRepairCost(
          baseCost,
          costPerThousand ?? 100,
          missingCondition,
        );

        if (!hasCurrency(player, cost)) {
          return `You need ${cost.toLocaleString()} gold to repair that item!`;
        }

        loseCurrency(player, cost);
        rightHand.mods.condition = maxCondition;

        return 'Done!';
      });

    parser
      .addCommand('repairall')
      .setSyntax(['repairall'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        const maxCondition = premiumSmithMaxRepair(
          player,
          repairsUpToCondition,
        );
        const cpt = costPerThousand ?? 100;

        let needed = 0;
        let repaired = 0;

        Object.values(player.items.equipment).forEach((item) => {
          if (!item) return;

          const missingCondition =
            maxCondition - (item.mods.condition ?? 20000);
          if (missingCondition <= 0) return;

          needed++;

          const cost = smithRepairCost(baseCost, cpt, missingCondition);
          if (!hasCurrency(player, cost)) return;

          loseCurrency(player, cost);
          item.mods.condition = maxCondition;
          repaired++;
        });

        if (needed === 0) return "You aren't wearing anythin' I can fix.";
        if (repaired === 0) return "You can't afford any of those repairs!";

        return 'Did what I could.';
      });

    parser
      .addCommand('teach')
      .setSyntax(['teach'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        if (hasLearned(player, 'Metalworking')) {
          return 'You already know Metalworking!';
        }

        forceSpellLearnStatus(player, 'Metalworking', LearnedSpell.FromFate);

        return 'Go forth and craft gear!';
      });
  }

  tick() {}
}
