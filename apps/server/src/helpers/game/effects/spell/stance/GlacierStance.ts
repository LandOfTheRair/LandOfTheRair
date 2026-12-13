import { getSkillLevel, hasLearned, isDead } from '@lotr/characters';
import { hasEffect } from '@lotr/effects';
import type { DamageArgs, ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass, Skill, Stat } from '@lotr/interfaces';
import { Effect } from '../../../../../models';
import { messageSendLogToRadius } from '@lotr/messages';
import { commandRegistryGet, combatMagicalAttack } from '@lotr/core';

export class GlacierStance extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    messageSendLogToRadius(char, 4, {
      message: `${char.name} takes on an glacial stance.`,
    });

    const skill = getSkillLevel(char, Skill.Conjuration) + 1;

    effect.effectInfo.statChanges = {
      [Stat.Offense]: -skill,
      [Stat.Accuracy]: -skill,
      [Stat.ArmorClass]: skill,
      [Stat.Defense]: skill,
      [Stat.IceBoostPercent]: skill,
    };
  }

  public override incoming(
    effect: IStatusEffect,
    char: ICharacter,
    attacker: ICharacter | undefined,
    damageArgs: DamageArgs,
    currentDamage: number,
  ): number {
    if (currentDamage < 0) return currentDamage;

    if (!attacker || damageArgs.damageClass !== DamageClass.Physical) {
      return currentDamage;
    }
    if (isDead(attacker)) return currentDamage;

    if (hasEffect(char, 'ImbueFrost') && hasLearned(char, 'Hail')) {
      commandRegistryGet('Hail').use(char, attacker);
    } else {
      combatMagicalAttack(this.game, char, attacker, {
        atkMsg: 'You unleash glacial fury on %0!',
        defMsg: '%0 hit you with a burst of glacial frost!',
        damage: effect.effectInfo.potency,
        damageClass: DamageClass.Ice,
        hasBeenReflected: true,
      });
    }

    return currentDamage;
  }
}
