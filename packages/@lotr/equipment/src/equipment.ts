import { hasHeldItem } from '@lotr/characters';
import {
  effectGet,
  itemCanGetBenefitsFrom,
  itemPropertiesGet,
} from '@lotr/content';
import { effectCountEquipment, getEffect } from '@lotr/effects';
import {
  effectAdd,
  effectHasSimilar,
  effectRemoveByName,
} from '@lotr/effects-engine';
import type { ICharacter, ISimpleItem } from '@lotr/interfaces';
import { EquipHash, ItemClass, ItemSlot } from '@lotr/interfaces';
import { inventoryTryToBindItem } from '@lotr/inventory';
import { worldItemDropLocationGet } from '@lotr/world';
import { isString } from 'lodash';
import { corpseMarkHeld, corpseMoveOntoMap } from './corpses';
import { characterRecalculateEverything } from './recalculate';

// ring and robe are slot types; the items are worn in these numbered slots
const wearableSlots: Partial<Record<ItemSlot, ItemSlot[]>> = {
  [ItemSlot.Ring]: [ItemSlot.Ring1, ItemSlot.Ring2],
  [ItemSlot.Robe]: [ItemSlot.Robe1, ItemSlot.Robe2, ItemSlot.Armor],
};

function equipmentSlotFitsItemClass(
  itemClass: ItemClass,
  slot: ItemSlot,
): boolean {
  const equipSlot = EquipHash[itemClass];
  if (!equipSlot) return true;

  return (wearableSlots[equipSlot] ?? [equipSlot]).includes(slot);
}

// check gear and try to cast effects
export function equipmentEffectsTryCast(character: ICharacter) {
  Object.keys(character.items.equipment).forEach((itemSlot) => {
    const item = character.items.equipment[itemSlot as ItemSlot];
    if (!item) return;

    const { equipEffect, itemClass } = itemPropertiesGet(item, [
      'equipEffect',
      'itemClass',
    ]);
    if (!equipEffect) return;

    if (
      !equipmentSlotFitsItemClass(itemClass as ItemClass, itemSlot as ItemSlot)
    ) {
      return;
    }

    if (!itemCanGetBenefitsFrom(character, item)) return;

    const existingEffect = getEffect(character, equipEffect.name);
    if (existingEffect && existingEffect.endsAt === -1) return;

    const effectData = effectGet(equipEffect.name, 'TTCEE')!;

    if (effectData.effect.extra.unique) {
      const query = isString(effectData.effect.extra.unique)
        ? effectData.effect.extra.unique
        : equipEffect.name;
      const hasSimilar = effectHasSimilar(character, query);

      if (hasSimilar) return;
    }

    effectAdd(character, '', equipEffect.name, {
      effect: {
        duration: -1,
        extra: {
          potency: equipEffect.potency ?? 1,
          persistThroughDeath: true,
        },
      },
    });
  });
}

// set the characters equipment slot to something, undefined = unequip
export function equipmentSlotSet(
  char: ICharacter,
  slot: ItemSlot,
  item: ISimpleItem | undefined,
): void {
  const oldItem = char.items.equipment[slot];

  if (oldItem) {
    const { equipEffect, itemClass, corpseUsername } = itemPropertiesGet(
      oldItem,
      ['equipEffect', 'itemClass', 'corpseUsername'],
    );

    if (equipEffect) {
      const oldEffectCount = effectCountEquipment(char, equipEffect.name);
      if (oldEffectCount <= 1) {
        effectRemoveByName(char, equipEffect.name);
      }
    }

    if (corpseUsername && itemClass === ItemClass.Corpse) {
      corpseMoveOntoMap(oldItem, char);
    }
  }

  char.items.equipment[slot] = item;

  if (item) {
    const { itemClass, equipEffect, corpseUsername } = itemPropertiesGet(item, [
      'itemClass',
      'equipEffect',
      'corpseUsername',
    ]);

    if (itemClass === ItemClass.Corpse) {
      if (corpseUsername) {
        corpseMarkHeld(item, char);
      }
      return;
    }

    if (equipEffect) {
      equipmentEffectsTryCast(char);
    }

    inventoryTryToBindItem(char, item);
  }

  characterRecalculateEverything(char);
}

// take an item from either hand
export function equipmentTakeFromEitherHand(
  char: ICharacter,
  item: string,
): void {
  if (hasHeldItem(char, item, 'left')) {
    equipmentSlotSet(char, ItemSlot.LeftHand, undefined);
    return;
  }

  if (hasHeldItem(char, item, 'right')) {
    equipmentSlotSet(char, ItemSlot.RightHand, undefined);
  }
}

export function equipmentHandDrop(
  char: ICharacter,
  hand: 'left' | 'right',
): void {
  const item = char.items.equipment[`${hand}Hand`];
  if (!item) return;

  const {
    state,
    x: dropX,
    y: dropY,
  } = worldItemDropLocationGet(char, char.x, char.y);

  state.addItemToGround(dropX, dropY, item);

  if (hand === 'left') {
    equipmentSlotSet(char, ItemSlot.LeftHand, undefined);
  } else if (hand === 'right') {
    equipmentSlotSet(char, ItemSlot.RightHand, undefined);
  }
}
