import { spellCast } from '@lotr/core';
import { sample } from 'lodash';

import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { rollTraitValue } from '@lotr/characters';
import { Spell } from '../../../../models/world/Spell';
import { targetGetPossibleAOE } from '@lotr/visibility';

export class MagicMissile extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    // try to bounce to a nearby target
    if (caster && target && rollTraitValue(caster, 'BouncingMissiles')) {
      const nearby = targetGetPossibleAOE(caster, caster, 4).filter(
        (x) => x !== target,
      );

      const bounceTo = sample(nearby);
      if (bounceTo) {
        spellCast(this.game, 'MagicMissile', caster, bounceTo);
      }
    }

    if (caster && target && rollTraitValue(caster, 'DispellingMissiles')) {
      spellCast(this.game, 'Dispel', caster, target);
    }
  }
}
