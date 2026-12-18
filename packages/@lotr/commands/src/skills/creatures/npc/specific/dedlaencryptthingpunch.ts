import { sample } from 'lodash';

import { engageInCombat, isPlayer } from '@lotr/characters';
import {
  SpellCommand,
  transmissionMovementPatchSend,
  worldGetMapAndState,
  playerStatusReset,
  teleportCharacterXYSet,
} from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { oneInX } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';
import type { Player } from '@lotr/db';
import { messageSendLogToRadius } from '@lotr/messages';

export class DedlaenCryptThingPunch extends SpellCommand {
  override aliases = ['dedlaencryptthingpunch'];
  override requiresLearn = true;

  override canUse(char: ICharacter, target: ICharacter) {
    return distanceFrom(char, target) === 0;
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;
    if (!oneInX(20)) return;

    engageInCombat(executor, 60);

    const allSpots =
      worldGetMapAndState(executor.map).map?.findAllDecorByName(
        'CryptThing Spot',
      ) ?? [];
    if (allSpots.length > 0) {
      messageSendLogToRadius(executor, 6, {
        message: `${target.name} was cast into a tear in the rift!`,
      });
      const spot = sample(allSpots);

      const x = spot.x / 64;
      const y = spot.y / 64 - 1;
      teleportCharacterXYSet(target, x, y);

      if (isPlayer(target)) {
        playerStatusReset(target as Player, {
          sendFOV: false,
        });
        transmissionMovementPatchSend(target as Player);
      }
    }
  }
}
