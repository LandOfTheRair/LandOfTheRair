import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IDialogChatAction,
  IHPDocBehavior,
  INPC,
  IPlayer,
  IServerGame,
} from '@lotr/interfaces';
import { GameServerResponse, ItemSlot, Stat } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';

import {
  characterStatTotalsCalculate,
  getBaseStat,
  playerCalcRequiredGoldForNextHPMP,
  characterPermanentStatGain,
} from '@lotr/characters';
import { settingClassConfigGet, settingGameGet } from '@lotr/content';
import { transmissionSendResponseToAccount } from '@lotr/transmission';

export class HPDocBehavior implements IAIBehavior {
  init(game: IServerGame, npc: INPC, parser: Parser, behavior: IHPDocBehavior) {
    const levelTiers = settingGameGet('npcscript', 'hpdoc.levels') ?? [
      0, 13, 25, 50,
    ];

    const hpNormalizers = settingGameGet('npcscript', 'hpdoc.normalizers') ?? [
      100, 200, 300, 1500,
    ];

    const hpCosts = settingGameGet('npcscript', 'hpdoc.costs') ?? [
      { min: 100, max: 500 },
      { min: 5000, max: 15000 },
      { min: 100000, max: 1000000 },
      { min: 1000000, max: 10000000 },
    ];

    const { hpTier } = behavior;
    const tier = hpTier ?? 1;

    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Closer move.';

        const message = `${player.name}, greet! Am exiled scientist of Rys descent.
        Taught forbidden arts of increase life force. Interest? Hold gold, ask TEACH.`;

        const formattedChat: IDialogChatAction = {
          message,
          displayTitle: npc.name,
          displayNPCName: npc.name,
          displayNPCSprite: npc.sprite,
          displayNPCUUID: npc.uuid,
          options: [
            { text: 'Teach me', action: 'teach' },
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
      .addCommand('teach')
      .setSyntax(['teach'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Closer move.';

        const levelTier = levelTiers[tier];
        if (player.level < levelTier) return 'Not experience enough for teach!';

        const hpTiers = settingClassConfigGet<'hpMaxes'>(
          player.baseClass,
          'hpMaxes',
        );

        if (!hpTiers) return 'Unsure how help!';

        const playerBaseHp = getBaseStat(player, Stat.HP);
        const maxHpForTier = hpTiers[tier] ?? 0;
        if (playerBaseHp >= maxHpForTier) return 'Too powerful! No help!';

        const rightHand = player.items.equipment[ItemSlot.RightHand];
        if (!rightHand || rightHand.name !== 'Gold Coin') {
          return 'No gold! No help!';
        }

        let cost = playerCalcRequiredGoldForNextHPMP(
          player,
          Stat.HP,
          maxHpForTier,
          hpNormalizers[tier],
          hpCosts[tier],
        );
        let totalHPGained = 0;
        let totalAvailable = rightHand.mods.value ?? 0;
        let totalCost = 0;

        if (cost > totalAvailable) {
          return `Need ${cost.toLocaleString()} gold for life force!`;
        }

        while (cost > 0 && cost <= totalAvailable) {
          totalAvailable -= cost;
          totalCost += cost;
          totalHPGained++;
          characterPermanentStatGain(player, Stat.HP, 1);
          const hp = getBaseStat(player, Stat.HP);

          if (hp >= maxHpForTier) {
            cost = -1;
          } else {
            cost = playerCalcRequiredGoldForNextHPMP(
              player,
              Stat.HP,
              maxHpForTier,
              hpNormalizers[tier],
              hpCosts[tier],
            );
          }
        }

        if (totalAvailable === 0) {
          totalAvailable = 1;
          totalCost -= 1;
        }

        rightHand.mods.value = totalAvailable;

        characterStatTotalsCalculate(player);

        return `Gained ${totalHPGained} life forces! Cost ${totalCost.toLocaleString()} gold!`;
      });
  }

  tick() {}
}
