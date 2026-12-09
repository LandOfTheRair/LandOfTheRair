import { Injectable } from 'injection-js';
import { random } from 'lodash';

import { hasEffect } from '@lotr/effects';
import type {
  ICharacter,
  ICharacterHelper,
  IItemEffect,
  INPC,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass, ItemSlot, LearnedSpell, Stat } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

import {
  getStat,
  heal,
  isDead,
  isPet,
  isPlayer,
  mana,
  regenHPGet,
  regenMPGet,
} from '@lotr/characters';
import { itemPropertiesGet, traitLevelValue } from '@lotr/content';
import { rollInOneHundred } from '@lotr/rng';
import { worldPartyMembersInRange } from '@lotr/core';
import { effectRemoveByName } from '@lotr/effects-engine';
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

  // add agro for a different char
  public addAgro(char: ICharacter, target: ICharacter, amount: number) {
    if ((char as INPC).owner && target === (char as INPC).owner) return;
    if ((target as INPC).owner && char === (target as INPC).owner) return;
    if (
      (char as INPC).monsterGroup &&
      (target as INPC).monsterGroup &&
      (char as INPC).monsterGroup === (target as INPC).monsterGroup
    ) {
      return;
    }

    // boost by both sides threat multiplier
    const amountMult =
      1 +
      getStat(char, Stat.ThreatMultiplier) +
      getStat(target, Stat.ThreatMultiplier);
    amount *= amountMult;

    if (hasEffect(char, 'Invisibility')) {
      effectRemoveByName(char, 'Invisibility');
    }

    if (hasEffect(char, 'Shadowmeld')) {
      effectRemoveByName(char, 'Shadowmeld');
    }

    if (amount < 0) return;

    const modifyAgro = (
      agroChar: ICharacter,
      agroTarget: ICharacter,
      modAmount: number,
    ) => {
      agroChar.agro[agroTarget.uuid] =
        (agroChar.agro[agroTarget.uuid] || 0) + modAmount;

      if (agroChar.agro[agroTarget.uuid] <= 0) {
        delete agroChar.agro[agroTarget.uuid];
      }
    };

    modifyAgro(char, target, amount);
    modifyAgro(target, char, amount);

    if (isPlayer(char) && !isPlayer(target)) {
      worldPartyMembersInRange(char as IPlayer).forEach((otherPlayer) => {
        modifyAgro(target, otherPlayer, 1);
        modifyAgro(otherPlayer, target, 1);
      });
    }

    if (isPlayer(target) && !isPlayer(char)) {
      worldPartyMembersInRange(target as IPlayer).forEach((otherPlayer) => {
        modifyAgro(char, otherPlayer, 1);
        modifyAgro(otherPlayer, char, 1);
      });
    }

    if (isPet(char)) {
      const owner = (char as INPC).owner;
      if (owner) {
        this.addAgro(owner, target, amount);
      }
    }
  }

  // clear agro for a particular char
  public clearAgro(char: ICharacter, target: ICharacter) {
    delete char.agro[target.uuid];

    if (isPlayer(target) && !isPlayer(char)) {
      worldPartyMembersInRange(target as IPlayer).forEach((otherPlayer) => {
        delete char.agro[otherPlayer.uuid];
      });
    }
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
