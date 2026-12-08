import { getStat } from '@lotr/characters';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { SoundEffect, Stat } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendLogToRadius } from '@lotr/messages';

export class PiercingScream extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const enemies = this.game.targettingHelper.getPossibleAOETargets(
      caster,
      caster,
      4,
      6,
    );
    if (enemies.length === 0) return;

    messageSendLogToRadius(caster, 8, {
      message: `${caster.name} lets out a piercing scream!`,
      sfx: SoundEffect.SpellSpecialBerserk,
    });

    enemies.forEach((enemy) => {
      this.game.effectHelper.addEffect(enemy, caster, 'PiercingScream', {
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
