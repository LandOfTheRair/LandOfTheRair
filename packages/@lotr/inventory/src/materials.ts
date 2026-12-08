import { coreMaterialStorage, settingGameGet } from '@lotr/content';
import { has } from 'lodash';
import type { IMaterialSlotData, IPlayer } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { premiumMaxMaterialStorageSpace } from '@lotr/premium';

const materialSize = (): number =>
  settingGameGet('inventory', 'materialSize') ?? 200;

// material functions
export function inventoryMaterialSpaceUsed(
  player: IPlayer,
  material: string,
): number {
  return player.accountLockers.materials[material] ?? 0;
}

export function inventoryMaterialSpaceLeft(
  player: IPlayer,
  material: string,
): number {
  return (
    premiumMaxMaterialStorageSpace(player, materialSize()) -
    inventoryMaterialSpaceUsed(player, material)
  );
}

export function inventoryCanAddMaterial(
  player: IPlayer,
  material: string,
): boolean {
  const materialData = coreMaterialStorage();
  return has(materialData.slots, [material]) && !!materialData.slots[material];
}

export function inventoryAddMaterial(
  player: IPlayer,
  material: string,
  number = 1,
): void {
  if (isNaN(number)) {
    consoleError(
      'MaterialStorage',
      new Error(
        `Adding NaN to materials: ${player.name} (${player.username})/${material}!`,
      ),
    );
    return;
  }

  player.accountLockers.materials[material] ??= 0;
  player.accountLockers.materials[material] += number;

  if (player.accountLockers.materials[material] <= 0) {
    player.accountLockers.materials[material] = 0;
  }
}

export function inventoryRemoveMaterial(
  player: IPlayer,
  material: string,
  number = 1,
): void {
  inventoryAddMaterial(player, material, -number);
}

export function inventoryGetMaterialRef(itemName: string): string | undefined {
  const materialData = coreMaterialStorage();
  return Object.keys(materialData.slots).find((x) =>
    materialData.slots[x]!.items.includes(itemName),
  );
}

export function inventoryGetMaterialData(material: string): IMaterialSlotData {
  const materialData = coreMaterialStorage();
  return materialData.slots[material]!;
}
