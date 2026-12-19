import { traitLevelValue } from '@lotr/content';
import { effectAdd } from '@lotr/effects-engine';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { Spell } from '../../spell';

export class Cleave extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    const cleavePotency = spellCastArgs.potency;
    const bleedSeconds = 15;

    if (caster && target && rollInOneHundred(10)) {
      const bleedPercent = traitLevelValue(caster, 'DeepCuts');

      if (bleedPercent > 0) {
        effectAdd(target, caster, 'Bleeding', {
          effect: {
            duration: bleedSeconds,
            extra: {
              // the trait value is the total, and effects tick once a second
              potency: Math.floor(
                (cleavePotency * bleedPercent) / bleedSeconds,
              ),
            },
          },
        });
      }
    }
  }
}
