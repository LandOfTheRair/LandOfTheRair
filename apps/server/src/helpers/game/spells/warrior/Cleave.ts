import { traitLevelValue } from '@lotr/content';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd } from '@lotr/effects-engine';

export class Cleave extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    const cleavePotency = spellCastArgs.potency;

    if (caster && target && rollInOneHundred(10)) {
      const bleedPercent = traitLevelValue(caster, 'DeepCuts');

      if (bleedPercent > 0) {
        effectAdd(target, caster, 'Bleeding', {
          effect: {
            duration: 15,
            extra: {
              potency: Math.floor(cleavePotency * bleedPercent),
            },
          },
        });
      }
    }
  }
}
