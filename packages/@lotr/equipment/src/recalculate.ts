import {
  characterStatTotalsCalculate,
  isPlayer,
  recalculateLearnedSpells,
  recalculateTraits,
} from '@lotr/characters';
import {
  itemPropertyGet,
  settingClassConfigGet,
  traitLevelValue,
} from '@lotr/content';
import { hasEffect } from '@lotr/effects';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';
import type { ICharacter } from '@lotr/interfaces';

// check if this character is encumbered
export function characterEncumberanceCheck(character: ICharacter): void {
  // only players can be encumbered
  if (!isPlayer(character)) return;

  const canBeEncumbered = settingClassConfigGet<'canBeEncumbered'>(
    character.baseClass,
    'canBeEncumbered',
  );

  // some classes can wear heavy armor
  if (!canBeEncumbered) {
    return;
  }

  // lightenarmor trait means no encumber as well, also clear encumber in rare cases that it matters
  if (traitLevelValue(character, 'LightenArmor')) {
    effectRemoveByName(character, 'Encumbered');
    return;
  }

  let castEncumber = false;
  Object.values(character.items.equipment).forEach((item) => {
    const isHeavy = itemPropertyGet(item, 'isHeavy');
    if (!isHeavy) return;

    castEncumber = true;
  });

  if (castEncumber) {
    effectAdd(character, '', 'Encumbered');
  } else if (hasEffect(character, 'Encumbered')) {
    effectRemoveByName(character, 'Encumbered');
  }
}

// recalculate everything, basically when equipment changes usually
export function characterRecalculateEverything(character: ICharacter): void {
  recalculateTraits(character);
  recalculateLearnedSpells(character);
  characterStatTotalsCalculate(character);
  characterEncumberanceCheck(character);
}
