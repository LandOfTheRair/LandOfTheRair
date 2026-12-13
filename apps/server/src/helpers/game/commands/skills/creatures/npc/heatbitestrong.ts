import type { ICharacter } from '@lotr/interfaces';
import { DamageClass, Stat } from '@lotr/interfaces';

import { getStat, isPlayer } from '@lotr/characters';
import { SpellCommand, combatMagicalAttack } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import { diceRoll } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';

export class HeatBiteStrong extends SpellCommand {
  override aliases = ['heatbitestrong'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return (
      distanceFrom(caster, target) === 0 &&
      !hasEffect(target, 'Burning') &&
      !hasEffect(target, 'RecentlyBurned')
    );
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    const damage = diceRoll(6, getStat(executor, Stat.STR));

    combatMagicalAttack(this.game, executor, target, {
      damage,
      damageClass: DamageClass.Fire,
      atkMsg: 'You sunk hot fangs into %0!',
      defMsg: '%0 sunk hot fangs into you!',
    });
  }
}
