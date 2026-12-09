import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd } from '@lotr/effects-engine';

export class Heathaze extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    effectAdd(caster, caster, 'Heathaze', {
      effect: {
        duration: 60,
        extra: {
          potency: spellCastArgs.potency ?? 100,
        },
      },
    });
  }
}
