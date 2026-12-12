import { teleportCharacterXYSet } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';

export class ChainKunai extends Spell {
  override getDuration(): number {
    return 5;
  }

  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (caster && target && !hasEffect(target, 'Unshakeable')) {
      teleportCharacterXYSet(target, caster.x, caster.y);
    }
  }
}
