import { spellPotencyGet, combatPhysicalAttack } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { spellGet } from '@lotr/content';

export class Ragerang extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
  ): void {
    if (!caster || !target) return;

    const ragerangData = spellGet('Ragerang', `RR:${caster?.name}`)!;
    const ragerangPotency = spellPotencyGet(caster, caster, ragerangData);

    combatPhysicalAttack(this.game, caster, target, {
      isThrow: true,
      throwHand: ItemSlot.RightHand,
      attackRange: 4,
      damageMult: ragerangPotency,
    });
  }
}
