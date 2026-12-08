import { itemCreate } from '@lotr/content';
import type { ISimpleItem } from '@lotr/interfaces';
import { worldGetMapAndState } from './worldstate';

// create a succor item at this location
export function worldItemCreateSuccor(
  map: string,
  x: number,
  y: number,
  ounces: number = 1,
): ISimpleItem {
  const region = worldGetMapAndState(map).map?.getRegionNameAt(x, y);

  const succorItem = itemCreate('Succor Blob');
  succorItem.mods.destroyOnDrop = true;
  succorItem.mods.ounces = ounces;
  succorItem.mods.succorInfo = { map, x, y };
  succorItem.mods.desc = `a blob of spatial memories from ${map} (${region})`;

  return succorItem;
}
