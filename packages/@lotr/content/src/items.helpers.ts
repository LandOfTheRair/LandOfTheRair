import type { ISimpleItem, WeaponClass } from '@lotr/interfaces';
import {
  ItemClass,
  ShieldClasses,
  Skill,
  Stat,
  WeaponClasses,
} from '@lotr/interfaces';
import { coreRNGDungeonConfig } from './core';
import { itemGet } from './items';
import { itemPropertyGet } from './items.properties';

export function getHandsItem() {
  return {
    name: 'hands',
    uuid: 'hands',
    mods: {
      itemClass: ItemClass.Hands,
      type: Skill.Martial,
      tier: 1,
      condition: 20000,
    },
  };
}

// get an items stat
export function itemGetStat(item: ISimpleItem, stat: Stat): number {
  const statMod = item.mods?.stats?.[stat] ?? 0;

  const baseItem = itemGet(item.name);
  const baseStat = baseItem?.stats?.[stat] ?? 0;

  let encrustStat = 0;
  if (item.mods.encrustItem) {
    const encrustItem = itemGet(item.mods.encrustItem);
    if (encrustItem) {
      encrustStat = encrustItem.encrustGive?.stats?.[stat] ?? 0;
    }
  }

  let upgradeStat = 0;
  if (item.mods.upgrades) {
    item.mods.upgrades.forEach((upgrade) => {
      const upgradeItem = itemGet(upgrade);
      if (!upgradeItem) return;

      upgradeStat += upgradeItem.stats?.[stat] ?? 0;
      upgradeStat += upgradeItem.randomStats?.[stat]?.min ?? 0;
    });
  }

  return statMod + baseStat + encrustStat + upgradeStat;
}

const allStats = new Set<string>(Object.values(Stat));

function itemStatSources(item: ISimpleItem): Array<object | undefined> {
  const sources: Array<object | undefined> = [
    item.mods?.stats,
    itemGet(item.name)?.stats,
  ];
  if (item.mods.encrustItem) {
    sources.push(itemGet(item.mods.encrustItem)?.encrustGive?.stats);
  }

  (item.mods.upgrades ?? []).forEach((upgrade) => {
    const upgradeItem = itemGet(upgrade);
    sources.push(upgradeItem?.stats, upgradeItem?.randomStats);
  });

  return sources;
}

// stats from every source, any stat left out is 0
export function itemGetStats(item: ISimpleItem): Partial<Record<Stat, number>> {
  const stats: Partial<Record<Stat, number>> = {};
  itemStatSources(item).forEach((source) => {
    Object.keys(source ?? {}).forEach((stat) => {
      if (!allStats.has(stat) || stat in stats) return;
      stats[stat as Stat] = itemGetStat(item, stat as Stat);
    });
  });

  return stats;
}

export function isShield(item: ISimpleItem) {
  const itemClass = itemPropertyGet(item, 'itemClass');
  return ShieldClasses.includes(itemClass as WeaponClass);
}

export function isWeapon(item: ISimpleItem): boolean {
  const itemClass = itemPropertyGet(item, 'itemClass');
  return WeaponClasses.includes(itemClass as WeaponClass);
}

export function isMartialWeapon(item: ISimpleItem): boolean {
  const itemType = itemPropertyGet(item, 'type');
  return itemType === Skill.Staff;
}

// check if the item comes from an "ether force" map
export function itemIsEtherForce(itemName: string): boolean {
  return coreRNGDungeonConfig()
    .dungeonConfigs.map((x) => x.name)
    .some((name) => itemName.includes(name));
}
