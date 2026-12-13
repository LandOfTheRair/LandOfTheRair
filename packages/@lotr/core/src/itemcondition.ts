import { itemIsBroken, settingGameGet, traitLevelValue } from '@lotr/content';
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

let itemConditionThresholds = {
  broken: 0,
  rough: 2500,
  tattered: 5000,
  belowAverage: 10000,
  average: 20000,
  aboveAverage: 30000,
  mint: 40000,
  aboveMint: 50000,
  perfect: 99999,
  heavenly: 999999,
};

let itemConditionACMods = {
  broken: -4,
  rough: -3,
  tattered: -2,
  belowAverage: -1,
  average: 0,
  aboveAverage: 1,
  mint: 2,
  aboveMint: 3,
  perfect: 4,
  heavenly: 5,
};

export function itemConditionSettingsLoad(): void {
  itemConditionThresholds = settingGameGet('item', 'conditionThresholds') ?? {
    broken: 0,
    rough: 2500,
    tattered: 5000,
    belowAverage: 10000,
    average: 20000,
    aboveAverage: 30000,
    mint: 40000,
    aboveMint: 50000,
    perfect: 99999,
    heavenly: 999999,
  };

  itemConditionACMods = settingGameGet('item', 'conditionACMods') ?? {
    broken: -4,
    rough: -3,
    tattered: -2,
    belowAverage: -1,
    average: 0,
    aboveAverage: 1,
    mint: 2,
    aboveMint: 3,
    perfect: 4,
    heavenly: 5,
  };
}

// the AC modifier for an item in good or bad condition
export function itemConditionACModifierGet(item: ISimpleItem): number {
  item.mods.condition = item.mods.condition || 20000;

  if (item.mods.condition <= itemConditionThresholds.broken) {
    return itemConditionACMods.broken;
  }
  if (item.mods.condition <= itemConditionThresholds.rough) {
    return itemConditionACMods.rough;
  }
  if (item.mods.condition <= itemConditionThresholds.tattered) {
    return itemConditionACMods.tattered;
  }
  if (item.mods.condition <= itemConditionThresholds.belowAverage) {
    return itemConditionACMods.belowAverage;
  }
  if (item.mods.condition <= itemConditionThresholds.average) {
    return itemConditionACMods.average;
  }
  if (item.mods.condition <= itemConditionThresholds.aboveAverage) {
    return itemConditionACMods.aboveAverage;
  }
  if (item.mods.condition <= itemConditionThresholds.mint) {
    return itemConditionACMods.mint;
  }
  if (item.mods.condition <= itemConditionThresholds.aboveMint) {
    return itemConditionACMods.aboveMint;
  }
  if (item.mods.condition <= itemConditionThresholds.perfect) {
    return itemConditionACMods.perfect;
  }

  return itemConditionACMods.heavenly;
}
