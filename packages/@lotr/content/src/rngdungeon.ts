import type {
  IItemDefinition,
  ISpoilerLog,
  ItemClassType,
} from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { sample } from 'lodash';
import { itemGetMatchingName } from './items';

const spoilerLogs: Record<string, ISpoilerLog[]> = {};

export function rngDungeonSpoilerLogGet(mapName: string): ISpoilerLog[] {
  return spoilerLogs[mapName]!;
}

export function rngDungeonSpoilerLogSet(
  mapName: string,
  spoilerLog: ISpoilerLog[],
): void {
  spoilerLogs[mapName] = spoilerLog;
}

export function rngDungeonRandomItemGet(
  mapName: string,
  type: 'weapon' | 'armor' | 'jewelry' | 'gem',
  keywordMatches: string[] = [],
): IItemDefinition | undefined {
  let itemClasses: ItemClassType[] = [];

  if (type === 'weapon') {
    itemClasses = [
      ItemClass.Axe,
      ItemClass.Broadsword,
      ItemClass.Club,
      ItemClass.Crossbow,
      ItemClass.Dagger,
      ItemClass.Flail,
      ItemClass.Greataxe,
      ItemClass.Greatmace,
      ItemClass.Greatsword,
      ItemClass.Halberd,
      ItemClass.Hammer,
      ItemClass.Longbow,
      ItemClass.Longsword,
      ItemClass.Mace,
      ItemClass.Saucer,
      ItemClass.Shield,
      ItemClass.Shortbow,
      ItemClass.Shortsword,
      ItemClass.Spear,
      ItemClass.Staff,
      ItemClass.Sword,
      ItemClass.Totem,
      ItemClass.Wand,
    ];
  }

  if (type === 'armor') {
    itemClasses = [
      ItemClass.Amulet,
      ItemClass.Bracers,
      ItemClass.Boots,
      ItemClass.Breastplate,
      ItemClass.Claws,
      ItemClass.Cloak,
      ItemClass.Fullplate,
      ItemClass.Fur,
      ItemClass.Gloves,
      ItemClass.Hat,
      ItemClass.Helm,
      ItemClass.Robe,
      ItemClass.Sash,
      ItemClass.Scale,
      ItemClass.Tunic,
      ItemClass.Shield,
      ItemClass.Saucer,
    ];
  }

  if (type === 'jewelry') {
    itemClasses = [ItemClass.Earring, ItemClass.Ring, ItemClass.Amulet];
  }

  if (type === 'gem') itemClasses = [ItemClass.Gem];

  const validItems = itemGetMatchingName(mapName)
    .filter((x) =>
      keywordMatches.length > 0
        ? keywordMatches.some((k) => x.name.includes(k))
        : true,
    )
    .filter((x) => itemClasses.includes(x.itemClass) && x.sprite !== -1);

  const item = sample(validItems);

  return item;
}
