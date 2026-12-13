import { spellCooldownReset } from '@lotr/core';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { itemCreate } from '@lotr/content';
import { equipmentSlotSet } from '@lotr/equipment';

export class Wellspring extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const rightHand = caster?.items.equipment[ItemSlot.RightHand];
    if (rightHand) {
      this.sendMessage(caster, { message: 'You need to empty right hand!' });
      spellCooldownReset(caster, 'Wellspring');
      return;
    }

    this.sendMessage(caster, {
      message: 'You channel holy energy into a bottle.',
    });

    const wellspringItem = itemCreate('Holy Water');

    equipmentSlotSet(caster, ItemSlot.RightHand, wellspringItem);
  }
}
