import { itemPropertyGet } from '@lotr/content';
import {
  inventoryAddMaterial,
  inventoryGetMaterialData,
  inventoryGetMaterialRef,
  inventoryMaterialSpaceLeft,
} from '@lotr/inventory';
import type { IMoveContext, IMoveSource } from './context';

export function materialDeposit(
  { player, notify }: IMoveContext,
  { item, take }: IMoveSource,
): void {
  const material = inventoryGetMaterialRef(item.name);
  if (!material) return notify('That is not a material!');

  const spaceLeft = inventoryMaterialSpaceLeft(player, material);
  if (spaceLeft <= 0) {
    return notify('You have no more space for that material!');
  }

  if (!inventoryGetMaterialData(material).withdrawInOunces) {
    inventoryAddMaterial(player, material, 1);
    take();
    return;
  }

  const totalOunces = itemPropertyGet(item, 'ounces') ?? 1;
  const deposited = Math.min(spaceLeft, totalOunces);

  item.mods.ounces = totalOunces - deposited;
  inventoryAddMaterial(player, material, deposited);

  if (item.mods.ounces <= 0) take();
}
