import { getSkillLevel } from '@lotr/characters';
import { itemSetOwner, itemCreate } from '@lotr/content';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { ItemSlot, Skill, Stat } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { equipmentSlotSet } from '@lotr/equipment';

export class ConjureShield extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const leftHand = caster.items.equipment[ItemSlot.LeftHand];
    if (leftHand) {
      this.sendMessage(caster, {
        message: 'You need to empty your left hand!',
      });
      return;
    }

    this.sendMessage(caster, {
      message: 'You channel magical energy into the form of a shield.',
    });

    const item = itemCreate('Conjured Shield');

    const skill = Math.max(
      spellCastArgs.potency,
      getSkillLevel(caster, Skill.Conjuration) + 1,
    );

    item.mods.destroyOnDrop = true;
    item.mods.tier = Math.floor(skill / 4);

    item.mods.stats = {};
    item.mods.stats[Stat.ArmorClass] = skill;
    item.mods.stats[Stat.Defense] = Math.floor(skill / 2);
    item.mods.stats[Stat.MagicalResist] = skill * 2;
    item.mods.stats[Stat.PhysicalResist] = skill * 2;

    itemSetOwner(caster as IPlayer, item);

    equipmentSlotSet(caster, ItemSlot.LeftHand, item);
  }
}
