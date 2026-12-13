import { getSkillLevel } from '@lotr/characters';
import { itemPropertyGet, traitLevelValue } from '@lotr/content';
import type { DamageArgs, ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass, ItemSlot, Skill, Stat } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';
import { Effect } from '../../../../../models';
import { messageSendLogToRadius } from '@lotr/messages';
import { effectRemove } from '@lotr/effects-engine';
import { combatPhysicalAttack } from '@lotr/core';

export class ParryStance extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    const rightHand = char.items.equipment[ItemSlot.RightHand];
    if (!rightHand) return;

    messageSendLogToRadius(char, 4, {
      message: `${char.name} takes on a defensive stance.`,
    });

    effect.effectInfo.usedWeapon = rightHand.uuid;

    const skillName = itemPropertyGet(rightHand, 'type') ?? Skill.Martial;
    const skill = getSkillLevel(char, skillName) + 1;

    effect.effectInfo.potency = skill;

    effect.effectInfo.statChanges = {
      [Stat.Offense]: -skill,
      [Stat.Accuracy]: -skill,
      [Stat.WeaponArmorClass]: skill,
      [Stat.Defense]: skill,
      [Stat.Mitigation]: Math.floor(skill / 5),
    };
  }

  public override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    if (
      effect.effectInfo.usedWeapon !==
      char.items.equipment[ItemSlot.RightHand]?.uuid
    ) {
      effectRemove(char, effect);
    }
  }

  public override incoming(
    effect: IStatusEffect,
    char: ICharacter,
    attacker: ICharacter | undefined,
    damageArgs: DamageArgs,
    currentDamage: number,
  ): number {
    if (currentDamage < 0) return currentDamage;

    if (!attacker) return currentDamage;

    // we can parry magic attacks if glowingweapon exists
    if (
      damageArgs.damageClass !== DamageClass.Physical &&
      !rollInOneHundred(traitLevelValue(char, 'GlowingWeapon'))
    ) {
      return currentDamage;
    }

    // if we're on someone and we can riposte, give it a try
    if (
      rollInOneHundred(traitLevelValue(char, 'Riposte')) &&
      distanceFrom(char, attacker) === 0
    ) {
      combatPhysicalAttack(this.game, char, attacker);
    }

    return Math.floor(
      currentDamage * Math.max(0, 1 - effect.effectInfo.potency / 100),
    );
  }
}
