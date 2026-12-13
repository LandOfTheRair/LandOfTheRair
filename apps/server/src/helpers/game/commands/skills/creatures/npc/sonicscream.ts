import { isPlayer } from '@lotr/characters';
import {
  SpellCommand,
  worldMapStateGetForCharacter,
  combatMagicalAttack,
} from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { effectAdd } from '@lotr/effects-engine';

export class SonicScream extends SpellCommand {
  override aliases = ['sonicscream'];
  override requiresLearn = true;

  override canUse(): boolean {
    return true;
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    worldMapStateGetForCharacter(executor)
      ?.getAllPlayersInRange(executor, 5)
      .forEach((char) => {
        effectAdd(char, executor, 'Fear', {
          effect: {
            duration: 5,
            extra: { disableMessages: true, disableRecently: true },
          },
        });

        combatMagicalAttack(this.game, executor, char, {
          damage: 300,
          damageClass: DamageClass.Sonic,
          atkMsg: 'You scream deafeningly at %0!',
          defMsg: '%0 screams piercingly at you!',
        });
      });
  }
}
