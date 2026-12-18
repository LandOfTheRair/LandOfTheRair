import { hasEffect } from '@lotr/effects';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { rollTraitValue } from '@lotr/characters';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd } from '@lotr/effects-engine';

export class MagicBolt extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (
      caster &&
      target &&
      rollTraitValue(caster, 'ConcussiveBolt') &&
      !hasEffect(target, 'Stun')
    ) {
      effectAdd(target, caster, 'Stun', {
        effect: {
          duration: 5,
          extra: { disableMessages: true, disableRecently: true },
        },
      });
    }
  }
}
