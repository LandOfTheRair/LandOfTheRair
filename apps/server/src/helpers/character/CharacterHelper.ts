import { Injectable } from 'injection-js';
import { random } from 'lodash';

import type {
  ICharacter,
  ICharacterHelper,
  IItemEffect,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass, ItemSlot, LearnedSpell } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

import {
  heal,
  isDead,
  isPlayer,
  mana,
  regenHPGet,
  regenMPGet,
} from '@lotr/characters';
import { itemPropertiesGet, traitLevelValue } from '@lotr/content';
import { rollInOneHundred } from '@lotr/rng';

import { equipmentSlotSet } from '@lotr/equipment';

@Injectable()
export class CharacterHelper extends BaseService implements ICharacterHelper {
  public init() {}

  public tryDance(char: ICharacter): void {
    const danceLevel = traitLevelValue(char, 'DivineDancing');
    if (danceLevel === 0) return;

    this.game.movementHelper.moveWithPathfinding(char, {
      xDiff: random(-danceLevel, danceLevel),
      yDiff: random(-danceLevel, danceLevel),
    });
  }

  public dropHand(char: ICharacter, hand: 'left' | 'right'): void {
    const item = char.items.equipment[`${hand}Hand`];
    if (!item) return;

    const {
      state,
      x: dropX,
      y: dropY,
    } = this.game.worldManager.getMapStateAndXYForCharacterItemDrop(
      char,
      char.x,
      char.y,
    );

    state.addItemToGround(dropX, dropY, item);

    if (hand === 'left') {
      equipmentSlotSet(char, ItemSlot.LeftHand, undefined);
    } else if (hand === 'right') {
      equipmentSlotSet(char, ItemSlot.RightHand, undefined);
    }
  }

  // drop your hands on the ground
  public dropHands(char: ICharacter): void {
    if (isPlayer(char)) {
      const value =
        traitLevelValue(char, 'DeathGrip') +
        traitLevelValue(char, 'AncientGrip');
      if (rollInOneHundred(value)) return;
    }

    this.dropHand(char, 'left');
    this.dropHand(char, 'right');
  }

  // tick the character - do regen
  public tick(character: ICharacter, tick: number): void {
    if (isDead(character)) return;

    if (character.combatTicks > 0) {
      character.combatTicks--;
    }

    if (character.spellChannel) {
      character.spellChannel.ticks--;
      if (character.spellChannel.ticks <= 0) {
        character.spellChannel.callback();
        delete character.spellChannel;
      }
    }

    if (tick % 5 === 0) {
      const hpRegen = regenHPGet(character);
      const mpRegen = regenMPGet(character);

      if (character.hp.current + hpRegen > 0) heal(character, hpRegen);
      mana(character, mpRegen);
    }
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
