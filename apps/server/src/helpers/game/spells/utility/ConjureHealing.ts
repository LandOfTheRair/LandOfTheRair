import { spellCooldownReset } from '@lotr/core';
import { getSkillLevel } from '@lotr/characters';
import { itemSetOwner, traitLevelValue, itemCreate } from '@lotr/content';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { ItemSlot, Skill } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { equipmentSlotSet } from '@lotr/equipment';

export class ConjureHealing extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const rightHand = caster.items.equipment[ItemSlot.RightHand];
    if (rightHand) {
      this.sendMessage(caster, {
        message: 'You need to empty your right hand!',
      });
      spellCooldownReset(caster, 'ConjureHealing');
      return;
    }

    this.sendMessage(caster, {
      message: 'You channel magical energy into a bottle.',
    });

    const bonusMultiplier = Math.max(
      1,
      traitLevelValue(caster, 'BiggerBottles'),
    );

    const healingItem = itemCreate('Conjured Healing Potion');

    const skill = getSkillLevel(caster, Skill.Conjuration) + 1;

    healingItem.mods.ounces = skill * bonusMultiplier;
    healingItem.mods.useEffect = {
      name: 'ExactHeal',
      potency: skill * 25 * bonusMultiplier,
    };
    healingItem.mods.destroyOnDrop = true;

    itemSetOwner(caster as IPlayer, healingItem);

    equipmentSlotSet(caster, ItemSlot.RightHand, healingItem);
  }
}
