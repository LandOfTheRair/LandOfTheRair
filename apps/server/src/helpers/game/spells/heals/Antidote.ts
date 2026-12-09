import { hasEffect } from '@lotr/effects';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { effectRemoveByName } from '@lotr/effects-engine';

export class Antidote extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!target) return;
    const hasPoison = hasEffect(target, 'Poison');
    const hasDisease = hasEffect(target, 'Disease');
    const hasVenom = hasEffect(target, 'Venom');

    if (!hasPoison && !hasDisease && !hasVenom && caster) {
      this.sendMessage(caster, {
        message: `${target.name} is not poisoned, diseased, or affected by venom.`,
      });
      return;
    }

    if (hasPoison) effectRemoveByName(target, 'Poison');
    if (hasDisease) {
      effectRemoveByName(target, 'Disease');
    }
    if (hasVenom) effectRemoveByName(target, 'Venom');
  }
}
