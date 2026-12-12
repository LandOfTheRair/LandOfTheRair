import { itemIsBroken, traitLevelValue } from '@lotr/content';
import { characterRecalculateEverything } from '@lotr/equipment';
import type { ICharacter, ISimpleItem } from '@lotr/interfaces';

// gain or lose condition
export function itemConditionGain(
  item: ISimpleItem,
  conditionLoss: number,
  character: ICharacter,
) {
  if (!item) return;

  const conditionLossModifier =
    Math.abs(conditionLoss) *
    (traitLevelValue(character, 'CarefulTouch') / 100);
  if (conditionLoss < 0) {
    conditionLoss += conditionLossModifier;
  }

  item.mods.condition = item.mods.condition || 20000;
  item.mods.condition += conditionLoss;
  item.mods.condition = Math.max(0, item.mods.condition);

  if (itemIsBroken(item)) {
    characterRecalculateEverything(character);
  }
}

export function itemConditionLose(
  item: ISimpleItem,
  conditionLoss: number,
  character: ICharacter,
) {
  itemConditionGain(item, -conditionLoss, character);
}
