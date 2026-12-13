import { spellPotencyGet } from '@lotr/core';
import { spellGet } from '@lotr/content';
import { hasEffect } from '@lotr/effects';
import type { DamageArgs, ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../../models';
import { effectAdd } from '@lotr/effects-engine';

export class RosebushAura extends Effect {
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

    if (!hasEffect(attacker, 'Venom')) {
      const spellData = spellGet('Venom', 'T:RA')!;
      effectAdd(attacker, char, 'Venom', {
        effectMeta: {
          effectRef: 'Venom',
        },
        effect: {
          duration: 10,
          extra: {
            potency: spellPotencyGet(char, char, spellData),
          },
        },
      });
    }

    return currentDamage;
  }
}
