import {
  movementMoveTowards,
  spellPotencyGet,
  combatPhysicalAttack,
} from '@lotr/core';
import { mana } from '@lotr/characters';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { spellGet } from '@lotr/content';

export class MadDash extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster || !target) return;

    const maddashData = spellGet('MadDash', `MD:${caster?.name}`)!;
    const maddashPotency = spellPotencyGet(caster, caster, maddashData);

    movementMoveTowards(this.game, caster, target);

    combatPhysicalAttack(this.game, caster, target, {
      damageMult: maddashPotency,
    });

    mana(caster, 30);
  }
}
