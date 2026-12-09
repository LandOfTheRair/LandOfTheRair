import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendLogToRadius } from '@lotr/messages';
import {
  targetGetPossibleAOE,
  targetGetPossibleFriendlyAOE,
} from '@lotr/visibility';
import { effectAdd } from '@lotr/effects-engine';

export class FerociousRoar extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const enemies = targetGetPossibleAOE(caster, caster, 4, 6);

    const allies = targetGetPossibleFriendlyAOE(caster, caster, 4, 6);

    messageSendLogToRadius(caster, 8, {
      message: `${caster.name} lets out a ferocious roar!`,
    });

    enemies.forEach((enemy) => {
      effectAdd(enemy, caster, 'FerociousRoarDread', {
        effect: {
          duration: 300,
          extra: {
            potency: spellCastArgs.potency,
          },
        },
      });
    });

    allies.forEach((ally) => {
      effectAdd(ally, caster, 'FerociousRoarVigor', {
        effect: {
          duration: 300,
          extra: {
            potency: spellCastArgs.potency,
          },
        },
      });
    });
  }
}
