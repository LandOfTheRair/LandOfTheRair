import { getStat } from '@lotr/characters';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { SoundEffect, Stat } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendLogToRadius } from '@lotr/messages';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { effectAdd } from '@lotr/effects-engine';

export class PiercingScream extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const enemies = targetGetPossibleAOE(caster, caster, 4, 6);
    if (enemies.length === 0) return;

    messageSendLogToRadius(caster, 8, {
      message: `${caster.name} lets out a piercing scream!`,
      sfx: SoundEffect.SpellSpecialBerserk,
    });

    enemies.forEach((enemy) => {
      effectAdd(enemy, caster, 'PiercingScream', {
        effect: {
          duration: 3 + getStat(caster, Stat.STR),
          extra: {
            potency: spellCastArgs.potency,
          },
        },
      });
    });
  }
}
