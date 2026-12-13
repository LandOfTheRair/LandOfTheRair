import { Injectable } from 'injection-js';

import type {
  ICharacter,
  ICharacterHelper,
  IItemEffect,
  ISimpleItem,
  ItemSlot,
} from '@lotr/interfaces';
import { ItemClass, LearnedSpell } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

import { itemPropertiesGet } from '@lotr/content';

@Injectable()
export class CharacterHelper extends BaseService implements ICharacterHelper {
  public init() {}

  // try to break items that have a limited number of uses
  public abuseItemsForLearnedSkillAndGetEffect(
    character: ICharacter,
    spell: string,
  ): IItemEffect | undefined {
    if (
      character.learnedSpells[spell.toLowerCase()] !== LearnedSpell.FromItem
    ) {
      return;
    }

    let foundItem!: ISimpleItem;
    let foundSlot!: ItemSlot;
    let foundEffect!: IItemEffect;

    Object.keys(character.items.equipment).forEach((slot) => {
      if (foundSlot || foundEffect || foundItem) return;

      const item = character.items.equipment[slot];
      if (!item) return;

      const { useEffect, itemClass } = itemPropertiesGet(item, [
        'useEffect',
        'itemClass',
      ]);
      if (
        !useEffect ||
        useEffect.name.toLowerCase() !== spell.toLowerCase() ||
        itemClass === ItemClass.Bottle
      ) {
        return;
      }

      foundSlot = slot as ItemSlot;
      foundItem = item;
      foundEffect = useEffect;
    });

    if (foundSlot && foundEffect && foundItem) {
      this.game.itemHelper.tryToBreakItem(character, foundItem, foundSlot);
    }

    return foundEffect;
  }
}
