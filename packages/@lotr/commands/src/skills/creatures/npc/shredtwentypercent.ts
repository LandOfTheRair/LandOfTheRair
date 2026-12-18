import { isPlayer } from '@lotr/characters';
import { SpellCommand, combatMagicalAttack } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';

export class ShredTwentyPercent extends SpellCommand {
  override aliases = ['shredtwentypercent'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return (
      distanceFrom(caster, target) <= 0 &&
      target.hp.current > target.hp.maximum * 0.6 &&
      !hasEffect(target, 'Dangerous')
    );
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    const damage = Math.floor(target.hp.maximum / 5);

    combatMagicalAttack(this.game, executor, target, {
      damage,
      damageClass: DamageClass.Sonic,
      atkMsg: 'You shredded the flesh of %0!',
      defMsg: '%0 shreds your flesh!',
    });
  }
}
