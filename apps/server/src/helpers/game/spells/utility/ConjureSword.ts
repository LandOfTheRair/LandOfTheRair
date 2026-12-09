import { getSkillLevel } from '@lotr/characters';
import {
  isWeapon,
  itemPropertiesGet,
  itemSetOwner,
  itemCreate,
} from '@lotr/content';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { ItemClass, ItemSlot, Skill, Stat } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { equipmentSlotSet } from '@lotr/equipment';

export class ConjureSword extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const rightHand = caster.items.equipment[ItemSlot.RightHand];
    const leftHand = caster.items.equipment[ItemSlot.LeftHand];

    if (rightHand && leftHand) {
      this.sendMessage(caster, { message: 'You need to empty a hand!' });
      return;
    }

    const weaponType = spellCastArgs.originalArgs?.stringArgs ?? 'Longsword';

    const item = itemCreate(`Conjured ${weaponType}`);
    const { itemClass, twoHanded, canShoot } = itemPropertiesGet(item, [
      'itemClass',
      'twoHanded',
      'canShoot',
    ]);
    if (!item || !isWeapon(item) || itemClass === ItemClass.Shield) {
      this.sendMessage(caster, {
        message: 'The ether churns at your request.',
      });
      return;
    }

    this.sendMessage(caster, {
      message: `You channel the ether into the form of a ${weaponType.toLowerCase()}.`,
    });

    const skill = Math.max(
      spellCastArgs.potency,
      getSkillLevel(caster, Skill.Conjuration) + 1,
    );

    item.mods.destroyOnDrop = true;
    item.mods.tier = Math.floor(skill / 4) + 1;

    if (!twoHanded && !canShoot) {
      item.mods.offhand = true;
    }

    item.mods.stats = {};
    item.mods.stats[Stat.WeaponArmorClass] = Math.floor(skill / 6);
    item.mods.stats[Stat.Offense] = Math.floor(skill / 4);
    item.mods.stats[Stat.Defense] = Math.floor(skill / 4);
    item.mods.stats[Stat.Accuracy] = Math.floor(skill / 5);

    if (twoHanded) {
      item.mods.stats[Stat.WeaponArmorClass] = Math.floor(skill / 5);
      item.mods.stats[Stat.Accuracy] = Math.floor(skill / 7);
      item.mods.stats[Stat.Offense] = Math.floor(skill / 3);
      item.mods.stats[Stat.Defense] = Math.floor(skill / 5);
    }

    if (canShoot) {
      item.mods.stats[Stat.Defense] = 0;
      item.mods.stats[Stat.Accuracy] = Math.floor(skill / 4);
    }

    itemSetOwner(caster as IPlayer, item);

    if (!rightHand) {
      equipmentSlotSet(caster, ItemSlot.RightHand, item);
    } else if (!leftHand) {
      equipmentSlotSet(caster, ItemSlot.LeftHand, item);
    }
  }
}
