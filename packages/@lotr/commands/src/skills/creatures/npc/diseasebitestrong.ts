import { random } from 'lodash';

import { getStat, isPlayer } from '@lotr/characters';
import { SpellCommand, combatMagicalAttack } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter } from '@lotr/interfaces';
import { DamageClass, Stat } from '@lotr/interfaces';
import { diceRoll } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';
import { effectAdd } from '@lotr/effects-engine';

export class DiseaseBiteStrong extends SpellCommand {
  override aliases = ['diseasebitestrong'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return distanceFrom(caster, target) === 0 && !hasEffect(target, 'Disease');
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    const damage = diceRoll(4, getStat(executor, Stat.STR));

    combatMagicalAttack(this.game, executor, target, {
      damage,
      damageClass: DamageClass.Physical,
      atkMsg: 'You bit %0!',
      defMsg: '%0 bit you!',
    });

    effectAdd(target, executor, 'Disease', {
      effect: {
        duration: 10,
        extra: {
          disableMessages: true,
          disableRecently: true,
          potency: random(10, 13) * executor.level,
        },
      },
    });
  }
}
