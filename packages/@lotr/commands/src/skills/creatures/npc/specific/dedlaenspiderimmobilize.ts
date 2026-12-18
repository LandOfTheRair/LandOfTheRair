import { getStat, isPlayer } from '@lotr/characters';
import { SpellCommand } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { messageSendSimple } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';

export class DedlaenSpiderImmobilize extends SpellCommand {
  override aliases = ['dedlaenspiderimmobilize'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return (
      distanceFrom(caster, target) === 0 &&
      getStat(target, Stat.STR) < 25 &&
      !hasEffect(target, 'Immobilized') &&
      !hasEffect(target, 'RecentlyImmobilized')
    );
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    const duration = Math.floor(Math.max(2, 20 - getStat(target, Stat.STR)));
    effectAdd(target, executor, 'Immobilized', {
      effect: { duration },
    });

    messageSendSimple(target, 'You are stuck in a web!');
  }
}
