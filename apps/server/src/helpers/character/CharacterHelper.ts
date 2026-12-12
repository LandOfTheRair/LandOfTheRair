import { movementPathfind } from '@lotr/core';
import { Injectable } from 'injection-js';
import { random } from 'lodash';

import type {
  ICharacter,
  ICharacterHelper,
  IItemEffect,
  ISimpleItem,
  ItemSlot,
} from '@lotr/interfaces';
import { ItemClass, LearnedSpell } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

import { isPlayer } from '@lotr/characters';
import { itemPropertiesGet, traitLevelValue } from '@lotr/content';
import { rollInOneHundred } from '@lotr/rng';

import { equipmentHandDrop } from '@lotr/equipment';

@Injectable()
export class CharacterHelper extends BaseService implements ICharacterHelper {
  public init() {}

  public tryDance(char: ICharacter): void {
    const danceLevel = traitLevelValue(char, 'DivineDancing');
    if (danceLevel === 0) return;

    movementPathfind(this.game, char, {
      xDiff: random(-danceLevel, danceLevel),
      yDiff: random(-danceLevel, danceLevel),
    });
  }

  // drop your hands on the ground
  public dropHands(char: ICharacter): void {
    if (isPlayer(char)) {
      const value =
        traitLevelValue(char, 'DeathGrip') +
        traitLevelValue(char, 'AncientGrip');
      if (rollInOneHundred(value)) return;
    }

    equipmentHandDrop(char, 'left');
    equipmentHandDrop(char, 'right');
  }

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
