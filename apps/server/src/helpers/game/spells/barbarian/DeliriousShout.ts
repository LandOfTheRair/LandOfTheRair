import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendLogToRadius } from '@lotr/messages';

export class DeliriousShout extends Spell {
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
      message: `${caster.name} lets out a delirious shout!`,
    });

    enemies.forEach((enemy) => {
      this.game.effectHelper.addEffect(enemy, caster, 'DeliriousShout', {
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
