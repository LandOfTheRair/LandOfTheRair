import { getEffect } from '@lotr/effects';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd, effectRefGet } from '@lotr/effects-engine';

export class Berserk extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const existingBerserk = getEffect(caster, 'Berserk');

    if (!existingBerserk) {
      effectAdd(caster, caster, 'Berserk', {
        effect: { duration: 30 },
      });
      return;
    }

    const berserkRef = effectRefGet('Berserk')!;
    berserkRef.recast(existingBerserk, caster, caster);
  }
}
