import { random, sample } from 'lodash';

import { getStat, isPlayer, playerExpLose } from '@lotr/characters';
import { SpellCommand, playerSkillLose, combatMagicalAttack } from '@lotr/core';
import type { ICharacter, IPlayer, Skill } from '@lotr/interfaces';
import { DamageClass, Stat } from '@lotr/interfaces';
import { diceRoll } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';

export class SkillSuckStrong extends SpellCommand {
  override aliases = ['skillsuckstrong'];
  override requiresLearn = true;

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return distanceFrom(caster, target) === 0;
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter, target: ICharacter) {
    if (isPlayer(executor)) return;

    const damage = diceRoll(6, getStat(executor, Stat.STR));

    if (isPlayer(target)) {
      playerExpLose(target as IPlayer, random(35000, 52500));
      playerSkillLose(
        target as IPlayer,
        sample(Object.keys(target.skills)) as Skill,
        random(50, 100),
      );
    }

    combatMagicalAttack(this.game, executor, target, {
      damage,
      damageClass: DamageClass.Physical,
      atkMsg: 'You sucked knowledge from %0!',
      defMsg: '%0 sucked away your knowledge!',
    });
  }
}
