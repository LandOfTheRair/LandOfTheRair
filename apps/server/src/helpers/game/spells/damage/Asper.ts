import { mana, manaDamage } from '@lotr/characters';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { agroAdd } from '@lotr/core';

export class Asper extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster || !target) return;

    let totalDrain = Math.min(spellCastArgs.potency, target.mp.current);
    if (target.mp.current - totalDrain <= 0) totalDrain = target.mp.current - 1;

    if (totalDrain <= 0) {
      return this.sendMessage(caster, {
        message: `${target.name} has no mana to drain!`,
      });
    }

    this.sendMessage(target, { message: 'You feel your mana slipping away!' });
    this.sendMessage(caster, {
      message: `You drained ${totalDrain} MP from ${target.name}!`,
    });

    mana(caster, totalDrain);
    manaDamage(target, totalDrain);

    agroAdd(caster, target, totalDrain);
  }
}
