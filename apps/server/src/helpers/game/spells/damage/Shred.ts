import { hasEffect } from '@lotr/effects';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { combatMagicalAttack } from '@lotr/core';

export class Shred extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!target) return;
    if (hasEffect(target, 'Dangerous')) return;

    const damage = Math.floor(target.hp.maximum / (spellCastArgs.potency ?? 1));

    combatMagicalAttack(this.game, caster, target, {
      damage,
      damageClass: DamageClass.Sonic,
      atkMsg: 'You shred the flesh of %0!',
      defMsg: '%0 shreds your flesh!',
    });
  }
}
