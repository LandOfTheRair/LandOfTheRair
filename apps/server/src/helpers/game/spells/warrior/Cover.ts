import { getEffect } from '@lotr/effects';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd, effectRefGet } from '@lotr/effects-engine';

export class Cover extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const existingCover = getEffect(caster, 'Cover');
    const coverRef = effectRefGet('Cover')!;

    if (existingCover) {
      coverRef.unapply(caster, existingCover);
      return;
    }

    effectAdd(caster, caster, 'Cover', {
      effect: {
        duration: -1,
        extra: {
          linkedTo: spellCastArgs.originalArgs?.stringArgs,
        },
      },
    });
  }
}
