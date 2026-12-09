import { getSkillLevel } from '@lotr/characters';
import { worldGetMapAndState, worldItemCreateSuccor } from '@lotr/core';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { ItemSlot, Skill } from '@lotr/interfaces';
import { premiumSuccorOzMax } from '@lotr/premium';
import { Spell } from '../../../../models/world/Spell';
import { equipmentSlotSet } from '@lotr/equipment';

export class Succor extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const rightHand = caster?.items.equipment[ItemSlot.RightHand];
    if (rightHand) {
      this.sendMessage(caster, { message: 'You need to empty right hand!' });
      return;
    }

    const map = worldGetMapAndState(caster.map)?.map;
    if (!map) return;

    if (!map.canSuccor(caster as IPlayer)) {
      return this.sendMessage(caster, { message: 'A haze clouds your mind.' });
    }

    this.sendMessage(caster, {
      message:
        'You channel your memories of this place into a ball of magical energy.',
    });

    const maxOz = Math.max(
      1,
      Math.floor(getSkillLevel(caster, Skill.Restoration) / 5),
    );

    const succorItem = worldItemCreateSuccor(
      caster.map,
      caster.x,
      caster.y,
      premiumSuccorOzMax(caster as IPlayer, maxOz),
    );

    equipmentSlotSet(caster, ItemSlot.RightHand, succorItem);
  }
}
