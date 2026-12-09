import { cloneDeep } from 'lodash';

import type { IItemRequirements, ISimpleItem } from '@lotr/interfaces';
import { itemCreate } from './items.create';
import { itemPropertyGet, itemPropertySet } from './items.properties';

// encrust an item with another item
export function itemSetEncrust(
  baseItem: ISimpleItem,
  itemToEncrust: ISimpleItem,
): void {
  itemPropertySet(baseItem, 'encrustItem', itemToEncrust.name);
}

// check if an item can be used as an upgrade material
export function itemCanBeUsedForUpgrade(upgradeItem: ISimpleItem): boolean {
  return !!itemPropertyGet(upgradeItem, 'canUpgradeWith');
}

// check if an item can be upgraded
export function itemCanBeUpgraded(
  baseItem: ISimpleItem,
  bypassLimit = false,
): boolean {
  if (bypassLimit) return true;
  const maxUpgrades = itemPropertyGet(baseItem, 'maxUpgrades');
  return (baseItem.mods.upgrades?.length ?? 0) < (maxUpgrades ?? 0);
}

export function itemMarkIdentified(item: ISimpleItem, tier: number): void {
  itemPropertySet(
    item,
    'identifyTier',
    Math.max(item.mods.identifyTier ?? 0, tier),
  );
}

// upgrade an item with another item
export function itemUpgrade(
  baseItem: ISimpleItem,
  upgradeItem: string,
  bypassLimit = false,
): boolean {
  const upgradeRef = itemCreate(upgradeItem);
  if (!upgradeRef) return false;
  if (!itemCanBeUpgraded(baseItem, bypassLimit)) return false;

  baseItem.mods.upgrades = baseItem.mods.upgrades || [];
  baseItem.mods.upgrades.push(upgradeItem);

  return true;
}

export function itemRequirementsMerge(
  firstItemRequirements: IItemRequirements | undefined,
  secondItemRequirements: IItemRequirements,
): IItemRequirements {
  if (!secondItemRequirements && firstItemRequirements) {
    return firstItemRequirements;
  }
  if (!firstItemRequirements) {
    return secondItemRequirements;
  }

  const requirements = cloneDeep(firstItemRequirements);
  if (secondItemRequirements?.alignment && !firstItemRequirements?.alignment) {
    requirements.alignment = secondItemRequirements.alignment;
  }
  if (secondItemRequirements?.baseClass && !firstItemRequirements.baseClass) {
    requirements.baseClass = secondItemRequirements.baseClass;
  }
  if (
    (secondItemRequirements?.level ?? 1) > (firstItemRequirements?.level ?? 1)
  ) {
    requirements.level = secondItemRequirements.level ?? 0;
  }
  if (secondItemRequirements?.quest && !firstItemRequirements.quest) {
    requirements.quest = secondItemRequirements.quest;
  }

  return requirements;
}
