import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendLogToRadius } from '@lotr/messages';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { effectAdd } from '@lotr/effects-engine';

export class DeliriousShout extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const enemies = targetGetPossibleAOE(caster, caster, 4, 6);

    if (enemies.length === 0) return;

    messageSendLogToRadius(caster, 8, {
      message: `${caster.name} lets out a delirious shout!`,
    });

    enemies.forEach((enemy) => {
      effectAdd(enemy, caster, 'DeliriousShout', {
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
