import { getStat, isPlayer } from '@lotr/characters';
import {
  SpellCommand,
  combatItemDamageRandom,
  combatMagicalAttack,
} from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter } from '@lotr/interfaces';
import { DamageClass, Stat } from '@lotr/interfaces';
import { diceRoll } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';

export class AcidBiteMedium extends SpellCommand {
  override aliases = ['acidbitemedium'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return (
      distanceFrom(caster, target) === 0 &&
      !hasEffect(target, 'Corroded') &&
      !hasEffect(target, 'RecentlyCorroded')
    );
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    const damage = diceRoll(4, getStat(executor, Stat.STR));

    combatMagicalAttack(this.game, executor, target, {
      damage,
      damageClass: DamageClass.Acid,
      atkMsg: 'You sunk acidic fangs into %0!',
      defMsg: '%0 sunk acidic fangs into you!',
    });

    combatItemDamageRandom(target, 25);
  }
}
