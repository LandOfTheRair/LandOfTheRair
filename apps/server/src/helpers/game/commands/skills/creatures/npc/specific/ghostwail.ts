import { clamp } from 'lodash';

import { getStat, isPlayer } from '@lotr/characters';
import {
  characterHandsDrop,
  SpellCommand,
  worldMapStateGetForCharacter,
} from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { messageSendLogToRadius, messageSendSimple } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';

export class GhostWail extends SpellCommand {
  override aliases = ['ghostwail'];
  override requiresLearn = true;

  override mpCost(char: ICharacter) {
    return char.mp.maximum / 2;
  }

  override canUse(char: ICharacter, target: ICharacter) {
    const nearby =
      worldMapStateGetForCharacter(char)?.getAllPlayersInRange(char, 10) ?? [];
    return char.mp.current > this.mpCost(char) && nearby.length > 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    messageSendLogToRadius(executor, 10, {
      message: 'You hear a terrifying wail!',
    });
    worldMapStateGetForCharacter(executor)
      ?.getAllPlayersInRange(executor, 10)
      .forEach((char) => {
        const successChance =
          clamp(getStat(char, Stat.WIL) - 23 + 4, 0, 8) * 12.5;
        if (rollInOneHundred(successChance)) {
          messageSendSimple(char, 'You resisted the ghostly wail!');
          return;
        }

        effectAdd(char, executor, 'Fear', {
          effect: {
            duration: 5,
            extra: { disableMessages: true, disableRecently: true },
          },
        });

        effectAdd(char, executor, 'Chilled', {
          effect: {
            duration: 25,
            extra: { disableMessages: true, disableRecently: true },
          },
        });

        characterHandsDrop(char);
      });
  }
}
