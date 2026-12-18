import { getStat, isPlayer } from '@lotr/characters';
import { SpellCommand, spellCast, combatMagicalAttack } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { DamageClass, Stat } from '@lotr/interfaces';
import { diceRoll } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';
import { random } from 'lodash';

export class DrainBiteStrong extends SpellCommand {
  override aliases = ['drainbitestrong'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return distanceFrom(caster, target) === 0;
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

    spellCast(this.game, 'Drain', executor, target, {
      potency: random(10, 13) * executor.level,
      chance: 100,
    });
  }
}
