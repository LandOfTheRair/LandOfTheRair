import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd } from '@lotr/effects-engine';

export class IndomitableAura extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const center = {
      x: caster.x ?? 0,
      y: caster.y ?? 0,
      map: caster.map ?? '',
    };

    effectAdd(caster, caster, 'IndomitableAura', {
      effect: {
        duration: 60,
        extra: {
          potency: spellCastArgs.potency ?? 100,
          center,
        },
      },
    });
  }
}
