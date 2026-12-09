import { hasEffect } from '@lotr/effects';
import type { ICharacter, INPC, SpellCastArgs } from '@lotr/interfaces';
import { Allegiance, Hostility } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd } from '@lotr/effects-engine';

export class Fear extends Spell {
  override getDuration(caster: ICharacter | undefined) {
    return caster ? 10 : 5;
  }

  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!target) return;
    if ((target as INPC).hostility === Hostility.Never) return;
    if ((target as INPC).allegiance === Allegiance.NaturalResource) return;

    const hasUnshakeable = hasEffect(target, 'Unshakeable');
    if (hasUnshakeable) return;

    effectAdd(target, target, 'Fear', {
      effect: {
        duration: 10,
      },
    });
  }
}
