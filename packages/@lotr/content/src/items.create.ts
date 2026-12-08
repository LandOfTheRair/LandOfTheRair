import { cloneDeep, random, sample, sum } from 'lodash';
import uuid from 'uuid/v4';

import type { IItemDefinition, ISimpleItem, Stat } from '@lotr/interfaces';
import { Currency, ItemClass, ItemQuality } from '@lotr/interfaces';
import { itemGet } from './items';

type Indexable = Record<string, unknown>;

// do randomStats, randomTrait, assign quality
function itemRollStats(
  item: ISimpleItem,
  itemDef: IItemDefinition,
): ISimpleItem {
  const qualityValues: number[] = [];

  if (itemDef.randomTrait && itemDef.randomTrait.name.length > 0) {
    item.mods.trait = {
      name: sample(itemDef.randomTrait.name) ?? 'unknown',
      level: 0,
    };

    const { min, max } = itemDef.randomTrait.level;
    const rolled = random(min, max);

    item.mods.trait.level = rolled;

    let percentileRank = +(rolled / max / 0.25).toFixed(0);
    if (percentileRank <= 0) percentileRank = 1;

    qualityValues.push(rolled === max ? ItemQuality.PERFECT : percentileRank);
  }

  if (itemDef.randomStats) {
    item.mods.stats = item.mods.stats || {};

    const allRandomStats = Object.keys(itemDef.randomStats) as Stat[];

    allRandomStats.forEach((randomStat) => {
      const { min, max } = itemDef.randomStats[randomStat];
      const rolled = random(min, max);

      if (isNaN(rolled)) return;

      item.mods.stats![randomStat] = item.mods.stats![randomStat] || 0;
      item.mods.stats![randomStat] += rolled;

      let percentileRank = +(rolled / max / 0.25).toFixed(0);
      if (percentileRank <= 0) percentileRank = 1;

      qualityValues.push(rolled === max ? ItemQuality.PERFECT : percentileRank);
    });
  }

  if (qualityValues.length > 0) {
    const overallQuality = Math.max(
      1,
      Math.floor(sum(qualityValues) / qualityValues.length),
    );
    item.mods.quality = Math.max(1, overallQuality);
  }

  return item;
}

export function itemResetUUID(item: ISimpleItem): void {
  item.uuid = uuid();
}

// get an item that can be equipped
export function itemCreate(itemName: string): ISimpleItem {
  const itemDefinition = itemGet(itemName);
  if (!itemDefinition) {
    throw new Error(`Item ${itemName} does not exist and cannot be created.`);
  }

  const item: ISimpleItem = { name: itemName, uuid: uuid(), mods: {} };

  if (itemDefinition.itemClass === ItemClass.Coin) {
    item.mods.value = 1;
    item.mods.currency = Currency.Gold;
  }

  (['ounces', 'shots', 'trapUses'] as const).forEach((modKey) => {
    if (!itemDefinition[modKey]) return;

    item.mods[modKey] = itemDefinition[modKey];
  });

  itemRollStats(item, itemDefinition);

  // if the item has "base mods" (used primarily for RNG dungeon items), we copy those
  if (itemDefinition.baseMods) {
    Object.keys(itemDefinition.baseMods).forEach((modKey) => {
      if (!(itemDefinition.baseMods as Indexable)?.[modKey]) return;

      (item.mods as Indexable)[modKey] = (itemDefinition.baseMods as Indexable)[
        modKey
      ];
    });
  }

  return item;
}

// get a gold item of the specified value
export function itemCreateGold(value: number): ISimpleItem {
  const baseGold = itemCreate('Gold Coin');
  baseGold.mods.value = Math.floor(value);
  return baseGold;
}

export function itemReroll(item: ISimpleItem, rerollStats = true): ISimpleItem {
  const newItem = cloneDeep(item);
  itemResetUUID(newItem);

  const itemDefinition = itemGet(item.name);
  if (rerollStats && itemDefinition) {
    itemRollStats(newItem, itemDefinition);
  }

  return newItem;
}
